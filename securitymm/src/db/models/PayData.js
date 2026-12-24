// 🛡️ SecurityMm™︲dane do przelewów, dwa osobne zestawy na osobę: wplaty = konto middlemana, które widzi kupujący; wyplaty = prywatne dane klienta.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const pole = { type: String, default: '', maxlength: 200 };
const schema = new Schema({ guildId: id(), userId: id(), kind: { type: String, enum: ['wplaty', 'wyplaty'], required: true }, blik: pole, bank: pole, paypal: pole, krypto: pole }, { timestamps: true });
schema.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true });
module.exports = model('PayData', schema);
