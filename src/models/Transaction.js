const { Schema, model } = require('mongoose');

// Księga operacji finansowych. Unikalny "key" sprawia, że ta sama operacja
// (np. zakończenie wymiany #12) nie zostanie zaksięgowana dwa razy.
const transactionSchema = new Schema(
  {
    guildId: { type: String, required: true },
    key: { type: String, required: true, unique: true },
    type: { type: String, enum: ['exchange_completed', 'payout_completed', 'discount_used'], required: true },
    refId: { type: String, required: true },
    userId: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'PLN' },
    by: { type: String, default: null },
  },
  { timestamps: true },
);

transactionSchema.index({ guildId: 1, type: 1, createdAt: -1 });

module.exports = model('Transaction', transactionSchema);
