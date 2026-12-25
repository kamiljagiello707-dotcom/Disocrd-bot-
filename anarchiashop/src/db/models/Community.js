// ⚔️ AnarchiaShop︲społeczność: ustawienia klienta, zaproszenia, opinie, dzienne wejścia i wyjścia, partnerstwa i wypłaty realizatorów
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

// wybory klienta z panelu (na razie: ukryte rangi za wydaną kwotę)
const clientPref = new Schema({ guildId: id(), userId: id(), hideRanks: { type: Boolean, default: false } }, { timestamps: true });
clientPref.index({ guildId: 1, userId: 1 }, { unique: true });

// kto kogo zaprosił (jedno wejście = jeden wpis; ponowne wejście nadpisuje)
const join = new Schema(
  {
    guildId: id(),
    userId: id(),
    inviterId: { type: String, default: null }, // null = nieznane / vanity
    code: { type: String, default: '' },
    fake: { type: Boolean, default: false },
    left: { type: Boolean, default: false },
  },
  { timestamps: true },
);
join.index({ guildId: 1, userId: 1 }, { unique: true });
join.index({ guildId: 1, inviterId: 1 });
// bonus = ręcznie dodane/odjęte zaproszenia (/zaproszenia)
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

// opinia: karta na #opinie-klientów (3 oceny 1–5 + treść + co poprawić)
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

// wejścia i wyjścia z jednego dnia (dzienne statystyki)
const dailyStat = new Schema({ guildId: id(), day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, joins: { type: Number, default: 0 }, leaves: { type: Number, default: 0 } }, { timestamps: true });
dailyStat.index({ guildId: 1, day: 1 }, { unique: true });

// partnerstwo: reklama realizatora na #partnerstwa + karta bota pod nią
const partnership = new Schema(
  {
    guildId: id(),
    realizatorId: id(),
    partnerGuildId: id(false),
    partnerName: { type: String, default: '', maxlength: 100 },
    invite: { type: String, required: true },
    members: { type: Number, default: 0 },
    rateGr: grosze(), // stawka z chwili dodania
    partnerUserId: id(false), // z kim zrobione
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null }, // reklama
    cardId: { type: String, default: null }, // karta bota pod reklamą
    payoutId: { type: Schema.Types.ObjectId, default: null }, // w której wypłacie (null = jeszcze do wypłaty)
  },
  { timestamps: true },
);
partnership.index({ guildId: 1, realizatorId: 1, payoutId: 1 });
partnership.index({ guildId: 1, realizatorId: 1, day: 1 });
partnership.index({ guildId: 1, partnerGuildId: 1, createdAt: -1 });
partnership.index({ messageId: 1 }, { sparse: true });

// prośba realizatora o wypłatę – administracja odhacza ją na #wypłaty
const payout = new Schema(
  {
    guildId: id(),
    userId: id(),
    amountGr: grosze(1),
    count: { type: Number, default: 0 }, // ile partnerstw
    method: { type: String, default: '' },
    data: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'paid', 'rejected'], default: 'pending' },
    reason: { type: String, default: '', maxlength: 300 },
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
payout.index({ guildId: 1, userId: 1, status: 1 });

module.exports = {
  ClientPref: model('ClientPref', clientPref), InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Review: model('Review', review), DailyStat: model('DailyStat', dailyStat),
  Partnership: model('Partnership', partnership), Payout: model('Payout', payout),
};
