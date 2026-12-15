// 🎮 TanieGierki︲ostrzeżenia, black lista i zgłoszenia oszustów
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const warn = new Schema(
  {
    guildId: id(),
    userId: id(),
    modId: id(),
    reason: { type: String, required: true, maxlength: 300 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);
warn.index({ guildId: 1, userId: 1, active: 1 });

const blacklist = new Schema(
  {
    guildId: id(),
    userId: id(),
    tag: { type: String, default: '' },
    reason: { type: String, required: true, maxlength: 400 },
    proof: { type: String, default: '', maxlength: 400 },
    addedBy: id(),
    source: { type: String, enum: ['admin', 'oszust'], default: 'admin' },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
blacklist.index({ guildId: 1, userId: 1 }, { unique: true });

const scam = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true },
    reporterId: id(),
    suspectId: id(false),
    suspectTag: { type: String, default: '', maxlength: 100 },
    description: { type: String, required: true, maxlength: 1000 },
    amountGr: grosze(),
    proof: { type: String, default: '', maxlength: 400 },
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    decidedBy: { type: String, default: null },
  },
  { timestamps: true },
);
scam.index({ guildId: 1, code: 1 }, { unique: true });
scam.index({ guildId: 1, suspectId: 1, status: 1 });

module.exports = { Warn: model('Warn', warn), Blacklist: model('Blacklist', blacklist), ScamReport: model('ScamReport', scam) };
