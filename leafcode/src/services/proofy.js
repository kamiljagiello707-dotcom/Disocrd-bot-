const ui = require('../style/ui.js');
const logs = require('../logs.js');

const limitMb = (guild) => ({ 2: 50, 3: 100 }[guild?.premiumTier] || 10);
const zaDuzy = (guild, plik) => plik.size > limitMb(guild) * 1024 * 1024;
const LINK_RE = /discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})/;
const OBRAZ = /\.(png|jpe?g|gif|webp)(\?|$)/i;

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

async function zapisz(guild, tytul, linie, pliki = [], { user } = {}) {
  const wszystkie = pliki.filter((p) => p?.url).slice(0, 10);
  if (!wszystkie.length) return [];
  const lista = wszystkie.filter((p) => !zaDuzy(guild, p));
  const zaDuze = wszystkie.filter((p) => zaDuzy(guild, p));
  const files = lista.map((p, n) => ({ attachment: p.url, name: `zalacznik-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(p.name || '')?.[1] || 'png').toLowerCase()}` }));
  const duze = zaDuze.length ? ui.row('Duże pliki', zaDuze.map((p) => `[${ui.code(p.name || 'plik')}](${p.url})`).join(' ')) : null;
  const msg = await logs.log(guild, 'proofy', tytul, [].concat(linie, duze), { user, files });
  return [...lista.map((p, n) => ({ url: msg?.url || p.url, name: files[n].name })), ...zaDuze.map((p) => ({ url: p.url, name: p.name || 'plik' }))];
}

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
async function widok(guild, proofs, tytul = 'Załączniki') {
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

const linki = (proofs = []) => [...new Set(proofs.map((p) => p.url))].map((u, n) => `[${ui.code(`Załącznik ${n + 1}`)}](${u})`).join(' ');

module.exports = { zaDuzy, zapisz, pokaz, widok, linki };
