// Atomowa numeracja (LC, tickety) – bez dziur i duplikatów.
const { Schema, model } = require('mongoose');

const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false }));

/** Następny numer dla klucza, np. next(guildId, 'ticket') → 13 */
async function next(guildId, klucz) {
  const doc = await Counter.findOneAndUpdate({ _id: `${guildId}:${klucz}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return doc.seq;
}

async function aktualny(guildId, klucz) {
  const doc = await Counter.findById(`${guildId}:${klucz}`).lean();
  return doc?.seq || 0;
}

module.exports = { Counter, next, aktualny };
