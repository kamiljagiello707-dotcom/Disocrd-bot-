// 🛡️ SecurityMm™︲DANE PŁATNICZE: numer BLIK, konto, PayPal, portfel krypto – każda osoba ma swoje, zapisane w bazie. Dwa osobne zestawy:
// wplaty = dane middlemana (bot wkleja je na tickecie, gdy kupujący wybierze metodę), wyplaty = dane klienta (widzi je tylko on i prowadzący middleman).
// Osobne, bo middleman też bywa klientem – jego prywatne konto do wypłaty nie może trafić na cudzy ticket.
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Numer Telefonu)', nazwa: 'BLIK', emoji: 'blik', placeholder: 'np. 123 456 789', max: 60, payments: ['blik'] },
  { id: 'bank', label: 'Przelew (Numer Konta I Odbiorca)', nazwa: 'Przelew', emoji: 'bank', placeholder: 'np. 12 3456 0000 ... - Jan K.', max: 160, payments: ['bank'] },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/nazwa', max: 100, payments: ['paypal'] },
  { id: 'krypto', label: 'Krypto (Waluta I Adres Portfela)', nazwa: 'Krypto', emoji: 'krypto', placeholder: 'np. LTC: ltc1q...', max: 160, payments: ['krypto'] },
];
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || null;

const zestaw = (kind) => ({
  pobierz: (guildId, userId) => PayData.findOne({ guildId, userId, kind }).lean(),
  zapisz: (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId, kind }, { $set: dane }, { upsert: true, new: true, runValidators: true }),
  usun: (guildId, userId) => PayData.deleteOne({ guildId, userId, kind }),
});
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);

const okienko = (customId, d, tytul = 'Dane Płatnicze') => ui.modal(customId, tytul, POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false })));
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, String(ui.wartosc(i, p.id) || '').replace(/[`\s]+/g, ' ').trim()]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, ui.code(d[p.id]), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, wplaty: zestaw('wplaty'), wyplaty: zestaw('wyplaty'), zapisane, okienko, zOkienka, wiersze };
