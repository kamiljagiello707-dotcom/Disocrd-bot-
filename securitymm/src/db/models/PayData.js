// 🛡️ SecurityMm™︲dane do wpłat i wypłat. Middleman: bot wkleja je na tickecie po wyborze metody. Klient: jego dane do wypłaty.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const pole = { type: String, default: '', maxlength: 200 };
const schema = new Schema({ guildId: id(), userId: id(), blik: pole, bank: pole, paypal: pole, krypto: pole }, { timestamps: true });
schema.index({ guildId: 1, userId: 1 }, { unique: true });
module.exports = model('PayData', schema);
