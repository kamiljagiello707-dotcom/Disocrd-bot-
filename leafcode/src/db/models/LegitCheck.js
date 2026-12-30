const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    sellerId: id(),
    product: { type: String, required: true, maxlength: 200 },
    amountGr: grosze(),
    method: { type: String, default: '', maxlength: 60 },
    text: { type: String, default: '', maxlength: 400 },
    confirmed: { type: Boolean, default: false },
    confirmedAt: { type: Date, default: null },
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
schema.index({ guildId: 1, ticketCode: 1 }, { unique: true, partialFilterExpression: { ticketCode: { $type: 'string' } } });
schema.index({ messageId: 1 }, { sparse: true });
module.exports = model('LegitCheck', schema);
