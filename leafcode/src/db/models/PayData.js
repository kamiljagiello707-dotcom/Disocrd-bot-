// 🍂 LeafCode︲dane do płatności: na nie płaci klient. W tickecie widzi tylko metodę, którą wybrał.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    blik: { type: String, default: '', maxlength: 200 },
    bank: { type: String, default: '', maxlength: 300 }, // numer konta i odbiorca
    paypal: { type: String, default: '', maxlength: 200 },
    ltc: { type: String, default: '', maxlength: 400 }, // LTC i inne krypto
    inne: { type: String, default: '', maxlength: 300 }, // Revolut, MyPSC, Skrill, ZEN
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1 }, { unique: true });
module.exports = model('PayData', schema);
