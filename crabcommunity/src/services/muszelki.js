// 🦀 CrabCommunity︲MUSZELKI: stan konta w MongoDB (profiles.shells). Dodaje i zabiera się tylko tutaj – jednym zapytaniem do bazy,
// więc nikt nie wyda tych samych muszelek dwa razy, nawet klikając kilka razy naraz.
const ui = require('../style/ui.js');
const { Profile } = require('../db/models');

const tekst = (n) => ui.odm(n, 'muszelka', 'muszelki', 'muszelek');
const txt = (n) => ui.code(tekst(n));

// → stan po zmianie
async function dodaj(guildId, userId, n) {
  if (!(n > 0)) return stan(guildId, userId);
  const zapis = () => Profile.findOneAndUpdate({ guildId, userId }, { $inc: { shells: Math.round(n) } }, { upsert: true, returnDocument: 'after' }).lean();
  const p = await zapis().catch((err) => (err.code === 11000 ? zapis() : Promise.reject(err))); // dwa pierwsze zapisy tej osoby naraz
  return p.shells;
}
// → stan po zmianie albo null, gdy brakuje muszelek (wtedy nic się nie zmienia); warunek/zmiana = dodatkowe pola tego samego zapisu
async function zabierz(guildId, userId, n, { warunek = {}, zmiana = {} } = {}) {
  const p = await Profile.findOneAndUpdate({ guildId, userId, shells: { $gte: n }, ...warunek }, { $inc: { shells: -Math.round(n) }, ...zmiana }, { returnDocument: 'after' }).lean();
  return p ? p.shells : null;
}
const stan = async (guildId, userId) => (await Profile.findOne({ guildId, userId }, { shells: 1 }).lean())?.shells || 0;

module.exports = { tekst, txt, dodaj, zabierz, stan };
