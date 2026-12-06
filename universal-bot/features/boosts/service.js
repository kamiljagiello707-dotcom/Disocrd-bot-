// Kody rabatowe za boosty – generowanie i sprawdzanie (używane też w ticketach).

const crypto = require('node:crypto');
const config = require('../../config');
const database = require('../../database');

const db = database.collection('boosts');
const settings = () => config.features?.boosts ?? {};
const DAY = 86_400_000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const normalize = (code) => String(code ?? '').trim().toUpperCase();

function randomPart(length = 6) {
  return Array.from(crypto.randomBytes(length), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

function createCode(guildId, userId) {
  let code;
  do code = `${settings().codePrefix || 'BOOST'}-${randomPart()}`;
  while (db.has(`code:${code}`));
  const days = Number(settings().codeValidDays) || 0;
  return db.set(`code:${code}`, {
    code,
    guildId,
    userId,
    discount: Number(settings().discountPercent) || 0,
    createdAt: Date.now(),
    expiresAt: days > 0 ? Date.now() + days * DAY : null,
    usedAt: null,
    usedBy: null,
  });
}

/** { status: 'valid'|'used'|'expired'|'invalid', entry } */
function checkCode(guildId, code) {
  const entry = db.get(`code:${normalize(code)}`, null);
  if (!entry || entry.guildId !== guildId) return { status: 'invalid', entry: null };
  if (entry.usedAt) return { status: 'used', entry };
  if (entry.expiresAt && entry.expiresAt < Date.now()) return { status: 'expired', entry };
  return { status: 'valid', entry };
}

function useCode(code, staffId) {
  return db.update(`code:${normalize(code)}`, (entry) => ({ ...entry, usedAt: Date.now(), usedBy: staffId }));
}

function codesOf(guildId, userId) {
  return db
    .filter((entry, key) => key.startsWith('code:') && entry.guildId === guildId && entry.userId === userId)
    .map(([, entry]) => entry);
}

// Zapamiętanie boosta (ochrona przed podwójną nagrodą za ten sam boost)
const boostKey = (guildId, userId) => `boost:${guildId}:${userId}`;
const getBoostRecord = (guildId, userId) => db.get(boostKey(guildId, userId), null);
const setBoostRecord = (guildId, userId, since) => db.set(boostKey(guildId, userId), since);
const clearBoostRecord = (guildId, userId) => db.delete(boostKey(guildId, userId));

const STATUS_TEXT = {
  valid: '✅ ważny',
  used: '❌ już wykorzystany',
  expired: '⌛ wygasł',
  invalid: '❌ nie istnieje',
};

module.exports = {
  createCode,
  checkCode,
  useCode,
  codesOf,
  getBoostRecord,
  setBoostRecord,
  clearBoostRecord,
  STATUS_TEXT,
  normalize,
};
