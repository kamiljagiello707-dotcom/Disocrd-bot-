const { Schema, model } = require('mongoose');

// Prowizja dla pary platforma + kierunek
const commissionSchema = new Schema(
  {
    guildId: { type: String, required: true },
    platform: { type: String, required: true },
    direction: { type: String, enum: ['sell', 'buy'], required: true },
    percent: { type: Number, required: true, min: 0, max: 100 },
    fixed: { type: Number, default: 0, min: 0 }, // stała opłata w groszach
    minAmount: { type: Number, default: 0, min: 0 },
    maxAmount: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    conditions: { type: String, maxlength: 200, default: '' },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true },
);

commissionSchema.index({ guildId: 1, platform: 1, direction: 1 }, { unique: true });

module.exports = model('Commission', commissionSchema);
