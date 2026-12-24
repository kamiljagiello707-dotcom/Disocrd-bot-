// 🛡️ SecurityMm™︲legit checki: karta na #legit-check po każdej udanej transakcji + oceny obu stron
const { Schema, model } = require('mongoose');
const { id, grosze } = require('./wspolne.js');

const ocena = new Schema({ stars: { type: Number, min: 1, max: 5, required: true }, text: { type: String, default: '', maxlength: 300 }, at: { type: Date, default: Date.now } }, { _id: false });
const schema = new Schema(
  {
    guildId: id(),
    number: { type: Number, required: true, min: 1 },
    dealCode: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    kind: { type: String, enum: ['mm', 'swap'], default: 'mm' },
    mmId: id(),
    buyerId: id(),
    sellerId: id(),
    item: { type: String, required: true, maxlength: 200 },
    item2: { type: String, default: '', maxlength: 200 },
    amountGr: grosze(),
    method: { type: String, default: '', maxlength: 60 },
    both: { type: Boolean, default: true }, // potwierdziły obie strony (false = sprzedający nie odpisał w terminie)
    ratings: { buyer: { type: ocena, default: null }, seller: { type: ocena, default: null } },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, number: 1 }, { unique: true });
schema.index({ guildId: 1, dealCode: 1 }, { unique: true });
schema.index({ guildId: 1, mmId: 1 });
schema.index({ guildId: 1, buyerId: 1 });
schema.index({ guildId: 1, sellerId: 1 });
module.exports = model('LegitCheck', schema);
