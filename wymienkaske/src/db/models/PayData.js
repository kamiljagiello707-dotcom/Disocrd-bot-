// 🌊 Wymień Kaskę︲dane do wpłat: na nie klient wysyła kaskę. Na tickecie widzi tylko tę walutę, którą wymienia.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    blik: { type: String, default: '', maxlength: 200 },
    bank: { type: String, default: '', maxlength: 300 }, // Skrill, Zen, Revolut, przelew
    paypal: { type: String, default: '', maxlength: 200 },
    mypsc: { type: String, default: '', maxlength: 200 },
    ltc: { type: String, default: '', maxlength: 400 }, // LTC i inne crypto
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1 }, { unique: true });
module.exports = model('PayData', schema);
