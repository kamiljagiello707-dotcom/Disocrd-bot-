// 🎮 TanieGierki︲sprzedawcy z limitem (limit w nicku „Nick [30]” – pilnuje go bot) + sprzedaże do rozliczeń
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
    addedBy: id(false),
  },
  { timestamps: true },
);
seller.index({ guildId: 1, userId: 1 }, { unique: true });

// sprzedaż = zrealizowany ticket zakupu; do rozliczenia, dopóki settled=false
const sale = new Schema(
  {
    guildId: id(),
    sellerId: id(),
    ticketCode: { type: String, required: true },
    product: { type: String, default: '' },
    clientId: id(false),
    amountGr: grosze(1), // wartość zamówienia
    profitGr: grosze(), // ile zarobił sprzedawca („Ile zarobiłeś” przy LC)
    shopGr: grosze(), // prowizja sklepu (X% zarobku) – do zapłaty
    qty: { type: Number, default: 1, min: 1 },
    method: { type: String, default: '' },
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
    shopGr: grosze(), // oddane sklepowi
    count: { type: Number, default: 0 },
    byId: id(),
    method: { type: String, default: 'Ręcznie' }, // Ręcznie / LTC
    txid: { type: String, default: null },
  },
  { timestamps: true },
);
settlement.index({ guildId: 1, sellerId: 1, createdAt: -1 });

module.exports = { Seller: model('Seller', seller), Sale: model('Sale', sale), Settlement: model('Settlement', settlement) };
