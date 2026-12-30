const { Schema, model } = require('mongoose');
const { id, grosze, groszeAlboNic } = require('./wspolne.js');

const DZIEN = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };

const seller = new Schema(
  {
    guildId: id(),
    userId: id(),
    active: { type: Boolean, default: true },
    free: { type: Boolean, default: false },
    since: { type: Date, default: Date.now },
    addedBy: id(false),
    limitGr: { type: Number, default: 0, min: 0 },
    skills: [String],
    categoryId: { type: String, default: null },
    suspendedAt: { type: Date, default: null },
    suspendedBy: { type: String, default: null },
    suspendReason: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(false),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1),
    profitGr: groszeAlboNic(),
    method: { type: String, default: '' },
  },
  { timestamps: true },
);
sale.index({ guildId: 1, ticketCode: 1 }, { unique: true });
sale.index({ guildId: 1, sellerId: 1, createdAt: -1 });
sale.index({ guildId: 1, clientId: 1 });

const period = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    day: DZIEN,
    amountGr: grosze(1),
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
period.index({ guildId: 1, number: 1 }, { unique: true });
period.index({ guildId: 1, day: 1 }, { unique: true });

const due = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    day: DZIEN,
    sellerId: id(),
    amountGr: grosze(1),
    turnoverGr: grosze(),
    paidAt: { type: Date, default: null },
    method: { type: String, default: '' },
    txid: { type: String, default: '' },
    byId: { type: String, default: null },
    remindedAt: { type: Date, default: null },
    reminders: { type: Number, default: 0 },
  },
  { timestamps: true },
);
due.index({ guildId: 1, number: 1, sellerId: 1 }, { unique: true });
due.index({ guildId: 1, sellerId: 1, paidAt: 1 });
due.index({ guildId: 1, paidAt: 1 });

const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    kind: { type: String, enum: ['rozliczenie', 'hosting'], default: 'rozliczenie' },
    amountGr: grosze(1),
    dueIds: [{ type: Schema.Types.ObjectId }],
    hosting: {
      type: new Schema({ itemKey: { type: String, default: '' }, name: { type: String, default: '', maxlength: 80 }, contents: { type: String, default: '', maxlength: 200 }, unitGr: grosze(), promo: { type: String, default: '', maxlength: 60 }, promoPct: { type: Number, default: 0 }, days: { type: Number, default: 0, min: 0 }, hostId: { type: String, default: '' }, hostName: { type: String, default: '', maxlength: 60 } }, { _id: false }),
      default: null,
    },
    ref: { type: String, default: '' },
    doneAt: { type: Date, default: null },
    litoshi: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'litoshi musi być liczbą całkowitą' } },
    rate: { type: Number, required: true, min: 0 },
    address: { type: String, required: true },
    status: { type: String, enum: ['waiting', 'checking', 'paid', 'expired', 'cancelled'], default: 'waiting' },
    txid: { type: String, default: undefined },
    txidAt: { type: Date, default: null },
    receivedLitoshi: { type: Number, default: 0 },
    confirmations: { type: Number, default: 0 },
    since: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    checkedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true },
);
ltcPayment.index({ guildId: 1, code: 1 }, { unique: true });
ltcPayment.index({ txid: 1 }, { unique: true, sparse: true });
ltcPayment.index({ guildId: 1, sellerId: 1, status: 1 });

module.exports = { Seller: model('Seller', seller), Sale: model('Sale', sale), Period: model('Period', period), Due: model('Due', due), LtcPayment: model('LtcPayment', ltcPayment) };
