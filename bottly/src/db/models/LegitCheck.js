const { Schema, model } = require('mongoose');

const lcSchema = new Schema(
  {
    guildId: { type: String, required: true },
    num: { type: Number, required: true },
    userId: { type: String, required: true },
    sprzedawcaId: String,
    tresc: String,
    kwota: { type: Number, default: null },
    auto: { type: Boolean, default: false },
    ticketNum: Number,
    channelId: String,
    messageId: String,
  },
  { timestamps: true },
);
lcSchema.index({ guildId: 1, num: 1 }, { unique: true });
lcSchema.index({ guildId: 1, createdAt: -1 });

module.exports = model('LegitCheck', lcSchema);
