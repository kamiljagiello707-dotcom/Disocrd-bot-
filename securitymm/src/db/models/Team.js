// 🛡️ SecurityMm™︲porządek na serwerze: ostrzeżenia, lista oszustów i zgłoszenia
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const dowody = [{ _id: false, url: String, name: String }]; // kopie plików wgrane na #dowody

const warn = new Schema(
  {
    guildId: id(),
    userId: id(),
    modId: id(),
    kind: { type: String, enum: ['serwer', 'zespol'], default: 'serwer' }, // zespol = osoba z zespołu (bez automatycznych kar)
    reason: { type: String, required: true, maxlength: 300 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);
warn.index({ guildId: 1, userId: 1, active: 1 });

// wpis na #oszuści – karta z dowodami
const scammer = new Schema(
  {
    guildId: id(),
    userId: id(),
    tag: { type: String, default: '', maxlength: 100 },
    reason: { type: String, required: true, maxlength: 400 },
    amountText: { type: String, default: '', maxlength: 40 },
    proofs: dowody,
    addedBy: id(),
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
scammer.index({ guildId: 1, userId: 1 }, { unique: true });

const report = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    reporterId: id(),
    suspectId: id(false),
    suspectTag: { type: String, default: '', maxlength: 100 },
    description: { type: String, required: true, maxlength: 1000 },
    amountText: { type: String, default: '', maxlength: 40 },
    proofs: dowody,
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    decidedBy: { type: String, default: null },
  },
  { timestamps: true },
);
report.index({ guildId: 1, code: 1 }, { unique: true });

module.exports = { Warn: model('Warn', warn), Scammer: model('Scammer', scammer), ScamReport: model('ScamReport', report) };
