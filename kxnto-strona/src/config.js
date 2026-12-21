// Ustawienia serwera z pliku .env (nic tajnego nie siedzi w kodzie)
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const haslo = process.env.OWNER_PASSWORD || '';
let sekret = process.env.SESSION_SECRET || '';
const sekretTymczasowy = sekret.length < 32;
if (sekretTymczasowy) sekret = crypto.randomBytes(48).toString('hex'); // sesje działają do restartu

let adres = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
if (adres && !/^https?:\/\/[^\s/]+(\/[^\s]*)?$/i.test(adres)) adres = '';

const mb = Number(process.env.MAX_MODEL_MB);

export const config = {
  root: ROOT,
  publiczny: path.join(ROOT, 'public'),
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  mongo: process.env.MONGODB_URI || '',
  ownerLogin: (process.env.OWNER_LOGIN || 'owner').trim().toLowerCase(),
  ownerHaslo: haslo.length >= 10 ? haslo : '',
  ownerZaKrotkie: haslo.length > 0 && haslo.length < 10,
  sekret,
  sekretTymczasowy,
  adres,
  webhook: /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(process.env.DISCORD_WEBHOOK_URL || '') ? process.env.DISCORD_WEBHOOK_URL : '',
  ping: /^\d{17,20}$/.test(process.env.DISCORD_PING || '') ? process.env.DISCORD_PING : '',
  maxModel: Math.round((Number.isFinite(mb) && mb >= 1 && mb <= 200 ? mb : 30) * 1024 * 1024),
  maxObraz: 8 * 1024 * 1024,
  zaProxy: process.env.TRUST_PROXY === '1',
  sesjaGodzin: 12,
  marka: 'kxnto™',
};
