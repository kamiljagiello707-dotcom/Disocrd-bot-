// ⚔️ AnarchiaShop︲cenniki: jeden wpis = jeden tryb = jeden kanał z cennikiem. Startowe z config.js, potem zmieniane w Panelu Ownera.
const { Schema, model } = require('mongoose');
const { id, grosze, calkowita } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: /^[a-z0-9-]{2,24}$/ },
    name: { type: String, required: true, minlength: 2, maxlength: 40 }, // „Anarchia Lifesteal”
    channel: { type: String, default: '', maxlength: 40 }, // nazwa kanału, gdy ma być krótsza („anarchia lf”)
    icon: { type: String, default: 'tryb_moneta' }, // klucz emotki z config.emojis
    emoji: { type: String, default: '💰' }, // emotka w nazwie kanału
    // kurs: ile kaski za 1 PLN, od jakiej kwoty (pierwszy próg zawsze od 0)
    tiers: {
      type: [{ _id: false, odGr: grosze(), kurs: { type: Number, required: true, min: 1, validate: calkowita } }],
      validate: { validator: (t) => t.length >= 1 && t.length <= 2 && t.some((x) => x.odGr === 0), message: 'cennik musi mieć 1–2 progi, pierwszy od 0' },
    },
    minGr: grosze(), // najmniejsze zamówienie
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
