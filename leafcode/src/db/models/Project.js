const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    title: { type: String, required: true, maxlength: 80 },
    kind: { type: String, required: true, match: /^[a-z0-9_-]{2,20}$/ },
    desc: { type: String, default: '', maxlength: 600 },
    url: { type: String, default: '', maxlength: 300 },
    photos: { type: Number, default: 0, min: 0 },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, kind: 1, createdAt: -1 });
schema.index({ messageId: 1 });
module.exports = model('Project', schema);
