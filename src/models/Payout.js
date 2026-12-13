const { Schema, model } = require('mongoose');

const historySchema = new Schema({ status: String, by: String, note: String, at: { type: Date, default: Date.now } }, { _id: false });

const payoutSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    userId: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 }, // grosze
    currency: { type: String, default: 'PLN' },
    method: { type: String, maxlength: 60, default: '' },
    reason: { type: String, maxlength: 200, required: true },
    source: { type: String, enum: ['manual', 'event', 'task'], default: 'manual' },
    sourceRef: { type: String, default: null }, // np. id eventu – chroni przed podwójną wypłatą
    status: { type: String, enum: ['pending', 'approved', 'completed', 'rejected'], default: 'pending' },
    history: { type: [historySchema], default: [] },
    createdBy: { type: String, required: true },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);

payoutSchema.index({ guildId: 1, number: 1 }, { unique: true });
payoutSchema.index({ guildId: 1, status: 1 });
payoutSchema.index({ guildId: 1, sourceRef: 1, userId: 1 }, { unique: true, partialFilterExpression: { sourceRef: { $type: 'string' } } });

module.exports = model('Payout', payoutSchema);
