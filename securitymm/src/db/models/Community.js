// 🛡️ SecurityMm™︲zaproszenia: kto kogo zaprosił
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

// jedno wejście = jeden wpis (ponowne wejście nadpisuje)
const join = new Schema(
  {
    guildId: id(),
    userId: id(),
    inviterId: { type: String, default: null }, // null = nieznane / link serwera
    code: { type: String, default: '' },
    fake: { type: Boolean, default: false },
    left: { type: Boolean, default: false },
    rejoin: { type: Boolean, default: false },
  },
  { timestamps: true },
);
join.index({ guildId: 1, userId: 1 }, { unique: true });
join.index({ guildId: 1, inviterId: 1 });
// bonus = ręcznie dodane albo odjęte zaproszenia (/zaproszenia bonus)
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = { InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus) };
