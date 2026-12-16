// Cache ustawień serwera. Źródło prawdy = baza (GuildConfig).
const { GuildConfig } = require('./db/models');

const cache = new Map(); // guildId → { role:{}, kanaly:{}, kategorie:{}, panele:{} }

const doObiektu = (doc) => ({
  role: Object.fromEntries(doc?.role || []),
  kanaly: Object.fromEntries(doc?.kanaly || []),
  kategorie: Object.fromEntries(doc?.kategorie || []),
  panele: Object.fromEntries([...(doc?.panele || [])].map(([k, v]) => [k, { channelId: v.channelId, messageId: v.messageId }])),
  setupAt: doc?.setupAt || null,
});

async function zaladuj(guildId) {
  const doc = await GuildConfig.findOne({ guildId });
  const s = doObiektu(doc);
  cache.set(guildId, s);
  return s;
}

/** Synchronicznie z cache (po zaladuj w onReady/guildCreate). */
function get(guildId) {
  return cache.get(guildId) || { role: {}, kanaly: {}, kategorie: {}, panele: {}, setupAt: null };
}

/** set(guildId, 'kanaly', 'tickety', '123') */
async function set(guildId, grupa, klucz, wartosc) {
  const s = cache.get(guildId) || get(guildId);
  s[grupa][klucz] = wartosc;
  cache.set(guildId, s);
  const pole = `${grupa}.${klucz}`;
  await GuildConfig.updateOne(
    { guildId },
    wartosc == null ? { $unset: { [pole]: 1 } } : { $set: { [pole]: wartosc } },
    { upsert: true },
  );
}

async function oznaczSetup(guildId) {
  const s = get(guildId);
  s.setupAt = new Date();
  cache.set(guildId, s);
  await GuildConfig.updateOne({ guildId }, { $set: { setupAt: s.setupAt } }, { upsert: true });
}

module.exports = { zaladuj, get, set, oznaczSetup };
