const mongoose = require('mongoose');
const models = require('../models');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Łączy z MongoDB, ponawiając próby (np. gdy baza startuje dłużej niż bot). */
async function connectDatabase(uri = process.env.MONGODB_URI, { attempts = 10 } = {}) {
  if (!uri) throw new Error('Brak MONGODB_URI w pliku .env');
  mongoose.set('strictQuery', true);
  mongoose.connection.on('disconnected', () => console.warn('⚠️ MongoDB: rozłączono – mongoose spróbuje połączyć się ponownie'));
  mongoose.connection.on('reconnected', () => console.log('✅ MongoDB: połączono ponownie'));

  for (let i = 1; i <= attempts; i++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      await Promise.all(Object.values(models).map((m) => m.syncIndexes().catch((e) => console.warn(`Indeksy ${m.modelName}:`, e.message))));
      console.log('✅ MongoDB: połączono');
      return mongoose.connection;
    } catch (e) {
      console.error(`❌ MongoDB: próba ${i}/${attempts} nieudana – ${e.message}`);
      if (i === attempts) throw e;
      await sleep(Math.min(30000, 2000 * i));
    }
  }
}

module.exports = { connectDatabase };
