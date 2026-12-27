// 🍦 VanilaStore︲konkursy, głosy „czy legit” i klucze przenoszenia
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const kod = (n) => ({ type: String, required: true, match: new RegExp(`^[A-Z0-9]{${n}}$`) });

const giveaway = new Schema(
  {
    guildId: id(),
    code: kod(6),
    prize: { type: String, required: true, maxlength: 120 },
    winners: { type: Number, default: 1, min: 1 },
    endAt: { type: Date, required: true },
    channelId: id(),
    messageId: { type: String, default: null },
    entrants: [String],
    winnerIds: [String],
    droppedIds: [String], // wygrały, ale nie odebrały nagrody – przy nowym losowaniu są pomijane
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    announced: { type: Boolean, default: false }, // wyniki ogłoszone (po restarcie bot dokończy)
    createdBy: id(),
  },
  { timestamps: true },
);
giveaway.index({ guildId: 1, code: 1 }, { unique: true });
giveaway.index({ guildId: 1, status: 1, endAt: 1 });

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
  Giveaway: model('Giveaway', giveaway), LegitVote: model('LegitVote', legitVote), Transfer: model('Transfer', transfer),
};
