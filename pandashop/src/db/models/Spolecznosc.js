// 🐼 PandaShop︲zaproszenia, nagrody (drop / zapro / konkursy), losowania dropa i konkursy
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
// bonus = ręcznie dodane/odjęte zaproszenia • spent = zaproszenia wymienione na nagrody (#nagrody-za-zapro)
const bonus = new Schema(
  { guildId: id(), userId: id(), bonus: { type: Number, default: 0 }, spent: { type: Number, default: 0, min: 0 } },
  { timestamps: true },
);
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

// nagroda do odebrania na tickecie „Odbierz Nagrodę” (kasa z dropa, za zapro, z konkursu)
const nagroda = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    userId: id(),
    source: { type: String, enum: ['drop', 'zapro', 'konkurs', 'admin'], required: true },
    label: { type: String, required: true, maxlength: 120 },
    kasa: { type: Number, default: 0, min: 0 }, // ile kasy na dowolny tryb
    status: { type: String, enum: ['czeka', 'w_tickecie', 'wydana', 'wygasla'], default: 'czeka' },
    expiresAt: { type: Date, default: null },
    ticketCode: { type: String, default: null },
    tryb: { type: String, default: '' },
    nick: { type: String, default: '' },
    givenBy: { type: String, default: null },
    givenAt: { type: Date, default: null },
  },
  { timestamps: true },
);
nagroda.index({ guildId: 1, code: 1 }, { unique: true });
nagroda.index({ guildId: 1, userId: 1, status: 1 });
nagroda.index({ status: 1, expiresAt: 1 });

// jedno losowanie z #drop (cooldown, statystyki, #drop-staty)
const drop = new Schema(
  {
    guildId: id(),
    userId: id(),
    rewardId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ['nic', 'rabat', 'kasa'], required: true },
    ref: { type: String, default: '' }, // kod rabatowy albo kod nagrody
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true },
);
drop.index({ guildId: 1, userId: 1, createdAt: -1 });
drop.index({ guildId: 1, day: 1 });

// konkurs (/konkurs start) – koniec liczony od daty w bazie, działa po restarcie
const konkurs = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    prize: { type: String, required: true, maxlength: 120 },
    kasa: { type: Number, default: 0, min: 0 }, // > 0 = zwycięzcy dostają nagrodę do odebrania na tickecie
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
  Nagroda: model('Nagroda', nagroda),
  DropRoll: model('DropRoll', drop),
  Konkurs: model('Konkurs', konkurs),
};
