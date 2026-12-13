const { Schema, model } = require('mongoose');

// type: invites (zaproszenia), messages (aktywność na czacie), exchanges (zrealizowane wymiany), manual (zalicza obsługa)
const taskSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    title: { type: String, required: true, maxlength: 80 },
    description: { type: String, maxlength: 500, default: '' },
    type: { type: String, enum: ['invites', 'messages', 'exchanges', 'manual'], required: true },
    target: { type: Number, required: true, min: 1 },
    reward: { type: String, maxlength: 100, default: '' },
    rewardPoints: { type: Number, default: 0, min: 0 }, // punkty polowania
    rewardAmount: { type: Number, default: 0, min: 0 }, // grosze – wypłata do zatwierdzenia
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, default: null },
    maxCompletions: { type: Number, default: 0, min: 0 }, // 0 = bez limitu
    completions: { type: Number, default: 0, min: 0 },
    createdBy: { type: String, default: null },
  },
  { timestamps: true },
);

taskSchema.index({ guildId: 1, number: 1 }, { unique: true });
taskSchema.index({ guildId: 1, status: 1, type: 1 });

module.exports = model('Task', taskSchema);
