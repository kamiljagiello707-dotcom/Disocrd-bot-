// 🐼 PandaShop︲NAGRODY do odebrania (kasa z dropa, za zapro, z konkursu): zapis w bazie z kodem i datą ważności,
// odbiór na tickecie „Odbierz Nagrodę” (tam sprzedawca klika „Wydaj Nagrodę”). Po terminie nagroda sama wygasa.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const kasa = require('./kasa.js');
const { Nagroda } = require('../db/models');
const { log } = require('../logs.js');

const DZIEN = 24 * 60 * 60 * 1000;
const ZRODLO = { drop: 'Drop', zapro: 'Nagrody Za Zapro', konkurs: 'Konkurs', admin: 'Administracja' };

// nowa nagroda (unikalny 8-znakowy kod; przy kolizji losuje dalej)
async function daj(guild, { userId, source, label, kasa: ile = 0, by = null }) {
  const expiresAt = config.rewards.validDays ? new Date(Date.now() + config.rewards.validDays * DZIEN) : null;
  for (let n = 0; n < 6; n += 1) {
    const code = ui.losowyKod(8).toUpperCase().replace(/[^A-Z0-9]/g, '7');
    try {
      const doc = await Nagroda.create({ guildId: guild.id, code, userId, source, label: String(label).slice(0, 120), kasa: ile, expiresAt, givenBy: by });
      await log(guild, 'finanse', 'Nowa Nagroda', [ui.row('Osoba', `<@${userId}>`), ui.row('Nagroda', ui.code(doc.label)), ui.row('Źródło', ui.code(ZRODLO[source] || source)), ui.row('Kod', ui.code(code)), expiresAt ? ui.row('Ważna Do', ui.ts(expiresAt, 'f')) : null]);
      return doc;
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  throw new Error('Nie udało się wylosować kodu nagrody');
}

// wiersze „jak odebrać” (do PV / odpowiedzi)
const jakOdebrac = (guildId, n) =>
  [
    ui.row('Nagroda', ui.code(n.label)),
    n.kasa ? ui.row('Kasa', ui.code(kasa.pelna(n.kasa))) : null,
    ui.row('Kod Nagrody', ui.code(n.code)),
    n.expiresAt ? ui.row('Odbierz Do', ui.ts(n.expiresAt, 'f')) : null,
    ui.row('Gdzie', `${ids.channelMention(guildId, 'tickets', '#tickety')} ${ui.code('Odbierz Nagrodę')}`),
  ]
    .filter(Boolean)
    .join('\n');

// przycisk „Odbierz Nagrodę” (działa na serwerze – otwiera gotowy formularz ticketu)
const przycisk = (n) => ui.button(`ng:odbierz:${n.code}`, 'Odbierz Nagrodę', ui.e('gift'));

// przeterminowane → wygasła (te w tickecie zostają, żeby nie zabrać ich w trakcie wydawania)
async function wygas(guild) {
  const stare = await Nagroda.find({ guildId: guild.id, status: 'czeka', expiresAt: { $ne: null, $lte: new Date() } }).limit(50).lean();
  for (const n of stare) {
    const r = await Nagroda.updateOne({ _id: n._id, status: 'czeka' }, { $set: { status: 'wygasla' } });
    if (r.modifiedCount) await log(guild, 'finanse', 'Nagroda Wygasła', [ui.row('Osoba', `<@${n.userId}>`), ui.row('Nagroda', ui.code(n.label)), ui.row('Kod', ui.code(n.code))]);
  }
}

module.exports = { daj, jakOdebrac, przycisk, wygas, ZRODLO };
