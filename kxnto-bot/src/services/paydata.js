// 💙 kxnto™︲DANE PŁATNOŚCI SPRZEDAWCÓW: numer BLIK, konto, PayPal, LTC, inne – zapisane w bazie,
// zmieniane w Panelu Sprzedawcy i wklejane na tickecie jednym kliknięciem („Wyślij Dane Do Płatności”).
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Numer Telefonu)', nazwa: 'BLIK', emoji: 'blik', placeholder: 'np. 123 456 789', max: 60, payments: ['blik'] },
  { id: 'przelew', label: 'Przelew (Numer Konta I Odbiorca)', nazwa: 'Przelew', emoji: 'card', placeholder: 'np. 12 3456 0000 ... - Jan K.', max: 160, payments: ['przelew'] },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/kxnto', max: 100, payments: ['paypal'] },
  { id: 'ltc', label: 'LTC (Adres Portfela)', nazwa: 'LTC', emoji: 'ltc', placeholder: 'np. ltc1q...', max: 100, payments: ['ltc'] },
  { id: 'inne', label: 'Inne (Revolut, PSC, Crypto)', nazwa: 'Inne', emoji: 'money', placeholder: 'np. Revolut: @kxnto', max: 300, payments: ['revolut', 'crypto', 'psc'] },
];
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || pole('inne');

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, new: true, runValidators: true });

const okienko = (customId, d) => ui.modal(customId, 'Dane Płatności', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false })));
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, String(ui.wartosc(i, p.id) || '').replace(/[`\n]+/g, ' ').trim()]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => POLA.filter((p) => d?.[p.id]).map((p) => ui.row(p.nazwa, ui.code(d[p.id]), e(p.emoji))).join('\n') || ui.quote('**Pusto!** Uzupełnij je __raz__ i masz spokój.', e('no'));

module.exports = { POLA, pole, dlaMetody, pobierz, zapisane, zapisz, okienko, zOkienka, wiersze };
