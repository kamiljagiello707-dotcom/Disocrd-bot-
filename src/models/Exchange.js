const { Schema, model } = require('mongoose');

const STATUSES = ['pending', 'in_progress', 'awaiting_confirmation', 'completed', 'cancelled'];

const historySchema = new Schema(
  { status: String, action: String, by: String, note: String, at: { type: Date, default: Date.now } },
  { _id: false },
);

const exchangeSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    userId: { type: String, required: true },
    platform: { type: String, required: true },
    platformName: { type: String, required: true },
    direction: { type: String, enum: ['sell', 'buy'], required: true },
    origin: { type: String, maxlength: 100, default: '' },
    payMethod: { type: String, required: true },
    receiveMethod: { type: String, required: true },
    // kwoty w groszach
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true },
    receiveCurrency: { type: String, required: true },
    rate: { type: Number, required: true, min: 0 },
    commissionPercent: { type: Number, required: true, min: 0 },
    commissionFixed: { type: Number, default: 0, min: 0 },
    commissionAmount: { type: Number, required: true, min: 0 },
    happyHour: { type: Boolean, default: false },
    discountCode: { type: String, default: null },
    discountAmount: { type: Number, default: 0, min: 0 },
    receiveAmount: { type: Number, required: true, min: 0 },
    volume: { type: Number, required: true, min: 0 }, // wartość w walucie bazowej do statystyk
    status: { type: String, enum: STATUSES, default: 'pending' },
    assignedTo: { type: String, default: null },
    clientConfirmedAt: { type: Date, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    staffMessageId: { type: String, default: null },
    feedMessageId: { type: String, default: null },
    history: { type: [historySchema], default: [] },
    completedAt: { type: Date, default: null },
    completedBy: { type: String, default: null },
    cancelReason: { type: String, default: null },
    lcStatus: { type: String, enum: ['none', 'requested', 'done', 'skipped'], default: 'none' },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

exchangeSchema.index({ guildId: 1, number: 1 }, { unique: true });
exchangeSchema.index({ guildId: 1, userId: 1, createdAt: -1 });
exchangeSchema.index({ guildId: 1, status: 1 });
exchangeSchema.index({ guildId: 1, completedAt: 1 });
exchangeSchema.index({ channelId: 1 }, { sparse: true });

exchangeSchema.statics.STATUSES = STATUSES;
exchangeSchema.statics.OPEN = ['pending', 'in_progress', 'awaiting_confirmation'];

module.exports = model('Exchange', exchangeSchema);
