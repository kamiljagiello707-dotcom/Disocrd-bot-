// 🐒 JungleExchange︲społeczność: ustawienia klienta, zaproszenia, opinie
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

// wybory klienta z panelu (na razie: ukryte rangi za wymienioną kwotę)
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
    joinedAt: { type: Date, default: null }, // ostatnie wejście i wyjście (dzienne statystyki)
    leftAt: { type: Date, default: null },
  },
  { timestamps: true },
);
join.index({ guildId: 1, userId: 1 }, { unique: true });
join.index({ guildId: 1, inviterId: 1 });
join.index({ guildId: 1, joinedAt: 1 });
join.index({ guildId: 1, leftAt: 1 });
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
    sellerId: id(), // kto robił wymianę
    text: { type: String, required: true, maxlength: 1000 },
    improve: { type: String, default: '', maxlength: 500 },
    ratings: { quality: ocena, time: ocena, process: ocena },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    rewarded: { type: Boolean, default: false }, // za tę opinię poszła zniżka
  },
  { timestamps: true },
);
review.index({ guildId: 1, number: 1 }, { unique: true });
review.index({ guildId: 1, userId: 1, createdAt: -1 });
review.index({ guildId: 1, sellerId: 1, createdAt: -1 }); // karta w Naszej Kadrze
review.index({ messageId: 1 }, { sparse: true });

module.exports = {
  ClientPref: model('ClientPref', clientPref), InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Review: model('Review', review),
};
