// 💧 FastBuy™︲społeczność: zaproszenia, konkursy, opinie i ostrzeżenia
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

// kto kogo zaprosił (jedno wejście = jeden wpis; ponowne wejście nadpisuje)
const join = new Schema(
  {
    guildId: id(),
    userId: id(),
    inviterId: { type: String, default: null }, // null = nieznane / vanity
    code: { type: String, default: '' },
    fake: { type: Boolean, default: false },
    left: { type: Boolean, default: false },
    rejoin: { type: Boolean, default: false },
  },
  { timestamps: true },
);
join.index({ guildId: 1, userId: 1 }, { unique: true });
join.index({ guildId: 1, inviterId: 1 });
// bonus = ręcznie dodane/odjęte zaproszenia (/invites bonus)
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

// konkurs (/giveaway start) – koniec liczony od daty w bazie, działa po restarcie
const giveaway = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    prize: { type: String, required: true, maxlength: 120 },
    winners: { type: Number, default: 1, min: 1, max: 50 },
    endAt: { type: Date, required: true },
    channelId: id(),
    messageId: { type: String, default: null },
    entrants: [String],
    winnerIds: [String],
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    createdBy: id(),
  },
  { timestamps: true },
);
giveaway.index({ guildId: 1, code: 1 }, { unique: true });
giveaway.index({ status: 1, endAt: 1 });

// opinia: karta na #reviews (3 oceny 1–5 + treść + co poprawić)
const ocena = { type: Number, min: 1, max: 5, required: true };
const review = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    text: { type: String, required: true, maxlength: 1000 },
    improve: { type: String, default: '', maxlength: 500 },
    ratings: { quality: ocena, time: ocena, process: ocena },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
review.index({ guildId: 1, number: 1 }, { unique: true });
review.index({ guildId: 1, userId: 1, createdAt: -1 });
review.index({ messageId: 1 }, { sparse: true });

const warn = new Schema(
  {
    guildId: id(),
    userId: id(),
    modId: id(),
    kind: { type: String, enum: ['server', 'team'], default: 'server' }, // server = /warn • team = ostrzeżenie kogoś z zespołu (3/3 = koniec współpracy)
    reason: { type: String, required: true, maxlength: 300 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    removedBy: { type: String, default: null },
  },
  { timestamps: true },
);
warn.index({ guildId: 1, userId: 1, kind: 1, active: 1 });

module.exports = { InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Giveaway: model('Giveaway', giveaway), Review: model('Review', review), Warn: model('Warn', warn) };
