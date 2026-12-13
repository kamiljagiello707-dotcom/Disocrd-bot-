const { Schema, model } = require('mongoose');

const eventSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    name: { type: String, required: true, maxlength: 80 },
    description: { type: String, maxlength: 1000, default: '' },
    prize: { type: String, maxlength: 100, default: '' },
    prizeAmount: { type: Number, default: 0, min: 0 }, // grosze – zwycięzcy dostają wypłatę do zatwierdzenia
    winnersCount: { type: Number, default: 1, min: 0, max: 50 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: { type: String, enum: ['planned', 'active', 'ended', 'cancelled'], default: 'planned' },
    participants: { type: [String], default: [] },
    winners: { type: [String], default: [] },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    createdBy: { type: String, default: null },
  },
  { timestamps: true },
);

eventSchema.index({ guildId: 1, number: 1 }, { unique: true });
eventSchema.index({ guildId: 1, status: 1, startsAt: 1 });

module.exports = model('Event', eventSchema);
