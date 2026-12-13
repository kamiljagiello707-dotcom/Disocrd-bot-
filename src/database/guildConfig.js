const { GuildConfig } = require('../models');
const defaults = require('../config/defaults');

const cache = new Map();
const TTL = 60_000;

function insertDefaults(guildId) {
  return {
    guildId,
    branding: defaults.branding,
    ranks: defaults.ranks,
    settings: defaults.settings,
    reactionPanel: defaults.reactionPanel,
  };
}

/** Konfiguracja serwera (lean, z krótkim cache). Tworzy domyślną przy pierwszym użyciu. */
async function getConfig(guildId, { fresh = false } = {}) {
  const hit = cache.get(guildId);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit.doc;
  let doc = await GuildConfig.findOne({ guildId }).lean();
  if (!doc) {
    doc = await GuildConfig.findOneAndUpdate(
      { guildId },
      { $setOnInsert: insertDefaults(guildId) },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).lean();
  }
  cache.set(guildId, { doc, at: Date.now() });
  return doc;
}

/**
 * Aktualizuje konfigurację (operatory Mongo, np. { $set: { 'channels.logs': id } }).
 * filter – dodatkowy warunek, np. { 'platforms.key': 'abc' } dla operatora pozycyjnego $.
 */
async function updateConfig(guildId, update, filter = {}) {
  await getConfig(guildId);
  const doc = await GuildConfig.findOneAndUpdate({ guildId, ...filter }, update, { returnDocument: 'after', runValidators: true }).lean();
  if (!doc) return getConfig(guildId, { fresh: true });
  cache.set(guildId, { doc, at: Date.now() });
  return doc;
}

const channelId = (cfg, key) => cfg?.channels?.[key] || null;
const roleId = (cfg, key) => cfg?.roles?.[key] || null;
const platformOf = (cfg, key) => cfg?.platforms?.find((p) => p.key === key) || null;
const methodOf = (cfg, key) => cfg?.methods?.find((m) => m.key === key) || null;

module.exports = { getConfig, updateConfig, channelId, roleId, platformOf, methodOf, clearConfigCache: () => cache.clear() };
