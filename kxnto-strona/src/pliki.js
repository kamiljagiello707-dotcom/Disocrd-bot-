// Pliki w GridFS: wgrywanie (obrazki + modele .glb sprawdzane bajt po bajcie), wysyłanie, przypinanie i sprzątanie
import mongoose from 'mongoose';
import { config } from './config.js';
import { pliki } from './db.js';
import { BladHttp, czytajBufor } from './http.js';
import { ID } from './walidacja.js';

const { ObjectId } = mongoose.Types;
const kolekcja = () => mongoose.connection.db.collection('pliki.files');

const SYGNATURY = [
  ['image/png', (b) => b.length > 8 && b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG'],
  ['image/jpeg', (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/gif', (b) => b.length > 6 && b.toString('ascii', 0, 4) === 'GIF8'],
  ['image/webp', (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'],
];
export const typObrazka = (b) => SYGNATURY.find(([, test]) => test(b))?.[0] || '';

const NIEOBSLUGIWANE = {
  KHR_draco_mesh_compression: 'kompresję Draco',
  EXT_meshopt_compression: 'kompresję Meshopt',
  KHR_texture_basisu: 'tekstury KTX2/Basis',
};

// .glb = nagłówek „glTF” v2 + kawałek JSON (+ BIN). Sprawdzamy strukturę i to, czy przeglądarka go wczyta.
export function sprawdzGlb(b) {
  const zly = (msg) => new BladHttp(400, msg);
  if (b.length < 28 || b.readUInt32LE(0) !== 0x46546c67) throw zly('To nie jest plik .glb – wyeksportuj model jako „glTF Binary (.glb)”.');
  if (b.readUInt32LE(4) !== 2) throw zly('Model musi być w formacie glTF 2.0.');
  const dl = b.readUInt32LE(8);
  if (dl > b.length || dl < 28) throw zly('Plik .glb jest ucięty albo uszkodzony – wyeksportuj go jeszcze raz.');
  const dlJson = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4e4f534a || 20 + dlJson > dl) throw zly('Plik .glb jest uszkodzony (brak opisu sceny).');
  let gltf;
  try {
    gltf = JSON.parse(b.toString('utf8', 20, 20 + dlJson));
  } catch {
    throw zly('Plik .glb jest uszkodzony (zły opis sceny).');
  }
  if (!gltf?.asset || !String(gltf.asset.version || '').startsWith('2')) throw zly('Model musi być w formacie glTF 2.0.');
  for (const ext of gltf.extensionsRequired || []) {
    if (NIEOBSLUGIWANE[ext]) throw zly(`Model używa ${NIEOBSLUGIWANE[ext]} – wyeksportuj go bez kompresji.`);
  }
  const zewnetrzne = [...(gltf.buffers || []), ...(gltf.images || [])].some((x) => typeof x?.uri === 'string' && !x.uri.startsWith('data:'));
  if (zewnetrzne) throw zly('Model odwołuje się do osobnych plików – wyeksportuj go jako jeden .glb z wbudowanymi teksturami.');
  if (!Array.isArray(gltf.meshes) || !gltf.meshes.length) throw zly('W modelu nie ma żadnej siatki (mesh) – nie ma czego pokazać.');
  return {
    siatki: gltf.meshes.length,
    materialy: (gltf.materials || []).length,
    tekstury: (gltf.textures || []).length,
    animacje: (gltf.animations || []).length,
  };
}

const RODZAJE = ['obraz', 'model'];

export async function wgraj(req, { rodzaj, kto, wh, nazwa }) {
  if (!RODZAJE.includes(rodzaj)) throw new BladHttp(400, 'Zły rodzaj pliku.');
  const model = rodzaj === 'model';
  const max = model ? config.maxModel : config.maxObraz;
  const bufor = await czytajBufor(req, max, model ? `Model jest za duży – max ${Math.round(max / 1048576)} MB.` : 'Obrazek jest za duży – max 8 MB.');
  return zapiszBufor(bufor, { rodzaj, kto, wh, nazwa });
}

// zapis gotowego bufora (panel i `npm run demo`) – te same testy co przy wgrywaniu przez stronę
export async function zapiszBufor(bufor, { rodzaj, kto, wh, nazwa }) {
  if (!RODZAJE.includes(rodzaj)) throw new BladHttp(400, 'Zły rodzaj pliku.');
  const model = rodzaj === 'model';
  if (!bufor.length) throw new BladHttp(400, 'Pusty plik.');
  let typ;
  let info = {};
  if (model) {
    info = sprawdzGlb(bufor);
    typ = 'model/gltf-binary';
  } else {
    typ = typObrazka(bufor);
    if (!typ) throw new BladHttp(400, 'Wgraj obrazek PNG, JPG, GIF albo WebP.');
  }
  const czystaNazwa = String(nazwa || (model ? 'model.glb' : 'obraz'))
    .replace(/[^\w.\- ]/g, '')
    .slice(0, 80) || 'plik';
  const metadata = { typ, rodzaj, publiczny: false, wlasciciel: '', tymczasowy: true, kto, info };
  if (Array.isArray(wh) && wh.length === 2) metadata.wh = wh;
  const strumien = pliki().openUploadStream(czystaNazwa, { metadata });
  await new Promise((ok, zle) => {
    strumien.once('finish', ok);
    strumien.once('error', zle);
    strumien.end(bufor);
  });
  return { id: String(strumien.id), typ, rozmiar: bufor.length, nazwa: czystaNazwa, info, wh: metadata.wh || null };
}

export async function wyslijPlik(req, res, id, zalogowany) {
  if (!ID.test(id)) throw new BladHttp(404, 'Nie ma takiego pliku.');
  const doc = await kolekcja().findOne({ _id: new ObjectId(id) });
  if (!doc || (!doc.metadata?.publiczny && !zalogowany)) throw new BladHttp(404, 'Nie ma takiego pliku.');
  const etag = `"${id}-${doc.metadata.publiczny ? 'p' : 'x'}"`;
  const naglowki = {
    'Content-Type': doc.metadata.typ || 'application/octet-stream',
    'Cache-Control': doc.metadata.publiczny ? 'public, max-age=31536000, immutable' : 'private, no-store',
    ETag: etag,
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': `inline; filename="${String(doc.filename || 'plik').replace(/[^\w.-]/g, '')}"`,
  };
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, naglowki);
    return res.end();
  }
  naglowki['Content-Length'] = doc.length;
  res.writeHead(200, naglowki);
  if (req.method === 'HEAD') return res.end();
  await new Promise((ok) => {
    const s = pliki().openDownloadStream(doc._id);
    s.on('error', () => {
      res.destroy();
      ok();
    });
    s.on('end', ok);
    s.pipe(res);
  });
}

// podpina wgrane pliki pod właściciela (np. „projekt:<id>”). Zwraca metadane, żeby sprawdzić rodzaj.
export async function przypnij(ids, wlasciciel, publiczny) {
  const unikalne = [...new Set(ids.filter(Boolean))];
  if (!unikalne.length) return new Map();
  const obiekty = unikalne.map((x) => new ObjectId(x));
  const docs = await kolekcja()
    .find({ _id: { $in: obiekty }, $or: [{ 'metadata.tymczasowy': true }, { 'metadata.wlasciciel': wlasciciel }] })
    .project({ _id: 1, metadata: 1, length: 1, filename: 1 })
    .toArray();
  if (docs.length !== unikalne.length) throw new BladHttp(400, 'Któryś plik wygasł albo nie istnieje – wgraj go jeszcze raz.');
  await kolekcja().updateMany({ _id: { $in: obiekty } }, { $set: { 'metadata.wlasciciel': wlasciciel, 'metadata.tymczasowy': false, 'metadata.publiczny': !!publiczny } });
  return new Map(docs.map((d) => [String(d._id), { ...d.metadata, rozmiar: d.length, nazwa: d.filename }]));
}

// usuwa pliki właściciela, których już nie używa
export async function sprzatnij(wlasciciel, zostaw = []) {
  const zostawIds = zostaw.filter((x) => ID.test(x || '')).map((x) => new ObjectId(x));
  const docs = await kolekcja()
    .find({ 'metadata.wlasciciel': wlasciciel, _id: { $nin: zostawIds } })
    .project({ _id: 1 })
    .toArray();
  for (const d of docs) await pliki().delete(d._id).catch(() => {});
  return docs.length;
}

export const ustawPubliczne = (wlasciciel, publiczny) => kolekcja().updateMany({ 'metadata.wlasciciel': wlasciciel }, { $set: { 'metadata.publiczny': !!publiczny } });

// wgrane, ale nigdy niezapisane pliki (ktoś zamknął edytor) znikają po 6 h
export async function usunTymczasowe() {
  const docs = await kolekcja()
    .find({ 'metadata.tymczasowy': true, uploadDate: { $lt: new Date(Date.now() - 6 * 3600_000) } })
    .project({ _id: 1 })
    .toArray();
  for (const d of docs) await pliki().delete(d._id).catch(() => {});
  return docs.length;
}

export async function zajeteMiejsce() {
  const grupy = await kolekcja()
    .aggregate([{ $group: { _id: '$metadata.rodzaj', bajty: { $sum: '$length' }, ile: { $sum: 1 } } }])
    .toArray();
  return Object.fromEntries(grupy.map((x) => [x._id || 'inne', { bajty: x.bajty, ile: x.ile }]));
}
