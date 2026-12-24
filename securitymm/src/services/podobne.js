// 🛡️ SecurityMm™︲PODOBNE NICKI: czy ktoś udaje osobę z zespołu („Janek” → „Jаnek”, „J4nek”, „janek_mm”).
// Używa tego alert „Możliwe Podszywanie” (modules/security.js) i „Sprawdź Osobę” (modules/check.js).
const config = require('../config.js');
const ids = require('../ids.js');
const { bezOgonkow } = require('../style/symbols.js');

// litery z innych alfabetów i cyfry, które wyglądają jak zwykłe litery
const ZAMIANY = { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'l', '|': 'l' };
for (const [zwykle, udawane] of Object.entries({ a: 'аαɑ', b: 'вЬ', c: 'сϲ', d: 'ԁ', e: 'еεɛ', h: 'һнʜ', i: 'іιıɪ', j: 'ј', k: 'кκ', l: 'ӏɩ', m: 'мᴍ', n: 'пɴ', o: 'оοᴏø', p: 'рρ', r: 'г', s: 'ѕ', t: 'тτ', u: 'υц', v: 'ν', x: 'хχ', y: 'уγ', z: 'ᴢ' })) for (const z of udawane) ZAMIANY[z] = zwykle;

// „Jаnek_MM [LIMIT 1000]” → „janekmm” (l zamiast i, żeby „l”, „1” i „I” nie robiły różnicy)
const prosto = (nick) =>
  [...bezOgonkow(String(nick || '').replace(/\[[^\]]*\]/g, '')).normalize('NFKC').toLowerCase()]
    .map((z) => ZAMIANY[z] ?? z)
    .join('')
    .replace(/[^a-z0-9]/g, '')
    .replace(/i/g, 'l');

// najwyżej jedna różnica: inna, dodana albo brakująca litera
function jednaRoznica(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}
const MIN = 5; // krótsze nicki porównujemy tylko 1:1 – inaczej „Ola” pasowałaby do połowy serwera
const podobny = (a, b) => Boolean(a && b) && (a === b || (Math.min(a.length, b.length) >= MIN && (jednaRoznica(a, b) || a.startsWith(b) || a.endsWith(b))));

const nazwy = (m) => [...new Set([m.nickname, m.user?.globalName, m.user?.username].filter(Boolean).map(prosto))].filter((x) => x.length > 2);
// rangi, pod które ktoś mógłby się podszyć: cały zespół
const zespol = (guild) => {
  const role = config.team.kadra.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
  return guild.members.cache.filter((m) => !m.user.bot && (m.id === guild.ownerId || role.some((r) => m.roles.cache.has(r))));
};

// do kogo z zespołu jest podobna ta osoba (member albo sam nick) → member zespołu albo null
function doKogo(guild, kto) {
  const jego = typeof kto === 'string' ? [prosto(kto)].filter((x) => x.length > 2) : nazwy(kto);
  if (!jego.length) return null;
  return [...zespol(guild).values()].find((m) => m.id !== kto.id && nazwy(m).some((n) => jego.some((j) => podobny(j, n)))) || null;
}

module.exports = { prosto, podobny, doKogo };
