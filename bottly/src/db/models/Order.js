// Zrealizowane zamówienie – z tego liczymy wydatki, rangi, topkę i obrót.
const { Schema, model } = require('mongoose');

const orderSchema = new Schema(
  {
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    produkt: { type: String, required: true },
    kwota: { type: Number, required: true }, // grosze, bez prowizji
    metoda: String,
    zrealizowal: String,
    ticketNum: Number,
    reczne: { type: Boolean, default: false },
  },
  { timestamps: true },
);
orderSchema.index({ guildId: 1, userId: 1 });
orderSchema.index({ guildId: 1, createdAt: -1 });

module.exports = model('Order', orderSchema);
