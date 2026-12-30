const { Promo } = require('../db/models');
const { poKodzie } = require('./kody.js');

const pamiec = new Map();
const zapomnij = (guildId) => pamiec.delete(guildId);
function zBazy(guildId) {
  if (!pamiec.has(guildId))
    pamiec.set(
      guildId,
      Promo.find({ guildId, status: 'active' }).sort({ endAt: 1 }).lean().exec().catch((err) => {
        pamiec.delete(guildId);
        throw err;
      }),
    );
  return pamiec.get(guildId);
}
const aktywne = async (guildId) => {
  const teraz = Date.now();
  return (await zBazy(guildId)).filter((x) => x.endAt.getTime() > teraz);
};
const dla = (lista, p, kategoria = p.kategoria?.key) => lista.filter((x) => !x.itemKey || [p.key, p.parent, kategoria].includes(x.itemKey)).sort((a, b) => b.pct - a.pct)[0] || null;
const cena = (p, promo) => (promo ? poKodzie(p.priceGr, promo.pct) : p.priceGr);
async function wycen(guildId, p) {
  const promo = dla(await aktywne(guildId), p);
  return { promo, gr: cena(p, promo) };
}

module.exports = { aktywne, dla, cena, wycen, zapomnij };
