// Wspólne API blacklisty – używane przez tickety, produkty i konkursy.

const config = require('../../config');
const database = require('../../database');

const db = database.collection('blacklist');
const key = (guildId, userId) => `${guildId}:${userId}`;
const enabled = () => config.features?.blacklist?.enabled !== false;

/** Zwraca wpis blacklisty albo null. */
function getEntry(guildId, userId) {
  if (!enabled()) return null;
  return db.get(key(guildId, userId), null);
}

function add(guildId, userId, { reason, addedBy }) {
  return db.set(key(guildId, userId), { userId, reason, addedBy, addedAt: Date.now() });
}

function remove(guildId, userId) {
  return db.delete(key(guildId, userId));
}

function list(guildId) {
  return db.filter((_, k) => k.startsWith(`${guildId}:`)).map(([, entry]) => entry);
}

module.exports = { getEntry, add, remove, list };
