// 🐼 PandaShop︲ustawienia serwera: role, kategorie, kanały, panele, przyklejone wiadomości, procenty, liczniki i rekordy
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    sticky: { type: Map, of: String, default: {} }, // kanał → id przyklejonej wiadomości (wraca na dół)
    // rekordy dzienne (LC i kasa) + ostatni wysłany raport
    records: {
      lc: { count: { type: Number, default: 0 }, day: { type: String, default: '' } },
      kasa: { amount: { type: Number, default: 0 }, day: { type: String, default: '' } },
    },
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu
    legitCount: { type: Number, default: 0, min: 0 }, // ile ✅ pod „Czy jesteśmy legit”
    shopClosed: { type: Boolean, default: false },
    ltcAddress: { type: String, default: '' }, // adres LTC do rozliczeń (ustawiany z Panelu Ownera)
    // procent dla sklepu od zarobku – ranga sprzedawcy → % (zmieniane przyciskiem „Zmień Procenty”; puste = z configu)
    commission: { type: Map, of: Number, default: {} },
    seeded: { type: Boolean, default: false }, // tryby z configu wrzucone do bazy
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
