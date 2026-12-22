// 📢 Reklamuj™︲tickety (zakup reklamy, pomoc, partnerstwo, rekrutacja)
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
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy obsługa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    // zakup reklamy
    order: {
      type: new Schema(
        {
          kind: { type: String, enum: ['new', 'extend', 'addon'], default: 'new' }, // nowa reklama • przedłużenie • dodatek
          adId: { type: Schema.Types.ObjectId, default: null },
          packageKey: { type: String, default: '' },
          days: { type: Number, default: 0 },
          ping: { type: String, default: 'none' },
          pings: { type: Number, default: 0 },
          addons: [{ _id: false, key: String, name: String, effect: String, priceGr: Number }],
        },
        { _id: false },
      ),
      default: null,
    },
    product: { type: String, default: '', maxlength: 200 }, // co kupuje klient – idzie do LC
    method: { type: String, default: '' },
    baseGr: grosze(), // cena z cennika + dodatki (bez prowizji metody płatności)
    priceGr: grosze(), // do zapłaty (z prowizją metody płatności)
    paidClaimAt: { type: Date, default: null }, // klient kliknął „Mam Zapłacone”
    paidAt: { type: Date, default: null }, // sprzedawca potwierdził wpłatę
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    lcDone: { type: Boolean, default: false },
    lcDueAt: { type: Date, default: null },
    // powiadomienia i cisza
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    waitingSince: { type: Date, default: Date.now }, // od kiedy klient czeka na odpowiedź (null = obsługa odpisała)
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
