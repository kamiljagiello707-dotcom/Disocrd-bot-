// 🦀 CrabCommunity︲ustawienia serwera: role, kategorie, kanały, panele i opcje z Panelu Ownera
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    settings: { type: Map, of: Schema.Types.Mixed, default: {} }, // services/ustawienia.js
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
