// 💙 kxnto™︲tickety (zlecenia: bot, strona, grafika, inne • pomoc, współpraca, zgłoszenie oszusta)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    channelId: id(),
    code: { type: String, required: true, match: /^[A-Za-z0-9]{10}$/ },
    userId: id(),
    userTag: { type: String, default: '' },
    type: { type: String, required: true, enum: ['bot', 'strona', 'grafika', 'inne', 'pomoc', 'wspolpraca', 'oszust'] },
    answers: [{ _id: false, label: String, value: String }],
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „POWIADOMIENIE” pod podsumowaniem
    notifyDisabled: { type: Boolean, default: false }, // przycisk „Powiadomiono…” czeka na koniec cooldownu
    profitGr: grosze(), // zarobek sprzedawcy (z okienka „Zrealizowano”)
    // zlecenie
    product: { type: String, default: '', maxlength: 200 }, // co robimy („Strona WWW - Sklep”) – idzie do LC
    budget: { type: String, default: '' }, // budżet z formularza
    deadline: { type: String, default: '' }, // termin z formularza
    method: { type: String, default: '' },
    baseGr: grosze(), // cena wpisana przez sprzedawcę (bez prowizji metody płatności)
    priceGr: grosze(), // do zapłaty (cena + prowizja metody płatności)
    paidAt: { type: Date, default: null }, // sprzedawca potwierdził wpłatę
    stage: { type: Number, default: 0, min: 0 }, // etap zlecenia – numer z config.tickets.stages
    // 🔒 kłódka po przejęciu
    locked: { type: Boolean, default: false },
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
