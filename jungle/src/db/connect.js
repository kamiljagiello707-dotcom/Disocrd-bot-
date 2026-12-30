// 🐒 JungleExchange︲połączenie z MongoDB (Mongoose): ponawianie przy starcie, logi zerwania/powrotu, indeksy, zamykanie
const mongoose = require('mongoose');
const { dbName } = require('../config.js');

mongoose.set('strictQuery', true); // filtr z polem spoza schematu = błąd zamiast cichego „znajdź wszystko”

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// adres bez loginu i hasła – do logów (nigdy nie wypisujemy danych dostępowych)
const bezHasla = (uri) => String(uri).replace(/\/\/[^@/]*@/, '//***@');

const zleHaslo = (e) => e?.code === 8000 || e?.code === 18 || /bad auth|authentication failed/i.test(e?.message || '');

let zdarzenia = false;
let dzialala = false; // logi zerwania dopiero po pierwszym udanym połączeniu (próby startowe mają swój log)
function podepnijZdarzenia() {
  if (zdarzenia) return;
  zdarzenia = true;
  const c = mongoose.connection;
  c.on('disconnected', () => dzialala && console.error('⚠️ MongoDB: rozłączono – Mongoose sam spróbuje wrócić.'));
  c.on('reconnected', () => dzialala && console.log('✅ MongoDB: połączenie wróciło.'));
  c.on('error', (e) => dzialala && console.error('⚠️ MongoDB:', e.message));
}

// łączy się (kilka prób z rosnącą przerwą) i czeka, aż wszystkie indeksy będą gotowe
async function polacz(uri, { proby = 5, przerwaMs = 3000 } = {}) {
  if (!uri) throw Object.assign(new Error('Brak MONGODB_URI'), { code: 'BRAK_URI' });
  podepnijZdarzenia();
  require('./models'); // rejestruje modele przed init()
  for (let i = 1; i <= proby; i += 1) {
    try {
      await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 8000, maxPoolSize: 10 });
      await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // indeksy (m.in. unikalne) przed pierwszym zapisem
      dzialala = true;
      console.log(`✅ MongoDB połączona: ${bezHasla(uri).replace(/\?.*$/, '')} (baza: ${mongoose.connection.name})`);
      return mongoose.connection;
    } catch (e) {
      console.error(`⚠️ MongoDB (próba ${i}/${proby}): ${e.message}`);
      await mongoose.disconnect().catch(() => {});
      if (i === proby || zleHaslo(e)) throw e; // złe hasło samo się nie naprawi – nie ma co próbować dalej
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
