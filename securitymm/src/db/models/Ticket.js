// 🛡️ SecurityMm™︲tickety (kanał: kto, jaki dział, kto prowadzi, powiadomienia, zamknięcie). Sama transakcja jest w Deal.js.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    channelId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ }, // przy transakcjach ten sam kod ma transakcja
    userId: id(),
    userTag: { type: String, default: '' },
    partnerId: { type: String, default: null }, // transakcja: druga strona
    partnerTag: { type: String, default: '' }, // jej nick (nazwa kanału)
    type: { type: String, required: true, match: /^[a-z0-9_-]{2,20}$/ }, // id z config.tickets.types
    answers: [{ _id: false, label: String, value: String, icon: String }],
    refId: { type: String, default: '' }, // z czym jest powiązany (zgłoszenie oszusta)
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby (bez stron)
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    summaryId: { type: String, default: null }, // przypięta karta
    // powiadomienia i cisza
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy zespół odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    waitingSince: { type: Date, default: null }, // od kiedy klient czeka na zespół (null = nie czeka)
    teamPingedAt: { type: Date, default: null },
    remindersSent: { type: Number, default: 0 },
    closedAt: { type: Date, default: null },
    closedBy: { type: String, default: null },
    closeReason: { type: String, default: '' },
    closeAt: { type: Date, default: null }, // zaplanowane zamknięcie (działa też po restarcie)
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true });
schema.index({ channelId: 1 }, { unique: true });
schema.index({ guildId: 1, userId: 1, status: 1 });
schema.index({ guildId: 1, status: 1, type: 1 });
module.exports = model('Ticket', schema);
