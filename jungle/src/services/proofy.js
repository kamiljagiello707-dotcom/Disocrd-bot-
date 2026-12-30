// 🐒 JungleExchange︲DOWODY: pliki z okienek (screeny wpłat) bot wgrywa na #dowody.
// Linki do plików z Discorda po czasie wygasają, więc w bazie trzymamy link do WIADOMOŚCI na #dowody,
// a „Pokaż Screeny” pobiera ją na nowo i pokazuje świeże pliki.
const ui = require('../style/ui.js');
const logs = require('../logs.js');

// limit Discorda na jeden plik (MB) zależy od boostów serwera: 10 • poziom 2: 50 • poziom 3: 100
const limitMb = (guild) => ({ 2: 50, 3: 100 }[guild?.premiumTier] || 10);
const zaDuzy = (guild, plik) => plik.size > limitMb(guild) * 1024 * 1024;
const LINK_RE = /discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})/;
const OBRAZ = /\.(png|jpe?g|gif|webp)(\?|$)/i;
const MEDIA = /\.(png|jpe?g|gif|webp|mp4|mov|webm)$/i; // to Discord pokaże w galerii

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

// wgraj pliki na #dowody z krótką kartą (tytuł + wiersze) → [{ url: link do wiadomości, name }]
// plik większy niż limit serwera zostaje jako zwykły link (nic nie ginie po cichu)
async function zapisz(guild, tytul, linie, pliki = [], { user } = {}) {
  const wszystkie = pliki.filter((p) => p?.url).slice(0, 10);
  if (!wszystkie.length) return [];
  const lista = wszystkie.filter((p) => !zaDuzy(guild, p));
  const zaDuze = wszystkie.filter((p) => zaDuzy(guild, p));
  const files = lista.map((p, n) => ({ attachment: p.url, name: `screen-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(p.name || '')?.[1] || 'png').toLowerCase()}` }));
  const duze = zaDuze.length ? ui.row('Duże Pliki', zaDuze.map((p) => `[${ui.code(p.name || 'plik')}](${p.url})`).join(' ')) : null;
  const msg = await logs.log(guild, 'proofy', tytul, [].concat(linie, duze), { user, files });
  // brak kanału #dowody – zostają oryginalne linki (lepsze to niż nic)
  return [...lista.map((p, n) => ({ url: msg?.url || p.url, name: files[n].name })), ...zaDuze.map((p) => ({ url: p.url, name: p.name || 'plik' }))];
}

// świeże pliki dla zapisanych dowodów (wiadomość na #dowody) → [{ url, name }]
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
// gotowy widok „Screeny” (prywatny): zdjęcia w galerii, inne pliki jako linki; null = nie ma czego pokazać
async function widok(guild, proofs, tytul = 'Screeny') {
  const swieze = await pokaz(guild, proofs);
  if (!swieze.length) return null;
  const obrazy = swieze.filter((x) => OBRAZ.test(x.url) || OBRAZ.test(x.name));
  const reszta = swieze.filter((x) => !obrazy.includes(x));
  return ui.panel({
    title: tytul,
    blocks: [obrazy.length ? { gallery: obrazy.map((x) => x.url) } : null, reszta.length ? reszta.map((x) => ui.li(`[${ui.code(x.name)}](${x.url})`)).join('\n') : null].filter(Boolean),
    ephemeral: true,
    footer: 'Dowody',
  });
}

// pliki z formularza ticketa: galeria na tym tickecie + kopia na #dowody (zostaje po zamknięciu ticketa) → dowody do zapisania w bazie
async function naTicket(guild, { ticket, channel }, tytul, linie, pliki = [], { user, footer } = {}) {
  const lista = pliki.filter((p) => p?.url && !zaDuzy(guild, p)).slice(0, 10);
  if (lista.length) {
    const nazwane = lista.map((f, n) => ({ attachment: f.url, name: `screen-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
    const media = nazwane.filter((f) => MEDIA.test(f.name));
    const karta = ui.panel({ title: tytul, blocks: [media.length ? { gallery: media.map((f) => `attachment://${f.name}`) } : null, ...nazwane.filter((f) => !media.includes(f)).map((file) => ({ file }))].filter(Boolean), footer: footer || 'Dowody' });
    await channel.send({ ...karta, files: [...karta.files, ...media] }).catch((err) => console.error(`⚠️ ${tytul}:`, err.message));
  }
  return zapisz(guild, tytul, [].concat(linie, ui.row('ID Ticketa', ui.code(ticket.code), ui.e('ticket'))), pliki, { user });
}

const linki = (proofs = []) => [...new Set(proofs.map((p) => p.url))].map((u, n) => `[${ui.code(`Screen ${n + 1}`)}](${u})`).join(' ');

module.exports = { zaDuzy, zapisz, naTicket, pokaz, widok, linki };
