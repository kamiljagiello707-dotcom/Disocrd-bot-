// 🛡️ SecurityMm™︲middlemani: limit i nick, zarobki z prowizji i rozliczenia z serwerem
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const middleman = new Schema(
  {
    guildId: id(),
    userId: id(),
    limitGr: grosze(), // ile łącznie może naraz trzymać
    baseNick: { type: String, default: '', maxlength: 32 }, // nick bez dopisku [LIMIT …]
    active: { type: Boolean, default: true },
    dutyUntil: { type: Date, default: null }, // dyżur (null = nie ma)
    addedBy: { type: String, default: null },
  },
  { timestamps: true },
);
middleman.index({ guildId: 1, userId: 1 }, { unique: true });

// prowizja z jednej zrealizowanej transakcji: ile zostaje u middlemana, a ile jest do oddania
const earning = new Schema(
  {
    guildId: id(),
    mmId: id(),
    dealCode: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    feeGr: grosze(),
    serverGr: grosze(), // część serwera
    settled: { type: Boolean, default: false },
    settleCode: { type: String, default: null }, // w którym rozliczeniu
  },
  { timestamps: true },
);
earning.index({ guildId: 1, dealCode: 1 }, { unique: true });
earning.index({ guildId: 1, mmId: 1, settled: 1 });

const settlement = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    mmId: id(),
    amountGr: grosze(1),
    deals: { type: Number, default: 0 },
    note: { type: String, default: '', maxlength: 200 },
    proofs: [{ _id: false, url: String, name: String }],
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
settlement.index({ guildId: 1, code: 1 }, { unique: true });
settlement.index({ guildId: 1, mmId: 1, status: 1 });

module.exports = { Middleman: model('Middleman', middleman), Earning: model('Earning', earning), Settlement: model('Settlement', settlement) };
