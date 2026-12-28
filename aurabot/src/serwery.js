// 🔮 Aurabot︲ustawienia serwerów: trzymane w pamięci, każda zmiana od razu idzie do bazy
const { Serwer } = require('./db/modele.js');
const { styl } = require('./style/ui.js');

const pamiec = new Map(); // guildId → dokument
const czeka = new Map(); // dwa zdarzenia naraz = jedno zapytanie do bazy

function wczytaj(id, nazwa) {
  if (!czeka.has(id)) {
    const p = Serwer.findOneAndUpdate({ _id: id }, { $setOnInsert: { _id: id, nazwa: nazwa || 'Serwer' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, lean: true })
      .then((d) => (pamiec.set(id, d), d))
      .finally(() => czeka.delete(id));
    czeka.set(id, p);
  }
  return czeka.get(id);
}
const daj = async (guild) => pamiec.get(guild.id) || wczytaj(guild.id, guild.name);
const zPamieci = (id) => pamiec.get(id);
// zmiany z kropkami: { 'moduly.tickety.wl': true }; wartość undefined = usuń pole
async function ustaw(guild, zmiany) {
  const id = guild.id || guild;
  const [$set, $unset] = [{}, {}];
  for (const [k, v] of Object.entries(zmiany)) v === undefined ? ($unset[k] = 1) : ($set[k] = v);
  const d = await Serwer.findOneAndUpdate({ _id: id }, { ...(Object.keys($set).length && { $set }), ...(Object.keys($unset).length && { $unset }) }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, lean: true });
  pamiec.set(id, d);
  return d;
}
const zapomnij = (id) => pamiec.delete(id);

const nazwaSerwera = (guild) => String(guild?.name || 'Serwer').replace(/[^\p{L}\p{N} .&'!+-]/gu, ' ').replace(/[ɑ]/g, 'a').replace(/[εɛ]/g, 'e').replace(/[ιɩı]/g, 'i').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Serwer';
const marka = (guild, g) => ({ nazwa: nazwaSerwera(guild), ...(g?.marka || {}) });
// wszystko, czego potrzebuje moduł: ustawienia i wygląd TEGO serwera
async function ctx(guild) {
  const g = await daj(guild);
  return { guild, g, ui: styl(marka(guild, g)) };
}
const modul = (g, klucz) => g?.moduly?.[klucz] || {};
const dziala = (g, klucz) => Boolean(modul(g, klucz).wl);
const premium = (g) => Boolean(g?.premiumDo && new Date(g.premiumDo) > new Date());

module.exports = { daj, zPamieci, ustaw, zapomnij, ctx, modul, dziala, premium, marka, nazwaSerwera, pamiec };
