const { Schema, model } = require('mongoose');

// Kurs: 1 jednostka waluty, którą oddaje klient = rate jednostek waluty, którą otrzymuje
const rateSchema = new Schema(
  {
    guildId: { type: String, required: true },
    platform: { type: String, required: true },
    direction: { type: String, enum: ['sell', 'buy'], required: true },
    rate: { type: Number, required: true, min: 0.000001, max: 1000000 },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true },
);

rateSchema.index({ guildId: 1, platform: 1, direction: 1 }, { unique: true });

module.exports = model('Rate', rateSchema);
