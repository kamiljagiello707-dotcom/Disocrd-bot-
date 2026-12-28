// 🦀 CrabCommunity︲społeczność: profile (poziom, muszelki, urodziny), aktywność, zaproszenia i konkursy
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const liczba = () => ({ type: Number, default: 0, min: 0 });
const DZIEN = /^\d{4}-\d{2}-\d{2}$/;

// jedna osoba = jeden profil
const profile = new Schema(
  {
    guildId: id(),
    userId: id(),
    xp: liczba(),
    level: liczba(), // ostatni ogłoszony poziom (karta „Nowy Poziom” leci tylko raz)
    messages: liczba(),
    voiceMin: liczba(),
    // aktywność w tym tygodniu (week = poniedziałek; inny tydzień = liczymy od zera)
    week: { type: String, default: '' },
    weekXp: liczba(),
    prevWeek: { type: String, default: '' }, // poprzedni tydzień tej osoby – z niego bot wybiera Kraba Tygodnia
    prevWeekXp: liczba(),
    // muszelki
    shells: liczba(),
    streak: liczba(), // ile dni z rzędu odebrana nagroda
    dailyDay: { type: String, default: '' }, // kiedy ostatnio (dzień w strefie serwera)
    fishAt: { type: Date, default: null },
    flipAt: { type: Date, default: null },
    boostUntil: { type: Date, default: null }, // „Podwójny XP” ze sklepiku
    boostAt: { type: Date, default: null }, // ostatnia nagroda za boost serwera
    // urodziny
    birthday: { type: String, default: '', match: /^(\d{2}-\d{2})?$/ }, // MM-DD
    birthdayYear: { type: Number, default: 0 }, // w którym roku były już życzenia
    birthdayDay: { type: String, default: '' }, // rola urodzinowa wisi od tego dnia
    birthdaySetAt: { type: Date, default: null },
  },
  { timestamps: true },
);
profile.index({ guildId: 1, userId: 1 }, { unique: true });
profile.index({ guildId: 1, xp: -1 });
profile.index({ guildId: 1, shells: -1 });
profile.index({ guildId: 1, week: 1, weekXp: -1 });
profile.index({ guildId: 1, prevWeek: 1, prevWeekXp: -1 });
profile.index({ guildId: 1, birthday: 1 });

// aktywność całego serwera dzień po dniu
const dayStat = new Schema({ guildId: id(), day: { type: String, required: true, match: DZIEN }, messages: liczba(), voiceMin: liczba(), users: [String] });
dayStat.index({ guildId: 1, day: 1 }, { unique: true });

// #liczenie: ostatnia liczba i rekord
const counting = new Schema({ guildId: { ...id(), unique: true }, value: liczba(), lastUserId: { type: String, default: '' }, record: liczba() }, { timestamps: true });

// kto kogo zaprosił (jedno wejście = jeden wpis; ponowne wejście nadpisuje)
const join = new Schema(
  {
    guildId: id(),
    userId: id(),
    inviterId: { type: String, default: null }, // null = nieznane / vanity
    code: { type: String, default: '' },
    fake: { type: Boolean, default: false },
    left: { type: Boolean, default: false },
    joinedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true },
);
join.index({ guildId: 1, userId: 1 }, { unique: true });
join.index({ guildId: 1, inviterId: 1 });
join.index({ guildId: 1, joinedAt: 1 });
join.index({ guildId: 1, leftAt: 1 });
// bonus = ręcznie dodane/odjęte zaproszenia (/zaproszenia)
const bonus = new Schema({ guildId: id(), userId: id(), bonus: { type: Number, default: 0 } }, { timestamps: true });
bonus.index({ guildId: 1, userId: 1 }, { unique: true });

const giveaway = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    prize: { type: String, required: true, maxlength: 120 },
    winners: { type: Number, default: 1, min: 1 },
    minLevel: liczba(), // od którego poziomu można dołączyć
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

module.exports = {
  Profile: model('Profile', profile), DayStat: model('DayStat', dayStat), Counting: model('Counting', counting), InviteJoin: model('InviteJoin', join), InviteBonus: model('InviteBonus', bonus), Giveaway: model('Giveaway', giveaway),
};
