// 🍊 OrangeStore︲sprzedawcy, ich sprzedaż i rozliczenia (ta sama kwota co X dni) razem z wpłatami LTC
const { Schema, model } = require('mongoose');
const { id, grosze, groszeAlboNic } = require('./wspolne.js');

const DZIEN = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };

const seller = new Schema(
  {
    guildId: id(),
    userId: id(),
    active: { type: Boolean, default: true },
    free: { type: Boolean, default: false }, // nie płaci rozliczeń (np. właściciel)
    since: { type: Date, default: Date.now }, // od kiedy jest w ekipie
    addedBy: id(false),
    limitGr: { type: Number, default: 0, min: 0 }, // największe zamówienie (0 = bez limitu)
    skills: [String], // co sprzedaje (id z config.kadra.skills) – widać to na #nasza·kadra
    categoryId: { type: String, default: null }, // jego kategoria na przejęte tickety (bot tworzy ją przy pierwszym)
    // zawieszenie: nie weźmie nowego ticketa, dopóki ktoś go nie zdejmie
    suspendedAt: { type: Date, default: null },
    suspendedBy: { type: String, default: null },
    suspendReason: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

// zrealizowane zamówienie (jeden ticket)
const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1), // ile zapłacił klient
    profitGr: groszeAlboNic(), // ile z tego zarabia sprzedawca (null = jeszcze nie wpisane)
    method: { type: String, default: '' },
  },
  { timestamps: true },
);
sale.index({ guildId: 1, ticketCode: 1 }, { unique: true });
sale.index({ guildId: 1, sellerId: 1, createdAt: -1 });
sale.index({ guildId: 1, clientId: 1 });

// jedno rozliczenie = jedna wiadomość z listą na #rozliczenia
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
period.index({ guildId: 1, day: 1 }, { unique: true }); // restart w trakcie nie zrobi drugiego rozliczenia tego samego dnia

// opłata jednej osoby w jednym rozliczeniu
const due = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    day: DZIEN,
    sellerId: id(),
    amountGr: grosze(1),
    turnoverGr: grosze(), // obrót osoby od poprzedniego rozliczenia
    paidAt: { type: Date, default: null },
    method: { type: String, default: '' }, // LTC / Ręcznie / Darowane
    txid: { type: String, default: '' },
    byId: { type: String, default: null }, // kto odhaczył ręcznie
    remindedAt: { type: Date, default: null },
    reminders: { type: Number, default: 0 },
  },
  { timestamps: true },
);
due.index({ guildId: 1, number: 1, sellerId: 1 }, { unique: true });
due.index({ guildId: 1, sellerId: 1, paidAt: 1 });
due.index({ guildId: 1, paidAt: 1 });

// płatność LTC sprzedawcy: kwota w LTC zamrożona po kursie z chwili kliknięcia
const ltcPayment = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    sellerId: id(),
    amountGr: grosze(1), // ile pokrywa
    dueIds: [{ type: Schema.Types.ObjectId }],
    litoshi: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'litoshi musi być liczbą całkowitą' } },
    rate: { type: Number, required: true, min: 0 }, // 1 LTC = X (config.currency)
    address: { type: String, required: true },
    status: { type: String, enum: ['waiting', 'checking', 'paid', 'expired', 'cancelled'], default: 'waiting' },
    txid: { type: String, default: undefined },
    txidAt: { type: Date, default: null }, // kiedy osoba go podała
    receivedLitoshi: { type: Number, default: 0 },
    confirmations: { type: Number, default: 0 },
    since: { type: Date, required: true }, // starszych przelewów bot nie przyjmie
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

module.exports = { Seller: model('Seller', seller), Sale: model('Sale', sale), Period: model('Period', period), Due: model('Due', due), LtcPayment: model('LtcPayment', ltcPayment) };
