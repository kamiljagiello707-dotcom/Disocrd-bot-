// 🎮 TanieGierki︲tickety (zakup, pomoc, reklamacja, współpraca, middleman, oszust, rekrutacja, dowód „na nie”)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    channelId: id(),
    code: { type: String, required: true, match: /^[A-Za-z0-9]{10}$/ },
    userId: id(),
    userTag: { type: String, default: '' },
    type: { type: String, required: true, enum: ['zakup', 'pomoc', 'reklamacja', 'partner', 'inne', 'mm', 'oszust', 'rekrutacja', 'dowod'] },
    answers: [{ _id: false, label: String, value: String }],
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „POWIADOMIENIE” pod podsumowaniem
    notifyDisabled: { type: Boolean, default: false }, // przycisk „Powiadomiono…” czeka na koniec cooldownu
    profitGr: grosze(), // zarobek sprzedawcy (z „Wystaw Legitcheck”)
    promoPct: { type: Number, default: 0 }, // rabat z promocji przy otwarciu
    discountCode: { type: String, default: '' }, // kod zniżkowy z formularza (zwalniany, gdy ticket zamknie się bez zakupu)
    discountPct: { type: Number, default: 0 },
    // zakup
    product: { type: String, default: '' },
    qty: { type: Number, default: 1, min: 1 },
    method: { type: String, default: '' },
    priceGr: grosze(),
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    lcDone: { type: Boolean, default: false },
    lcDueAt: { type: Date, default: null },
    // powiadomienia i cisza
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    noReplyShown: { type: Boolean, default: false },
    teamPingedAt: { type: Date, default: null },
    remindersSent: { type: Number, default: 0 },
    // dowód „na nie” (czy jesteśmy legit) – termin na dowód
    dueAt: { type: Date, default: null },
    refId: { type: String, default: null }, // id powiązanego dokumentu (MM, zgłoszenie, podanie)
    closedAt: { type: Date, default: null },
    closedBy: { type: String, default: null },
    closeReason: { type: String, default: '' },
    closeAt: { type: Date, default: null }, // zaplanowane zamknięcie (restart-safe)
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true });
schema.index({ channelId: 1 }, { unique: true });
schema.index({ guildId: 1, userId: 1, status: 1 });
schema.index({ status: 1, type: 1 });
module.exports = model('Ticket', schema);
