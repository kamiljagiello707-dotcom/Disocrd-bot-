// 🏴‍☠️ PiratShop︲ustawienia serwera zapisane przez /setup: role, kategorie, kanały i miejsca paneli
const { Schema, model } = require('mongoose');
const { SNOWFLAKE } = require('./wspolne.js');

const panelSchema = new Schema(
  {
    channelId: { type: String, required: true, match: SNOWFLAKE },
    messageId: { type: String, required: true, match: SNOWFLAKE },
  },
  { _id: false },
);

const guildSchema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: SNOWFLAKE },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: panelSchema, default: {} },
  },
  { timestamps: true, versionKey: false, collection: 'guilds' },
);

module.exports = model('Guild', guildSchema);
