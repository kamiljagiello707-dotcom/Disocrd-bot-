// Ustawienia serwera: ID ról, kanałów, kategorii i wiadomości paneli.
const { Schema, model } = require('mongoose');

module.exports = model(
  'GuildConfig',
  new Schema(
    {
      guildId: { type: String, required: true, unique: true },
      role: { type: Map, of: String, default: {} },
      kanaly: { type: Map, of: String, default: {} },
      kategorie: { type: Map, of: String, default: {} },
      panele: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
      setupAt: Date,
    },
    { timestamps: true },
  ),
);
