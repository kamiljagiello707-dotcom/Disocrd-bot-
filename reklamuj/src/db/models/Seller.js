// 📢 Reklamuj™︲sprzedawcy z limitem (nick „Colaq [LIMIT 20]” – pilnuje go bot), sprzedaże do rozliczeń, wpłaty i dane do płatności
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const dowody = [{ _id: false, url: String, name: String }]; // kopie plików wgrane na #dowody

const seller = new Schema(
  {
    guildId: id(),
    userId: id(),
    baseNick: { type: String, required: true, maxlength: 32 },
    originalNick: { type: String, default: null }, // nick sprzed dodania (wraca po usunięciu)
    limitGr: grosze(100),
    active: { type: Boolean, default: true },
    share: { type: Number, default: null, min: 0, max: 100 }, // ile % sprzedaży zostaje u tej osoby (null = ogólne z Ustawień)
    addedBy: id(false),
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

// sprzedaż = opublikowana reklama; do rozliczenia, dopóki settled=false
const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1), // ile zapłacił klient
    shopGr: grosze(), // część dla serwera – do oddania
    method: { type: String, default: '' },
    share: { type: Number, default: 0, min: 0, max: 100 }, // procent użyty przy liczeniu
    proofs: dowody,
    settled: { type: Boolean, default: false },
    settlementId: { type: String, default: null },
  },
  { timestamps: true },
);
sale.index({ guildId: 1, ticketCode: 1 }, { unique: true });
sale.index({ guildId: 1, sellerId: 1, settled: 1 });
sale.index({ guildId: 1, clientId: 1 });

const settlement = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    amountGr: grosze(), // obrót w rozliczeniu
    shopGr: grosze(), // ile oddał serwerowi
    count: { type: Number, default: 0 },
    byId: id(),
    method: { type: String, default: 'Ręcznie' }, // Ręcznie / LTC / BLIK…
    txid: { type: String, default: null },
  },
  { timestamps: true },
);
settlement.index({ guildId: 1, sellerId: 1, createdAt: -1 });

// ręczna wpłata sprzedawcy („Zgłoś Wpłatę” na #rozliczenia) – czeka na akceptację na #wpłaty-sprzedawców
const settleRequest = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    method: { type: String, required: true, maxlength: 40 },
    amountGr: grosze(1), // ile wpłacił
    debtGr: grosze(), // ile miał do oddania w chwili zgłoszenia
    saleIds: [{ type: Schema.Types.ObjectId }], // sprzedaże, które rozlicza (zamrożone przy zgłoszeniu)
    proofs: dowody,
    note: { type: String, default: '', maxlength: 300 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    decidedBy: { type: String, default: null },
    reason: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
settleRequest.index({ guildId: 1, code: 1 }, { unique: true });
settleRequest.index({ guildId: 1, sellerId: 1, status: 1 });

// płatność LTC sprzedawcy: kwota w LTC zamrożona po kursie z chwili kliknięcia
const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    amountGr: grosze(1), // ile pokrywa
    saleIds: [{ type: Schema.Types.ObjectId }],
    litoshi: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'litoshi musi być liczbą całkowitą' } },
    rate: { type: Number, required: true, min: 0 }, // 1 LTC = X (config.currency)
    address: { type: String, required: true },
    status: { type: String, enum: ['waiting', 'checking', 'paid', 'expired', 'cancelled'], default: 'waiting' },
    txid: { type: String, default: undefined },
    receivedLitoshi: { type: Number, default: 0 },
    confirmations: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    checkedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true },
);
ltcPayment.index({ guildId: 1, code: 1 }, { unique: true });
ltcPayment.index({ txid: 1 }, { unique: true, sparse: true }); // ten sam TXID nie przejdzie dwa razy
ltcPayment.index({ guildId: 1, sellerId: 1, status: 1 });

// dane do płatności sprzedawcy (Panel Sprzedawcy → Dane Do Płatności) – bot wkleja je na tickecie jednym kliknięciem
const payData = new Schema(
  {
    guildId: id(),
    userId: id(),
    blik: { type: String, default: '', maxlength: 60 },
    bank: { type: String, default: '', maxlength: 160 },
    paypal: { type: String, default: '', maxlength: 100 },
    ltc: { type: String, default: '', maxlength: 100 },
    other: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
payData.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = {
  Seller: model('Seller', seller), Sale: model('Sale', sale), Settlement: model('Settlement', settlement), SettleRequest: model('SettleRequest', settleRequest),
  LtcPayment: model('LtcPayment', ltcPayment), PayData: model('PayData', payData),
};
