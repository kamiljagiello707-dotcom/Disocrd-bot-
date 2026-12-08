// Pomocnicze formatowanie treści: cytaty, pola, daty, liczby pl-PL.
const { escapeMarkdown } = require('discord.js');

const SEP = '︲';

// Tekst od użytkownika: bez formatowania Markdown i bez łamania cytatu.
const esc = (text) => escapeMarkdown(String(text ?? '')).replace(/\r/g, '');

// > ikona ︲ tekst
const line = (icon, text) => `> ${icon} ${SEP} ${text}`;

// > ikona ︲ **Etykieta:** __wartość__
const field = (icon, label, value) => `> ${icon} ${SEP} **${label}:** __${value}__`;

// Pole bez podkreślenia: wzmianki, daty <t:…>, `kod`.
const fieldRaw = (icon, label, value) => `> ${icon} ${SEP} **${label}:** ${value}`;

const title = (icon, text) => `### ${icon} ${SEP} ${text}`;
const hint = (icon, text) => `-# ${icon} ${SEP} ${text}`;
const code = (text) => `\`${String(text).replace(/`/g, 'ˋ')}\``;

// Wieloliniowy tekst użytkownika jako cytat (każda linia z >).
const quoteBlock = (text) => esc(text).split('\n').map((l) => `> ${l}`).join('\n');

const ts = (date, style = 'f') => `<t:${Math.floor(new Date(date).getTime() / 1000)}:${style}>`;

// Format pl-PL z grupowaniem zawsze od tysięcy: 1 234,5 · 1 234,50 zł (Intl w pl pomija spację dla 4 cyfr).
function number(n, decimals) {
  const fixed = decimals === undefined ? String(Math.abs(n)) : Math.abs(n).toFixed(decimals);
  const [int, frac] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return (n < 0 ? '-' : '') + grouped + (frac ? ',' + frac : '');
}
const money = (n) => `${number(n, 2)}\u00a0zł`;

const truncate = (text, max) => (text.length > max ? text.slice(0, Math.max(0, max - 1)) + '…' : text);

const pad = (n, len = 4) => String(n).padStart(len, '0');

module.exports = { SEP, esc, line, field, fieldRaw, title, hint, code, quoteBlock, ts, number, money, truncate, pad };

// Odmiana: plural(5, 'produkt', 'produkty', 'produktów') → 'produktów'
function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 10 || t >= 20) ? few : many;
}
module.exports.plural = plural;
