const mongoose = require('mongoose');

let supported = null; // null = jeszcze nie sprawdzono

const UNSUPPORTED = /Transaction numbers are only allowed|replica set|does not support (transactions|retryable writes)/i;
const isUnsupported = (e) => e?.code === 20 || UNSUPPORTED.test(e?.message || '') || UNSUPPORTED.test(e?.originalError?.message || '');

/**
 * Wykonuje fn(session) w transakcji MongoDB (z automatycznym ponawianiem przy konfliktach).
 * Gdy baza nie obsługuje transakcji (pojedynczy serwer bez replica set), wykonuje fn(null) –
 * każda operacja w bocie i tak ma warunek statusu, więc nie da się jej przetworzyć dwa razy.
 */
async function withTransaction(fn) {
  if (supported === false) return fn(null);
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    supported = true;
    return result;
  } catch (e) {
    if (isUnsupported(e)) {
      if (supported === null) console.warn('⚠️ MongoDB bez replica set – transakcje wyłączone, używam zapisów warunkowych');
      supported = false;
      return fn(null);
    }
    throw e;
  } finally {
    await session.endSession().catch(() => {});
  }
}

/** Ponawia operację przy chwilowych błędach sieci/bazy. */
async function retry(fn, { attempts = 3, delay = 400 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      const transient = e?.errorLabels?.includes?.('TransientTransactionError') || e?.name === 'MongoNetworkError' || e?.name === 'MongoServerSelectionError';
      if (!transient) throw e;
      await new Promise((r) => setTimeout(r, delay * (i + 1)));
    }
  }
  throw last;
}

module.exports = { withTransaction, retry };
