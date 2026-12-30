const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    userId: id(),
    name: { type: String, required: true, maxlength: 60 },
    serverId: { type: String, default: '', maxlength: 60 },
    uuid: { type: String, default: '', maxlength: 60 },
    status: { type: String, enum: ['active', 'suspended', 'deleted'], default: 'active' },
    expiresAt: { type: Date, required: true },
    suspendedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    reminded: { type: Number, default: 0 },
    periods: [{ _id: false, ref: String, days: Number, at: { type: Date, default: Date.now } }],
    card: { type: new Schema({ channelId: String, messageId: String }, { _id: false }), default: null },
    task: { type: new Schema({ kind: String, channelId: String, messageId: String }, { _id: false }), default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true });
schema.index({ guildId: 1, userId: 1, status: 1 });
schema.index({ guildId: 1, status: 1, expiresAt: 1 });
module.exports = model('Hosting', schema);
