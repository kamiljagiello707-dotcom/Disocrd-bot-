// 🍂 LeafCode︲DANE DO PŁATNOŚCI: BLIK, PayPal, LTC i reszta – każdy developer ma swoje, zapisane w bazie.
// Bot sam wkleja je w tickecie po przejęciu, a klient widzi tylko metodę, którą wybrał.
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (numer, tytuł, odbiorca)', nazwa: 'BLIK', emoji: 'blik', placeholder: '123 456 789\nTytuł: usługa programistyczna\nOdbiorca: Jan', max: 200, payments: ['blik'], linie: true },
  { id: 'bank', label: 'Przelew (numer konta, odbiorca)', nazwa: 'Przelew', emoji: 'bank', placeholder: '00 0000 0000 0000 0000 0000 0000\nOdbiorca: Jan', max: 300, payments: ['bank'], linie: true },
  { id: 'paypal', label: 'PayPal (link lub e-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/nazwa', max: 200, payments: ['paypal'], linie: true },
  { id: 'ltc', label: 'LTC i inne krypto (adresy)', nazwa: 'Krypto', emoji: 'ltc', placeholder: 'LTC: ltc1q...\nBTC: bc1q... (każdy w nowej linii)', max: 400, payments: ['ltc', 'krypto'], linie: true },
  { id: 'inne', label: 'Revolut, MyPSC, Skrill, ZEN', nazwa: 'Inne metody', emoji: 'karta', placeholder: 'np. Revolut: @nazwa (każda metoda w nowej linii)', max: 300, payments: ['revolut', 'mypsc', 'skrill', 'zen'], linie: true },
];
const LINIE = 6; // tyle linii może mieć jedno pole
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (id) => POLA.find((p) => p.payments.includes(id)) || null;

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, returnDocument: 'after', runValidators: true }).lean();
const usun = (guildId, userId) => PayData.deleteOne({ guildId, userId });
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);

const okienko = (customId, d, tytul = 'Twoje dane do płatności') => ui.modal(customId, tytul, POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false, style: p.linie ? 'paragraph' : undefined })));
const linijki = (s) => String(s || '').replace(/`/g, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, LINIE);
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, linijki(ui.wartosc(i, p.id)).join(p.linie ? '\n' : ' ')]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, linijki(d[p.id]).map(ui.code).join(' '), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, pobierz, zapisz, usun, zapisane, okienko, zOkienka, wiersze };
