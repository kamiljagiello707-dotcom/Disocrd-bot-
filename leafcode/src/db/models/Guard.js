const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const quarantine = new Schema(
  {
    guildId: id(),
    userId: id(),
    userTag: { type: String, default: '' },
    roles: [String],
    reason: { type: String, default: '', maxlength: 200 },
    by: { type: String, default: null },
  },
  { timestamps: true },
);
quarantine.index({ guildId: 1, userId: 1 }, { unique: true });

const backup = new Schema(
  {
    guildId: id(),
    sig: { type: String, default: '' },
    at: { type: Date, default: Date.now },
    roles: { type: [Schema.Types.Mixed], default: [] },
    channels: { type: [Schema.Types.Mixed], default: [] },
    members: { type: Schema.Types.Mixed, default: {} },
    keys: { type: Schema.Types.Mixed, default: {} },
  },
  { minimize: false },
);
backup.index({ guildId: 1, at: -1 });

module.exports = { Quarantine: model('Quarantine', quarantine), Backup: model('Backup', backup) };
