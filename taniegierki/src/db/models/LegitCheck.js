// 🎮 TanieGierki︲legit checki (ręczne +rep i Auto LC) – z nich liczą się dzienne LC, rekordy i statystyki sprzedawców
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(), // klient
    sellerId: id(false),
    qty: { type: Number, default: 1, min: 1 },
    product: { type: String, required: true, maxlength: 200 },
    amountGr: grosze(),
    method: { type: String, default: '', maxlength: 60 },
    messageId: { type: String, default: null },
    auto: { type: Boolean, default: false },
    ticketCode: { type: String, default: null },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, day: 1 });
schema.index({ guildId: 1, sellerId: 1 });
schema.index({ messageId: 1 }, { sparse: true });
module.exports = model('LegitCheck', schema);
