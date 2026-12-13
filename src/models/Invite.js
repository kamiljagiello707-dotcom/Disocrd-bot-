const { Schema, model } = require('mongoose');

// Jeden wpis na każde wejście użytkownika na serwer
const inviteSchema = new Schema(
  {
    guildId: { type: String, required: true },
    userId: { type: String, required: true }, // kto dołączył
    inviterId: { type: String, default: null }, // kto zaprosił (null = nieznany / vanity)
    code: { type: String, default: null },
    left: { type: Boolean, default: false },
    fake: { type: Boolean, default: false }, // konto młodsze niż 7 dni
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true },
);

inviteSchema.index({ guildId: 1, inviterId: 1, left: 1 });
inviteSchema.index({ guildId: 1, userId: 1, joinedAt: -1 });

module.exports = model('Invite', inviteSchema);
