// 🌿 JungleExchange ˈ liczniki w nazwach kanałów („✅ • lɛgıt·chɛck→123”, „🚫 • oszuścı→12”)
// Discord pozwala zmienić nazwę kanału tylko 2 razy na 10 minut, więc każdy licznik idzie przez kolejkę:
// najwyżej raz na X sekund (config.legit.counterEvery). Data ostatniej zmiany jest w data/counters.json – przetrwa restart.
const config = require('./config.js');
const db = require('./db.js');
const ids = require('./ids.js');
const ui = require('./style/ui.js');
const { counterName } = require('./style/symbols.js');

const wartosci = {}; // klucz → () => liczba (rejestrują moduły: legit, scammers)
const timery = {};
const register = (klucz, fn) => (wartosci[klucz] = fn);

// kanał z config.setup, który ma counter: 'klucz'
function kanalDef(klucz) {
  for (const k of config.setup.categories) for (const c of k.channels) if (c.counter === klucz) return c;
  return null;
}
const nazwa = (klucz) => {
  const c = kanalDef(klucz);
  return c ? counterName(c.emoji, c.name, wartosci[klucz] ? wartosci[klucz]() : 0) : null;
};

function odswiez(client, klucz) {
  if (timery[klucz] || !client) return;
  const stan = db.load('counters');
  const za = Math.max(0, (stan[klucz] || 0) + (config.legit.counterEvery || 300) - ui.now());
  timery[klucz] = setTimeout(async () => {
    timery[klucz] = null;
    const c = kanalDef(klucz);
    const id = c && ids.channelId(c.key);
    const ch = id && (await client.channels.fetch(id).catch(() => null));
    const n = nazwa(klucz);
    if (!ch || !n || ch.name === n) return;
    await ch.setName(n).catch((e) => console.error(`⚠️ Licznik ${klucz}:`, e.message));
    stan[klucz] = ui.now();
    db.save('counters');
  }, za * 1000);
}

// po restarcie: wszystkie liczniki na swoje miejsce
const wszystkie = (client) => Object.keys(wartosci).forEach((k) => odswiez(client, k));

module.exports = { register, odswiez, nazwa, wszystkie, kanalDef };
