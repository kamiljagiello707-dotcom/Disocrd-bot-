// 🍊 OrangeStore︲wpłaty na projekt (potwierdza je zarząd). To nie są zakupy: nie liczą się do sprzedaży, rang za wydatki i statystyk sklepu.
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Za-z0-9]{10}$/ }, // ID ticketa (albo wylosowany przy wpłacie dodanej ręcznie)
    userId: id(),
    amountGr: grosze(1),
    method: { type: String, default: '' },
    message: { type: String, default: '', maxlength: 200 },
    anonymous: { type: Boolean, default: false }, // na kanale i w topce bez nicku
    byId: id(), // kto potwierdza
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true }); // jeden ticket = jedna wpłata
schema.index({ guildId: 1, createdAt: -1 });
schema.index({ guildId: 1, messageId: 1 });
module.exports = model('Donation', schema);
