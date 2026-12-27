// 🍊 OrangeStore︲podania z #rekrutacja (Pomocnik, Sprzedawca, Media) i decyzja administracji
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    userId: id(),
    userTag: { type: String, default: '' },
    position: { type: String, required: true, match: /^[a-z0-9_-]{2,20}$/ }, // id z config.recruit.positions
    age: { type: Number, default: 0, min: 0 },
    lc: { type: Number, default: 0, min: 0 }, // legit checki podane w formularzu
    followers: { type: Number, default: 0, min: 0 }, // obserwujący podani w formularzu na Media
    proofs: [{ _id: false, url: String, name: String }], // screeny legitek na #dowody
    ticketCode: { type: String, default: '' },
    // closed = ticket zamknięty bez decyzji (np. ktoś się rozmyślił) – następne podanie można wysłać od razu
    status: { type: String, enum: ['open', 'accepted', 'rejected', 'closed'], default: 'open' },
    decidedBy: { type: String, default: null },
    decidedAt: { type: Date, default: null },
    reason: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);
schema.index({ guildId: 1, userId: 1, status: 1 });
module.exports = model('Application', schema);
