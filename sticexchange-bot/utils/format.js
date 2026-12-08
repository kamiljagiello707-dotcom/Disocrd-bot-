// ╭──────────────────────────────────────────────────────────╮
// │   Styl tekstów SticExchange                               │
// ╰──────────────────────────────────────────────────────────╯
// Jeden styl dla wszystkich wiadomości:
//
//   ### <ikonka> ︲ Tytuł sekcji
//   > <ikonka> ︲ **Etykieta:** __wartość__     (pole – wartość podkreślona)
//   > <ikonka> ︲ Zwykła linia w cytacie
//
// Przyciski i opcje menu: <emotka> + „⟍ Tekst”.
// Placeholder menu: „❌ ⟍ Nie wybrano żadnej opcji” (w placeholderze działa tylko Unicode).

const { escapeMarkdown } = require('discord.js');
const { icon } = require('./emojis');

const DIVIDER = '︲';
const SLASH = '⟍';
const NONE = '—';

const clean = (value, max = 900) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

/** Wartość w `kodzie` – jedna linia, bez backticków (ID, kody transakcji). */
function code(value, max = 900) {
  const text = clean(value, max).replace(/`/g, 'ˋ');
  return `\`${text || NONE}\``;
}

/** Wartość __podkreślona__ – domyślny wygląd wartości w polach. */
function under(value, max = 900) {
  const text = clean(value, max);
  return text ? `__${escapeMarkdown(text)}__` : NONE;
}

/** > <ikonka> ︲ tekst */
const line = (name, text) => `> ${icon(name)} ${DIVIDER} ${text}`;

/**
 * > <ikonka> ︲ **Etykieta:** __wartość__
 *  raw: true  – wartość bez zmian (wzmianka, data, gotowy tekst)
 *  code: true – wartość w `kodzie` (ID)
 */
const field = (name, label, value, { raw = false, code: asCode = false } = {}) => {
  const colon = /[?!:]$/.test(label) ? '' : ':'; // „Co chcesz zamówić?” bez dodatkowego dwukropka
  const shown = raw ? value : asCode ? code(value) : under(value);
  return `> ${icon(name)} ${DIVIDER} **${label}${colon}** ${shown}`;
};

/** -# <ikonka> ︲ mała, szara linia (podpowiedź) */
const note = (name, text) => `-# ${icon(name)} ${DIVIDER} ${text}`;

/** ### <ikonka> ︲ Tytuł */
const title = (name, text, level = 3) => `${'#'.repeat(level)} ${icon(name)} ${DIVIDER} ${text}`;

/** Tekst przycisku / opcji menu: „⟍ Tekst” */
const label = (text) => `${SLASH} ${text}`.slice(0, 80);

/** Placeholder menu wyboru – domyślnie „❌ ⟍ Nie wybrano żadnej opcji”. */
const placeholder = (emoji = '❌', text = 'Nie wybrano żadnej opcji') => `${emoji} ${SLASH} ${text}`.slice(0, 150);

/** Gwiazdki oceny, np. stars(4) → ⭐⭐⭐⭐ (4/5) */
const stars = (value, max = 5) => {
  const n = Math.max(0, Math.min(max, Number(value) || 0));
  return `${'⭐'.repeat(n)} (${n}/${max})`;
};

module.exports = { DIVIDER, SLASH, code, under, line, field, note, title, label, placeholder, stars, icon };
