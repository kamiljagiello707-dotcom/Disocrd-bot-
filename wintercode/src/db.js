// ❄️ WinterCode︲prosta baza w plikach JSON (folder data/) – zapis atomowy: najpierw .tmp, potem rename
const fs = require('fs');
const path = require('path');

const DIR = process.env.BOT_DATA || path.join(__dirname, '..', 'data');
fs.mkdirSync(DIR, { recursive: true });

// domyślna zawartość każdego pliku
const DOMYSLNE = {
  tickets: () => ({ counter: 0, open: {}, cooldowns: {}, ratings: [], history: [], claimCats: {} }),
  orders: () => ({ counter: 0, list: [] }),
  pricing: () => ({ overrides: {} }),
  counters: () => ({}),
  legit: () => ({ count: 0, entries: [], days: {}, record: { n: 0, day: '' } }),
  setup: () => ({ channels: {}, categories: {}, roles: {} }),
  panels: () => ({}),
  reviews: () => ({ count: 0, list: [], last: {} }),
  verify: () => ({ pending: {}, count: 0 }),
  shipping: () => ({ count: 0, list: [] }),
  paydata: () => ({ methods: {}, last: null }),
  portfolio: () => ({ counter: 0, list: [], last: null }),
  clients: () => ({ transfers: {}, moved: 0 }),
  giveaways: () => ({ counter: 0, list: [], cykle: [] }),
  ideas: () => ({ counter: 0, list: [], last: {} }),
  recruitment: () => ({ counter: 0, apps: {}, last: {} }),
  invites: () => ({ members: {}, links: {}, bonus: {} }),
  promos: () => ({ counter: 0, list: [], cykle: [] }),
  codes: () => ({ list: [], welcome: {} }),
  boosts: () => ({ users: {}, total: 0 }),
  settings: () => ({}),
  earn: () => ({ users: {}, last: 0, kod: null, teraz: 0 }),
  devpay: () => ({ counter: 0, wpisy: [], prosby: [], devs: {} }),
};

const cache = {};
function load(nazwa) {
  if (cache[nazwa]) return cache[nazwa];
  const plik = path.join(DIR, `${nazwa}.json`);
  let dane = DOMYSLNE[nazwa] ? DOMYSLNE[nazwa]() : {};
  if (fs.existsSync(plik)) {
    try {
      dane = { ...dane, ...JSON.parse(fs.readFileSync(plik, 'utf8')) };
    } catch (err) {
      // uszkodzony plik – zostawiamy kopię i startujemy od zera, żeby bot się nie wywalił
      fs.copyFileSync(plik, `${plik}.uszkodzony-${Date.now()}`);
      console.error(`⚠️ data/${nazwa}.json był uszkodzony (${err.message}) – zrobiłem kopię i zaczynam od nowa.`);
    }
  }
  cache[nazwa] = dane;
  return dane;
}
function save(nazwa) {
  const plik = path.join(DIR, `${nazwa}.json`);
  const tmp = `${plik}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache[nazwa] ?? load(nazwa), null, 2));
  fs.renameSync(tmp, plik);
}

module.exports = { DIR, load, save };
