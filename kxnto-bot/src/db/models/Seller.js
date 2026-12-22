// 💙 kxnto™︲sprzedawcy z limitem (limit w nicku „nick [Limit 40PLN]” – pilnuje go bot) + sprzedaże do rozliczeń
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const seller = new Schema(
  {
    guildId: id(),
    userId: id(),
    baseNick: { type: String, required: true, maxlength: 32 },
    originalNick: { type: String, default: null }, // nick sprzed dodania (wraca po usunięciu)
    limitGr: grosze(100),
    active: { type: Boolean, default: true },
    commission: { type: Number, default: null, min: 0, max: 100 }, // własny % opłaty (null = ogólny z Panelu Ownera)
    addedBy: id(false),
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

// sprzedaż = zrealizowane zlecenie; do rozliczenia, dopóki settled=false
const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1), // wartość zlecenia
    profitGr: grosze(), // ile zarobił sprzedawca („Ile Zarobiłeś” przy Zrealizowano)
    shopGr: grosze(), // opłata dla studia (X% zarobku) – do zapłaty
    qty: { type: Number, default: 1, min: 1 },
    method: { type: String, default: '' },
    kind: { type: String, default: '' }, // rodzaj usługi (bot / strona / grafika / inne)
    pct: { type: Number, default: 0, min: 0, max: 100 }, // procent użyty przy liczeniu opłaty
    proofs: [{ _id: false, url: String, name: String }], // screeny gotowego projektu (kopie na #proofy)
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
    shopGr: grosze(), // oddane studiu (20% zarobku, min. 5 zł)
    count: { type: Number, default: 0 },
    byId: id(),
    method: { type: String, default: 'Ręcznie' }, // Ręcznie / LTC / BLIK…
    txid: { type: String, default: null },
  },
  { timestamps: true },
);
settlement.index({ guildId: 1, sellerId: 1, createdAt: -1 });

// ręczna wpłata sprzedawcy („Zgłoś Wpłatę” na #rozliczenia) – czeka na akceptację na #rozliczenia-acc
const wplata = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    method: { type: String, required: true, maxlength: 40 },
    amountGr: grosze(1), // ile wpłacił
    debtGr: grosze(), // ile był winien w chwili zgłoszenia
    saleIds: [{ type: Schema.Types.ObjectId }], // sprzedaże, które rozlicza (zamrożone przy zgłoszeniu)
    proofs: [{ _id: false, url: String, name: String }],
    note: { type: String, default: '', maxlength: 300 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    decidedBy: { type: String, default: null },
    reason: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
wplata.index({ guildId: 1, code: 1 }, { unique: true });
wplata.index({ guildId: 1, sellerId: 1, status: 1 });

// dane do płatności sprzedawcy („Panel Sprzedawcy → Dane Płatności”) – bot wkleja je na tickecie jednym kliknięciem
const payData = new Schema(
  {
    guildId: id(),
    userId: id(),
    blik: { type: String, default: '', maxlength: 60 },
    przelew: { type: String, default: '', maxlength: 160 },
    paypal: { type: String, default: '', maxlength: 100 },
    ltc: { type: String, default: '', maxlength: 100 },
    inne: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
payData.index({ guildId: 1, userId: 1 }, { unique: true });

// urlop sprzedawcy: wniosek → akceptacja na #urlopy → rola „Urlop” od–do (bot sam ją daje i zdejmuje)
const urlop = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    userId: id(),
    from: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    to: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    days: { type: Number, required: true, min: 1 },
    reason: { type: String, default: '', maxlength: 300 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
    active: { type: Boolean, default: false }, // rola „Urlop” założona
    done: { type: Boolean, default: false }, // urlop się skończył
    decidedBy: { type: String, default: null },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
urlop.index({ guildId: 1, code: 1 }, { unique: true });
urlop.index({ guildId: 1, userId: 1, status: 1 });
urlop.index({ status: 1, done: 1 });

module.exports = { Seller: model('Seller', seller), Sale: model('Sale', sale), Settlement: model('Settlement', settlement), Wplata: model('Wplata', wplata), PayData: model('PayData', payData), Urlop: model('Urlop', urlop) };
