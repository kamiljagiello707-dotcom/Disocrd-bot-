// 🛡️ SecurityMm™︲transakcje: warunki, prowizja, depozyt i krok, na którym teraz są. Kwoty zawsze w groszach.
//   mm   = zakup z middlemanem: partner → terms → claim → pay → deposit → payout → sent → done
//   swap = wymiana przedmiotów: partner → terms → claim → pay (sama prowizja) → collect → deliver → done
//   cancelled = anulowana przed wpłatą • refund → refundSent → refunded = zwrot do kupującego
//   spór (dispute) wstrzymuje transakcję na każdym kroku po przejęciu – dalej rusza ją dopiero administracja
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const KROKI = ['partner', 'terms', 'claim', 'pay', 'deposit', 'payout', 'sent', 'collect', 'deliver', 'refund', 'refundSent', 'done', 'cancelled', 'refunded'];
const KONIEC = ['done', 'cancelled', 'refunded'];

const schema = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    kind: { type: String, enum: ['mm', 'swap'], required: true },
    channelId: { type: String, default: null },
    authorId: id(), // kto otworzył ticket
    buyerId: id(false), // mm: kupujący • swap: osoba, która otworzyła ticket
    sellerId: id(false), // mm: sprzedający • swap: druga strona
    item: { type: String, required: true, maxlength: 200 }, // mm: przedmiot • swap: co oddaje pierwsza strona
    item2: { type: String, default: '', maxlength: 200 }, // swap: co oddaje druga strona
    amountGr: grosze(), // cena przedmiotu (swap: szacowana wartość)
    feeGr: grosze(),
    feeFrom: { type: String, enum: ['buyer', 'seller', 'half'], default: 'buyer' },
    payInGr: grosze(), // ile wpłaca kupujący (swap: osoba, która płaci prowizję) – bez dopłaty za metodę
    payOutGr: grosze(), // ile dostaje sprzedający
    method: { type: String, default: '' },
    surchargeGr: grosze(), // dopłata za metodę płatności
    mmId: id(false),
    stage: { type: String, enum: KROKI, required: true },
    stageAt: { type: Date, default: Date.now }, // od kiedy trwa ten krok
    reminders: { type: Number, default: 0 },
    accepted: [String], // kto zaakceptował warunki
    inviteCode: { type: String, default: '' }, // jednorazowy link dla drugiej strony
    pay: { name: String, value: String }, // dane middlemana, na które poszła wpłata
    payCode: { type: String, default: '', maxlength: 200 }, // np. kod PSC – widzi go tylko middleman, po potwierdzeniu wpłaty znika
    paidClaimAt: { type: Date, default: null }, // kupujący kliknął „Wysłano Płatność”
    payMissed: { type: Boolean, default: false }, // middleman nie widzi wpłaty – kupujący ma ją sprawdzić
    depositAt: { type: Date, default: null },
    collected: [String], // swap: od kogo middleman ma już przedmiot
    received: [String], // swap: kto potwierdził odbiór
    payout: { name: { type: String, default: '' }, value: { type: String, default: '', maxlength: 300 } }, // dane do wypłaty albo zwrotu – po końcu transakcji znikają
    dispute: { at: { type: Date, default: null }, by: { type: String, default: null }, reason: { type: String, default: '', maxlength: 500 } },
    decidedBy: { type: String, default: null }, // administracja zakończyła spór decyzją
    decision: { type: String, default: '', maxlength: 300 }, // jej uzasadnienie
    proofs: [{ _id: false, url: String, name: String }],
    doneAt: { type: Date, default: null }, // koniec (udany, anulowany albo zwrot)
    auto: { type: Boolean, default: false }, // sprzedający nie kliknął „Otrzymano Wypłatę” – czas minął
    endReason: { type: String, default: '', maxlength: 200 },
    finalized: { type: Boolean, default: false }, // rozliczona do końca: LC, zarobek, rangi (po restarcie bot dokończy to, czego nie zdążył)
    stepMsgId: { type: String, default: null }, // karta bieżącego kroku na tickecie
    stepKey: { type: String, default: '' }, // którego kroku jest ta karta
    poolMsgId: { type: String, default: null }, // karta na #wolne-transakcje
    poolPingAt: { type: Date, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true });
schema.index({ channelId: 1 }, { sparse: true });
schema.index({ guildId: 1, stage: 1 });
schema.index({ guildId: 1, mmId: 1, stage: 1 });
schema.index({ guildId: 1, buyerId: 1, stage: 1 });
schema.index({ guildId: 1, sellerId: 1, stage: 1 });
schema.index({ guildId: 1, doneAt: 1 });
schema.statics.KONIEC = KONIEC;
schema.statics.AKTYWNE = KROKI.filter((k) => !KONIEC.includes(k));
// środki (albo przedmioty) są u middlemana
schema.statics.DEPOZYT = ['deposit', 'payout', 'sent', 'collect', 'deliver', 'refund', 'refundSent'];
// zanim ktokolwiek cokolwiek wyśle – tu transakcję można jeszcze zmienić albo anulować
schema.statics.PRZED = ['partner', 'terms', 'claim', 'pay'];
module.exports = model('Deal', schema);
