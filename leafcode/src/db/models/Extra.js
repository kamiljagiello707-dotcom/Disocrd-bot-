const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const promo = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    name: { type: String, required: true, maxlength: 60 },
    itemKey: { type: String, default: '' },
    itemName: { type: String, default: '', maxlength: 100 },
    pct: { type: Number, required: true, min: 1, max: 90 },
    endAt: { type: Date, required: true },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    closed: { type: Boolean, default: false },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    createdBy: id(),
  },
  { timestamps: true },
);
promo.index({ guildId: 1, code: 1 }, { unique: true });
promo.index({ guildId: 1, itemKey: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
promo.index({ guildId: 1, status: 1, closed: 1, endAt: 1 });

const waiter = new Schema({ guildId: id(), userId: id(), itemKey: { type: String, required: true } }, { timestamps: true });
waiter.index({ guildId: 1, userId: 1, itemKey: 1 }, { unique: true });
waiter.index({ guildId: 1, itemKey: 1 });
waiter.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = { Promo: model('Promo', promo), Waiter: model('Waiter', waiter) };
