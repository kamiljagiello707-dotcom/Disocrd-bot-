// FluxCode – serwer strony: pliki z public/ + API zamówień i panelu admina
import http from 'node:http';
import { config } from './src/config.js';
import { polacz, rozlacz } from './src/db.js';
import { naglowkiBezpieczenstwa } from './src/http.js';
import { statyczne } from './src/statyczne.js';
import { api } from './src/api.js';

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
serwer.requestTimeout = 20_000;
serwer.headersTimeout = 15_000;

serwer.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `❌ Port ${config.port} jest zajęty – zmień PORT w .env.` : `❌ ${e.message}`);
  process.exit(1);
});

serwer.listen(config.port, config.host, () => {
  console.log(`🚀 FluxCode śmiga na http://localhost:${config.port}`);
  if (!config.adminHaslo) console.warn(config.adminZaKrotkie ? '⚠️  ADMIN_PASSWORD za krótkie (min. 10 znaków) – panel admina wyłączony.' : '⚠️  Brak ADMIN_PASSWORD – panel admina wyłączony.');
  if (!config.webhook) console.warn('⚠️  Brak (lub zły) DISCORD_WEBHOOK_URL – zamówienia nie będą pingować na Discordzie.');
});
polacz();

const koniec = async () => {
  console.log('👋 Zamykam serwer...');
  serwer.close();
  await rozlacz().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', koniec);
process.on('SIGTERM', koniec);
