// 🌴 BeachShop︲promocje, „Powiadom Mnie” i pingi, które zaraz znikną
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

// zniżka na czas: cała oferta, kategoria, oferta albo jeden produkt (itemKey: '' = wszystko)
const promo = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{6}$/ },
    name: { type: String, required: true, maxlength: 60 },
    itemKey: { type: String, default: '' },
    itemName: { type: String, default: '', maxlength: 100 }, // nazwa z chwili startu (zostaje na karcie, gdy ktoś usunie ofertę)
    pct: { type: Number, required: true, min: 1, max: 90 },
    endAt: { type: Date, required: true },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    closed: { type: Boolean, default: false }, // karta na kanale jest już przerobiona na zakończoną
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    createdBy: id(),
  },
  { timestamps: true },
);
promo.index({ guildId: 1, code: 1 }, { unique: true });
promo.index({ guildId: 1, itemKey: 1 }, { unique: true, partialFilterExpression: { status: 'active' } }); // na jedną rzecz jedna promocja naraz
promo.index({ guildId: 1, status: 1, closed: 1, endAt: 1 });

// klient czeka na wyprzedany produkt (jedna wiadomość na PV po dostawie; po 90 dniach wpis znika sam)
const waiter = new Schema({ guildId: id(), userId: id(), itemKey: { type: String, required: true } }, { timestamps: true });
waiter.index({ guildId: 1, userId: 1, itemKey: 1 }, { unique: true });
waiter.index({ guildId: 1, itemKey: 1 });
waiter.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

const ghostPing = new Schema({ guildId: id(), channelId: id(), messageId: id() }, { timestamps: true });
ghostPing.index({ messageId: 1 }, { unique: true });
ghostPing.index({ guildId: 1, createdAt: 1 });

module.exports = { Promo: model('Promo', promo), Waiter: model('Waiter', waiter), GhostPing: model('GhostPing', ghostPing) };
