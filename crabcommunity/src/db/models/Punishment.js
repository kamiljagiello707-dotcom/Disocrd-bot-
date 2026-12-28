// 🦀 CrabCommunity︲kary od ekipy: ostrzeżenia, wyciszenia, wyrzucenia i bany (historia osoby w /kary)
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    kind: { type: String, required: true, enum: ['warn', 'timeout', 'kick', 'ban'] },
    reason: { type: String, required: true, maxlength: 300 },
    ms: { type: Number, default: 0, min: 0 }, // jak długo (wyciszenie i ban na czas)
    until: { type: Date, default: null }, // ban na czas – po terminie bot sam go zdejmuje
    byId: id(),
    removedBy: { type: String, default: null }, // cofnięta kara się nie liczy
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, userId: 1, createdAt: -1 });
schema.index({ guildId: 1, kind: 1, until: 1 });
module.exports = model('Punishment', schema);
