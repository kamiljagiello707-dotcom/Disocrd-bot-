// 🎮 TanieGierki︲opinie klientów, promocje (rabaty na czas) i płatności LTC sprzedawców (z TXID sprawdzanym w blockchainie)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

// opinia: karta na kanale opinii (3 oceny 1–5 + treść + co poprawić)
const review = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(),
    text: { type: String, required: true, maxlength: 1000 },
    improve: { type: String, default: '', maxlength: 500 },
    ratings: {
      czas: { type: Number, min: 1, max: 5, required: true },
      przebieg: { type: Number, min: 1, max: 5, required: true },
      jakosc: { type: Number, min: 1, max: 5, required: true },
    },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
review.index({ guildId: 1, number: 1 }, { unique: true });
review.index({ guildId: 1, userId: 1, createdAt: -1 });
review.index({ messageId: 1 }, { sparse: true });

// promocja: rabat % na cały sklep, kategorię albo jedną gierkę – start i koniec o czasie (liczone od dat w bazie)
const promo = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    percent: { type: Number, required: true, min: 1, max: 99 },
    scope: { type: String, enum: ['all', 'cat', 'game'], required: true },
    target: { type: String, default: '' }, // id kategorii albo klucz gierki
    targetName: { type: String, default: '', maxlength: 120 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    status: { type: String, enum: ['scheduled', 'active', 'ended'], default: 'scheduled' },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    createdBy: id(),
    endedBy: { type: String, default: null },
  },
  { timestamps: true },
);
promo.index({ guildId: 1, code: 1 }, { unique: true });
promo.index({ guildId: 1, status: 1, endAt: 1 });

// płatność LTC sprzedawcy: kwota w LTC zamrożona po kursie z chwili kliknięcia „Zapłać LTC”
const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    amountGr: grosze(1), // ile prowizji (PLN) pokrywa
    saleIds: [{ type: Schema.Types.ObjectId }],
    litoshi: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'litoshi musi być liczbą całkowitą' } },
    ratePln: { type: Number, required: true, min: 0 }, // 1 LTC = X PLN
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

// kod zniżkowy: wpisywany w formularzu zamówienia („Kod Zniżkowy (opcjonalnie)”) – jedna osoba = jedno użycie
const discountCode = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9_-]{2,20}$/ },
    percent: { type: Number, required: true, min: 1, max: 99 },
    maxUses: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    uses: { type: Number, default: 0, min: 0 },
    usedBy: [String],
    expiresAt: { type: Date, default: null }, // null = bez końca
    active: { type: Boolean, default: true },
    createdBy: id(),
  },
  { timestamps: true },
);
discountCode.index({ guildId: 1, code: 1 }, { unique: true });

// dzień na serwerze (Dzienne Statystyki): ile osób weszło i wyszło – liczone na żywo, działa po restarcie
const dailyStat = new Schema(
  {
    guildId: id(),
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    joins: { type: Number, default: 0, min: 0 },
    leaves: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
dailyStat.index({ guildId: 1, day: 1 }, { unique: true });

module.exports = {
  Review: model('Review', review),
  Promo: model('Promo', promo),
  LtcPayment: model('LtcPayment', ltcPayment),
  DiscountCode: model('DiscountCode', discountCode),
  DailyStat: model('DailyStat', dailyStat),
};
