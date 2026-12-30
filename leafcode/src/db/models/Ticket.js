// 🍂 LeafCode︲tickety (zamówienie, wycena, pomoc, poprawki, współpraca, odbiór nagrody, zgłoszenia, odwołania)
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
    sellersIn: { type: Boolean, default: false }, // „Dodaj developerów” – developerzy widzą ten ticket
    summaryId: { type: String, default: null },
    notifyMsgId: { type: String, default: null }, // „Nikt jeszcze nie odpisał?” (znika, gdy obsługa odpisze)
    notifyDisabled: { type: Boolean, default: false }, // przycisk czeka na koniec cooldownu
    // zamówienie – kopia z chwili złożenia (zmiana ceny nie rusza otwartych ticketów)
    order: {
      type: new Schema(
        {
          itemKey: { type: String, default: '' }, // usługa z cennika (Item.key); puste = wycena projektu
          name: { type: String, default: '', maxlength: 80 },
          contents: { type: String, default: '', maxlength: 200 }, // co jest w środku, np. „do 3 dni, Cennik, Opinie”
          unitGr: grosze(), // cena z cennika w chwili zamówienia (0 = wycena indywidualna)
          fullGr: grosze(), // kwota podana przez developera, przed rabatem (tylko przy wycenie indywidualnej)
          kind: { type: String, default: '' }, // rodzaj projektu przy wycenie (config.portfolio.kinds)
          code: { type: String, default: '' }, // kod rabatowy
          codePct: { type: Number, default: 0, min: 0, max: 100 },
          promo: { type: String, default: '', maxlength: 60 }, // promocja z chwili zakupu (unitGr jest już po niej)
          promoPct: { type: Number, default: 0, min: 0, max: 100 },
          days: { type: Number, default: 0, min: 0 }, // hosting: na ile dni (0 = zwykła usługa)
          hostId: { type: String, default: '' }, // przedłużany hosting (Hosting.code; puste = nowy)
          hostName: { type: String, default: '', maxlength: 60 },
        },
        { _id: false },
      ),
      default: null,
    },
    // transakcja z middlemanem (kopia z chwili założenia ticketa)
    deal: {
      type: new Schema(
        {
          item: { type: String, default: '', maxlength: 200 }, // co jest przedmiotem
          sideId: id(), // druga strona
          buyerId: id(), // kto kupuje i wpłaca środki middlemanowi
          outGr: grosze(), // kwota dla sprzedającego
          feeGr: grosze(), // prowizja middlemana
          confirmedAt: { type: Date, default: null }, // druga strona potwierdziła warunki
        },
        { _id: false },
      ),
      default: null,
    },
    product: { type: String, default: '', maxlength: 200 }, // nazwa usługi albo projektu – idzie do LC
    method: { type: String, default: '' },
    baseGr: grosze(), // cena usługi (bez prowizji metody płatności)
    priceGr: grosze(), // do zapłaty (z prowizją metody płatności)
    payMsgId: { type: String, default: null }, // karta „Dane do płatności” albo wybór metody po wycenie (zawsze jedna)
    payField: { type: String, default: '' }, // które dane na niej są (blik, bank…)
    payBy: { type: String, default: null }, // czyje to dane
    payPingAt: { type: Date, default: null }, // klient kliknął „Zgłoś wpłatę” (przelew mógł już wyjść – ticket nie zamknie się sam)
    locked: { type: Boolean, default: false }, // 🔒 po przejęciu
    realizedAt: { type: Date, default: null },
    realizedBy: { type: String, default: null },
    // „Potwierdź odbiór”
    confirmUntil: { type: Date, default: null }, // do kiedy klient może potwierdzić (potem legit check jest publikowany jako niepotwierdzony)
    confirmMsgId: { type: String, default: null },
    confirmedAt: { type: Date, default: null }, // klient kliknął „Potwierdzam odbiór projektu”
    lcRemindedAt: { type: Date, default: null }, // przypomnienie wysłane
    problemAt: { type: Date, default: null }, // ostatnie „Zgłoś uwagi” od klienta
    lcDone: { type: Boolean, default: false }, // legit check jest już na kanale
    // rozliczenie ticketa: ile developer na nim zarabia (wpisuje to przy zamykaniu, widzi zarząd)
    profitGr: groszeAlboNic(),
    settleAskedAt: { type: Date, default: null }, // legit check już jest, bot prosi developera o zamknięcie
    settleRemindedAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null }, // zwrot: zamówienie przestaje się liczyć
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
