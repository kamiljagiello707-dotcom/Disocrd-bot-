const { Schema, model } = require('mongoose');

// Zwykłe tickety (wymiana / pomoc / inne) oraz zgłoszenia rekrutacyjne (type: recruitment)
const ticketSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    type: { type: String, enum: ['ticket', 'recruitment'], default: 'ticket' },
    category: { type: String, required: true },
    ownerId: { type: String, required: true },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    claimedBy: { type: String, default: null },
    members: { type: [String], default: [] },
    answers: { type: Map, of: String, default: {} },
    status: { type: String, enum: ['open', 'closed', 'pending', 'accepted', 'rejected'], default: 'open' },
    closedBy: { type: String, default: null },
    closedAt: { type: Date, default: null },
    reason: { type: String, default: null },
  },
  { timestamps: true },
);

ticketSchema.index({ guildId: 1, type: 1, number: 1 }, { unique: true });
ticketSchema.index({ guildId: 1, ownerId: 1, status: 1 });
ticketSchema.index({ channelId: 1 }, { sparse: true });

module.exports = model('Ticket', ticketSchema);
