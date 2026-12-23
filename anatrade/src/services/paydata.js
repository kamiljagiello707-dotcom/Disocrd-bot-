// 💧 Anatrade™︲DANE PŁATNICZE: numer BLIK, konto, PayPal, PSC, LTC – każda osoba z zespołu ma swoje, zapisane w bazie.
// Bot wkleja je na tickecie sam po „Przejmij Ticketa” (albo z Ustawień Ticketa), klient widzi tylko metodę, którą wybrał.
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'BLIK (Numer Telefonu)', nazwa: 'BLIK', emoji: 'blik', placeholder: 'np. 123 456 789', max: 60, payments: ['blik'] },
  { id: 'bank', label: 'Przelew / Revolut (Konto I Odbiorca)', nazwa: 'Przelew', emoji: 'bank', placeholder: 'np. 12 3456 0000 ... - Jan K.', max: 160, payments: ['bank', 'revolut'] },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/anatrade', max: 100, payments: ['paypal'] },
  { id: 'psc', label: 'PSC / MyPSC (Co Ma Zrobić Klient)', nazwa: 'PSC', emoji: 'psc', placeholder: 'np. Wyślij kod PSC na tickecie', max: 160, payments: ['psc', 'mypsc'] },
  { id: 'ltc', label: 'LTC / Krypto (Adres Portfela)', nazwa: 'LTC', emoji: 'ltc', placeholder: 'np. ltc1q...', max: 160, payments: ['ltc', 'krypto'] },
];
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || null;

const pobierz = (guildId, userId) => PayData.findOne({ guildId, userId }).lean();
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);
const zapisz = (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId }, { $set: dane }, { upsert: true, new: true, runValidators: true });

const okienko = (customId, d) => ui.modal(customId, 'Dane Płatnicze', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false })));
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, String(ui.wartosc(i, p.id) || '').replace(/[`\s]+/g, ' ').trim()]));
const puste = () => Object.fromEntries(POLA.map((p) => [p.id, '']));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, ui.code(d[p.id]), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, pobierz, zapisane, zapisz, okienko, zOkienka, puste, wiersze };
