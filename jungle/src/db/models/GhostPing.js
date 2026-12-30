// 🐒 JungleExchange︲pingi, które zaraz znikną (services/ping.js) – po restarcie bot wie, co jeszcze posprzątać
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema({ guildId: id(), channelId: id(), messageId: id() }, { timestamps: true });
schema.index({ messageId: 1 }, { unique: true });
schema.index({ guildId: 1, createdAt: 1 });

module.exports = model('GhostPing', schema);
