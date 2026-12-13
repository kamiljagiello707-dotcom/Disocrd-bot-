// 🏴‍☠️ PiratShop︲liczniki (np. kolejny numer zamówienia) – $inc jest atomowy, więc dwa zakupy naraz nie dostaną tego samego kodu
const { Schema, model } = require('mongoose');

const counterSchema = new Schema(
  {
    _id: { type: String, required: true }, // np. „123456789012345678:orders”
    seq: { type: Number, default: 0, min: 0 },
  },
  { versionKey: false, collection: 'counters' },
);

counterSchema.statics.nastepny = async function nastepny(klucz) {
  const c = await this.findOneAndUpdate({ _id: klucz }, { $inc: { seq: 1 } }, { upsert: true, new: true, lean: true });
  return c.seq;
};

module.exports = model('Counter', counterSchema);
