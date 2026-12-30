// 🐒 JungleExchange︲propozycje klientów z #propozycje: głosy 👍 / 👎 i decyzja administracji
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    text: { type: String, required: true, maxlength: 600 },
    channelId: id(),
    messageId: { type: String, default: null },
    up: [String], // kto jest za
    down: [String], // kto jest przeciw
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    answer: { type: String, default: '', maxlength: 300 },
    decidedBy: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, messageId: 1 });
schema.index({ guildId: 1, userId: 1, createdAt: -1 });
module.exports = model('Proposal', schema);
