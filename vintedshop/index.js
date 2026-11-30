// 🛍️ Vinted Shop™ – bot Discord sklepu (Components V2)
// Plik startowy – na hostingu MAIN_FILE: index.js. Ustawienia w config.json, token w pliku .env (TOKEN=...).
console.log('▶ Start bota Vinted Shop...');

const fs = require('fs');
const path = require('path');

process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e?.stack || e));
process.on('uncaughtException', (e) => console.error('⚠️ Nieobsłużony wyjątek:', e?.stack || e));

// ── kontrola środowiska ──
if (Number(process.versions.node.split('.')[0]) < 18) {
  console.error(`❌ Za stary Node.js (${process.versions.node}) – potrzebny Node 18+ (Startup → Docker Image → Node 20/22).`);
  process.exit(1);
}

let systemy;
try {
  require('./src/core/lib');
  systemy = ['katalog', 'tickety', 'przypomnienia', 'klient', 'opinie', 'legit', 'blacklista', 'oszusci', 'witaj', 'zespol', 'konkursy', 'setup'].map((n) => require(`./src/moduly/${n}`));
  const router = require('./src/core/router');
  systemy.forEach((s) => router.register(s));
  require('./src/zdarzenia');
} catch (e) {
  if (e.code === 'MODULE_NOT_FOUND') console.error(`❌ Brakuje pliku: ${String(e.message).split('\n')[0]}\n   → wgraj na hosting cały folder bota (razem z folderem src).`);
  else console.error('❌ Błąd przy ładowaniu bota:', e?.stack || e);
  process.exit(1);
}

const client = require('./src/core/client');
const config = require('./src/core/config');
const { GatewayIntentBits } = require('./src/core/lib');

// token: config.js → plik .env → zmienna TOKEN z panelu hostingu (pierwszy działający wygrywa)
function tokenZEnv() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
    const m = /^\s*(?:export\s+)?(?:TOKEN|DISCORD_TOKEN|BOT_TOKEN)\s*=\s*(.*)$/m.exec(raw);
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  } catch {
    return '';
  }
}
async function sprawdzToken(token) {
  try {
    const r = await fetch('https://discord.com/api/v10/applications/@me', { headers: { Authorization: `Bot ${token}` }, signal: AbortSignal.timeout(10000) });
    if (r.status === 401) return { zly: true };
    return r.ok ? { ok: true, flags: (await r.json()).flags || 0 } : null;
  } catch {
    return null;
  }
}

async function start() {
  const kandydaci = [...new Set([config.token, tokenZEnv(), process.env.TOKEN, process.env.DISCORD_TOKEN].map((t) => String(t || '').trim()).filter((t) => t && !/wklej|tutaj|twoj|twój/i.test(t)))];
  if (!kandydaci.length) {
    console.error('❌ Brak tokena! Wpisz TOKEN=... w pliku .env obok index.js (albo "token" w config.json)');
    process.exit(1);
  }
  let token = kandydaci[0];
  let info = null;
  for (const t of kandydaci) {
    const r = await sprawdzToken(t);
    if (r?.ok) {
      token = t;
      info = r;
      break;
    }
    if (r?.zly) console.log('⚠️ Jeden z tokenów jest nieaktualny – sprawdzam następny...');
  }
  if (info) {
    if (info.flags & ((1 << 14) | (1 << 15))) client.options.intents = client.options.intents.add(GatewayIntentBits.GuildMembers);
    else console.log('⚠️ Server Members Intent wyłączony – powitania nie zadziałają (discord.com/developers → Bot).');
    if (info.flags & ((1 << 18) | (1 << 19))) client.options.intents = client.options.intents.add(GatewayIntentBits.MessageContent);
    else console.log('⚠️ Message Content Intent wyłączony – bot nie sprawdzi wzoru legit checków, a transkrypty będą bez treści.');
  }
  for (let proba = 1; ; proba++) {
    try {
      return await client.login(token);
    } catch (e) {
      console.error('❌ Nie udało się zalogować:', e.message);
      if (/token/i.test(e.message)) {
        console.error('   → Token jest zły. Zresetuj go na discord.com/developers → Bot → Reset Token i wpisz do .env');
        process.exit(1);
      }
      if (/intent/i.test(e.message)) {
        console.error('   → Włącz intenty: discord.com/developers → Bot → Privileged Gateway Intents.');
        process.exit(1);
      }
      await Promise.resolve(client.destroy()).catch(() => {});
      const czekaj = Math.min(60, proba * 5);
      console.log(`🔁 Próbuję ponownie za ${czekaj} s...`);
      await new Promise((r) => setTimeout(r, czekaj * 1000));
    }
  }
}

module.exports = { start, systemy };
if (require.main === module) start();
