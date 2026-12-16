// Połączenie z MongoDB (Mongoose). Hasło w logach zawsze ukryte.
const mongoose = require('mongoose');

const ukryj = (uri) => String(uri || '').replace(/\/\/[^@/]*@/, '//***@');

async function polacz(uri) {
  if (!uri) throw new Error('Brak MONGODB_URI w .env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log(`[baza] połączono: ${ukryj(uri)}`);
}

async function rozlacz() {
  await mongoose.disconnect().catch(() => {});
}

module.exports = { polacz, rozlacz, ukryj };
