// Ustawienia serwera z pliku .env (nic tajnego nie siedzi w kodzie)
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const haslo = process.env.ADMIN_PASSWORD || '';
let sekret = process.env.SESSION_SECRET || '';
if (sekret.length < 32) {
  // bez sekretu sesje działają do restartu – wystarczy, ale lepiej ustawić go w .env
  sekret = crypto.randomBytes(48).toString('hex');
  if (haslo) console.warn('⚠️  SESSION_SECRET pusty lub za krótki – po restarcie admin będzie musiał zalogować się jeszcze raz.');
}

export const config = {
  root: ROOT,
  publiczny: path.join(ROOT, 'public'),
  oferta: path.join(ROOT, 'public', 'assets', 'data', 'oferta.json'),
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  mongo: process.env.MONGODB_URI || '',
  adminHaslo: haslo.length >= 10 ? haslo : '',
  adminZaKrotkie: haslo.length > 0 && haslo.length < 10,
  sekret,
  webhook: /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(process.env.DISCORD_WEBHOOK_URL || '') ? process.env.DISCORD_WEBHOOK_URL : '',
  ping: /^\d{17,20}$/.test(process.env.DISCORD_PING || '') ? process.env.DISCORD_PING : '',
  zaProxy: process.env.TRUST_PROXY === '1',
  sesjaGodzin: 12,
};
