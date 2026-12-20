// 🐼 PandaShop︲tryby serwera (cenniki): kursy progowe „X$ za 1 zł”, minimum, wyprzedane – zmieniane przyciskiem „Zmień Cennik”
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const prog = new Schema(
  {
    od: { type: Number, required: true, min: 0 }, // od ilu zł (włącznie)
    kurs: { type: Number, required: true, min: 1 }, // ile kasy za 1 zł
  },
  { _id: false },
);

const schema = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: /^[a-z0-9-]{2,24}$/ },
    name: { type: String, required: true, maxlength: 40 },
    tag: { type: String, default: '', maxlength: 8 }, // krótka nazwa do LC („LF”)
    emoji: { type: String, default: '💸', maxlength: 8 }, // emotka w nazwie kanału („💸ヽanarchια·lιfεsτεal”)
    currency: { type: String, default: '$', maxlength: 6 },
    min: { type: Number, default: 0, min: 0 }, // minimalne zamówienie w zł
    tiers: {
      type: [prog],
      validate: { validator: (t) => t.length >= 1 && t.length <= 6, message: 'Tryb musi mieć od 1 do 6 progów cenowych' },
    },
    soldOut: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    channelId: { type: String, default: null }, // kanał z cennikiem (tworzy bot)
    updatedBy: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, order: 1 });
module.exports = model('Tryb', schema);
