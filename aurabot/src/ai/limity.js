// 🔮 Aurabot︲dzienne limity AI: osobno dla serwera i razem dla całego bota (bezpiecznik na koszty)
const { ai } = require('../config.js');
const { Serwer, Licznik } = require('../db/modele.js');
const serwery = require('../serwery.js');
const { dzien } = require('../style/ui.js');
const { wlaczone } = require('./klient.js');

const limitSerwera = (g, rodzaj) => ai.limit[serwery.premium(g) ? 'premium' : 'zwykly'][rodzaj];
const zuzyte = (g, rodzaj) => (g?.ai?.dzien === dzien() ? g.ai[rodzaj] || 0 : 0);
const zostalo = (g, rodzaj) => Math.max(0, limitSerwera(g, rodzaj) - zuzyte(g, rodzaj));

// zajmuje jedno użycie: true = można pytać AI
async function zajmij(guild, rodzaj) {
  if (!wlaczone()) return false;
  const g = await serwery.daj(guild);
  if (g.blokada) return false;
  const dzis = dzien();
  if (g.ai?.dzien !== dzis) await serwery.ustaw(guild, { ai: { dzien: dzis } });
  const pole = `ai.${rodzaj}`;
  const d = await Serwer.findOneAndUpdate({ _id: guild.id, $or: [{ [pole]: { $lt: limitSerwera(g, rodzaj) } }, { [pole]: { $exists: false } }] }, { $inc: { [pole]: 1 } }, { returnDocument: 'after', lean: true });
  if (!d) return false;
  serwery.pamiec.set(guild.id, d);
  const l = await Licznik.findOneAndUpdate({ _id: `ai:${dzis}` }, { $inc: { n: 1 }, $setOnInsert: { wygasa: new Date(Date.now() + 40 * 864e5) } }, { upsert: true, returnDocument: 'after', lean: true });
  if (ai.dziennie && l.n > ai.dziennie) {
    await oddaj(guild, rodzaj);
    return false;
  }
  return true;
}
// AI nie odpowiedziało → użycie wraca
async function oddaj(guild, rodzaj) {
  const d = await Serwer.findOneAndUpdate({ _id: guild.id, [`ai.${rodzaj}`]: { $gt: 0 } }, { $inc: { [`ai.${rodzaj}`]: -1 } }, { returnDocument: 'after', lean: true });
  if (d) serwery.pamiec.set(guild.id, d);
  await Licznik.updateOne({ _id: `ai:${dzien()}`, n: { $gt: 0 } }, { $inc: { n: -1 } });
}
module.exports = { zajmij, oddaj, zostalo, limitSerwera, zuzyte };
