const { Schema, model } = require('mongoose');

// Zgłoszenia oszustów – publikowane dopiero po weryfikacji moderatora
const scamReportSchema = new Schema(
  {
    guildId: { type: String, required: true },
    number: { type: Number, required: true },
    reporterId: { type: String, required: true },
    suspectId: { type: String, required: true },
    description: { type: String, required: true, maxlength: 1000 },
    evidence: { type: [String], default: [] },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    publicSummary: { type: String, maxlength: 500, default: '' },
    reviewedBy: { type: String, default: null },
    reviewNote: { type: String, maxlength: 300, default: '' },
    staffMessageId: { type: String, default: null },
    publishedMessageId: { type: String, default: null },
  },
  { timestamps: true },
);

scamReportSchema.index({ guildId: 1, number: 1 }, { unique: true });
scamReportSchema.index({ guildId: 1, suspectId: 1, status: 1 });

module.exports = model('ScamReport', scamReportSchema);
