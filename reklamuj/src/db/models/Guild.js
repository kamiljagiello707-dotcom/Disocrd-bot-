// 📢 Reklamuj™︲ustawienia serwera: role, kategorie, kanały, panele, rozliczenia i rekordy
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    adCategories: [String], // dodatkowe kategorie na kanały klientów (pierwsza mieści 50 kanałów)
    cennikSeeded: { type: Boolean, default: false }, // ceny z config.js wpisane do bazy (robi się to raz)
    records: { lc: { count: { type: Number, default: 0 }, day: { type: String, default: '' } } }, // rekord LC w jeden dzień
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu
    remindedWeek: { type: String, default: '' }, // YYYY-MM-DD ostatniego przypomnienia o rozliczeniu
    ordersClosed: { type: Boolean, default: false }, // „Wstrzymaj Zamówienia” – nowych nie przyjmujemy, reszta działa
    ltcAddress: { type: String, default: '' }, // adres LTC do rozliczeń (Panel Admina → Ustawienia)
    sharePct: { type: Number, default: null, min: 0, max: 100 }, // ile % sprzedaży zostaje u sprzedawcy (null = z configu)
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
