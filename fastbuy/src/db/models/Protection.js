// 💧 FastBuy™︲ochrona kupujących: sprawdzenia sprzedawców (Seller Check), listy (Blacklist / Scammers), zgłoszenia, wezwania, podania i odwołania
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const dowody = [{ _id: false, url: String, name: String }]; // kopie plików wgrane na #evidence (linki nie wygasają)
const kod = (n) => ({ type: String, required: true, match: new RegExp(`^[A-Z0-9]{${n}}$`) });
// klucze do wyszukiwarki: „id:123…”, „nick:colaq”, „phone:123456789”, „account:…”, „email:…”, „link:…” (services/identity.js)
const klucze = { type: [String], default: [] };

// Seller Check: kupujący prosi o sprawdzenie sprzedawcy PRZED zakupem → weryfikator wydaje werdykt
const check = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    buyerId: id(),
    buyerTag: { type: String, default: '' },
    sellerId: { type: String, default: null }, // ID Discord (gdy znane)
    sellerText: { type: String, required: true, maxlength: 100 }, // dokładnie to, co wpisał kupujący
    sellerTag: { type: String, default: '', maxlength: 100 },
    keys: klucze,
    product: { type: String, default: '', maxlength: 200 },
    price: { type: String, default: '', maxlength: 40 },
    place: { type: String, default: '', maxlength: 200 }, // gdzie znalazł sprzedawcę
    proofs: dowody,
    ticketCode: { type: String, default: null },
    verdict: { type: String, enum: [null, 'legit', 'suspicious', 'scam'], default: null },
    reason: { type: String, default: '', maxlength: 400 },
    verdictProofs: dowody,
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    channelId: { type: String, default: null }, // karta na #verdicts
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
check.index({ guildId: 1, number: 1 }, { unique: true });
check.index({ guildId: 1, sellerId: 1, decidedAt: -1 });
check.index({ guildId: 1, keys: 1 });
check.index({ guildId: 1, verdict: 1 });

// wpis na #blacklist albo #scammers. userId może być puste – oszust bywa znany tylko z nicku, telefonu albo linku
const entry = new Schema(
  {
    guildId: id(),
    kind: { type: String, enum: ['blacklist', 'scammer'], required: true },
    userId: { type: String, default: null },
    tag: { type: String, default: '', maxlength: 100 },
    keys: klucze,
    reason: { type: String, required: true, maxlength: 400 },
    proofs: dowody,
    addedBy: id(),
    source: { type: String, enum: ['admin', 'report', 'check'], default: 'admin' },
    refId: { type: String, default: null }, // zgłoszenie albo check, z którego powstał wpis
    hadMember: { type: Boolean, default: false }, // miał rangę Member (wraca po zdjęciu z listy)
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
entry.index({ guildId: 1, userId: 1, kind: 1 }, { unique: true, partialFilterExpression: { userId: { $type: 'string' } } });
entry.index({ guildId: 1, keys: 1 });

// zgłoszenie oszusta (ticket „Report A Scammer”)
const report = new Schema(
  {
    guildId: id(),
    code: kod(8),
    reporterId: id(),
    suspectId: { type: String, default: null },
    suspectTag: { type: String, default: '', maxlength: 100 },
    contacts: { type: String, default: '', maxlength: 300 }, // telefon, konto, e-mail, linki – tylko dla obsługi
    keys: klucze,
    description: { type: String, required: true, maxlength: 1000 },
    amount: { type: String, default: '', maxlength: 40 },
    proofs: dowody,
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    decidedBy: { type: String, default: null },
    reason: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
report.index({ guildId: 1, code: 1 }, { unique: true });
report.index({ guildId: 1, suspectId: 1, status: 1 });

// wezwanie na ticket (termin liczony od daty w bazie – działa po restarcie)
const summons = new Schema(
  {
    guildId: id(),
    code: kod(6),
    ticketCode: { type: String, required: true },
    channelId: id(), // kanał ticketu
    userId: id(),
    byId: id(),
    reason: { type: String, default: '', maxlength: 300 },
    deadline: { type: Date, required: true },
    status: { type: String, enum: ['waiting', 'answered', 'missed', 'cancelled'], default: 'waiting' },
    reminded: { type: Boolean, default: false }, // przypomnienie na PV godzinę przed końcem terminu
    messageId: { type: String, default: null }, // wiadomość w tickecie
    boardId: { type: String, default: null }, // karta na #summons
  },
  { timestamps: true },
);
summons.index({ guildId: 1, code: 1 }, { unique: true });
summons.index({ status: 1, deadline: 1 });
summons.index({ guildId: 1, userId: 1, status: 1 });

// podanie na sprzedawcę (application) albo odwołanie (appeal) – decyzja administracji w tickecie
const request = new Schema(
  {
    guildId: id(),
    kind: { type: String, enum: ['application', 'appeal'], required: true },
    userId: id(),
    limitGr: grosze(), // o jaki limit prosi (application)
    lists: { type: [String], default: [] }, // z jakich list się odwołuje (appeal)
    status: { type: String, enum: ['open', 'accepted', 'rejected'], default: 'open' },
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    reason: { type: String, default: '', maxlength: 300 },
  },
  { timestamps: true },
);
request.index({ guildId: 1, userId: 1, kind: 1, createdAt: -1 });

module.exports = {
  SellerCheck: model('SellerCheck', check), ListEntry: model('ListEntry', entry), ScamReport: model('ScamReport', report),
  Summons: model('Summons', summons), Request: model('Request', request),
};
