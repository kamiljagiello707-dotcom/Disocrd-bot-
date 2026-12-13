const { Schema, model } = require('mongoose');

// Jeden legit check na jedną wymianę (unikalny exchangeId)
const legitCheckSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    exchangeId: { type: Schema.Types.ObjectId, ref: 'Exchange', required: true, unique: true },
    exchangeNumber: { type: Number, required: true },
    userId: { type: String, required: true },
    comment: { type: String, maxlength: 500, default: '' },
    status: { type: String, enum: ['verified', 'removed'], default: 'verified' },
    messageId: { type: String, default: null },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);

legitCheckSchema.index({ guildId: 1, number: 1 }, { unique: true });
legitCheckSchema.index({ guildId: 1, createdAt: 1 });

module.exports = model('LegitCheck', legitCheckSchema);
