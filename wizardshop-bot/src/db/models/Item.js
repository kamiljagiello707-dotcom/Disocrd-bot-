// 🔮 WizardShop︲oferta sklepu: kategoria (Nitro) → oferta (Nitro Gift) → produkt (Nitro Boost 1M). Wszystko zmienia Panel Ownera.
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const klucz = /^[A-Z0-9]{8}$/;
const schema = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: klucz },
    kind: { type: String, enum: ['kategoria', 'oferta', 'produkt'], required: true },
    parent: { type: String, default: '' }, // klucz kategorii (oferta) albo oferty (produkt)
    name: { type: String, required: true, maxlength: 80 },
    icon: { type: String, default: '' }, // emotka z config.emojis (produkt bierze ją z oferty)
    period: { type: String, default: '', maxlength: 40 }, // czas trwania, np. „1 Miesiąc”
    amount: { type: String, default: '', maxlength: 20 }, // ile dostaje klient, np. „1000”
    priceGr: grosze(),
    soldOut: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, parent: 1, order: 1 });
module.exports = model('Item', schema);
