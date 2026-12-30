// 🐒 JungleExchange︲tickety (wymiana, middleman, pomoc, odbiór nagrody, zgłoszenia, odwołania, podania)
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
    refId: { type: String, default: '' }, // z czym jest powiązany (wpis na blackliście przy odwołaniu)
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    claimedBy: { type: String, default: null },
    members: [String], // dodane osoby
    proofs: [{ _id: false, url: String, name: String }], // screeny z formularza (link do wiadomości na #dowody)
    sellersIn: { type: Boolean, default: false }, // „Dodaj Exchangerów” – exchangerzy widzą ten ticket
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy obsługa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    // wymiana – kopia z chwili otwarcia (zmiana prowizji nie rusza otwartych ticketów) • middleman – druga strona i przedmiot
    order: {
      type: new Schema(
        {
          from: { type: String, default: '' }, // z jakiej waluty (id z config.waluty)
          to: { type: String, default: '' }, // na jaką
          pct: { type: Number, default: 0, min: 0 }, // prowizja w % z chwili otwarcia
          feeGr: grosze(), // prowizja po zniżkach
          outGr: grosze(), // tyle dostaje klient
          payout: { type: String, default: '', maxlength: 200 }, // gdzie wysłać kaskę (numer, adres…)
          promoPct: { type: Number, default: 0, min: 0 }, // o ile % niższa prowizja z promocji
          code: { type: String, default: '' }, // użyta zniżka (wraca, gdy ticket zamknie się bez wymiany)
          codePct: { type: Number, default: 0, min: 0 },
          // middleman
          item: { type: String, default: '', maxlength: 200 }, // co idzie z rąk do rąk
          sideId: { type: String, default: null }, // druga strona (ta, która potwierdza warunki)
          buyerId: { type: String, default: null }, // kto kupuje i wpłaca kaskę middlemanowi
          confirmedAt: { type: Date, default: null }, // druga strona potwierdziła warunki
          termsId: { type: String, default: null }, // wiadomość z warunkami
        },
        { _id: false },
      ),
      default: null,
    },
    product: { type: String, default: '', maxlength: 200 }, // „BLIK → LTC”
    method: { type: String, default: '' }, // waluta, którą wpłaca klient
    priceGr: grosze(), // do zapłaty = kwota, którą klient wysyła
    payMsgId: { type: String, default: null }, // karta „Dane Do Wpłaty” (zawsze jedna)
    payField: { type: String, default: '' }, // które dane na niej są (blik, bank…)
    payBy: { type: String, default: null }, // czyje to dane
    payPingAt: { type: Date, default: null }, // klient kliknął „Ping” pod danymi (kaska mogła już pójść – ticket nie zamknie się sam)
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    lcDone: { type: Boolean, default: false }, // klient wystawił +rep – ticket się zamyka
    lcRemindedAt: { type: Date, default: null }, // przypomnienie o legit checku wysłane
    refundedAt: { type: Date, default: null }, // zwrot: wymiana przestaje się liczyć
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
