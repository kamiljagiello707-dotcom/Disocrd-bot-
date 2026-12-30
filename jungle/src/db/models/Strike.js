// 🐒 JungleExchange︲upomnienia z czatu (linki, reklamy, handel, spam, groźne pliki) – z nich bot liczy, kiedy dać przerwę. Po 7 dniach wpis znika sam.
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const strike = new Schema({
  guildId: id(),
  userId: id(),
  kind: { type: String, required: true, enum: ['reklama', 'everyone', 'link', 'handel', 'spam', 'plik', 'scam'] },
  points: { type: Number, default: 1, min: 1, max: 10 },
  text: { type: String, default: '', maxlength: 500 },
  createdAt: { type: Date, default: Date.now, expires: '7d' },
});
strike.index({ guildId: 1, userId: 1, createdAt: -1 });

module.exports = model('Strike', strike);
