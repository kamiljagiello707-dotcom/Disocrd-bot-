// 📢 Reklamuj™︲społeczność: zaproszenia, opinie i klucze przenoszenia danych klienta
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

// klucz przenoszenia: stare konto go tworzy, nowe konto go wpisuje i dostaje całą historię (jeden klucz = jedno użycie)
const transfer = new Schema(
  {
    guildId: id(),
    userId: id(),
    key: { type: String, required: true, match: /^[A-Z0-9]{12}$/ },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
transfer.index({ guildId: 1, userId: 1 }, { unique: true });
transfer.index({ key: 1 }, { unique: true });

module.exports = { InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Review: model('Review', review), Transfer: model('Transfer', transfer) };
