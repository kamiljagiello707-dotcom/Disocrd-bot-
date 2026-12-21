// kxnto™ – serwer strony: pliki z public/ + API portfolio i panelu admina
import http from 'node:http';
import { config } from './src/config.js';
import { polacz, rozlacz, bazaGotowa } from './src/db.js';
import { naglowkiBezpieczenstwa } from './src/http.js';
import { statyczne } from './src/statyczne.js';
import { api } from './src/api.js';
import { usunTymczasowe } from './src/pliki.js';

const serwer = http.createServer(async (req, res) => {
  try {
    naglowkiBezpieczenstwa(req, res);
    if (req.url === '/api' || req.url.startsWith('/api/')) return await api(req, res);
    return await statyczne(req, res);
  } catch (e) {
    console.error('Serwer:', e);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Ups, coś się wysypało – odśwież stronę za chwilę.');
  }
});
serwer.requestTimeout = 120_000; // modele 3D potrafią ważyć kilkadziesiąt MB
serwer.headersTimeout = 15_000;

serwer.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `❌ Port ${config.port} jest zajęty – zmień PORT w .env.` : `❌ ${e.message}`);
  process.exit(1);
});

serwer.listen(config.port, config.host, () => {
  console.log(`🚀 kxnto™ śmiga na http://localhost:${config.port}  (panel: /admin)`);
  if (!config.ownerHaslo) console.warn(config.ownerZaKrotkie ? '⚠️  OWNER_PASSWORD za krótkie (min. 10 znaków) – konto ownera wyłączone.' : '⚠️  Brak OWNER_PASSWORD w .env – konto ownera wyłączone.');
  if (config.sekretTymczasowy) console.warn('⚠️  SESSION_SECRET pusty lub za krótki – po restarcie trzeba będzie zalogować się jeszcze raz.');
});
polacz();

// porzucone uploady (ktoś wgrał plik i zamknął edytor) – sprzątanie co 30 min
setInterval(() => {
  if (bazaGotowa()) usunTymczasowe().catch((e) => console.warn(`⚠️  Sprzątanie plików: ${e.message}`));
}, 30 * 60_000).unref();

const koniec = async () => {
  console.log('👋 Zamykam serwer...');
  serwer.close();
  await rozlacz().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', koniec);
process.on('SIGTERM', koniec);
