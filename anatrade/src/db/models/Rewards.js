// 💧 Anatrade™︲promocje, kody rabatowe, konkursy, drop, nagrody, głosy „czy legit” i klucze przenoszenia danych
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const kod = (n) => ({ type: String, required: true, match: new RegExp(`^[A-Z0-9]{${n}}$`) });

// promocja: przy kursie % = więcej kaski, przy pozycjach z ceną % = taniej; start i koniec liczone od dat z bazy
const promo = new Schema(
  {
    guildId: id(),
    code: kod(6),
    pct: { type: Number, required: true, min: 1, max: 90 },
    target: { type: String, default: '' }, // klucz cennika ('' = wszystkie)
    status: { type: String, enum: ['scheduled', 'active', 'ended'], default: 'scheduled' },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    createdBy: id(),
    endedBy: { type: String, default: null },
  },
  { timestamps: true },
);
promo.index({ guildId: 1, code: 1 }, { unique: true });
promo.index({ guildId: 1, status: 1, endAt: 1 });

// kod rabatowy: jedna osoba = jedno użycie; ownerId = kod z dropa, działa tylko dla tej osoby
const discountCode = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9_-]{2,20}$/ },
    pct: { type: Number, required: true, min: 1, max: 90 },
    maxUses: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    uses: { type: Number, default: 0, min: 0 },
    usedBy: [String],
    ownerId: { type: String, default: null },
    source: { type: String, enum: ['admin', 'drop'], default: 'admin' },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    createdBy: id(),
  },
  { timestamps: true },
);
discountCode.index({ guildId: 1, code: 1 }, { unique: true });
discountCode.index({ guildId: 1, active: 1, source: 1 });

// konkurs = losowanie na koniec • drop = szybki drop od administracji: wygrywają pierwsze osoby, które klikną
const giveaway = new Schema(
  {
    guildId: id(),
    code: kod(6),
    kind: { type: String, enum: ['konkurs', 'drop'], default: 'konkurs' },
    prize: { type: String, required: true, maxlength: 120 },
    kasa: { type: Number, default: 0, min: 0 }, // > 0 = zwycięzcy dostają kaskę do odebrania na tickecie
    winners: { type: Number, default: 1, min: 1 },
    endAt: { type: Date, required: true },
    channelId: id(),
    messageId: { type: String, default: null },
    entrants: [String],
    winnerIds: [String],
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    announced: { type: Boolean, default: false }, // wyniki ogłoszone i nagrody rozdane (po restarcie bot dokończy)
    createdBy: id(),
  },
  { timestamps: true },
);
giveaway.index({ guildId: 1, code: 1 }, { unique: true });
giveaway.index({ guildId: 1, kind: 1, status: 1, endAt: 1 });

// jedno losowanie z #drop (przerwa między losowaniami, statystyki)
const dropRoll = new Schema(
  {
    guildId: id(),
    userId: id(),
    rewardId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ['nic', 'kod', 'kasa'], required: true },
    ref: { type: String, default: '' }, // kod rabatowy albo kod nagrody
  },
  { timestamps: true },
);
dropRoll.index({ guildId: 1, userId: 1, createdAt: -1 });

// nagroda do odebrania na tickecie „Odbiór Nagrody” (drop, konkurs, zaproszenia, administracja)
const reward = new Schema(
  {
    guildId: id(),
    code: kod(8),
    userId: id(),
    source: { type: String, enum: ['drop', 'zapro', 'konkurs', 'admin'], required: true },
    ref: { type: String, default: undefined }, // np. „zapro:5” – ten sam próg przepada tylko raz
    label: { type: String, required: true, maxlength: 120 },
    kasa: { type: Number, default: 0, min: 0 }, // 0 = inna nagroda niż kaska (np. Nitro)
    status: { type: String, enum: ['waiting', 'ticket', 'given', 'expired'], default: 'waiting' },
    expiresAt: { type: Date, default: null },
    ticketCode: { type: String, default: null },
    givenBy: { type: String, default: null },
    givenAt: { type: Date, default: null },
  },
  { timestamps: true },
);
reward.index({ guildId: 1, code: 1 }, { unique: true });
reward.index({ guildId: 1, userId: 1, status: 1 });
reward.index({ guildId: 1, userId: 1, ref: 1 }, { unique: true, partialFilterExpression: { ref: { $type: 'string' } } });

// reakcja na #zaznacz-reakcję: jedna osoba = jeden głos (można go zmienić); ✖ bez dowodu do dueAt = przerwa
const legitVote = new Schema(
  {
    guildId: id(),
    userId: id(),
    vote: { type: String, enum: ['tak', 'nie'], required: true },
    reason: { type: String, default: '', maxlength: 500 },
    proofs: [{ _id: false, url: String, name: String }],
    dueAt: { type: Date, default: null }, // do kiedy trzeba dodać dowód (null = dowód jest albo reakcja ✔)
    askChannelId: { type: String, default: null }, // „Dodaj Dowód” pod panelem (znika po dowodzie albo po czasie)
    askMessageId: { type: String, default: null },
  },
  { timestamps: true },
);
legitVote.index({ guildId: 1, userId: 1 }, { unique: true });
legitVote.index({ guildId: 1, vote: 1 });
legitVote.index({ guildId: 1, dueAt: 1 });

// klucz przenoszenia: stare konto go tworzy, nowe konto go wpisuje i dostaje całą historię (jeden klucz = jedno użycie)
const transfer = new Schema({ guildId: id(), userId: id(), key: kod(12), expiresAt: { type: Date, required: true } }, { timestamps: true });
transfer.index({ guildId: 1, userId: 1 }, { unique: true });
transfer.index({ key: 1 }, { unique: true });

module.exports = {
  Promo: model('Promo', promo), DiscountCode: model('DiscountCode', discountCode), Giveaway: model('Giveaway', giveaway), DropRoll: model('DropRoll', dropRoll),
  Reward: model('Reward', reward), LegitVote: model('LegitVote', legitVote), Transfer: model('Transfer', transfer),
};
