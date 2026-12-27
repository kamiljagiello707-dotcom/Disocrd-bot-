// 🍊 OrangeStore︲ustawienia serwera: role, kategorie, kanały, panele i rozliczenia
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    settings: { type: Map, of: Schema.Types.Mixed, default: {} }, // opcje z Panelu Ownera i Panelu Rozliczeń (services/ustawienia.js)
    ordersClosed: { type: Boolean, default: false }, // „Wstrzymaj Zamówienia” – nowych nie przyjmujemy, reszta działa
    katalogSeeded: { type: Boolean, default: false }, // oferta startowa z config.js jest już wrzucona (usunięte produkty nie wracają)
    ltcAddress: { type: String, default: '' }, // adres LTC do rozliczeń (Panel Rozliczeń; puste = .env)
    settleNext: { type: String, default: '' }, // YYYY-MM-DD najbliższego rozliczenia (puste = jeszcze nie ma sprzedawców)
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
