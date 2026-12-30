// 🐒 JungleExchange︲ochrona serwera: kwarantanna (komu bot zabrał rangi i jakie, żeby dało się je oddać) i kopie serwera (kanały, rangi, uprawnienia)
const { Schema, model } = require('mongoose');
const { id } = require('./wspolne.js');

const quarantine = new Schema(
  {
    guildId: id(),
    userId: id(),
    userTag: { type: String, default: '' },
    roles: [String], // rangi, które wracają po „Oddaj Rangi”
    reason: { type: String, default: '', maxlength: 200 },
    by: { type: String, default: null }, // null = bot
  },
  { timestamps: true },
);
quarantine.index({ guildId: 1, userId: 1 }, { unique: true });

const backup = new Schema(
  {
    guildId: id(),
    sig: { type: String, default: '' }, // odcisk układu – bez zmian na serwerze kopia tylko się odświeża
    at: { type: Date, default: Date.now },
    roles: { type: [Schema.Types.Mixed], default: [] },
    channels: { type: [Schema.Types.Mixed], default: [] },
    members: { type: Schema.Types.Mixed, default: {} }, // { idRangi: [idOsoby] }
    keys: { type: Schema.Types.Mixed, default: {} }, // które kanały i rangi są bota: { roles, categories, channels }
  },
  { minimize: false },
);
backup.index({ guildId: 1, at: -1 });

module.exports = { Quarantine: model('Quarantine', quarantine), Backup: model('Backup', backup) };
