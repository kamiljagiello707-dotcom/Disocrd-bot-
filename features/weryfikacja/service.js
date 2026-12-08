// Logika weryfikacji: zadanie (działanie matematyczne), próby, blokada, wiek konta.
const crypto = require('node:crypto');
const config = require('../../config');

const cfg = () => config.verification;
const CHALLENGE_TTL = 5 * 60 * 1000;
const challenges = new Map(); // userId → { token, a, b, answer, expires }
const attempts = new Map();   // userId → { count, blockedUntil }

function createChallenge(userId, rand = Math.random) {
  const a = 2 + Math.floor(rand() * 11);
  const b = 2 + Math.floor(rand() * 11);
  const challenge = { token: crypto.randomBytes(4).toString('hex'), a, b, answer: a + b, expires: Date.now() + CHALLENGE_TTL };
  challenges.set(userId, challenge);
  return challenge;
}

function blockedUntil(userId) {
  const s = attempts.get(userId);
  return s?.blockedUntil && s.blockedUntil > Date.now() ? s.blockedUntil : null;
}

// Wiek konta w dniach (z ID użytkownika).
const accountAgeDays = (createdAt) => (Date.now() - new Date(createdAt).getTime()) / 86400000;

/**
 * Sprawdza odpowiedź. Zwraca:
 *  { ok: true } | { ok: false, reason: 'expired'|'format'|'rules'|'wrong'|'blocked', left?, until? }
 */
function checkAnswer(userId, token, rawAnswer, acceptedRules) {
  const until = blockedUntil(userId);
  if (until) return { ok: false, reason: 'blocked', until };

  const ch = challenges.get(userId);
  if (!ch || ch.token !== token || ch.expires < Date.now()) return { ok: false, reason: 'expired' };
  if (!acceptedRules) return { ok: false, reason: 'rules' };

  const value = String(rawAnswer ?? '').trim();
  if (!/^-?\d{1,4}$/.test(value)) return { ok: false, reason: 'format' };

  if (Number(value) !== ch.answer) {
    challenges.delete(userId); // nowa próba = nowe zadanie
    const s = attempts.get(userId) ?? { count: 0 };
    s.count++;
    if (s.count >= cfg().maxAttempts) {
      s.count = 0;
      s.blockedUntil = Date.now() + cfg().cooldownSeconds * 1000;
      attempts.set(userId, s);
      return { ok: false, reason: 'blocked', until: s.blockedUntil };
    }
    attempts.set(userId, s);
    return { ok: false, reason: 'wrong', left: cfg().maxAttempts - s.count };
  }

  challenges.delete(userId);
  attempts.delete(userId);
  return { ok: true };
}

function reset() {
  challenges.clear();
  attempts.clear();
}

module.exports = { createChallenge, checkAnswer, blockedUntil, accountAgeDays, reset, challenges };
