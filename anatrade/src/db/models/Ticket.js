// 💧 Anatrade™︲tickety (zakup kaski, zakup CFG, skup, odbiór nagrody, pomoc, zgłoszenia, rekrutacja)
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
    refId: { type: String, default: '' }, // z czym jest powiązany (nagroda, zgłoszenie oszusta)
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy obsługa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    // zamówienie – kopia z chwili zakupu (zmiana cennika nie rusza otwartych ticketów)
    order: {
      type: new Schema(
        {
          priceKey: { type: String, default: '' }, // cennik, z którego jest zamówienie
          mode: { type: String, default: '' }, // nazwa trybu, np. „Anarchia Lifesteal”
          kasa: { type: Number, default: 0, min: 0 }, // ile kaski dostaje klient
          nick: { type: String, default: '', maxlength: 32 }, // nick w grze
          items: [{ _id: false, name: String, priceGr: Number }], // pozycje z listy (CFG)
          promoPct: { type: Number, default: 0, min: 0 }, // promocja z chwili zakupu
          code: { type: String, default: '' }, // użyty kod rabatowy (wraca, gdy ticket zamknie się bez zakupu)
          codePct: { type: Number, default: 0, min: 0 },
        },
        { _id: false },
      ),
      default: null,
    },
    product: { type: String, default: '', maxlength: 200 }, // co kupuje klient – idzie do LC
    method: { type: String, default: '' },
    baseGr: grosze(), // cena z cennika (bez prowizji metody płatności)
    priceGr: grosze(), // do zapłaty (z prowizją metody płatności)
    offerGr: grosze(), // skup: ile dajemy za itemy
    offerMsgId: { type: String, default: null }, // skup: karta z wyceną (zawsze jedna, z aktualną kwotą)
    acceptedAt: { type: Date, default: null }, // skup: klient przyjął wycenę
    payMsgId: { type: String, default: null }, // karta „Dane Do Płatności” (zawsze jedna, z aktualną kwotą)
    payField: { type: String, default: '' }, // które dane na niej są (blik, bank…)
    paidClaimAt: { type: Date, default: null }, // klient kliknął „Mam Zapłacone”
    paidAt: { type: Date, default: null }, // sprzedawca potwierdził wpłatę
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    lcDone: { type: Boolean, default: false }, // klient potwierdził albo minął czas – ticket się zamyka
    lcDueAt: { type: Date, default: null }, // do kiedy klient może potwierdzić zakup
    lcId: { type: String, default: null }, // karta legit check tego zakupu
    problemAt: { type: Date, default: null }, // klient kliknął „Coś Nie Gra” – ticket czeka na wyjaśnienie
    refundedAt: { type: Date, default: null }, // zwrot: zakup przestaje się liczyć
    refundedBy: { type: String, default: null },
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
