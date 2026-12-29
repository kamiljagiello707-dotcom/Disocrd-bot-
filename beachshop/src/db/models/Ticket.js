// 🌴 BeachShop︲tickety (zamówienie, pomoc, reklamacja, współpraca, odbiór nagrody, zgłoszenia, odwołania)
const { Schema, model } = require('mongoose');
const { id, grosze, groszeAlboNic } = require('./wspolne.js');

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
    sellersIn: { type: Boolean, default: false }, // „Dodaj Sprzedawców” – sprzedawcy widzą ten ticket
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy obsługa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    // zamówienie – kopia z chwili zakupu (zmiana ceny nie rusza otwartych ticketów)
    order: {
      type: new Schema(
        {
          itemKey: { type: String, default: '' }, // produkt z oferty (Item.key); puste = klient wpisał coś, czego w niej nie ma
          name: { type: String, default: '', maxlength: 80 },
          contents: { type: String, default: '', maxlength: 200 }, // co jest w środku, np. „1 miesiąc, Osobny profil”
          qty: { type: Number, default: 1, min: 1 }, // ile sztuk
          unitGr: grosze(), // cena za sztukę z chwili zakupu
          fullGr: grosze(), // cena całości od sprzedawcy, przed zniżką (tylko przy produkcie spoza oferty)
          info: { type: String, default: '', maxlength: 300 }, // co klient napisał sprzedawcy
          code: { type: String, default: '' }, // wylosowana zniżka
          codePct: { type: Number, default: 0, min: 0, max: 100 },
          promo: { type: String, default: '', maxlength: 60 }, // promocja z chwili zakupu (cena za sztukę jest już po niej)
          promoPct: { type: Number, default: 0, min: 0, max: 100 },
        },
        { _id: false },
      ),
      default: null,
    },
    // wpłata na projekt: co ma być na karcie z podziękowaniem
    donation: { type: new Schema({ message: { type: String, default: '', maxlength: 200 }, anonymous: { type: Boolean, default: false } }, { _id: false }), default: null },
    product: { type: String, default: '', maxlength: 200 }, // co kupuje klient – idzie do LC
    method: { type: String, default: '' },
    baseGr: grosze(), // cena produktu (bez prowizji metody płatności)
    priceGr: grosze(), // do zapłaty (z prowizją metody płatności)
    payMsgId: { type: String, default: null }, // karta „Dane Płatności” (zawsze jedna)
    payField: { type: String, default: '' }, // które dane na niej są (blik, bank…)
    payBy: { type: String, default: null }, // czyje to dane
    payPingAt: { type: Date, default: null }, // klient kliknął „Ping” pod danymi (kaska mogła już pójść – ticket nie zamknie się sam)
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    // „Potwierdź Odbiór”
    confirmUntil: { type: Date, default: null }, // do kiedy klient może potwierdzić (potem legitka leci jako niepotwierdzona)
    confirmMsgId: { type: String, default: null },
    confirmedAt: { type: Date, default: null }, // klient kliknął „Potwierdzam Odebranie Produktu”
    lcRemindedAt: { type: Date, default: null }, // przypomnienie wysłane
    lcDone: { type: Boolean, default: false }, // legitka jest już na kanale
    // rozliczenie ticketa: ile sprzedawca na nim zarabia (wpisuje to przy zamykaniu, widzi zarząd)
    profitGr: groszeAlboNic(),
    settleAskedAt: { type: Date, default: null }, // legitka już wisi, bot prosi sprzedawcę o zamknięcie
    settleRemindedAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null }, // zwrot: zakup przestaje się liczyć
    refundedBy: { type: String, default: null },
    // powiadomienia i cisza
    lastUserAt: { type: Date, default: Date.now },
    lastStaffAt: { type: Date, default: null },
    firstStaffAt: { type: Date, default: null }, // pierwsza reakcja ekipy („Zwykle Odpisujemy Po” na panelach)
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
