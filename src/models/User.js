const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    exchangesCount: { type: Number, default: 0, min: 0 },
    volume: { type: Number, default: 0, min: 0 }, // łączna wartość wymian w groszach (waluta bazowa)
    reviewsCount: { type: Number, default: 0, min: 0 },
    legitChecksCount: { type: Number, default: 0, min: 0 },
    rank: { type: String, default: '' },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 0, min: 0 },
    messages: { type: Number, default: 0, min: 0 },
    lastXpAt: { type: Date, default: null },
    huntPoints: { type: Number, default: 0 },
    rulesAcceptedAt: { type: Date, default: null },
    lastReviewAt: { type: Date, default: null },
    // dane do obsługi wymian (zaszyfrowane AES-256-GCM) – widoczne tylko dla obsługi
    data: {
      encrypted: { type: String, default: null },
      method: { type: String, default: '' },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

userSchema.index({ guildId: 1, userId: 1 }, { unique: true });
userSchema.index({ guildId: 1, volume: -1 });
userSchema.index({ guildId: 1, xp: -1 });
userSchema.index({ guildId: 1, huntPoints: -1 });

module.exports = model('User', userSchema);
