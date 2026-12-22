// 📢 Reklamuj™︲DANE PŁATNOŚCI SPRZEDAWCÓW: numer BLIK, konto, PayPal, LTC, inne – zapisane w bazie,
// zmieniane w Panelu Sprzedawcy i wklejane na tickecie jednym kliknięciem („Wyślij Dane Do Płatności”).
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Numer Telefonu)', nazwa: 'BLIK', emoji: 'blik', placeholder: 'np. 123 456 789', max: 60, payments: ['blik'] },
  { id: 'bank', label: 'Przelew (Konto I Odbiorca)', nazwa: 'Przelew', emoji: 'bank', placeholder: 'np. 12 3456 0000 ... - Jan K.', max: 160, payments: ['bank'] },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/reklamuj', max: 100, payments: ['paypal'] },
  { id: 'ltc', label: 'LTC (Adres Portfela)', nazwa: 'LTC', emoji: 'ltc', placeholder: 'np. ltc1q...', max: 100, payments: ['ltc'] },
  { id: 'other', label: 'Inne (PSC, Krypto)', nazwa: 'Inne', emoji: 'pieniadze', placeholder: 'np. USDT TRC20: T...', max: 300, payments: ['krypto', 'psc'] },
];
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || pole('other');

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, new: true, runValidators: true });

const okienko = (customId, d) => ui.modal(customId, 'Dane Do Płatności', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false })));
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, String(ui.wartosc(i, p.id) || '').replace(/[`\n]+/g, ' ').trim()]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, ui.code(d[p.id]), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, pobierz, zapisane, zapisz, okienko, zOkienka, wiersze };
