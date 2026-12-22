// 💙 kxnto™︲opinie klientów, płatności LTC sprzedawców (z TXID sprawdzanym w blockchainie), portfolio i dzienne statystyki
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

// płatność LTC sprzedawcy: kwota w LTC zamrożona po kursie z chwili kliknięcia „Zapłać LTC”
const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    amountGr: grosze(1), // ile opłaty (PLN) pokrywa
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

// projekt w portfolio (karta na #portfolio) – zdjęcia siedzą jako załączniki wiadomości, w bazie są linki do nich
const project = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    title: { type: String, required: true, maxlength: 100 },
    category: { type: String, required: true },
    description: { type: String, required: true, maxlength: 1000 },
    link: { type: String, default: '', maxlength: 300 },
    images: { type: Number, default: 0, min: 0 }, // ile zdjęć ma karta
    authorId: id(false), // kto robił projekt
    addedBy: id(),
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
project.index({ guildId: 1, code: 1 }, { unique: true });
project.index({ guildId: 1, category: 1, createdAt: -1 });

// dzień na serwerze (statystyki w Panelu Admina): ile osób weszło i wyszło – liczone na żywo, działa po restarcie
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
  LtcPayment: model('LtcPayment', ltcPayment),
  Project: model('Project', project),
  DailyStat: model('DailyStat', dailyStat),
};
