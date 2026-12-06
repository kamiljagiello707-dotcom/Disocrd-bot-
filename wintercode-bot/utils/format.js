// ╭──────────────────────────────────────────────────────────╮
// │   Styl tekstów WinterCode                                 │
// ╰──────────────────────────────────────────────────────────╯
// Jeden styl dla wszystkich wiadomości:
//
//   ### <ikonka> ︲ Tytuł sekcji
//   > - <ikonka> ︲ **Etykieta:** `wartość`     (pole – punkt listy w cytacie)
//   > <ikonka> ︲ Zwykła linia w cytacie
//
// Przyciski i opcje menu: <emotka> + „︲ Tekst”.
// Placeholdery menu: „💡 ︲ Tekst...” (w placeholderze działa tylko Unicode).

const { icon } = require('./emojis');

const DIVIDER = '︲';

/** Wartość w `kodzie` – jedna linia, bez backticków. */
function code(value, max = 900) {
  const text = String(value ?? '')
    .replace(/`/g, 'ˋ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '`—`';
  return `\`${text.length > max ? `${text.slice(0, max - 1)}…` : text}\``;
}

/** > <ikonka> ︲ tekst */
const line = (name, text) => `> ${icon(name)} ${DIVIDER} ${text}`;

/** > - <ikonka> ︲ **Etykieta:** `wartość` (raw: true = wartość bez kodu, np. wzmianka lub data) */
const field = (name, label, value, { raw = false } = {}) => {
  const colon = /[?!:]$/.test(label) ? '' : ':'; // „Co chcesz zamówić?” bez dodatkowego dwukropka
  return `> - ${icon(name)} ${DIVIDER} **${label}${colon}** ${raw ? value : code(value)}`;
};

/** -# <ikonka> ︲ mała, szara linia (podpowiedź) */
const note = (name, text) => `-# ${icon(name)} ${DIVIDER} ${text}`;

/** ### <ikonka> ︲ Tytuł */
const title = (name, text, level = 3) => `${'#'.repeat(level)} ${icon(name)} ${DIVIDER} ${text}`;

/** Tekst przycisku / opcji menu: „︲ Tekst” */
const label = (text) => `${DIVIDER} ${text}`.slice(0, 80);

/** Placeholder menu wyboru: „💡 ︲ Tekst...” */
const placeholder = (emoji, text) => `${emoji} ${DIVIDER} ${text}`.slice(0, 150);

/** Gwiazdki oceny, np. stars(4) → ⭐⭐⭐⭐ (4/5) */
const stars = (value, max = 5) => {
  const n = Math.max(0, Math.min(max, Number(value) || 0));
  return `${'⭐'.repeat(n)} (${n}/${max})`;
};

module.exports = { DIVIDER, code, line, field, note, title, label, placeholder, stars, icon };
