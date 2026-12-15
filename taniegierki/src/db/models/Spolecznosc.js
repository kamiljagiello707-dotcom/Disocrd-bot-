// 🎮 TanieGierki︲zaproszenia, middleman, rekrutacja, partnerstwa, realizatorzy i wypłaty
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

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
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

const mm = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true },
    channelId: id(false),
    userA: id(),
    userB: id(),
    mmId: { type: String, default: null },
    what: { type: String, required: true, maxlength: 300 },
    valueGr: grosze(),
    feeGr: grosze(),
    step: { type: Number, default: 0, min: 0, max: 4 },
    status: { type: String, enum: ['open', 'done', 'cancelled'], default: 'open' },
  },
  { timestamps: true },
);
mm.index({ guildId: 1, code: 1 }, { unique: true });

const application = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true },
    userId: id(),
    position: { type: String, required: true },
    answers: [{ _id: false, label: String, value: String }],
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    votesYes: [String],
    votesNo: [String],
    channelId: { type: String, default: null },
    decidedBy: { type: String, default: null },
    reason: { type: String, default: '' },
  },
  { timestamps: true },
);
application.index({ guildId: 1, code: 1 }, { unique: true });
application.index({ guildId: 1, userId: 1, createdAt: -1 });

const partnership = new Schema(
  {
    guildId: id(),
    realizatorId: id(),
    partnerGuildId: id(false),
    partnerName: { type: String, default: '', maxlength: 100 },
    invite: { type: String, required: true },
    members: { type: Number, default: 0 },
    rateGr: grosze(),
    partnerUserId: id(false),
    messageId: { type: String, default: null },
    paid: { type: Boolean, default: false },
  },
  { timestamps: true },
);
partnership.index({ guildId: 1, realizatorId: 1, paid: 1 });
partnership.index({ guildId: 1, partnerGuildId: 1, createdAt: -1 });

const realizator = new Schema(
  { guildId: id(), userId: id(), method: { type: String, default: '' }, data: { type: String, default: '', maxlength: 120 } },
  { timestamps: true },
);
realizator.index({ guildId: 1, userId: 1 }, { unique: true });

const payout = new Schema(
  {
    guildId: id(),
    userId: id(),
    amountGr: grosze(1),
    method: { type: String, default: '' },
    data: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'paid', 'rejected'], default: 'pending' },
    decidedBy: { type: String, default: null },
    messageId: { type: String, default: null },
    partnerships: [{ type: Schema.Types.ObjectId }],
  },
  { timestamps: true },
);
payout.index({ guildId: 1, userId: 1, status: 1 });

module.exports = {
  InviteJoin: model('InviteJoin', join),
  InviteBonus: model('InviteBonus', bonus),
  MmDeal: model('MmDeal', mm),
  Application: model('Application', application),
  Partnership: model('Partnership', partnership),
  Realizator: model('Realizator', realizator),
  Payout: model('Payout', payout),
};
