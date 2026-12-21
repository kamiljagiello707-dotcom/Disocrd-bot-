// API panelu /admin – owner ma wszystko, admin tylko to, na co owner mu pozwolił
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { config } from './config.js';
import { Kategoria, Projekt, Opinia, Wiadomosc, Admin, Dziennik, bazaGotowa } from './db.js';
import { BladHttp, json, czytajJson, ip, limit } from './http.js';
import { tekst, link, kolor, liczba, bool, lista, slug as zrobSlug, SLUG, ID, id as idPliku } from './walidacja.js';
import { kto, ma, zaloguj, ustawSesje, usunSesje, hashHasla, silneHaslo, UPRAWNIENIA, WSZYSTKIE } from './auth.js';
import { wgraj, przypnij, sprzatnij, ustawPubliczne, zajeteMiejsce } from './pliki.js';
import { pobierz, zapisz, ICONY, MAKIETY } from './tresci.js';
import { uniewaznij, wymagajBazy } from './publiczne.js';
import { wpisz } from './dziennik.js';

const { ObjectId } = mongoose.Types;
const STATUSY = ['nowa', 'przeczytana', 'odpisana', 'archiwum'];
const LOGIN = /^[a-z0-9._-]{3,24}$/;

function wymagaj(k, uprawnienie) {
  if (!ma(k, uprawnienie)) throw new BladHttp(403, 'Hola hola 😅 – na to nie masz uprawnień. Poproś ownera.');
}
function tylkoOwner(k) {
  if (k.rola !== 'owner') throw new BladHttp(403, 'Hola hola 😅 – to tylko dla ownera.');
}
const doc = (x) => (ID.test(x || '') ? new ObjectId(x) : null);

// ───────── projekty ─────────
export async function wolnySlug(bazowy, pomin) {
  let s = bazowy;
  for (let i = 2; await Projekt.exists({ slug: s, ...(pomin ? { _id: { $ne: pomin } } : {}) }); i++) s = `${bazowy.slice(0, 55)}-${i}`;
  return s;
}

export async function sprawdzProjekt(d, { czesciowy, id }) {
  const w = {};
  const jest = (k) => !czesciowy || Object.prototype.hasOwnProperty.call(d, k);
  if (jest('tytul')) w.tytul = tekst(d.tytul, { min: 2, max: 80, nazwa: 'Tytuł' });
  if (jest('slug') && d.slug) {
    const s = zrobSlug(d.slug, '');
    if (!SLUG.test(s)) throw new BladHttp(400, 'Adres projektu: same małe litery, cyfry i myślniki.');
    if (await Projekt.exists({ slug: s, ...(id ? { _id: { $ne: id } } : {}) })) throw new BladHttp(409, `Adres „${s}” jest już zajęty przez inny projekt.`);
    w.slug = s;
  }
  if (jest('kategoria')) {
    const k = typeof d.kategoria === 'string' ? d.kategoria : '';
    if (!k || !(await Kategoria.exists({ slug: k }))) throw new BladHttp(400, 'Wybierz kategorię projektu.');
    w.kategoria = k;
  }
  if (jest('lead')) w.lead = tekst(d.lead, { max: 240, nazwa: 'Krótki opis', wiele: true });
  if (jest('klient')) w.klient = tekst(d.klient, { max: 60, nazwa: 'Klient' });
  if (jest('rok')) w.rok = liczba(d.rok, { min: 1990, max: 2100, domyslna: null });
  if (jest('czas')) w.czas = tekst(d.czas, { max: 40, nazwa: 'Czas realizacji' });
  if (jest('rola')) w.rola = tekst(d.rola, { max: 60, nazwa: 'Rola' });
  for (const [k, n] of [
    ['kontekst', 'Kontekst'],
    ['zakres', 'Zakres prac'],
    ['efekt', 'Efekt'],
  ])
    if (jest(k)) w[k] = tekst(d[k], { max: 4000, nazwa: n, wiele: true });
  if (jest('funkcje')) w.funkcje = lista(d.funkcje, { max: 24, dl: 160, nazwa: 'Kluczowe funkcje' });
  if (jest('technologie')) w.technologie = lista(d.technologie, { max: 20, dl: 30, nazwa: 'Technologie' });
  if (jest('tagi')) w.tagi = lista(d.tagi, { max: 12, dl: 30, nazwa: 'Tagi' });
  if (jest('link')) w.link = link(d.link, 'Link do projektu');
  if (jest('linkNazwa')) w.linkNazwa = tekst(d.linkNazwa, { max: 30, nazwa: 'Tekst przycisku linku' });
  if (jest('okladka')) w.okladka = idPliku(d.okladka, 'Okładka');
  if (jest('galeria')) {
    const g = Array.isArray(d.galeria) ? d.galeria : [];
    if (g.length > 40) throw new BladHttp(400, 'Galeria: maksymalnie 40 obrazków.');
    w.galeria = g.map((x) => ({ plik: idPliku(x?.plik, 'Galeria'), podpis: tekst(x?.podpis, { max: 140, nazwa: 'Podpis obrazka' }) })).filter((x) => x.plik);
    if (new Set(w.galeria.map((x) => x.plik)).size !== w.galeria.length) throw new BladHttp(400, 'Galeria: ten sam obrazek jest dodany dwa razy.');
  }
  if (jest('model')) {
    w.model = d.model && d.model.plik ? { plik: idPliku(d.model.plik, 'Model 3D'), autoObrot: bool(d.model.autoObrot, true), tlo: kolor(d.model.tlo) } : null;
  }
  if (jest('kolor')) w.kolor = kolor(d.kolor);
  if (jest('wyrozniony')) w.wyrozniony = bool(d.wyrozniony);
  if (jest('widoczny')) w.widoczny = bool(d.widoczny, true);
  return w;
}

// podpina pliki projektu i uzupełnia rozmiary/proporcje z ich metadanych
export async function plikiProjektu(p) {
  const wl = `projekt:${p._id}`;
  const ids = [p.okladka, ...(p.galeria || []).map((g) => g.plik), p.model?.plik].filter(Boolean);
  const meta = await przypnij(ids, wl, p.widoczny);
  const obraz = (x, nazwa) => {
    if (x && meta.get(x)?.rodzaj !== 'obraz') throw new BladHttp(400, `${nazwa}: to musi być obrazek.`);
    return meta.get(x)?.wh;
  };
  p.okladkaWH = p.okladka ? obraz(p.okladka, 'Okładka') : undefined;
  p.galeria = (p.galeria || []).map((g) => ({ ...g, wh: obraz(g.plik, 'Galeria') }));
  if (p.model?.plik) {
    const m = meta.get(p.model.plik);
    if (m?.rodzaj !== 'model') throw new BladHttp(400, 'Model 3D: wgraj plik .glb.');
    p.model = { ...p.model, nazwa: m.nazwa, rozmiar: m.rozmiar, animacje: m.info?.animacje || 0 };
  }
  return ids;
}

const projektAdmin = (p) => ({
  id: String(p._id),
  slug: p.slug,
  tytul: p.tytul,
  kategoria: p.kategoria,
  lead: p.lead,
  klient: p.klient,
  rok: p.rok,
  czas: p.czas,
  rola: p.rola,
  kontekst: p.kontekst,
  zakres: p.zakres,
  funkcje: p.funkcje,
  efekt: p.efekt,
  technologie: p.technologie,
  tagi: p.tagi,
  link: p.link,
  linkNazwa: p.linkNazwa,
  okladka: p.okladka,
  galeria: (p.galeria || []).map((g) => ({ plik: g.plik, podpis: g.podpis || '' })),
  model: p.model?.plik ? { plik: p.model.plik, nazwa: p.model.nazwa, rozmiar: p.model.rozmiar, animacje: p.model.animacje || 0, autoObrot: p.model.autoObrot !== false, tlo: p.model.tlo || '' } : null,
  kolor: p.kolor,
  wyrozniony: p.wyrozniony,
  widoczny: p.widoczny,
  kolejnosc: p.kolejnosc,
  wyswietlenia: p.wyswietlenia || 0,
  autor: p.autor,
  utworzono: p.createdAt,
  zmieniono: p.updatedAt,
});

async function projektyAdmin(req, res, k, cz, m) {
  wymagaj(k, 'portfolio');
  const [idStr, akcja] = cz;
  if (!idStr && m === 'GET') {
    const wszystkie = await Projekt.find().sort({ kolejnosc: 1, createdAt: -1 }).limit(2000).lean();
    return json(res, 200, { lista: wszystkie.map(projektAdmin) });
  }
  if (idStr === 'kolejnosc' && m === 'POST') {
    const d = await czytajJson(req, 256 * 1024);
    const ids = (Array.isArray(d.ids) ? d.ids : []).filter((x) => ID.test(x)).slice(0, 2000);
    if (ids.length) await Projekt.bulkWrite(ids.map((x, i) => ({ updateOne: { filter: { _id: new ObjectId(x) }, update: { $set: { kolejnosc: i } } } })));
    uniewaznij();
    wpisz(k, 'Zmienił kolejność projektów', `${ids.length} szt.`);
    return json(res, 200, { ok: true });
  }
  if (!idStr && m === 'POST') {
    const d = await czytajJson(req);
    const _id = new ObjectId();
    const w = await sprawdzProjekt(d, { czesciowy: false });
    w.slug = w.slug || (await wolnySlug(zrobSlug(w.tytul), null));
    const p = { _id, ...w, autor: k.login, kolejnosc: -1 };
    await plikiProjektu(p);
    try {
      const zapisany = await Projekt.create(p);
      uniewaznij();
      wpisz(k, 'Dodał projekt', w.tytul);
      return json(res, 201, { projekt: projektAdmin(zapisany) });
    } catch (e) {
      await sprzatnij(`projekt:${_id}`, []).catch(() => {});
      throw e;
    }
  }
  const _id = doc(idStr);
  if (!_id) throw new BladHttp(404, 'Nie ma takiego projektu.');
  const p = await Projekt.findById(_id);
  if (!p) throw new BladHttp(404, 'Nie ma takiego projektu – może ktoś go właśnie usunął.');
  if (!akcja && m === 'GET') return json(res, 200, { projekt: projektAdmin(p) });
  if (akcja === 'duplikuj' && m === 'POST') {
    const kopia = p.toObject();
    delete kopia._id;
    delete kopia.createdAt;
    delete kopia.updatedAt;
    Object.assign(kopia, { tytul: `${p.tytul} (kopia)`.slice(0, 80), slug: await wolnySlug(`${p.slug}-kopia`.slice(0, 55), null), okladka: '', okladkaWH: undefined, galeria: [], model: undefined, widoczny: false, wyrozniony: false, wyswietlenia: 0, autor: k.login });
    const nowy = await Projekt.create(kopia);
    wpisz(k, 'Zduplikował projekt', p.tytul);
    return json(res, 201, { projekt: projektAdmin(nowy) });
  }
  if (!akcja && m === 'PATCH') {
    const d = await czytajJson(req);
    const w = await sprawdzProjekt(d, { czesciowy: true, id: _id });
    const plikiSie = ['okladka', 'galeria', 'model'].some((x) => x in w);
    const widocznoscSie = 'widoczny' in w && w.widoczny !== p.widoczny;
    const nowy = { _id, ...p.toObject(), ...w };
    if (plikiSie || widocznoscSie) {
      const zostaw = await plikiProjektu(nowy);
      Object.assign(w, { okladkaWH: nowy.okladkaWH, galeria: nowy.galeria, model: nowy.model || undefined });
      p.set(w);
      if (!w.model && 'model' in w) p.model = undefined;
      await p.save();
      await sprzatnij(`projekt:${_id}`, zostaw);
      if (widocznoscSie) await ustawPubliczne(`projekt:${_id}`, p.widoczny);
    } else {
      p.set(w);
      await p.save();
    }
    uniewaznij();
    const co = Object.keys(w);
    wpisz(k, co.length <= 2 && co.every((x) => ['widoczny', 'wyrozniony'].includes(x)) ? `${'widoczny' in w ? (w.widoczny ? 'Pokazał' : 'Ukrył') : w.wyrozniony ? 'Wyróżnił' : 'Zdjął wyróżnienie z'} projekt` : 'Edytował projekt', p.tytul);
    return json(res, 200, { projekt: projektAdmin(p) });
  }
  if (!akcja && m === 'DELETE') {
    wymagaj(k, 'usuwanie');
    await Projekt.deleteOne({ _id });
    await sprzatnij(`projekt:${_id}`, []);
    uniewaznij();
    wpisz(k, 'Usunął projekt', p.tytul);
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── kategorie ─────────
async function sprawdzKategorie(d, { czesciowy, id }) {
  const w = {};
  const jest = (k) => !czesciowy || Object.prototype.hasOwnProperty.call(d, k);
  if (jest('nazwa')) w.nazwa = tekst(d.nazwa, { min: 2, max: 40, nazwa: 'Nazwa kategorii' });
  if (jest('slug') || !czesciowy) {
    const s = zrobSlug(d.slug || w.nazwa || '', '');
    if (!SLUG.test(s)) throw new BladHttp(400, 'Adres kategorii: same małe litery, cyfry i myślniki.');
    if (await Kategoria.exists({ slug: s, ...(id ? { _id: { $ne: id } } : {}) })) throw new BladHttp(409, `Kategoria o adresie „${s}” już istnieje.`);
    w.slug = s;
  }
  if (jest('opis')) w.opis = tekst(d.opis, { max: 160, nazwa: 'Opis kategorii' });
  if (jest('ikona')) w.ikona = ICONY.includes(d.ikona) ? d.ikona : 'layers';
  if (jest('kolor')) w.kolor = kolor(d.kolor);
  if (jest('widoczna')) w.widoczna = bool(d.widoczna, true);
  return w;
}

async function kategorieAdmin(req, res, k, cz, m, url) {
  const [idStr] = cz;
  if (!idStr && m === 'GET') {
    if (!ma(k, 'kategorie') && !ma(k, 'portfolio')) wymagaj(k, 'kategorie');
    const [lista_, ile] = await Promise.all([Kategoria.find().sort({ kolejnosc: 1, createdAt: 1 }).lean(), Projekt.aggregate([{ $group: { _id: '$kategoria', ile: { $sum: 1 } } }])]);
    const mapa = Object.fromEntries(ile.map((x) => [x._id, x.ile]));
    return json(res, 200, { lista: lista_.map((x) => ({ id: String(x._id), slug: x.slug, nazwa: x.nazwa, opis: x.opis, ikona: x.ikona, kolor: x.kolor, widoczna: x.widoczna, ile: mapa[x.slug] || 0 })), ikony: ICONY });
  }
  wymagaj(k, 'kategorie');
  if (idStr === 'kolejnosc' && m === 'POST') {
    const d = await czytajJson(req, 64 * 1024);
    const ids = (Array.isArray(d.ids) ? d.ids : []).filter((x) => ID.test(x)).slice(0, 500);
    if (ids.length) await Kategoria.bulkWrite(ids.map((x, i) => ({ updateOne: { filter: { _id: new ObjectId(x) }, update: { $set: { kolejnosc: i } } } })));
    uniewaznij();
    wpisz(k, 'Zmienił kolejność kategorii');
    return json(res, 200, { ok: true });
  }
  if (!idStr && m === 'POST') {
    if ((await Kategoria.estimatedDocumentCount()) >= 200) throw new BladHttp(400, 'Masz już 200 kategorii – to chyba wystarczy 😄');
    const w = await sprawdzKategorie(await czytajJson(req), { czesciowy: false });
    const ostatnia = await Kategoria.findOne().sort({ kolejnosc: -1 }).lean();
    const nowa = await Kategoria.create({ ...w, kolejnosc: (ostatnia?.kolejnosc ?? -1) + 1 });
    uniewaznij();
    wpisz(k, 'Dodał kategorię', w.nazwa);
    return json(res, 201, { id: String(nowa._id) });
  }
  const _id = doc(idStr);
  const kat = _id && (await Kategoria.findById(_id));
  if (!kat) throw new BladHttp(404, 'Nie ma takiej kategorii.');
  if (m === 'PATCH') {
    const w = await sprawdzKategorie(await czytajJson(req), { czesciowy: true, id: _id });
    const stary = kat.slug;
    kat.set(w);
    await kat.save();
    if (w.slug && w.slug !== stary) await Projekt.updateMany({ kategoria: stary }, { $set: { kategoria: w.slug } });
    uniewaznij();
    wpisz(k, 'Edytował kategorię', kat.nazwa);
    return json(res, 200, { ok: true });
  }
  if (m === 'DELETE') {
    const ile = await Projekt.countDocuments({ kategoria: kat.slug });
    const cel = url.searchParams.get('przenies') || '';
    if (ile) {
      if (!cel || cel === kat.slug || !(await Kategoria.exists({ slug: cel }))) throw new BladHttp(409, `W tej kategorii są projekty (${ile}) – wybierz, gdzie je przenieść.`);
      await Projekt.updateMany({ kategoria: kat.slug }, { $set: { kategoria: cel } });
    }
    await Kategoria.deleteOne({ _id });
    uniewaznij();
    wpisz(k, 'Usunął kategorię', `${kat.nazwa}${ile ? ` (projekty → ${cel})` : ''}`);
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── opinie ─────────
export async function sprawdzOpinie(d, czesciowy) {
  const w = {};
  const jest = (k) => !czesciowy || Object.prototype.hasOwnProperty.call(d, k);
  if (jest('autor')) w.autor = tekst(d.autor, { min: 2, max: 40, nazwa: 'Autor' });
  if (jest('rola')) w.rola = tekst(d.rola, { max: 40, nazwa: 'Kim jest autor' }) || 'Klient';
  if (jest('tytul')) w.tytul = tekst(d.tytul, { max: 60, nazwa: 'Tytuł opinii' });
  if (jest('tresc')) w.tresc = tekst(d.tresc, { min: 5, max: 600, nazwa: 'Treść opinii', wiele: true });
  if (jest('ocena')) w.ocena = liczba(d.ocena, { min: 1, max: 5, domyslna: 5 });
  if (jest('avatar')) w.avatar = idPliku(d.avatar, 'Avatar');
  if (jest('projekt')) w.projekt = typeof d.projekt === 'string' && SLUG.test(d.projekt) ? d.projekt : '';
  if (jest('widoczna')) w.widoczna = bool(d.widoczna, true);
  return w;
}
const opiniaAdmin = (o) => ({ id: String(o._id), autor: o.autor, rola: o.rola, tytul: o.tytul, tresc: o.tresc, ocena: o.ocena, avatar: o.avatar, projekt: o.projekt, widoczna: o.widoczna, przyklad: !!o.przyklad, utworzono: o.createdAt });

async function avatarOpinii(o) {
  const wl = `opinia:${o._id}`;
  if (o.avatar) {
    const meta = await przypnij([o.avatar], wl, o.widoczna);
    if (meta.get(o.avatar)?.rodzaj !== 'obraz') throw new BladHttp(400, 'Avatar: to musi być obrazek.');
  }
  await sprzatnij(wl, o.avatar ? [o.avatar] : []);
}

async function opinieAdmin(req, res, k, cz, m) {
  wymagaj(k, 'opinie');
  const [idStr] = cz;
  if (!idStr && m === 'GET') return json(res, 200, { lista: (await Opinia.find().sort({ kolejnosc: 1, createdAt: -1 }).limit(500).lean()).map(opiniaAdmin) });
  if (idStr === 'kolejnosc' && m === 'POST') {
    const d = await czytajJson(req, 64 * 1024);
    const ids = (Array.isArray(d.ids) ? d.ids : []).filter((x) => ID.test(x)).slice(0, 500);
    if (ids.length) await Opinia.bulkWrite(ids.map((x, i) => ({ updateOne: { filter: { _id: new ObjectId(x) }, update: { $set: { kolejnosc: i } } } })));
    uniewaznij();
    return json(res, 200, { ok: true });
  }
  if (!idStr && m === 'POST') {
    const w = await sprawdzOpinie(await czytajJson(req), false);
    const o = new Opinia({ ...w, kolejnosc: -1 });
    await avatarOpinii(o);
    await o.save();
    uniewaznij();
    wpisz(k, 'Dodał opinię', w.autor);
    return json(res, 201, { opinia: opiniaAdmin(o) });
  }
  const _id = doc(idStr);
  const o = _id && (await Opinia.findById(_id));
  if (!o) throw new BladHttp(404, 'Nie ma takiej opinii.');
  if (m === 'PATCH') {
    const w = await sprawdzOpinie(await czytajJson(req), true);
    o.set(w);
    if ('avatar' in w || 'widoczna' in w) {
      await avatarOpinii(o);
      await ustawPubliczne(`opinia:${o._id}`, o.widoczna);
    }
    await o.save();
    uniewaznij();
    wpisz(k, 'Edytował opinię', o.autor);
    return json(res, 200, { opinia: opiniaAdmin(o) });
  }
  if (m === 'DELETE') {
    await Opinia.deleteOne({ _id });
    await sprzatnij(`opinia:${_id}`, []);
    uniewaznij();
    wpisz(k, 'Usunął opinię', o.autor);
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── wiadomości z formularza ─────────
const wiadomoscAdmin = (w) => ({ id: String(w._id), imie: w.imie, email: w.email, discord: w.discord, usluga: w.usluga, budzet: w.budzet, termin: w.termin, tresc: w.tresc, status: w.status, notatka: w.notatka, utworzono: w.createdAt });

async function wiadomosciAdmin(req, res, k, cz, m, url) {
  wymagaj(k, 'wiadomosci');
  const [idStr] = cz;
  if (!idStr && m === 'GET') {
    const status = url.searchParams.get('status') || '';
    const filtr = STATUSY.includes(status) ? { status } : { status: { $ne: 'archiwum' } };
    const [lista_, ile] = await Promise.all([Wiadomosc.find(filtr).sort({ createdAt: -1 }).limit(300).lean(), Wiadomosc.aggregate([{ $group: { _id: '$status', ile: { $sum: 1 } } }])]);
    return json(res, 200, { lista: lista_.map(wiadomoscAdmin), ile: Object.fromEntries(ile.map((x) => [x._id, x.ile])) });
  }
  const _id = doc(idStr);
  const w = _id && (await Wiadomosc.findById(_id));
  if (!w) throw new BladHttp(404, 'Nie ma takiej wiadomości.');
  if (m === 'PATCH') {
    const d = await czytajJson(req);
    if ('status' in d) {
      if (!STATUSY.includes(d.status)) throw new BladHttp(400, 'Zły status.');
      w.status = d.status;
    }
    if ('notatka' in d) w.notatka = tekst(d.notatka, { max: 1000, nazwa: 'Notatka', wiele: true });
    await w.save();
    if ('status' in d && d.status !== 'przeczytana') wpisz(k, `Oznaczył wiadomość: ${d.status}`, w.imie);
    return json(res, 200, { wiadomosc: wiadomoscAdmin(w) });
  }
  if (m === 'DELETE') {
    await Wiadomosc.deleteOne({ _id });
    wpisz(k, 'Usunął wiadomość', w.imie);
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── treści strony ─────────
async function tresciAdmin(req, res, k, m) {
  wymagaj(k, 'tresci');
  if (m === 'GET') return json(res, 200, { tresci: await pobierz(), makiety: MAKIETY });
  if (m === 'PUT') {
    const d = await czytajJson(req, 256 * 1024);
    const avatar = d?.oMnie?.avatar ? idPliku(d.oMnie.avatar, 'Avatar') : '';
    if (avatar) {
      const meta = await przypnij([avatar], 'tresci:avatar', true);
      if (meta.get(avatar)?.rodzaj !== 'obraz') throw new BladHttp(400, 'Avatar: to musi być obrazek.');
    }
    const zapisane = await zapisz(d);
    await sprzatnij('tresci:avatar', avatar ? [avatar] : []);
    uniewaznij();
    wpisz(k, 'Zmienił treści strony');
    return json(res, 200, { tresci: zapisane });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── konta adminów (tylko owner) ─────────
const adminDane = (a) => ({ id: String(a._id), login: a.login, nazwa: a.nazwa, uprawnienia: a.uprawnienia, aktywny: a.aktywny, ostatnio: a.ostatnio, utworzono: a.createdAt });

async function adminiAdmin(req, res, k, cz, m) {
  tylkoOwner(k);
  const [idStr] = cz;
  const upr = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => WSZYSTKIE.includes(x)))] : []);
  if (!idStr && m === 'GET') return json(res, 200, { lista: (await Admin.find().sort({ createdAt: 1 }).lean()).map(adminDane), uprawnienia: UPRAWNIENIA });
  if (!idStr && m === 'POST') {
    const d = await czytajJson(req);
    const login = String(d.login || '')
      .trim()
      .toLowerCase();
    if (!LOGIN.test(login)) throw new BladHttp(400, 'Login: 3–24 znaki, małe litery, cyfry, kropka, myślnik albo podkreślnik.');
    if (login === config.ownerLogin) throw new BladHttp(409, 'Ten login należy do ownera – wybierz inny.');
    if (await Admin.exists({ login })) throw new BladHttp(409, 'Taki login już istnieje.');
    const blad = silneHaslo(d.haslo);
    if (blad) throw new BladHttp(400, blad);
    const a = await Admin.create({ login, nazwa: tekst(d.nazwa, { max: 40, nazwa: 'Nazwa' }) || login, ...(await hashHasla(d.haslo)), uprawnienia: upr(d.uprawnienia) });
    wpisz(k, 'Dodał admina', login);
    return json(res, 201, { admin: adminDane(a) });
  }
  const _id = doc(idStr);
  const a = _id && (await Admin.findById(_id));
  if (!a) throw new BladHttp(404, 'Nie ma takiego konta.');
  if (m === 'PATCH') {
    const d = await czytajJson(req);
    let wyloguj = false;
    if ('nazwa' in d) a.nazwa = tekst(d.nazwa, { max: 40, nazwa: 'Nazwa' }) || a.login;
    if ('uprawnienia' in d) {
      a.uprawnienia = upr(d.uprawnienia);
      wyloguj = true;
    }
    if ('aktywny' in d) {
      a.aktywny = bool(d.aktywny, true);
      wyloguj = true;
    }
    if (d.haslo) {
      const blad = silneHaslo(d.haslo);
      if (blad) throw new BladHttp(400, blad);
      Object.assign(a, await hashHasla(d.haslo));
      wyloguj = true;
    }
    if (wyloguj) a.wersja += 1;
    await a.save();
    wpisz(k, d.haslo ? 'Zmienił hasło admina' : 'Edytował admina', a.login);
    return json(res, 200, { admin: adminDane(a) });
  }
  if (m === 'DELETE') {
    await Admin.deleteOne({ _id });
    wpisz(k, 'Usunął admina', a.login);
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}

// ───────── pulpit ─────────
async function pulpit(res, k) {
  const [razem, widoczne, wyroznione, z3d, sumy, top, kategorie, ileKat, wiad, ostatnie, opinie, miejsce, ostatnieProjekty] = await Promise.all([
    Projekt.countDocuments(),
    Projekt.countDocuments({ widoczny: true }),
    Projekt.countDocuments({ wyrozniony: true }),
    Projekt.countDocuments({ 'model.plik': { $exists: true, $ne: '' } }),
    Projekt.aggregate([{ $group: { _id: null, w: { $sum: '$wyswietlenia' } } }]),
    Projekt.find().select('slug tytul wyswietlenia okladka widoczny').sort({ wyswietlenia: -1 }).limit(6).lean(),
    Kategoria.find().select('slug nazwa ikona').sort({ kolejnosc: 1 }).lean(),
    Projekt.aggregate([{ $group: { _id: '$kategoria', ile: { $sum: 1 } } }]),
    ma(k, 'wiadomosci') ? Wiadomosc.aggregate([{ $group: { _id: '$status', ile: { $sum: 1 } } }]) : [],
    ma(k, 'wiadomosci') ? Wiadomosc.find({ status: { $ne: 'archiwum' } }).sort({ createdAt: -1 }).limit(5).lean() : [],
    Opinia.aggregate([{ $match: { widoczna: true } }, { $group: { _id: null, ile: { $sum: 1 }, srednia: { $avg: '$ocena' } } }]),
    zajeteMiejsce(),
    Projekt.find().select('slug tytul kategoria okladka createdAt autor widoczny').sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  const ileMapa = Object.fromEntries(ileKat.map((x) => [x._id, x.ile]));
  const ileWiad = Object.fromEntries(wiad.map((x) => [x._id, x.ile]));
  const ostrzezenia = [];
  if (config.sekretTymczasowy) ostrzezenia.push('Brak SESSION_SECRET w .env – po restarcie serwera wszyscy będą musieli zalogować się jeszcze raz.');
  if (!config.adres) ostrzezenia.push('Brak SITE_URL w .env – podglądy linków na Discordzie użyją adresu z przeglądarki.');
  if (k.rola === 'owner' && !config.webhook) ostrzezenia.push('Brak DISCORD_WEBHOOK_URL – nowe wiadomości z formularza zobaczysz tylko w panelu.');
  return json(res, 200, {
    projekty: { razem, widoczne, ukryte: razem - widoczne, wyroznione, z3d },
    wyswietlenia: sumy[0]?.w || 0,
    top: top.map((p) => ({ id: String(p._id), slug: p.slug, tytul: p.tytul, wyswietlenia: p.wyswietlenia || 0, okladka: p.okladka, widoczny: p.widoczny })),
    kategorie: kategorie.map((x) => ({ nazwa: x.nazwa, ikona: x.ikona, ile: ileMapa[x.slug] || 0 })),
    wiadomosci: ma(k, 'wiadomosci') ? { nowe: ileWiad.nowa || 0, razem: Object.values(ileWiad).reduce((a, b) => a + b, 0), ostatnie: ostatnie.map(wiadomoscAdmin) } : null,
    opinie: { ile: opinie[0]?.ile || 0, srednia: opinie[0] ? Math.round(opinie[0].srednia * 10) / 10 : null },
    miejsce,
    ostatnieProjekty: ostatnieProjekty.map((p) => ({ id: String(p._id), slug: p.slug, tytul: p.tytul, kategoria: p.kategoria, okladka: p.okladka, autor: p.autor, widoczny: p.widoczny, utworzono: p.createdAt })),
    ostrzezenia,
  });
}

// ───────── router panelu ─────────
export async function admin(req, res, cz, m, url) {
  const [sekcja, ...reszta] = cz;
  if (sekcja === 'login' && m === 'POST') {
    limit(`login:${ip(req)}`, 8, 15 * 60_000);
    const d = await czytajJson(req, 4096);
    if (!config.ownerHaslo && !bazaGotowa()) throw new BladHttp(503, config.ownerZaKrotkie ? 'OWNER_PASSWORD w .env jest za krótkie (min. 10 znaków).' : 'Panel wyłączony – ustaw OWNER_PASSWORD w pliku .env.');
    limit(`login-konto:${String(d.login || '').toLowerCase().slice(0, 30)}`, 10, 15 * 60_000);
    const konto = await zaloguj(d.login, d.haslo);
    if (!konto) throw new BladHttp(401, 'Zły login albo hasło.');
    ustawSesje(req, res, konto);
    wpisz({ login: konto.login }, 'Zalogował się', ip(req));
    return json(res, 200, { ok: true });
  }
  if (sekcja === 'wyloguj' && m === 'POST') {
    usunSesje(req, res);
    return json(res, 200, { ok: true });
  }
  const k = await kto(req);
  // „ja” bez sesji = zwykłe „nie zalogowany” (bez czerwonego 401 w konsoli przy każdym wejściu na /admin)
  if (!k && sekcja === 'ja' && m === 'GET') return json(res, 200, { zalogowany: false });
  if (!k) throw new BladHttp(401, 'Sesja wygasła – zaloguj się jeszcze raz.');
  limit(`adm:${k.login}`, 600, 60_000);
  if (sekcja === 'ja' && m === 'GET') return json(res, 200, { ...k, baza: bazaGotowa(), opisy: UPRAWNIENIA, ikony: ICONY, makiety: MAKIETY, maxModelMB: Math.round(config.maxModel / 1048576) });
  wymagajBazy();
  if (sekcja === 'pulpit' && m === 'GET') return await pulpit(res, k);
  if (sekcja === 'pliki' && m === 'POST') {
    if (!['portfolio', 'opinie', 'tresci'].some((u) => ma(k, u))) wymagaj(k, 'portfolio');
    limit(`upl:${k.login}`, 200, 10 * 60_000);
    const w = Number(url.searchParams.get('w'));
    const h = Number(url.searchParams.get('h'));
    const wh = w > 0 && h > 0 && w < 20000 && h < 20000 ? [Math.round(w), Math.round(h)] : null;
    return json(res, 201, await wgraj(req, { rodzaj: url.searchParams.get('rodzaj'), kto: k.login, wh, nazwa: url.searchParams.get('nazwa') }));
  }
  if (sekcja === 'projekty') return await projektyAdmin(req, res, k, reszta, m);
  if (sekcja === 'kategorie') return await kategorieAdmin(req, res, k, reszta, m, url);
  if (sekcja === 'opinie') return await opinieAdmin(req, res, k, reszta, m);
  if (sekcja === 'wiadomosci') return await wiadomosciAdmin(req, res, k, reszta, m, url);
  if (sekcja === 'tresci') return await tresciAdmin(req, res, k, m);
  if (sekcja === 'admini') return await adminiAdmin(req, res, k, reszta, m);
  if (sekcja === 'dziennik' && m === 'GET') {
    tylkoOwner(k);
    const lista_ = await Dziennik.find().sort({ data: -1 }).limit(300).lean();
    return json(res, 200, { lista: lista_.map((x) => ({ kto: x.kto, akcja: x.akcja, cel: x.cel, data: x.data })) });
  }
  if (sekcja === 'konto' && reszta[0] === 'haslo' && m === 'POST') {
    if (k.rola === 'owner') throw new BladHttp(400, 'Hasło ownera zmieniasz w pliku .env (OWNER_PASSWORD) – potem restart serwera.');
    const d = await czytajJson(req, 4096);
    const a = await Admin.findOne({ login: k.login });
    const { hash } = await hashHasla(String(d.stare || ''), a.sol);
    if (!crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(a.hash, 'hex'))) throw new BladHttp(400, 'Obecne hasło się nie zgadza.');
    const blad = silneHaslo(d.nowe);
    if (blad) throw new BladHttp(400, blad);
    Object.assign(a, await hashHasla(d.nowe));
    a.wersja += 1;
    await a.save();
    ustawSesje(req, res, { login: a.login, rola: 'admin', v: a.wersja });
    wpisz(k, 'Zmienił swoje hasło');
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(404, 'Nie ma takiego adresu API.');
}
