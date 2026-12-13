const { Schema, model } = require('mongoose');

const historySchema = new Schema({ action: String, by: String, reason: String, at: { type: Date, default: Date.now } }, { _id: false });

const blacklistSchema = new Schema(
  {
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    active: { type: Boolean, default: true },
    reason: { type: String, maxlength: 300, default: '' },
    addedBy: { type: String, default: null },
    messageId: { type: String, default: null },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);

blacklistSchema.index({ guildId: 1, userId: 1 }, { unique: true });
blacklistSchema.index({ guildId: 1, active: 1 });

module.exports = model('Blacklist', blacklistSchema);
