// 🧨 Anatrade™︲ustawienia serwera: role, kategorie, kanały, panele i rekordy
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    cennikSeeded: { type: Boolean, default: false }, // cenniki z config.js wpisane do bazy (robi się to raz)
    records: { lc: { count: { type: Number, default: 0 }, day: { type: String, default: '' } } }, // rekord LC w jeden dzień
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego podsumowania dnia
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
