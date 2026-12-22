// 📢 Reklamuj™︲cennik i reklamy: własny kanał klienta albo pojedynczy wpis, pingi i data końca (wszystkie terminy liczą się z bazy)
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const PINGI = ['none', 'here', 'everyone'];

// pozycja cennika (startowe z config.js, potem zmieniane na Discordzie)
const pack = new Schema(
  {
    guildId: id(),
    key: { type: String, required: true, match: /^[A-Za-z0-9]{2,24}$/ },
    category: { type: String, required: true }, // id kategorii z config.cennik
    name: { type: String, required: true, maxlength: 60 },
    priceGr: grosze(1),
    days: { type: Number, default: 0, min: 0, max: 365 },
    ping: { type: String, enum: PINGI, default: 'none' },
    pings: { type: Number, default: 0, min: 0, max: 60 },
    effect: { type: String, enum: ['', 'ping', 'top'], default: '' }, // dodatki: co daje
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
pack.index({ guildId: 1, key: 1 }, { unique: true });
pack.index({ guildId: 1, category: 1, order: 1 });

// kopia banera klienta: wiadomość na #dowody (link do zdjęcia bot bierze zawsze świeży, stare wygasają po dobie)
const plik = new Schema({ channelId: String, messageId: String, name: String }, { _id: false });

const ad = new Schema(
  {
    guildId: id(),
    number: { type: Number, default: 0, min: 0 }, // numer nadany przy publikacji
    code: { type: String, required: true, match: /^[A-Za-z0-9]{8}$/ },
    userId: id(),
    sellerId: { type: String, default: null },
    ticketCode: { type: String, default: '' },
    kind: { type: String, enum: ['channel', 'post'], required: true },
    packageKey: { type: String, default: '' },
    title: { type: String, required: true, maxlength: 120 }, // „Własny Kanał Tydzień”
    // serwer klienta (z linku zaproszenia)
    invite: { type: String, required: true, match: /^[A-Za-z0-9-]{2,64}$/ },
    serverId: { type: String, default: '' },
    serverName: { type: String, default: '', maxlength: 120 },
    serverIcon: { type: String, default: '' },
    membersStart: { type: Number, default: 0 },
    membersLast: { type: Number, default: 0 },
    // treść
    text: { type: String, required: true, maxlength: 2000 },
    banner: { type: plik, default: null },
    // przebieg
    status: { type: String, enum: ['draft', 'active', 'ended'], default: 'draft' }, // draft = zamówiona, czeka na wpłatę
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    days: { type: Number, required: true, min: 1, max: 1000 },
    startAt: { type: Date, default: null },
    endAt: { type: Date, default: null },
    pings: [{ type: String, enum: ['here', 'everyone'] }], // opłacone pingi po kolei, np. ['everyone', 'everyone']
    pingsDone: { type: Number, default: 0, min: 0 }, // ile z nich już poszło
    nextPingAt: { type: Date, default: null },
    lastPingAt: { type: Date, default: null },
    top: { type: Boolean, default: false }, // dodatek „Kanał Na Samej Górze”
    remindedAt: { type: Date, default: null }, // PV „kończy się reklama” wysłane
    inviteCheckedAt: { type: Date, default: null },
    inviteBadAt: { type: Date, default: null }, // od kiedy link nie działa
    // zmiana treści czekająca na akceptację (#zmiany-w-reklamach)
    edit: {
      type: new Schema({ text: String, invite: String, banner: { type: plik, default: null }, at: Date, channelId: String, messageId: String }, { _id: false }),
      default: null,
    },
    endedAt: { type: Date, default: null },
    endReason: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
ad.index({ guildId: 1, code: 1 }, { unique: true });
ad.index({ guildId: 1, userId: 1, status: 1 });
ad.index({ guildId: 1, status: 1, endAt: 1 });
ad.index({ channelId: 1 }, { sparse: true });
ad.index({ guildId: 1, lastPingAt: -1 });
ad.index({ guildId: 1, ticketCode: 1 });

module.exports = { Package: model('Package', pack), Ad: model('Ad', ad), PINGI };
