const { Counter } = require('../models');

/** Kolejny numer (np. wymiany) dla serwera – atomowo. */
async function nextNumber(guildId, name, session = null) {
  const doc = await Counter.findOneAndUpdate(
    { _id: `${guildId}:${name}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return doc.seq;
}

module.exports = { nextNumber };
