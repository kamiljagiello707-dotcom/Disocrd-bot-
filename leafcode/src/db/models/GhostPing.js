const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema({ guildId: id(), channelId: id(), messageId: id() }, { timestamps: true });
schema.index({ messageId: 1 }, { unique: true });
schema.index({ guildId: 1, createdAt: 1 });

module.exports = model('GhostPing', schema);
