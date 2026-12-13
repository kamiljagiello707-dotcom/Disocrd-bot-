// 🏴‍☠️ PiratShop︲zamówienie (zakup): kod PS-0001, klient, serwer MC, produkt, kwota w groszach, kto dodał, status
// Zamówień nie kasujemy – anulowanie zmienia status (historia operacji zostaje w bazie).
const { Schema, model } = require('mongoose');
const { SNOWFLAKE, NICK_MC, calkowita } = require('./wspolne.js');

const orderSchema = new Schema(
  {
    guildId: { type: String, required: true, match: SNOWFLAKE },
    code: { type: String, required: true, match: /^PS-\d{4,}$/ },
    userId: { type: String, required: true, match: SNOWFLAKE }, // → customers.userId
    server: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    product: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
    amount: { type: Number, required: true, min: [1, 'Kwota musi być większa od zera'], max: 100_000_00, validate: calkowita }, // grosze
    nickMc: { type: String, trim: true, match: NICK_MC, default: null },
    source: { type: String, enum: ['panel', 'ticket', 'lc', 'import'], default: 'panel' }, // skąd przyszło (tickety i LC dojdą w kolejnych modułach)
    status: { type: String, enum: ['zrealizowane', 'anulowane'], default: 'zrealizowane' },
    createdBy: { type: String, required: true, match: SNOWFLAKE },
    cancelledBy: { type: String, match: SNOWFLAKE, default: null },
    cancelledAt: { type: Date, default: null },
    transferredFrom: { type: String, match: SNOWFLAKE, default: null },
  },
  { timestamps: true, versionKey: false, collection: 'orders' },
);

orderSchema.index({ guildId: 1, code: 1 }, { unique: true }); // kod zamówienia unikalny na serwerze
orderSchema.index({ guildId: 1, userId: 1, status: 1, createdAt: -1 }); // historia klienta (strony)
orderSchema.index({ guildId: 1, status: 1, createdAt: -1 }); // statystyki (dziś / 7 dni / łącznie)

module.exports = model('Order', orderSchema);
