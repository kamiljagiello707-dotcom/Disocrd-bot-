// 🍂 LeafCode︲hosting klientów (modules/hosting.js): do kiedy jest opłacony i czy działa
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const schema = new Schema(
  {
    guildId: id(),
    code: { type: String, required: true, match: /^[A-Z0-9]{8}$/ },
    userId: id(),
    name: { type: String, required: true, maxlength: 60 }, // nazwa bota albo strony
    serverId: { type: String, default: '', maxlength: 60 }, // dane z panelu hostingu – wpisuje je zespół
    uuid: { type: String, default: '', maxlength: 60 },
    status: { type: String, enum: ['active', 'suspended', 'deleted'], default: 'active' },
    expiresAt: { type: Date, required: true },
    suspendedAt: { type: Date, default: null }, // od tej chwili liczy się czas na przedłużenie (config.hosting.graceDays)
    deletedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null }, // zespół uruchomił serwer (dopiero od wtedy liczy się pierwszy okres)
    reminded: { type: Number, default: 0 }, // ostatnie przypomnienie: ile dni przed końcem (0 = jeszcze żadnego)
    // opłacone okresy; ref = ID ticketa, więc to samo zamówienie nie doliczy dni drugi raz
    periods: [{ _id: false, ref: String, days: Number, at: { type: Date, default: Date.now } }],
    card: { type: new Schema({ channelId: String, messageId: String }, { _id: false }), default: null }, // wisząca karta „wygasa” albo „wygasł”
    task: { type: new Schema({ kind: String, channelId: String, messageId: String }, { _id: false }), default: null }, // zadanie, którego zespół jeszcze nie zrobił
  },
  { timestamps: true },
);
schema.index({ guildId: 1, code: 1 }, { unique: true });
schema.index({ guildId: 1, userId: 1, status: 1 });
schema.index({ guildId: 1, status: 1, expiresAt: 1 });
module.exports = model('Hosting', schema);
