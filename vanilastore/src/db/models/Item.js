// 🍦 VanilaStore︲cennik: kategoria (Konta Fortnite) → oferta (Konta Ze Skinami) → produkt (100+ Skinów). Wszystko zmienia Panel Ownera.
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
    info: { type: String, default: '', maxlength: 200 }, // co jest w środku, np. „120 skinów, 30 kilofów, pełny dostęp”
    priceGr: grosze(),
    stock: { type: Number, default: null, min: 0 }, // ile sztuk zostało (null = bez limitu, 0 = wyprzedane)
    photos: { type: Number, default: 0, min: 0 }, // ile zdjęć ma ten produkt (same pliki: kolekcja photos)
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, parent: 1, order: 1 });

// zdjęcia produktu siedzą w bazie, bo linki do załączników na Discordzie po kilku godzinach przestają działać
const photo = new Schema(
  {
    guildId: id(),
    itemKey: { type: String, required: true, match: klucz },
    nr: { type: Number, required: true, min: 1 },
    name: { type: String, required: true, maxlength: 60 },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);
photo.index({ guildId: 1, itemKey: 1, nr: 1 });
module.exports = { Item: model('Item', schema), Photo: model('Photo', photo) };
