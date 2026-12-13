const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const KEY_FILE = path.join(__dirname, '..', '..', 'data', 'encryption.key');
let key = null;

function getKey() {
  if (key) return key;
  if (process.env.DATA_ENCRYPTION_KEY) {
    key = crypto.createHash('sha256').update(process.env.DATA_ENCRYPTION_KEY).digest();
    return key;
  }
  if (!fs.existsSync(KEY_FILE)) {
    fs.mkdirSync(path.dirname(KEY_FILE), { recursive: true });
    fs.writeFileSync(KEY_FILE, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
    console.warn(`⚠️ Wygenerowano klucz szyfrowania danych klientów: ${KEY_FILE} – zrób jego kopię (albo ustaw DATA_ENCRYPTION_KEY w .env)`);
  }
  key = crypto.createHash('sha256').update(fs.readFileSync(KEY_FILE, 'utf8').trim()).digest();
  return key;
}

/** AES-256-GCM → "iv.tag.dane" (base64) */
function encrypt(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}

function decrypt(str) {
  if (!str) return null;
  try {
    const [iv, tag, data] = str.split('.').map((s) => Buffer.from(s, 'base64'));
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8'));
  } catch {
    return null;
  }
}

module.exports = { encrypt, decrypt };
