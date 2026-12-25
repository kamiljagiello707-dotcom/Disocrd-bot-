// ⚔️ AnarchiaShop︲dane płatnicze. Dwa osobne zestawy: wplaty = dane sprzedawcy, które klient widzi na tickecie,
// wyplaty = dane realizatora do wypłaty (widzi je tylko on i administracja przy wypłacie).
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    kind: { type: String, enum: ['wplaty', 'wyplaty'], required: true },
    blik: { type: String, default: '', maxlength: 200 },
    bank: { type: String, default: '', maxlength: 300 }, // Skrill, Zen, Revolut, przelew
    paypal: { type: String, default: '', maxlength: 200 },
    psc: { type: String, default: '', maxlength: 200 },
    ltc: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true });
module.exports = model('PayData', schema);
