// 💧 Anatrade™︲społeczność: zaproszenia, opinie i propozycje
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
// bonus = ręcznie dodane/odjęte zaproszenia (/zaproszenia bonus)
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
    ratings: { time: ocena, process: ocena, quality: ocena },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
review.index({ guildId: 1, number: 1 }, { unique: true });
review.index({ guildId: 1, userId: 1, createdAt: -1 });
review.index({ messageId: 1 }, { sparse: true });

// propozycja z #propozycje: głosy za i przeciw, decyzja administracji
const idea = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    title: { type: String, required: true, maxlength: 80 },
    text: { type: String, required: true, maxlength: 900 },
    yes: [String],
    no: [String],
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    answer: { type: String, default: '', maxlength: 300 },
    decidedBy: { type: String, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
idea.index({ guildId: 1, number: 1 }, { unique: true });
idea.index({ guildId: 1, userId: 1, createdAt: -1 });

module.exports = { Idea: model('Idea', idea), InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Review: model('Review', review) };
