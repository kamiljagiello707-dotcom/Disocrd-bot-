// 🐼 PandaShop︲tickety (zakup kasy, sprzedaż itemów, odbiór nagrody, pomoc, zgłoszenie oszusta, inne, dowód „na nie”)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    channelId: id(),
    code: { type: String, required: true, match: /^[A-Za-z0-9]{10}$/ },
    userId: id(),
    userTag: { type: String, default: '' },
    type: { type: String, required: true, enum: ['zakup', 'skup', 'nagroda', 'pomoc', 'oszust', 'inne', 'dowod'] },
    answers: [{ _id: false, label: String, value: String }],
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „POWIADOMIENIE” pod podsumowaniem
    notifyDisabled: { type: Boolean, default: false }, // przycisk „Powiadomiono…” czeka na koniec cooldownu
    profitGr: grosze(), // zarobek sprzedawcy (z „Wystaw Legitcheck”)
    discountCode: { type: String, default: '' }, // kod rabatowy z formularza (zwalniany, gdy ticket zamknie się bez zakupu)
    discountPct: { type: Number, default: 0 },
    // zakup kasy / sprzedaż itemów / nagroda
    tryb: { type: String, default: '' }, // klucz trybu
    trybName: { type: String, default: '' },
    currency: { type: String, default: '$' },
    kasa: { type: Number, default: 0, min: 0 }, // ile kasy w grze (zakup: ile dostanie • nagroda: ile wydać)
    nick: { type: String, default: '' }, // nick w grze
    product: { type: String, default: '' }, // opis do LC („600k$ Anarchia Lifesteal”)
    method: { type: String, default: '' },
    payout: { type: String, default: '' }, // skup: jak klient chce dostać kasę
    rewardId: { type: String, default: null }, // nagroda: kod nagrody
    priceGr: grosze(), // zakup: do zapłaty • skup: ile dostanie klient
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    lcDone: { type: Boolean, default: false },
    lcDueAt: { type: Date, default: null },
    // powiadomienia i cisza
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    noReplyShown: { type: Boolean, default: false },
    teamPingedAt: { type: Date, default: null },
    calledAt: { type: Date, default: null }, // „Wezwij Klienta” (cooldown)
    remindersSent: { type: Number, default: 0 },
    // dowód „na nie” (czy jesteśmy legit) – termin na dowód
    dueAt: { type: Date, default: null },
    refId: { type: String, default: null }, // id powiązanego dokumentu (zgłoszenie oszusta)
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
