// 🐒 JungleExchange︲DANE DO WPŁAT: BLIK, PayPal, LTC i reszta – każdy exchanger ma swoje, zapisane w bazie.
// Bot sam wkleja je na tickecie po przejęciu, a klient widzi tylko walutę, którą wymienia.
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); waluty = które waluty z config.waluty pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Numer, Tytuł, Odbiorca)', nazwa: 'BLIK', emoji: 'blik', placeholder: '123 456 789\nTytuł za usługę\nOdbiorca Jan', max: 200, waluty: ['blik'], linie: true },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PAYPAL', emoji: 'paypal', placeholder: 'np. paypal.me/nazwa', max: 200, waluty: ['paypal'], linie: true },
  { id: 'mypsc', label: 'MyPSC (E-mail Albo ID)', nazwa: 'MYPSC', emoji: 'mypsc', placeholder: 'np. nazwa@poczta.pl', max: 200, waluty: ['mypsc'] },
  { id: 'ltc', label: 'LTC I Inne Crypto (Adresy)', nazwa: 'CRYPTO', emoji: 'krypto', placeholder: 'LTC: ltc1q...\nBTC: bc1q... (każdy w nowej linii)', max: 400, waluty: ['ltc', 'krypto'], linie: true },
  { id: 'bank', label: 'Revolut / Skrill / ZEN / Przelew', nazwa: 'Inne', emoji: 'karta', placeholder: 'np. Revolut @nazwa (każda metoda w nowej linii)', max: 300, waluty: ['revolut', 'skrill', 'zen', 'przelew'], linie: true },
];
const LINIE = 6; // tyle linii może mieć jedno pole
const pole = (id) => POLA.find((p) => p.id === id);
const dlaWaluty = (id) => POLA.find((p) => p.waluty.includes(id)) || null;

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, returnDocument: 'after', runValidators: true }).lean();
const usun = (guildId, userId) => PayData.deleteOne({ guildId, userId });
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);

const okienko = (customId, d) => ui.modal(customId, 'Twoje Dane Do Wpłat', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false, style: p.linie ? 'paragraph' : undefined })));
const linijki = (s) => String(s || '').replace(/`/g, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, LINIE);
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, linijki(ui.wartosc(i, p.id)).join(p.linie ? '\n' : ' ')]));
// tylko uzupełnione waluty (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, linijki(d[p.id]).map(ui.code).join(' '), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaWaluty, pobierz, zapisz, usun, zapisane, okienko, zOkienka, wiersze };
