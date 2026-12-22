// 🧨 Anatrade™︲DOWODY: screeny wpłat z okienek bot wgrywa na #dowody (linki Discorda po czasie wygasają, a pliki na kanale zostają).
const ui = require('../style/ui.js');
const logs = require('../logs.js');

// limit Discorda na jeden plik (MB) zależy od boostów serwera: 10 • poziom 2: 50 • poziom 3: 100
const limitMb = (guild) => ({ 2: 50, 3: 100 }[guild?.premiumTier] || 10);
const zaDuzy = (guild, plik) => plik.size > limitMb(guild) * 1024 * 1024;

// wgraj pliki na #dowody z krótką kartą (tytuł + wiersze); plik większy niż limit serwera zostaje jako link (nic nie ginie po cichu)
async function zapisz(guild, tytul, linie, pliki = [], { user } = {}) {
  const wszystkie = pliki.filter((p) => p?.url).slice(0, 10);
  if (!wszystkie.length) return;
  const lista = wszystkie.filter((p) => !zaDuzy(guild, p));
  const zaDuze = wszystkie.filter((p) => zaDuzy(guild, p));
  const files = lista.map((p, n) => ({ attachment: p.url, name: `screen-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(p.name || '')?.[1] || 'png').toLowerCase()}` }));
  const duze = zaDuze.length ? ui.row('Duże Pliki', zaDuze.map((p) => `[${ui.code(p.name || 'plik')}](${p.url})`).join(' ')) : null;
  await logs.log(guild, 'proofy', tytul, [].concat(linie, duze), { user, files });
}

module.exports = { zapisz, limitMb, zaDuzy };
