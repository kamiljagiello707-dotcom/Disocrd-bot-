const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    userTag: { type: String, default: '' },
    position: { type: String, required: true, match: /^[a-z0-9_-]{2,20}$/ },
    age: { type: Number, default: 0, min: 0 },
    lc: { type: Number, default: 0, min: 0 },
    proofs: [{ _id: false, url: String, name: String }],
    ticketCode: { type: String, default: '' },
    status: { type: String, enum: ['open', 'accepted', 'rejected', 'closed'], default: 'open' },
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    reason: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1, status: 1 });
module.exports = model('Application', schema);
