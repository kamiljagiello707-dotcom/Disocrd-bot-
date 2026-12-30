// 🐒 JungleExchange︲wpisy na #blacklista (kind: blacklist) i #oszuści (kind: oszust) – karta z dowodami
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const blacklist = new Schema(
  {
    guildId: id(),
    userId: id(),
    kind: { type: String, enum: ['blacklist', 'oszust'], default: 'blacklist' },
    tag: { type: String, default: '' },
    reason: { type: String, required: true, maxlength: 400 },
    proofs: [{ _id: false, url: String, name: String }], // kopie plików wgrane na #dowody
    addedBy: id(),
    addedByTag: { type: String, default: '' }, // „Wystawione przez: nick” w stopce
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
blacklist.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true });

module.exports = { Blacklist: model('Blacklist', blacklist) };
