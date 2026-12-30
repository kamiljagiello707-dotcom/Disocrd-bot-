// 🐒 JungleExchange︲LICZBY: wymiany z wybranego czasu i ranking exchangerów
const ui = require('../style/ui.js');
const { Sale } = require('../db/models');

const DZIEN = 24 * 60 * 60 * 1000;
const poczatekMiesiaca = () => ui.poczatekDnia(ui.naDate(`${ui.dzien().slice(0, 8)}01`));

// wymiany od – do → { n, gr, fee }
async function wymiany(guildId, od, doKiedy) {
  const [s] = await Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, fee: { $sum: '$feeGr' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0, fee: s?.fee || 0 };
}
// exchangerzy od największego obrotu → [{ _id, n, gr }]
const ranking = (guildId, od, doKiedy, limit = 10) =>
  Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: '$sellerId', n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }, { $sort: { gr: -1, n: -1, _id: 1 } }, { $limit: limit }]);

module.exports = { DZIEN, poczatekMiesiaca, wymiany, ranking };
