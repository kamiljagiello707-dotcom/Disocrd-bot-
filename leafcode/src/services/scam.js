// 🍂 LeafCode︲OSZUSTWA W TREŚCI: podróbki Discorda, Steama i PayPala („dlscord-nitro.com”), strony zbierające IP, link schowany pod innym adresem
// i groźne pliki. Bez Discorda i bazy, więc łatwo to sprawdzić. Zwraca powód do logów albo null.
const config = require('../config.js');
const { linki } = require('./filtr.js');

const G = config.guard;
// marka → jej prawdziwe strony
const MARKI = {
  discord: ['discord.com', 'discord.gg', 'discord.gift', 'discord.gifts', 'discord.new', 'discord.dev', 'discord.media', 'discord.co', 'discord.me', 'discord.io', 'discord.li', 'discord.js.org'],
  discordapp: ['discordapp.com', 'discordapp.net', 'discordapp.io'],
  steamcommunity: ['steamcommunity.com'],
  steampowered: ['steampowered.com', 'steamstatic.com'],
  paysafecard: ['paysafecard.com'],
  epicgames: ['epicgames.com', 'epicgames.dev'],
  paypal: ['paypal.com', 'paypal.me', 'paypalobjects.com'],
  roblox: ['roblox.com', 'robloxlabs.com'],
};
const PRAWDZIWE = Object.values(MARKI).flat();
const PRZYNETA = /nitro|gift|free|promo|airdrop|claim|login|log-in|verif|weryf|bonus|reward|event|boost|trade|support|skins?/;
const KONCOWKI2 = /\.(?:com|net|org|gov|edu|co|info|biz)\.[a-z]{2}$/; // „strona.com.pl” → nazwa to „strona”
const naLiscie = (host, lista) => lista.some((d) => host === d || host.endsWith(`.${d}`));
const nazwaStrony = (host) => host.split('.').at(KONCOWKI2.test(host) ? -3 : -2) || '';
// „dlsc0rd” → „discord”: cyfry i znaki podobne do liter
const prosto = (s) => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/cl/g, 'd').replace(/0/g, 'o').replace(/[1l|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/-/g, '');
// ile liter trzeba zmienić (wystarczy wiedzieć, czy nie więcej niż max)
function roznica(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let w = Array.from({ length: b.length + 1 }, (_, n) => n);
  for (let i = 1; i <= a.length; i += 1) {
    const n = [i];
    for (let j = 1; j <= b.length; j += 1) n[j] = Math.min(w[j] + 1, n[j - 1] + 1, w[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    w = n;
  }
  return w[b.length];
}
function podrobka(host) {
  if (naLiscie(host, PRAWDZIWE)) return false;
  const nazwa = nazwaStrony(host);
  const czysta = prosto(nazwa);
  const caly = prosto(host);
  return Object.keys(MARKI).some((m) => {
    const marka = prosto(m);
    if (czysta === marka) return nazwa !== m || ['discord', 'discordapp', 'steamcommunity', 'steampowered'].includes(m); // „disc0rd.com” albo „discord.ru”
    if (nazwa.length > 5 && roznica(czysta, marka, marka.length > 9 ? 2 : 1) <= (marka.length > 9 ? 2 : 1)) return !['discard', 'records'].includes(nazwa);
    return caly.includes(marka) && PRZYNETA.test(host.replace(m, '')); // „discord-nitro.xyz”, „steamcommunity.com.login.ru”
  });
}
const hostname = (l) => l.replace(/^https?:\/\//i, '').split(/[/?#:]/)[0].toLowerCase().replace(/^www\./, '');
// [discord.com/gift](https://zla.strona) – widać jeden adres, a prowadzi gdzie indziej
const PRZEBRANY = /\[([^\]\n]{3,120})\]\(\s*<?(https?:\/\/[^\s)>]+)/gi;
const ADRES = /(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})/i;
const przebrany = (tresc) =>
  [...tresc.matchAll(PRZEBRANY)].some(([, napis, cel]) => {
    const widac = ADRES.exec(napis)?.[1]?.toLowerCase().replace(/^www\./, '');
    const host = hostname(cel);
    return widac && host !== widac && !host.endsWith(`.${widac}`) && !widac.endsWith(`.${host}`);
  });
const DARMOWE = /(?<!\p{L})(?:free|darmow\p{L}*|za darmo|gratis\p{L}*)(?!\p{L})[^\n]{0,40}(?<!\p{L})(?:nitro|robux|v-?bucks\p{L}*|v-?dolc\p{L}*|skin\p{L}*|steam)(?!\p{L})|(?<!\p{L})(?:nitro|robux|v-?bucks\p{L}*|v-?dolc\p{L}*|steam)(?!\p{L})[^\n]{0,40}(?<!\p{L})(?:free|za darmo|gratis)(?!\p{L})/iu;

// zespół: tylko pewne rzeczy (podróbki i strony zbierające IP), bo sama pisze o Nitro i wrzuca linki
function oszustwo(tresc, { ekipa = false, allow = [] } = {}) {
  const t = String(tresc || '').normalize('NFKC');
  const adresy = linki(t, { allow }).map(hostname);
  if (adresy.some((h) => naLiscie(h, G.badSites))) return 'Strona zbierająca IP';
  if (adresy.some(podrobka)) return 'Fałszywa strona';
  if (przebrany(t)) return 'Ukryty link';
  return !ekipa && DARMOWE.test(t) && adresy.some((h) => !naLiscie(h, PRAWDZIWE)) ? 'Fałszywa oferta Nitro' : null;
}
const groznyPlik = (nazwy) => nazwy.find((n) => G.files.includes(String(n || '').toLowerCase().split('.').at(-1)));

module.exports = { oszustwo, groznyPlik, podrobka };
