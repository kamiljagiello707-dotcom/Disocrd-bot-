// 🐒 JungleExchange︲legit checki (+rep od klientów) – z nich liczą się dzienne statystyki, rekord i statystyki exchangerów
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(), // kto wystawił
    sellerId: id(), // komu
    from: { type: String, required: true, maxlength: 60 }, // id waluty albo to, co wpisał klient
    to: { type: String, required: true, maxlength: 60 },
    amountGr: grosze(),
    text: { type: String, default: '', maxlength: 400 }, // cała treść
    messageId: { type: String, default: null },
    ticketCode: { type: String, default: null },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, day: 1 });
schema.index({ guildId: 1, sellerId: 1, createdAt: -1 });
schema.index({ guildId: 1, userId: 1 });
schema.index({ messageId: 1 }, { sparse: true });
module.exports = model('LegitCheck', schema);
