// 💙 kxnto™︲PROOFY: screeny z okienek (projekty, wpłaty, dowody na blackliście) bot wgrywa na #proofy.
// Linki do plików z Discorda po czasie wygasają, więc w bazie trzymamy link do WIADOMOŚCI na #proofy,
// a „Sprawdź Dodane Dowody” pobiera ją na nowo i pokazuje świeże pliki.
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const logs = require('../logs.js');

const MAX_MB = 24;
const LINK_RE = /discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})/;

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

// wgraj pliki na #proofy z krótką kartą (Proof: tytuł + wiersze) → [{ url: link do wiadomości, name }]
async function zapisz(guild, tytul, linie, pliki = [], { user } = {}) {
  const lista = pliki.filter((p) => p?.url && (!p.size || p.size <= MAX_MB * 1024 * 1024)).slice(0, 10);
  if (!lista.length) return [];
  const files = lista.map((p, n) => ({ attachment: p.url, name: `proof-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(p.name || '')?.[1] || 'png').toLowerCase()}` }));
  const msg = await logs.log(guild, 'proofy', tytul, linie, { user, files, footer: 'Proofy' });
  if (msg?.url) return lista.map((p, n) => ({ url: msg.url, name: files[n].name }));
  // brak kanału #proofy – zostają oryginalne linki (lepsze to niż nic)
  return lista.map((p, n) => ({ url: p.url, name: files[n].name }));
}

// świeże pliki dla zapisanych proofów (wiadomość na #proofy) → [{ url, name }]
async function pokaz(guild, proofs = []) {
  const out = [];
  const pobrane = new Map();
  for (const p of proofs) {
    const m = LINK_RE.exec(p.url || '');
    if (!m) {
      out.push(p);
      continue;
    }
    if (!pobrane.has(m[3])) {
      const ch = await guild.channels.fetch(m[2]).catch(() => null);
      pobrane.set(m[3], ch ? await ch.messages.fetch(m[3]).catch(() => null) : null);
    }
    const msg = pobrane.get(m[3]);
    if (!msg) continue;
    for (const a of plikiZ(msg)) if (!out.some((x) => x.url === a.url)) out.push({ ...a, jump: msg.url });
  }
  return out;
}

const kanal = (guildId) => ids.channelMention(guildId, 'proofs', '#proofy');
const linki = (proofs = []) => [...new Set(proofs.map((p) => p.url))].map((u, n) => `[${ui.code(`Proof ${n + 1}`)}](${u})`).join(' ');

module.exports = { zapisz, pokaz, plikiZ, kanal, linki };
