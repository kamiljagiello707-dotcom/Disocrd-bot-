// 💙 kxnto™︲zaproszenia, partnerstwa (realizatorzy i wypłaty) i konkursy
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
// bonus = ręcznie dodane/odjęte zaproszenia (/zaproszenia dodaj)
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

// partnerstwo: reklama realizatora na #partnerstwa + karta „Nawiązano Partnerstwo”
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
    channelId: { type: String, default: null },
    messageId: { type: String, default: null }, // reklama
    cardId: { type: String, default: null }, // karta bota pod reklamą
    paid: { type: Boolean, default: false },
  },
  { timestamps: true },
);
partnership.index({ guildId: 1, realizatorId: 1, paid: 1 });
partnership.index({ guildId: 1, partnerGuildId: 1, createdAt: -1 });
partnership.index({ messageId: 1 }, { sparse: true });

// dane do wypłaty realizatora
const realizator = new Schema(
  { guildId: id(), userId: id(), method: { type: String, default: '' }, data: { type: String, default: '', maxlength: 120 } },
  { timestamps: true },
);
realizator.index({ guildId: 1, userId: 1 }, { unique: true });

// prośba o wypłatę realizatora – administracja akceptuje ją na #wypłaty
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

// konkurs (/konkurs start) – koniec liczony od daty w bazie, działa po restarcie
const konkurs = new Schema(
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
konkurs.index({ guildId: 1, code: 1 }, { unique: true });
konkurs.index({ status: 1, endAt: 1 });

module.exports = {
  InviteJoin: model('InviteJoin', join),
  InviteBonus: model('InviteBonus', bonus),
  Partnership: model('Partnership', partnership),
  Realizator: model('Realizator', realizator),
  Payout: model('Payout', payout),
  Konkurs: model('Konkurs', konkurs),
};
