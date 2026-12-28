// 🦀 CrabCommunity︲tickety (pomoc, współpraca, nagrody, zgłoszenia, odwołania, podania, wpłaty na projekt)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    channelId: id(),
    code: { type: String, required: true, match: /^[A-Za-z0-9]{10}$/ },
    userId: id(),
    userTag: { type: String, default: '' },
    type: { type: String, required: true, match: /^[a-z0-9_-]{2,20}$/ }, // id z config.tickets.types
    answers: [{ _id: false, label: String, value: String }],
    refId: { type: String, default: '' }, // z czym jest powiązany (wpis na blackliście przy odwołaniu, podanie)
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    summaryId: { type: String, default: null },
    // wpłata na projekt
    donation: { type: new Schema({ message: { type: String, default: '', maxlength: 200 }, anonymous: { type: Boolean, default: false } }, { _id: false }), default: null },
    method: { type: String, default: '' },
    priceGr: grosze(), // ile ktoś chce wpłacić
    payMsgId: { type: String, default: null }, // karta „Dane Do Wpłaty” (zawsze jedna)
    payPingAt: { type: Date, default: null }, // kliknięte „Ping” pod danymi (kaska mogła już pójść – ticket nie zamknie się sam)
    // powiadomienia i cisza
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy ekipa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec przerwy
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    waitingSince: { type: Date, default: Date.now }, // od kiedy ktoś czeka na odpowiedź (null = ekipa odpisała)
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
schema.index({ status: 1, type: 1 });
module.exports = model('Ticket', schema);
