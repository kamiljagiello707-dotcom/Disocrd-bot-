// 🦀 CrabCommunity︲liczniki (kolejny numer propozycji i kary) – $inc jest atomowy, więc dwie naraz nie dostaną tego samego numeru
const { Schema, model } = require('mongoose');

const counterSchema = new Schema(
  {
    _id: { type: String, required: true }, // np. „123456789012345678:proposal”
    seq: { type: Number, default: 0, min: 0 },
  },
  { versionKey: false, collection: 'counters' },
);

counterSchema.statics.nastepny = async function nastepny(klucz) {
  const c = await this.findOneAndUpdate({ _id: klucz }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after', lean: true });
  return c.seq;
};

module.exports = model('Counter', counterSchema);
