// 💧 FastBuy™︲DOWODY: pliki z okienek (zgłoszenia, werdykty, sprzedaże, wpłaty) bot wgrywa na #evidence.
// Linki do plików z Discorda po czasie wygasają, więc w bazie trzymamy link do WIADOMOŚCI na #evidence,
// a „View Evidence” pobiera ją na nowo i pokazuje świeże pliki.
const ui = require('../style/ui.js');
const logs = require('../logs.js');

const MAX_MB = 24;
const LINK_RE = /discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})/;
const OBRAZ = /\.(png|jpe?g|gif|webp)(\?|$)/i;

// świeże pliki z wiadomości: załączniki + zdjęcia i pliki z ramek (Components V2 potrafi trzymać je tylko tam) → [{ url, name }]
function plikiZ(msg) {
  const out = new Map();
  const dodaj = (url, nazwa) => {
    const name = nazwa || decodeURIComponent(String(url).split('?')[0].split('/').pop());
    if (url && !out.has(name)) out.set(name, { url, name });
  };
  for (const a of msg?.attachments?.values() || []) dodaj(a.url, a.name);
  const przejdz = (c) => {
    const x = c?.toJSON ? c.toJSON() : c;
    for (const it of x?.items || []) if (/^https?:/.test(it.media?.url || '')) dodaj(it.media.url);
    if (/^https?:/.test(x?.file?.url || '')) dodaj(x.file.url);
    for (const y of x?.components || []) przejdz(y);
  };
  for (const c of msg?.components || []) przejdz(c);
  return [...out.values()];
}

// wgraj pliki na #evidence z krótką kartą (tytuł + wiersze) → [{ url: link do wiadomości, name }]
async function zapisz(guild, tytul, linie, pliki = [], { user } = {}) {
  const lista = pliki.filter((p) => p?.url && (!p.size || p.size <= MAX_MB * 1024 * 1024)).slice(0, 10);
  if (!lista.length) return [];
  const files = lista.map((p, n) => ({ attachment: p.url, name: `evidence-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(p.name || '')?.[1] || 'png').toLowerCase()}` }));
  const msg = await logs.log(guild, 'proofy', tytul, linie, { user, files });
  // brak kanału #evidence – zostają oryginalne linki (lepsze to niż nic)
  return lista.map((p, n) => ({ url: msg?.url || p.url, name: files[n].name }));
}

// świeże pliki dla zapisanych dowodów (wiadomość na #evidence) → [{ url, name }]
async function pokaz(guild, proofs = []) {
  const out = [];
  const pobrane = new Map();
  for (const p of proofs) {
    const m = LINK_RE.exec(p.url || '');
    if (!m) {
      out.push({ url: p.url, name: p.name });
      continue;
    }
    if (!pobrane.has(m[3])) {
      const ch = await guild.channels.fetch(m[2]).catch(() => null);
      pobrane.set(m[3], ch ? await ch.messages.fetch(m[3]).catch(() => null) : null);
    }
    for (const a of plikiZ(pobrane.get(m[3]))) if (!out.some((x) => x.url === a.url)) out.push(a);
  }
  return out;
}
// gotowy widok „Evidence” (prywatny): zdjęcia w galerii, inne pliki jako linki; null = nie ma czego pokazać
async function widok(guild, proofs, tytul = 'Evidence') {
  const swieze = await pokaz(guild, proofs);
  if (!swieze.length) return null;
  const obrazy = swieze.filter((x) => OBRAZ.test(x.url) || OBRAZ.test(x.name));
  const reszta = swieze.filter((x) => !obrazy.includes(x));
  return ui.panel({
    title: tytul,
    blocks: [obrazy.length ? { gallery: obrazy.map((x) => x.url) } : null, reszta.length ? reszta.map((x) => ui.li(`[${ui.code(x.name)}](${x.url})`)).join('\n') : null].filter(Boolean),
    ephemeral: true,
    footer: 'Evidence',
  });
}

const linki = (proofs = []) => [...new Set(proofs.map((p) => p.url))].map((u, n) => `[${ui.code(`Evidence ${n + 1}`)}](${u})`).join(' ');

module.exports = { zapisz, pokaz, widok, plikiZ, linki };
