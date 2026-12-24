// 🛡️ SecurityMm™︲ustawienia serwera: role, kategorie, kanały, panele i opcje z Panelu Admina
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    settings: { type: Map, of: Schema.Types.Mixed, default: {} }, // opcje z Panelu Admina (services/ustawienia.js)
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu dnia
    weeklySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu tygodnia
    remindedWeek: { type: String, default: '' }, // YYYY-MM-DD ostatniego przypomnienia o rozliczeniu
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
