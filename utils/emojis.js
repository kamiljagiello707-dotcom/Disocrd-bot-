// Zestaw ikon: pliki PNG/GIF z assets/emojis wgrywane jako emotki aplikacji.
// W tekstach piszemy :nazwa:, a bot podmienia to na emotkę (albo na zapasową Unicode z config).

const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

const DIR = path.join(__dirname, '..', 'assets', 'emojis');
const loaded = new Map(); // nazwa → { id, name, animated }

function localIcons() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((f) => /\.(png|gif)$/i.test(f))
    .map((f) => ({ name: path.parse(f).name.toLowerCase(), file: path.join(DIR, f), animated: /\.gif$/i.test(f) }));
}

// Pobiera emotki aplikacji, wgrywa brakujące ikony i zapamiętuje ich ID.
async function init(client) {
  const icons = localIcons();
  const existing = await client.application.emojis.fetch();
  const byName = new Map(existing.map((e) => [e.name, e]));
  let uploaded = 0;

  for (const icon of icons) {
    const emojiName = `${config.emojiPrefix}${icon.name}`.slice(0, 32);
    let emoji = byName.get(emojiName);
    if (!emoji) {
      try {
        emoji = await client.application.emojis.create({ attachment: icon.file, name: emojiName });
        uploaded++;
      } catch (err) {
        console.warn(`[emotki] Nie udało się wgrać ${icon.name}: ${err.message}`);
        continue;
      }
    }
    loaded.set(icon.name, { id: emoji.id, name: emoji.name, animated: Boolean(emoji.animated) });
  }
  console.log(`[emotki] Gotowe: ${loaded.size} (nowe: ${uploaded}).`);
}

// Ręczne ustawienie zestawu (testy, podgląd).
function setLoaded(entries) {
  loaded.clear();
  for (const [name, data] of Object.entries(entries)) loaded.set(name, data);
}

function has(name) {
  return loaded.has(name) || name in (config.emojiFallbacks || {});
}

// Emotka jako tekst: <:cb_ticket:123> albo zapasowa Unicode.
function get(name) {
  const e = loaded.get(name);
  if (e) return `<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`;
  return config.emojiFallbacks?.[name] ?? '▫️';
}

// Emotka jako obiekt dla przycisków i opcji menu.
function component(name) {
  const e = loaded.get(name);
  if (e) return { id: e.id, name: e.name, animated: e.animated };
  return { name: config.emojiFallbacks?.[name] ?? '▫️' };
}

// Podmienia :nazwa: na emotki. Pomija nieznane nazwy, więc <t:123:R> i <:x:id> zostają bez zmian.
function parse(text) {
  return String(text).replace(/(?<![<\w]):([a-z0-9_]{2,32}):/g, (m, name) => (has(name) ? get(name) : m));
}

module.exports = { init, setLoaded, get, component, parse, has, localIcons };
