// 💧 FastBuy™︲DANE PŁATNOŚCI SPRZEDAWCÓW: numer BLIK, konto, PayPal, LTC, inne – zapisane w bazie,
// zmieniane w Seller Panel i wklejane na tickecie jednym kliknięciem („Send Payment Details”).
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Phone Number)', nazwa: 'BLIK', emoji: 'blik', placeholder: 'e.g. 123 456 789', max: 60, payments: ['blik'] },
  { id: 'bank', label: 'Bank Transfer (Account And Recipient)', nazwa: 'Bank Transfer', emoji: 'bank', placeholder: 'e.g. 12 3456 0000 ... - J. Smith', max: 160, payments: ['bank'] },
  { id: 'paypal', label: 'PayPal (Link Or E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'e.g. paypal.me/fastbuy', max: 100, payments: ['paypal'] },
  { id: 'ltc', label: 'LTC (Wallet Address)', nazwa: 'LTC', emoji: 'ltc', placeholder: 'e.g. ltc1q...', max: 100, payments: ['ltc'] },
  { id: 'other', label: 'Other (Revolut, PSC, Crypto)', nazwa: 'Other', emoji: 'money', placeholder: 'e.g. Revolut: @fastbuy', max: 300, payments: ['revolut', 'crypto', 'psc'] },
];
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || pole('other');

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, new: true, runValidators: true });

const okienko = (customId, d) => ui.modal(customId, 'Payment Details', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false })));
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, String(ui.wartosc(i, p.id) || '').replace(/[`\n]+/g, ' ').trim()]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, ui.code(d[p.id]), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, pobierz, zapisane, zapisz, okienko, zOkienka, wiersze };
