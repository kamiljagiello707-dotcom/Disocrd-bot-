// Wydatki, rangi i rola Klient – liczone z zamówień w bazie.
const config = require('../config');
const ids = require('../ids');
const { Order } = require('../db/models');

async function wydatki(guildId, userId) {
  const [w] = await Order.aggregate([{ $match: { guildId, userId } }, { $group: { _id: null, suma: { $sum: '$kwota' }, ile: { $sum: 1 } } }]);
  return { suma: w?.suma || 0, ile: w?.ile || 0 };
}

/** Ranga dla kwoty + następna ranga. */
function ranga(suma) {
  const rangi = [...config.rangi].sort((a, b) => a.od - b.od);
  let obecna = null;
  for (const r of rangi) if (suma >= r.od) obecna = r;
  const nastepna = rangi.find((r) => r.od > suma) || null;
  return { obecna, nastepna };
}

/** Po zakupie: rola Klient + właściwa ranga (niższe zdejmujemy). */
async function poZakupie(guild, userId) {
  const { suma, ile } = await wydatki(guild.id, userId);
  const { obecna, nastepna } = ranga(suma);
  const member = await guild.members.fetch(userId).catch(() => null);
  let nowa = false;
  if (member) {
    const klient = ids.rolaId(guild, 'klient');
    if (klient && !member.roles.cache.has(klient)) await member.roles.add(klient).catch(() => {});
    for (const r of config.rangi) {
      const id = ids.rolaId(guild, `ranga_${r.klucz}`);
      if (!id) continue;
      const ma = member.roles.cache.has(id);
      if (obecna?.klucz === r.klucz && !ma) {
        await member.roles.add(id).catch(() => {});
        nowa = true;
      } else if (obecna?.klucz !== r.klucz && ma) await member.roles.remove(id).catch(() => {});
    }
  }
  return { suma, ile, obecna, nastepna, nowa };
}

module.exports = { wydatki, ranga, poZakupie };
