// 💙 kxnto™︲ostrzeżenia (serwer i zespół), black lista i zgłoszenia oszustów
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const warn = new Schema(
  {
    guildId: id(),
    userId: id(),
    modId: id(),
    kind: { type: String, enum: ['serwer', 'zespol'], default: 'serwer' }, // serwer = /warn • zespol = ostrzeżenie sprzedawcy (3/3 = koniec współpracy)
    reason: { type: String, required: true, maxlength: 300 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);
warn.index({ guildId: 1, userId: 1, kind: 1, active: 1 });

// wpis na #blacklista (kind: blacklist) albo #oszusci (kind: oszust) – karta z dowodami
const blacklist = new Schema(
  {
    guildId: id(),
    userId: id(),
    kind: { type: String, enum: ['blacklist', 'oszust'], default: 'blacklist' },
    tag: { type: String, default: '' },
    reason: { type: String, required: true, maxlength: 400 },
    hasProof: { type: Boolean, default: false },
    proofs: [{ _id: false, url: String, name: String }], // kopie dowodów (wgrane na #proofy – linki nie wygasają)
    addedBy: id(),
    addedByTag: { type: String, default: '' },
    source: { type: String, enum: ['admin', 'zgloszenie'], default: 'admin' },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
blacklist.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true });

const scam = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true },
    reporterId: id(),
    suspectId: id(false),
    suspectTag: { type: String, default: '', maxlength: 100 },
    description: { type: String, required: true, maxlength: 1000 },
    amountText: { type: String, default: '', maxlength: 40 }, // „na ile oszukał”
    proofs: [{ _id: false, url: String, name: String }], // dowody wgrane na #proofy
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    decidedBy: { type: String, default: null },
  },
  { timestamps: true },
);
scam.index({ guildId: 1, code: 1 }, { unique: true });
scam.index({ guildId: 1, suspectId: 1, status: 1 });

module.exports = { Warn: model('Warn', warn), Blacklist: model('Blacklist', blacklist), ScamReport: model('ScamReport', scam) };
