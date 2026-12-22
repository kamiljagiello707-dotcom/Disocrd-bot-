// 💧 FastBuy™︲sprzedawcy z limitem (nick „Colaq [LIMIT 20]” – pilnuje go bot), sprzedaże do rozliczeń, wpłaty, dane płatności i urlopy
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const dowody = [{ _id: false, url: String, name: String }]; // kopie plików wgrane na #evidence

const seller = new Schema(
  {
    guildId: id(),
    userId: id(),
    baseNick: { type: String, required: true, maxlength: 32 },
    originalNick: { type: String, default: null }, // nick sprzed dodania (wraca po usunięciu)
    limitGr: grosze(100),
    active: { type: Boolean, default: true },
    commission: { type: Number, default: null, min: 0, max: 100 }, // własny % opłaty (null = ogólny z Owner Panel)
    offer: { type: String, default: '', maxlength: 100 }, // co sprzedaje (widać na #verified-sellers)
    addedBy: id(false),
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

// sprzedaż = zakończony zakup; do rozliczenia, dopóki settled=false
const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1), // wartość zakupu
    profitGr: grosze(), // ile zarobił sprzedawca
    shopGr: grosze(), // opłata dla serwera – do zapłaty
    method: { type: String, default: '' },
    pct: { type: Number, default: 0, min: 0, max: 100 }, // procent użyty przy liczeniu opłaty
    proofs: dowody,
    settled: { type: Boolean, default: false },
    settlementId: { type: String, default: null },
  },
  { timestamps: true },
);
sale.index({ guildId: 1, ticketCode: 1 }, { unique: true });
sale.index({ guildId: 1, sellerId: 1, settled: 1 });

const settlement = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    amountGr: grosze(), // obrót w rozliczeniu
    shopGr: grosze(), // ile zapłacił serwerowi
    count: { type: Number, default: 0 },
    byId: id(),
    method: { type: String, default: 'Manual' }, // Manual / LTC / BLIK…
    txid: { type: String, default: null },
  },
  { timestamps: true },
);
settlement.index({ guildId: 1, sellerId: 1, createdAt: -1 });

// ręczna wpłata sprzedawcy („Submit Payment” na #settlements) – czeka na akceptację na #settlement-requests
const settleRequest = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    method: { type: String, required: true, maxlength: 40 },
    amountGr: grosze(1), // ile wpłacił
    debtGr: grosze(), // ile był winien w chwili zgłoszenia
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

// płatność LTC sprzedawcy: kwota w LTC zamrożona po kursie z chwili kliknięcia „Pay With LTC”
const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    amountGr: grosze(1), // ile opłaty pokrywa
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

// dane do płatności sprzedawcy (Seller Panel → Payment Details) – bot wkleja je na tickecie jednym kliknięciem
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

// urlop sprzedawcy: wniosek → akceptacja na #time-off → rola „On Vacation” od–do (bot sam ją daje i zdejmuje)
const timeOff = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    userId: id(),
    from: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    to: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    days: { type: Number, required: true, min: 1 },
    reason: { type: String, default: '', maxlength: 300 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
    active: { type: Boolean, default: false }, // rola „On Vacation” założona
    done: { type: Boolean, default: false }, // urlop się skończył
    decidedBy: { type: String, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
timeOff.index({ guildId: 1, code: 1 }, { unique: true });
timeOff.index({ guildId: 1, userId: 1, status: 1 });
timeOff.index({ status: 1, done: 1 });

module.exports = {
  Seller: model('Seller', seller), Sale: model('Sale', sale), Settlement: model('Settlement', settlement), SettleRequest: model('SettleRequest', settleRequest),
  LtcPayment: model('LtcPayment', ltcPayment), PayData: model('PayData', payData), TimeOff: model('TimeOff', timeOff),
};
