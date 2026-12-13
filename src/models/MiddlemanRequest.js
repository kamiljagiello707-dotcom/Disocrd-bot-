const { Schema, model } = require('mongoose');

const historySchema = new Schema({ action: String, by: String, note: String, at: { type: Date, default: Date.now } }, { _id: false });

const middlemanSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    requesterId: { type: String, required: true },
    otherPartyId: { type: String, required: true },
    subject: { type: String, required: true, maxlength: 200 },
    value: { type: String, required: true, maxlength: 60 },
    details: { type: String, maxlength: 1000, default: '' },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    assignedTo: { type: String, default: null },
    status: { type: String, enum: ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'], default: 'pending' },
    // zakończenie wymaga potwierdzenia obu stron i middlemana
    confirmations: {
      requester: { type: Date, default: null },
      otherParty: { type: Date, default: null },
      middleman: { type: Date, default: null },
    },
    history: { type: [historySchema], default: [] },
    completedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

middlemanSchema.index({ guildId: 1, number: 1 }, { unique: true });
middlemanSchema.index({ guildId: 1, status: 1 });
middlemanSchema.index({ channelId: 1 }, { sparse: true });

module.exports = model('MiddlemanRequest', middlemanSchema);
