const config = require('../config.js');
const ids = require('../ids.js');
const state = require('../state.js');
const { counterName } = require('../style/symbols.js');
const { dzien, zl } = require('../style/ui.js');

const LIMIT = 2;
const OKNO = 10 * 60 * 1000;
const historia = new Map();
const czeka = new Map();
const swieze = (id) => (historia.get(id) || []).filter((t) => Date.now() - t < OKNO);
const zapiszZmiane = (id) => historia.set(id, [...swieze(id), Date.now()]);
const goly = (nazwa) => String(nazwa).replace(/\uFE0F/g, '');
const taSama = (a, b) => goly(a) === goly(b);

const definicje = () => config.categories.flatMap((k) => k.channels).filter((c) => c.counter);

async function wartosc(guild, licznik) {
  const guildId = guild.id;
  const { LegitCheck, Review, LegitVote, Sale, Project } = require('../db/models');
  if (licznik === 'lc') return LegitCheck.countDocuments({ guildId });
  if (licznik === 'today') return LegitCheck.countDocuments({ guildId, day: dzien() });
  if (licznik === 'members') return guild.memberCount;
  if (licznik === 'clients') return (await Sale.distinct('clientId', { guildId })).length;
  if (licznik === 'sold') return Sale.countDocuments({ guildId });
  if (licznik === 'spent') {
    const [s] = await Sale.aggregate([{ $match: { guildId } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]);
    return zl(s?.gr);
  }
  if (licznik === 'portfolio') return Project.countDocuments({ guildId, messageId: { $ne: null } });
  if (licznik === 'reviews') return Review.countDocuments({ guildId });
  if (licznik === 'legit') return (await LegitVote.countDocuments({ guildId, vote: 'tak' })) + (state.get(guildId).panels.legit ? 1 : 0);
  return 0;
}
async function nazwa(guild, def) {
  return counterName(def.emoji, def.name, await wartosc(guild, def.counter).catch(() => 0));
}

function zmien(ch, nowa, powod = 'Licznik') {
  const h = swieze(ch.id);
  const stary = czeka.get(ch.id);
  if (taSama(ch.name, nowa)) {
    clearTimeout(stary?.timer);
    return czeka.delete(ch.id);
  }
  if (stary) return (stary.nazwa = nowa);
  const za = h.length < LIMIT ? 0 : h[0] + OKNO - Date.now() + 1000;
  const wpis = { nazwa: nowa };
  wpis.timer = setTimeout(async () => {
    czeka.delete(ch.id);
    const aktualny = await ch.guild.channels.fetch(ch.id).catch(() => null);
    if (!aktualny || taSama(aktualny.name, wpis.nazwa)) return;
    zapiszZmiane(ch.id);
    await aktualny.setName(wpis.nazwa, powod).catch((e) => console.error('⚠️ Nazwa kanału:', e.message));
  }, za);
  wpis.timer.unref?.();
  czeka.set(ch.id, wpis);
  return null;
}

const CIERPLIWOSC = 5000;
async function zmienTeraz(ch, nowa, powod) {
  if (taSama(ch.name, nowa)) return;
  if (swieze(ch.id).length >= LIMIT) return void zmien(ch, nowa, powod);
  clearTimeout(czeka.get(ch.id)?.timer);
  czeka.delete(ch.id);
  zapiszZmiane(ch.id);
  let zegar;
  const czas = new Promise((ok) => { zegar = setTimeout(ok, CIERPLIWOSC); });
  await Promise.race([ch.setName(nowa, powod).catch((e) => console.error(`⚠️ Nazwa kanału ${ch.name}:`, e.message)), czas]);
  clearTimeout(zegar);
}

const poSprzedazy = async (guild) => {
  for (const licznik of ['sold', 'clients', 'spent']) await odswiez(guild, licznik);
};
async function odswiez(guild, tylko) {
  if (!guild) return;
  for (const def of definicje()) {
    if (tylko && def.counter !== tylko) continue;
    const id = ids.channelId(guild.id, def.key);
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    zmien(ch, await nazwa(guild, def));
  }
}

module.exports = { zmien, zmienTeraz, odswiez, poSprzedazy, nazwa, wartosc };
