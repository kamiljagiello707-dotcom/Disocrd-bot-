// 🍂 LeafCode︲cennik: kategoria (Boty Discord) → oferta = pakiet (Gotowe pakiety) → produkt = usługa (Bot Shop). Wszystko zmienia Panel ownera.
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
    info: { type: String, default: '', maxlength: 200 }, // co jest w środku, po przecinku: „do 3 dni, Cennik, Opinie”
    priceGr: grosze(), // cena usługi (0 = wycena indywidualna)
    stock: { type: Number, default: null, min: 0 }, // ile takich projektów prowadzimy jednocześnie (null = bez limitu, 0 = usługa chwilowo niedostępna)
    fullAt: { type: Date, default: null }, // od kiedy wszystkie terminy są zajęte (null = jest wolny termin)
    restockAt: { type: Date, default: null }, // ostatnie ogłoszenie na #wolne-terminy
    photos: { type: Number, default: 0, min: 0 }, // ile zdjęć ma ta usługa (same pliki: kolekcja photos)
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, parent: 1, order: 1 });

// zdjęcia usługi siedzą w bazie, bo linki do załączników na Discordzie po kilku godzinach przestają działać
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
