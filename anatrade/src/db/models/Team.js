// 💧 Anatrade™︲zespół i porządek: ostrzeżenia, urlopy, zadania, blacklista i zgłoszenia oszustów
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const DZIEN = /^\d{4}-\d{2}-\d{2}$/;
const dowody = [{ _id: false, url: String, name: String }]; // kopie plików wgrane na #dowody

const warn = new Schema(
  {
    guildId: id(),
    userId: id(),
    modId: id(),
    kind: { type: String, enum: ['serwer', 'zespol'], default: 'serwer' }, // zespol = osoba z ekipy (bez automatycznych kar)
    reason: { type: String, required: true, maxlength: 300 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);
warn.index({ guildId: 1, userId: 1, active: 1 });

// urlop: wniosek → decyzja administracji → rola „Urlop” od–do (bot sam ją daje i zdejmuje)
const vacation = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    userId: id(),
    from: { type: String, required: true, match: DZIEN },
    to: { type: String, required: true, match: DZIEN },
    days: { type: Number, required: true, min: 1 },
    reason: { type: String, default: '', maxlength: 300 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
    active: { type: Boolean, default: false }, // rola „Urlop” założona
    done: { type: Boolean, default: false }, // urlop się skończył
    decidedBy: { type: String, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
vacation.index({ guildId: 1, code: 1 }, { unique: true });
vacation.index({ guildId: 1, userId: 1, status: 1 });
vacation.index({ guildId: 1, status: 1, done: 1 });

const task = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    title: { type: String, required: true, maxlength: 100 },
    text: { type: String, default: '', maxlength: 1000 },
    userIds: [String], // kto ma to zrobić (puste = cały zespół)
    dueAt: { type: Date, default: null },
    remindedAt: { type: Date, default: null },
    status: { type: String, enum: ['open', 'done', 'cancelled'], default: 'open' },
    createdBy: id(),
    doneBy: { type: String, default: null },
    doneAt: { type: Date, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
task.index({ guildId: 1, code: 1 }, { unique: true });
task.index({ guildId: 1, status: 1, dueAt: 1 });

// wpis na #blacklista (kind: blacklist) albo #oszuści (kind: oszust) – karta z dowodami
const blacklist = new Schema(
  {
    guildId: id(),
    userId: id(),
    kind: { type: String, enum: ['blacklist', 'oszust'], default: 'blacklist' },
    tag: { type: String, default: '' },
    reason: { type: String, required: true, maxlength: 400 },
    proofs: dowody,
    addedBy: id(),
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
blacklist.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true });

const scam = new Schema(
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
scam.index({ guildId: 1, code: 1 }, { unique: true });

module.exports = { Warn: model('Warn', warn), Vacation: model('Vacation', vacation), Task: model('Task', task), Blacklist: model('Blacklist', blacklist), ScamReport: model('ScamReport', scam) };
