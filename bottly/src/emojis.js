// Emotki aplikacji: bot sam wgrywa PNG z folderu emotki/ (tylko brakujące).
// e('kasa') → <:bt_kasa:ID> albo zapas `💵` w ramce, gdy emotki jeszcze nie ma.
const fs = require('fs');
const path = require('path');
const config = require('./config');

const DIR = path.join(__dirname, '..', 'emotki');
const PREFIX = config.marka.prefiksEmotek;

// Zapas (Unicode) – używany tylko, gdy custom emotki nie ma
const ZAPAS = {
  arrow: '»', logo: '🤖', ticket: '🎫', koszyk: '🛒', portfel: '👛', bot: '🤖', kod: '💻', ok: '✅', err: '❌',
  info: 'ℹ️', gwiazda: '⭐', user: '👤', id: '🆔', tag: '🏷️', zegar: '🕒', dzwonek: '🔔', korona: '👑', wykres: '📊',
  karta: '💳', ustawienia: '⚙️', plik: '📄', tarcza: '🛡️', lupa: '🔍', czat: '💬', kalendarz: '📅', kasa: '💵',
  paczka: '📦', klucz: '🔑', zamknij: '🔒', reka: '✋', dodaj: '➕', usun: '➖', edytuj: '✏️', rakieta: '🚀',
  rep: '👍', medal: '🏅', ogien: '🔥', prezent: '🎁', kalkulator: '🧮', staty: '📈', lista: '📋', historia: '🕘',
  topka: '🏆', serce: '❤️', witaj: '🎉', ludzie: '👥', link: '🔗', terminal: '💻', blik: '📱', przelew: '🏦',
  paypal: '💲', psc: '🧾', krypto: '🪙', procent: '💯', odswiez: '🔄', megafon: '📣', poczta: '✉️', uwaga: '⚠️',
  gotowe: '✅', pin: '📌', klepsydra: '⏳', iskry: '✨', wplata: '💸', regulamin: '📜', wyjscie: '🚪',
};

const cache = new Map(); // klucz → { id, name }

function pliki() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR).filter((f) => /\.png$/i.test(f)).map((f) => f.replace(/\.png$/i, ''));
}

/** Wgrywa brakujące emotki aplikacji i ładuje mapę. Nigdy nie wywala bota. */
async function sync(client) {
  try {
    const manager = client.application?.emojis;
    if (!manager) return;
    const istniejace = await manager.fetch();
    const poNazwie = new Map(istniejace.map((em) => [em.name, em]));
    let dodane = 0;
    for (const klucz of pliki()) {
      const nazwa = `${PREFIX}_${klucz}`.slice(0, 32);
      let em = poNazwie.get(nazwa);
      if (!em) {
        try {
          em = await manager.create({ attachment: path.join(DIR, `${klucz}.png`), name: nazwa });
          dodane++;
        } catch (err) {
          console.warn(`[emotki] nie wgrałem ${nazwa}: ${err.message}`);
          continue;
        }
      }
      cache.set(klucz, { id: em.id, name: em.name });
    }
    console.log(`[emotki] gotowe: ${cache.size} (nowe: ${dodane})`);
  } catch (err) {
    console.warn(`[emotki] sync nie wyszedł, lecę na zapasie: ${err.message}`);
  }
}

/** Emotka do tekstu. */
function e(klucz) {
  const em = cache.get(klucz);
  if (em) return `<:${em.name}:${em.id}>`;
  const z = ZAPAS[klucz] || '▫️';
  return klucz === 'arrow' ? z : `\`${z}\``;
}

/** Emotka jako obiekt (przyciski, opcje menu). */
function eo(klucz) {
  const em = cache.get(klucz);
  if (em) return { id: em.id, name: em.name };
  const z = ZAPAS[klucz];
  if (!z || klucz === 'arrow') return { name: '▶️' };
  return { name: z };
}

/** Tylko do testów/podglądu. */
function _ustaw(mapa) {
  cache.clear();
  for (const [k, v] of Object.entries(mapa)) cache.set(k, v);
}

module.exports = { sync, e, eo, ZAPAS, pliki, _ustaw };
