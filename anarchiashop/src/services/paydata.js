// ⚔️ AnarchiaShop︲DANE PŁATNICZE: BLIK, PayPal, PSC, LTC i reszta – każda osoba ma swoje, zapisane w bazie. Dwa osobne zestawy:
// wplaty = dane sprzedawcy (bot wkleja je na tickecie, klient widzi tylko metodę, którą wybrał), wyplaty = dane realizatora (widzi je tylko administracja).
// Osobne, bo ktoś może być i sprzedawcą, i realizatorem – prywatne konto do wypłaty nie może trafić do klienta.
const ui = require('../style/ui.js');
const { PayData } = require('../db/models');

const { e } = ui;
// kolejność = kolejność w okienku (max 5 pól); payments = które metody z config.payments pasują do pola
const POLA = [
  { id: 'blik', label: 'Blik (Numer, Tytuł, Odbiorca)', nazwa: 'Blik', emoji: 'blik', placeholder: '123 456 789\nTytuł za usługę\nOdbiorca Jan', max: 200, payments: ['blik'], linie: true },
  { id: 'paypal', label: 'PayPal (Link Albo E-mail)', nazwa: 'PayPal', emoji: 'paypal', placeholder: 'np. paypal.me/nazwa', max: 200, payments: ['paypal'], linie: true },
  { id: 'psc', label: 'PSC / MyPSC (Co Ma Zrobić Klient)', nazwa: 'PSC', emoji: 'psc', placeholder: 'np. Wyślij kod PSC na tickecie', max: 200, payments: ['psc', 'mypsc'] },
  { id: 'ltc', label: 'LTC / Crypto (Adres Portfela)', nazwa: 'LTC', emoji: 'ltc', placeholder: 'np. ltc1q...', max: 200, payments: ['ltc', 'krypto'] },
  { id: 'bank', label: 'Skrill / Zen / Revolut / Przelew', nazwa: 'Inne', emoji: 'karta', placeholder: 'np. Revolut @nazwa (każda metoda w nowej linii)', max: 300, payments: ['skrill', 'zen', 'revolut', 'bank'], linie: true },
];
const LINIE = 6; // tyle linii może mieć jedno pole
const pole = (id) => POLA.find((p) => p.id === id);
const dlaMetody = (metodaId) => POLA.find((p) => p.payments.includes(metodaId)) || null;

const zestaw = (kind) => ({
  kind,
  pobierz: (guildId, userId) => PayData.findOne({ guildId, userId, kind }).lean(),
  zapisz: (guildId, userId, dane) => PayData.findOneAndUpdate({ guildId, userId, kind }, { $set: dane }, { upsert: true, new: true, runValidators: true }).lean(),
  usun: (guildId, userId) => PayData.deleteOne({ guildId, userId, kind }),
});
const zapisane = (d) => (d ? POLA.filter((p) => d[p.id]) : []);

const okienko = (customId, d) => ui.modal(customId, 'Dane Płatnicze', POLA.map((p) => ({ id: p.id, label: p.label, placeholder: p.placeholder, value: d?.[p.id] || '', max: p.max, required: false, style: p.linie ? 'paragraph' : undefined })));
const linijki = (s) => String(s || '').replace(/`/g, '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, LINIE);
const zOkienka = (i) => Object.fromEntries(POLA.map((p) => [p.id, linijki(ui.wartosc(i, p.id)).join(p.linie ? '\n' : ' ')]));
// tylko uzupełnione metody (puste nic nie mówią)
const wiersze = (d) => zapisane(d).map((p) => ui.row(p.nazwa, linijki(d[p.id]).map(ui.code).join(' '), e(p.emoji))).join('\n');

module.exports = { POLA, pole, dlaMetody, wplaty: zestaw('wplaty'), wyplaty: zestaw('wyplaty'), zapisane, okienko, zOkienka, wiersze };
