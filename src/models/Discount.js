const { Schema, model } = require('mongoose');

const usageSchema = new Schema(
  {
    userId: String,
    exchangeId: Schema.Types.ObjectId,
    exchangeNumber: Number,
    amount: Number, // ile prowizji zaoszczędził klient (grosze)
    status: { type: String, enum: ['reserved', 'used', 'released'], default: 'reserved' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

// type percent: obniża stawkę prowizji o value punktów procentowych
// type fixed: obniża kwotę prowizji o value groszy
const discountSchema = new Schema(
  {
    guildId: { type: String, required: true },
    code: { type: String, required: true, uppercase: true, match: /^[A-Z0-9_-]{3,20}$/ },
    type: { type: String, enum: ['percent', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    maxUses: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    uses: { type: Number, default: 0, min: 0 },
    perUser: { type: Number, default: 1, min: 0 }, // 0 = bez limitu
    expiresAt: { type: Date, default: null },
    platforms: { type: [String], default: [] }, // puste = wszystkie
    allowedUsers: { type: [String], default: [] }, // puste = każdy
    public: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    description: { type: String, maxlength: 100, default: '' },
    createdBy: { type: String, default: null },
    usage: { type: [usageSchema], default: [] },
  },
  { timestamps: true },
);

discountSchema.index({ guildId: 1, code: 1 }, { unique: true });

module.exports = model('Discount', discountSchema);
