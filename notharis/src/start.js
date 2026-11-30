// 🌙 Notharis Studio ︲ logowanie bota
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// token z pliku .env obok index.js (czytany bezpośrednio – działa nawet bez paczki dotenv)
function tokenZEnv() {
  try {
    const raw = fs.readFileSync(path.join(ROOT, '.env'), 'utf8');
    const m = /^\s*(?:export\s+)?(?:TOKEN|DISCORD_TOKEN|BOT_TOKEN)\s*=\s*(.*)$/m.exec(raw);
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  } catch {
    return '';
  }
}

// sprawdza token w API Discorda: { ok, flags } / { ok: false, zly: true } / null (brak połączenia)
async function sprawdzToken(token) {
  try {
    const r = await fetch('https://discord.com/api/v10/applications/@me', {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (r.status === 401) return { ok: false, zly: true };
    if (!r.ok) return null;
    return { ok: true, flags: (await r.json()).flags || 0 };
  } catch {
    return null;
  }
}

async function start() {
  // kolejność: config.js → plik .env → zmienna TOKEN z panelu hostingu (pierwszy działający wygrywa)
  const kandydaci = [...new Set([config.token, tokenZEnv(), process.env.TOKEN, process.env.DISCORD_TOKEN].map((t) => String(t || '').trim()).filter(Boolean))];
  if (!kandydaci.length) {
    console.error("❌ Brak tokena! Wpisz TOKEN=... w pliku .env obok index.js albo token: '...' w config.js");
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
    const { flags } = info;
    const members = flags & ((1 << 14) | (1 << 15));
    const content = flags & ((1 << 18) | (1 << 19));
    if (members) client.options.intents = client.options.intents.add(GatewayIntentBits.GuildMembers);
    else console.log('⚠️ Server Members Intent wyłączony – powitania i rola „Niezweryfikowany” nie zadziałają.');
    if (content) client.options.intents = client.options.intents.add(GatewayIntentBits.MessageContent);
    else console.log('⚠️ Message Content Intent wyłączony – transkrypty będą bez treści, a legit check zamknie ticket po każdej wiadomości.');
  }

  // ponawianie logowania przy problemach z siecią (np. chwilowy brak internetu na hostingu)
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
        console.error('   → Włącz intenty na discord.com/developers → Bot → Privileged Gateway Intents (Server Members + Message Content).');
        process.exit(1);
      }
      await Promise.resolve(client.destroy()).catch(() => {});
      const czekaj = Math.min(60, proba * 5);
      console.log(`🔁 Próbuję ponownie za ${czekaj} s...`);
      await new Promise((r) => setTimeout(r, czekaj * 1000));
    }
  }
}

Object.assign(global, { tokenZEnv, sprawdzToken, start });
