// 🎮 TanieGierki︲cennik gier (ceny w groszach); startowy zestaw wgrywa się z src/data/gry.js
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: /^[a-z0-9-]{2,60}$/ },
    cat: { type: String, required: true },
    name: { type: String, required: true, maxlength: 90 },
    type: { type: String, default: 'Konto Steam', maxlength: 40 },
    appId: { type: Number, default: null },
    steamGr: { type: Number, default: null },
    priceGr: grosze(1),
    auto: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    stock: { type: Number, default: null, min: 0 }, // null = bez limitu
    sold: { type: Number, default: 0 },
    steamAt: { type: Date, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, cat: 1, active: 1 });
module.exports = model('Product', schema);
