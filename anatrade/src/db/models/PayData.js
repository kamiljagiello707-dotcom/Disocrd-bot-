// 🧨 Anatrade™︲dane do płatności osoby, która wydaje kaskę – bot wkleja je na tickecie sam, zaraz po przejęciu
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    blik: { type: String, default: '', maxlength: 60 },
    bank: { type: String, default: '', maxlength: 160 },
    paypal: { type: String, default: '', maxlength: 100 },
    psc: { type: String, default: '', maxlength: 160 },
    ltc: { type: String, default: '', maxlength: 100 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1 }, { unique: true });
module.exports = model('PayData', schema);
