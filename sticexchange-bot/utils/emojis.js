// ╭──────────────────────────────────────────────────────────╮
// │   Ikonki (emotki aplikacji)                               │
// ╰──────────────────────────────────────────────────────────╯
// Każdy plik z assets/emojis to ikonka o nazwie pliku (bez rozszerzenia),
// np. assets/emojis/osoba.png → icon('osoba').
//
// Przy starcie bot wgrywa brakujące ikonki jako emotki aplikacji
// (Developer Portal → Twoja aplikacja → Emojis), więc działają na każdym
// serwerze bez dodawania emotek ręcznie. Dopóki emotka nie jest wgrana,
// używany jest zamiennik Unicode z tabeli FALLBACK.

const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const logger = require('./logger').child('emojis');

const EMOJI_DIR = path.join(__dirname, '..', 'assets', 'emojis');
const EXTENSIONS = new Set(['.png', '.gif', '.webp', '.jpg', '.jpeg']);

const FALLBACK = {
  tak: '✅', nie: '❌', ticket: '🎫', osoba: '👤', osoby: '👥', kalendarz: '📅', zegar: '🕒',
  pinezka: '📌', strzalka: '➡️', strzalki: '»', pieniadze: '💵', koszyk: '🛒', legit_check: '✅',
  weryfikacja: '🛡️', regulamin: '📖', olowek: '✏️', gwiazda: '⭐', lupa: '🔍', info: 'ℹ️',
  ustawienia: '⚙️', paragon: '🧾', portfel: '👛', ostrzezenie: '⚠️', plus: '➕', kopiuj: '📋',
  iskry: '✨', korona: '👑', machanie: '👋', link: '🔗', lista: '📋', hashtag: '#️⃣', czat: '💬',
  folder: '📁', klodka_zamknieta: '🔒', klodka_otwarta: '🔓', members: '👥', medal: '🏅',
  gwarancja: '📜', odswiez: '🔄', klepsydra: '⏳', pytajnik: '❓', procent: '％', serce: '💚',
  dziekujemy: '💚', partner: '🤝', topka: '🏆', puchar: '🏆', dzwonek: '🔔', support: '🎧',
  statystyki: '📊', zakaz: '⛔', tarcza: '🛡️', ogloszenie: '📢', zwoj: '📜', koperta: '✉️',
  reklamacja: '📝', karta: '💳', zwrot: '↩️', logo: '💱',
  // metody wymiany
  blik: '📱', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', bitcoin: '₿', ethereum: '⟠', litecoin: 'Ł',
  usdt: '💲', solana: '◎', crypto: '🪙', visa: '💳', mastercard: '💳', apple_pay: '🍏', google_pay: '🅖',
  pln: '🇵🇱', eur: '💶', usd: '💵', sms: '✉️', doladowania: '📲', karta_podarunkowa: '🎁',
};

// nazwa ikonki → plik
const files = new Map();
if (fs.existsSync(EMOJI_DIR)) {
  for (const file of fs.readdirSync(EMOJI_DIR)) {
    const ext = path.extname(file).toLowerCase();
    if (EXTENSIONS.has(ext)) files.set(path.basename(file, ext).toLowerCase(), path.join(EMOJI_DIR, file));
  }
}

// nazwa ikonki → '<:sx_nazwa:id>' (po wgraniu / z config.emojis.custom)
const resolved = new Map();
for (const [name, value] of Object.entries(config.emojis?.custom ?? {})) {
  if (value) resolved.set(name, String(value));
}

const has = (name) => files.has(name) || resolved.has(name) || name in FALLBACK;

/** Emotka do tekstu i komponentów (przyciski, menu): '<:sx_osoba:123>' lub zamiennik Unicode. */
function icon(name) {
  return resolved.get(name) ?? FALLBACK[name] ?? '▫️';
}

/** Podmienia :nazwa: na ikonki (tylko znane nazwy – reszta zostaje bez zmian). */
function fillIcons(text) {
  const value = Array.isArray(text) ? text.join('\n') : String(text ?? '');
  return value.replace(/:([a-z0-9_]{2,32}):/gi, (match, name) =>
    has(name.toLowerCase()) ? icon(name.toLowerCase()) : match,
  );
}

const emojiName = (name) => `${config.emojis?.prefix ?? 'sx_'}${name}`.replace(/[^\w]/g, '_').slice(0, 32);

/** Wgrywa brakujące ikonki jako emotki aplikacji. Wywoływane raz, po zalogowaniu. */
async function setup(client) {
  if (config.emojis?.autoUpload === false) {
    logger.info('Automatyczne wgrywanie emotek wyłączone – używam config.emojis.custom i zamienników.');
    return;
  }

  let existing;
  try {
    existing = await client.application.emojis.fetch();
  } catch (error) {
    logger.warn('Nie udało się pobrać emotek aplikacji – używam zamienników Unicode:', error.message);
    return;
  }

  let created = 0;
  for (const [name, file] of files) {
    if (resolved.has(name)) continue; // nadpisana w config.emojis.custom
    const wanted = emojiName(name);
    let emoji = existing.find((e) => e.name === wanted);
    if (!emoji) {
      try {
        emoji = await client.application.emojis.create({ attachment: file, name: wanted });
        created += 1;
      } catch (error) {
        logger.warn(`Nie udało się wgrać emotki ${wanted}:`, error.message);
        continue;
      }
    }
    resolved.set(name, emoji.toString());
  }
  logger.success(`Emotki gotowe: ${resolved.size} (nowo wgrane: ${created}).`);
}

module.exports = { icon, fillIcons, has, setup, files, FALLBACK };
