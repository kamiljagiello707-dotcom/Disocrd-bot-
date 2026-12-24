// 🛡️ SecurityMm™︲dzienne statystyki: jeden dokument = jeden dzień (strefa z configu). Liczniki rosną przez $inc, więc nic się nie gubi.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const ile = { type: Number, default: 0, min: 0 };
const schema = new Schema(
  {
    guildId: id(),
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    joined: ile,
    left: ile,
    opened: ile, // otwarte transakcje i wymiany
    done: ile, // zrealizowane
    amountGr: ile, // wydana kaska (kwoty zrealizowanych transakcji)
    feeGr: ile, // prowizje
    lc: ile,
    channelId: { type: String, default: null }, // karta na #dzienne-statystyki
    messageId: { type: String, default: null },
    updatedAt: { type: Date, default: null }, // kiedy karta była ostatnio odświeżona
    closed: { type: Boolean, default: false }, // dzień się skończył, karta ma ostateczne liczby
  },
  { versionKey: false },
);
schema.index({ guildId: 1, day: 1 }, { unique: true });
module.exports = model('Daily', schema);
