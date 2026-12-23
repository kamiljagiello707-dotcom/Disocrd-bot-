// 💧 Anatrade™︲legit checki: karta na #legit-checki po każdym zakupie, którą klient potwierdza albo zgłasza problem.
// Z nich liczą się dzienne LC, rekordy, statystyki i licznik w nazwie kanału.
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    userId: id(), // klient
    sellerId: id(false), // sprzedawca albo osoba z obsługi
    // czeka → potwierdzony / minal (czas minął, bez gwarancji) / problem (klient zgłosił, że coś nie gra – nie liczy się do licznika)
    status: { type: String, enum: ['czeka', 'potwierdzony', 'minal', 'problem'], default: 'potwierdzony' },
    kind: { type: String, enum: ['zakup', 'skup'], default: 'zakup' }, // skup = to klient sprzedawał
    qty: { type: String, default: '', maxlength: 60 }, // „525 000$” albo „2”
    expiresAt: { type: Date, default: null }, // do kiedy można potwierdzić
    remindedAt: { type: Date, default: null },
    decidedAt: { type: Date, default: null },
    problem: { type: String, default: '', maxlength: 500 },
    proofs: [{ _id: false, url: String, name: String }],
    channelId: { type: String, default: null }, // karta na #legit-checki (messageId niżej)
    askChannelId: { type: String, default: null }, // „Potwierdź zakup” na tickecie
    askMessageId: { type: String, default: null },
    product: { type: String, required: true, maxlength: 200 },
    amountGr: grosze(),
    method: { type: String, default: '', maxlength: 60 },
    messageId: { type: String, default: null },
    auto: { type: Boolean, default: false }, // starsza wersja: wystawiony przez bota
    ticketCode: { type: String, default: null },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, day: 1 });
schema.index({ guildId: 1, sellerId: 1 });
schema.index({ messageId: 1 }, { sparse: true });
schema.index({ guildId: 1, status: 1, expiresAt: 1 });
schema.index({ guildId: 1, userId: 1, status: 1 });
// liczy się każdy zakup poza tymi, przy których klient zgłosił problem
schema.statics.LICZY = { status: { $ne: 'problem' } };
module.exports = model('LegitCheck', schema);
