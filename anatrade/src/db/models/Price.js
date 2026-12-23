// 💧 Anatrade™︲cenniki: jeden wpis = jeden kanał z cennikiem. Startowe z config.js, potem zmieniane w Panelu Ownera.
const { Schema, model } = require('mongoose');
const { id, grosze, calkowita } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: /^[a-z0-9-]{2,24}$/ },
    name: { type: String, required: true, minlength: 2, maxlength: 40 }, // „Anarchia Lifesteal”
    icon: { type: String, default: 'tryb_moneta' }, // klucz emotki z config.emojis
    emoji: { type: String, default: '💰' }, // emotka w nazwie kanału
    kind: { type: String, enum: ['kurs', 'lista'], required: true }, // kaska po kursie • pozycje z ceną
    // kurs: ile kaski za 1 PLN, od jakiej kwoty (pierwszy próg zawsze od 0)
    tiers: {
      type: [{ _id: false, odGr: grosze(), kurs: { type: Number, required: true, min: 1, validate: calkowita } }],
      validate: { validator(t) { return this.kind !== 'kurs' || (t.length >= 1 && t.length <= 2 && t.some((x) => x.odGr === 0)); }, message: 'cennik z kursem musi mieć 1–2 progi, pierwszy od 0' },
    },
    minGr: grosze(), // najmniejsze zamówienie
    // lista: pozycje z ceną
    items: [{ _id: false, name: { type: String, required: true, maxlength: 40 }, priceGr: grosze(1) }],
    soldOut: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    channelId: { type: String, default: null },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, key: 1 }, { unique: true });
schema.index({ guildId: 1, order: 1 });
schema.index({ channelId: 1 }, { sparse: true });
module.exports = model('Price', schema);
