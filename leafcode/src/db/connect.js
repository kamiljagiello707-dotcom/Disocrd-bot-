const mongoose = require('mongoose');
const { dbName } = require('../config.js');

mongoose.set('strictQuery', true);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bezHasla = (uri) => String(uri).replace(/\/\/[^@/]*@/, '//***@');

const zleHaslo = (e) => e?.code === 8000 || e?.code === 18 || /bad auth|authentication failed/i.test(e?.message || '');

let zdarzenia = false;
let dzialala = false;
function podepnijZdarzenia() {
  if (zdarzenia) return;
  zdarzenia = true;
  const c = mongoose.connection;
  c.on('disconnected', () => dzialala && console.error('⚠️ MongoDB: rozłączono – Mongoose sam spróbuje wrócić.'));
  c.on('reconnected', () => dzialala && console.log('✅ MongoDB: połączenie wróciło.'));
  c.on('error', (e) => dzialala && console.error('⚠️ MongoDB:', e.message));
}

async function polacz(uri, { proby = 5, przerwaMs = 3000 } = {}) {
  if (!uri) throw Object.assign(new Error('Brak MONGODB_URI'), { code: 'BRAK_URI' });
  podepnijZdarzenia();
  require('./models');
  for (let i = 1; i <= proby; i += 1) {
    try {
      await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 8000, maxPoolSize: 10 });
      await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
      dzialala = true;
      console.log(`✅ MongoDB połączona: ${bezHasla(uri).replace(/\?.*$/, '')} (baza: ${mongoose.connection.name})`);
      return mongoose.connection;
    } catch (e) {
      console.error(`⚠️ MongoDB (próba ${i}/${proby}): ${e.message}`);
      await mongoose.disconnect().catch(() => {});
      if (i === proby || zleHaslo(e)) throw e;
      await sleep(przerwaMs * i);
    }
  }
  return null;
}

const gotowa = () => mongoose.connection.readyState === 1;
const rozlacz = () => {
  dzialala = false;
  return mongoose.disconnect();
};

module.exports = { polacz, gotowa, rozlacz, bezHasla, zleHaslo };
