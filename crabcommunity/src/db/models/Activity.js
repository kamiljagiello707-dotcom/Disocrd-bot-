// 🦀 CrabCommunity︲to, co dzieje się na serwerze: ankiety, wydarzenia, szukam do gry, własne pokoje, memy, skrzynie i role na czas
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const karta = { guildId: id(), channelId: id(), messageId: { type: String, default: null }, userId: id() };

const poll = new Schema(
  {
    ...karta,
    question: { type: String, required: true, maxlength: 200 },
    options: [{ _id: false, label: { type: String, required: true, maxlength: 80 }, votes: [String] }],
    endAt: { type: Date, required: true },
    status: { type: String, enum: ['open', 'ended'], default: 'open' },
  },
  { timestamps: true },
);
poll.index({ guildId: 1, messageId: 1 });
poll.index({ guildId: 1, status: 1, endAt: 1 });

const event = new Schema(
  {
    ...karta,
    title: { type: String, required: true, maxlength: 80 },
    text: { type: String, default: '', maxlength: 600 },
    place: { type: String, default: '', maxlength: 100 },
    startAt: { type: Date, required: true },
    limit: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    going: [String],
    status: { type: String, enum: ['open', 'live', 'ended', 'canceled'], default: 'open' },
    remindedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
event.index({ guildId: 1, messageId: 1 });
event.index({ guildId: 1, status: 1, startAt: 1 });

const lfg = new Schema(
  {
    ...karta,
    game: { type: String, required: true, maxlength: 40 },
    text: { type: String, default: '', maxlength: 200 },
    slots: { type: Number, required: true, min: 1, max: 20 }, // ile osób brakuje (bez autora)
    when: { type: String, default: '', maxlength: 60 },
    joined: [String],
    endAt: { type: Date, required: true },
    status: { type: String, enum: ['open', 'full', 'ended'], default: 'open' },
  },
  { timestamps: true },
);
lfg.index({ guildId: 1, messageId: 1 });
lfg.index({ guildId: 1, status: 1, endAt: 1 });

// własny pokój głosowy (channelId = kanał); znika, gdy zrobi się pusty – także po restarcie
const room = new Schema({ guildId: id(), channelId: { ...id(), unique: true }, ownerId: id(), locked: { type: Boolean, default: false }, hidden: { type: Boolean, default: false }, panelId: { type: String, default: null } }, { timestamps: true });
room.index({ guildId: 1 });
// ustawienia, z którymi czyjś pokój powstaje następnym razem
const roomPref = new Schema({ guildId: id(), userId: id(), name: { type: String, default: '', maxlength: 60 }, limit: { type: Number, default: 0, min: 0, max: 99 } });
roomPref.index({ guildId: 1, userId: 1 }, { unique: true });

// mem z #memy – co poniedziałek wygrywa ten z największą liczbą 🔥
const meme = new Schema({ ...karta, votes: { type: Number, default: 0, min: 0 }, image: { type: String, default: '' }, done: { type: Boolean, default: false } }, { timestamps: true });
meme.index({ guildId: 1, messageId: 1 }, { unique: true });
meme.index({ guildId: 1, done: 1, votes: -1 });

// skrzynia z muszelkami na czacie (kto pierwszy, ten lepszy)
const chest = new Schema({ guildId: id(), channelId: id(), messageId: { type: String, default: null }, amount: { type: Number, required: true, min: 1 }, takenBy: { type: String, default: null }, endAt: { type: Date, required: true } }, { timestamps: true });
chest.index({ guildId: 1, takenBy: 1, endAt: 1 });

// rola na czas (VIP i kolory ze sklepiku) – po terminie bot ją zdejmuje
const tempRole = new Schema({ guildId: id(), userId: id(), role: { type: String, required: true }, until: { type: Date, required: true } }, { timestamps: true });
tempRole.index({ guildId: 1, userId: 1, role: 1 }, { unique: true });
tempRole.index({ guildId: 1, until: 1 });

module.exports = {
  Poll: model('Poll', poll), Event: model('Event', event), Lfg: model('Lfg', lfg), Room: model('Room', room), RoomPref: model('RoomPref', roomPref), Meme: model('Meme', meme), Chest: model('Chest', chest), TempRole: model('TempRole', tempRole),
};
