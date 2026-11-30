// 🌙 Notharis Studio ︲ emotki bota (srebrne, wgrywane jako emotki aplikacji)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// Emotki do opinii – bot sam wgra je jako swoje (emotki aplikacji) z folderu „emotki”.
// Dopóki się nie wgrają (albo gdyby się nie udało), używane są zwykłe emoji.
const OE = {
  logo: '🌙', // logo Notharis Studio (emotki/logo.png) – w stopkach
  gwiazda: '⭐',
  opinie: '📝',
  olowek: '✏️',
  osoba: '👤',
  members: '👥',
  paczka: '📦',
  czat: '💬',
  pomysl: '💡',
  serce: '🤍',
  dziekujemy: '💙',
  medal: '🏅',
  kalendarz: '📅',
  statystyki: '📊',
  like: '👍',
  zakaz: '⛔',
  // blacklista – szare emotki, arrow = animowana srebrna strzałka (GIF)
  arrow: '»',
  x: '✖️',
  check: '✔️',
  info: 'ℹ️',
  pytajnik: '❔',
  // rekrutacja
  ustawienia: '⚙️',
  klodka: '🔒',
  konfetti: '🎉',
  ticket: '🎫',
  pos_capcut: '🎬',
  pos_adobe: '🎨',
  pos_bot: '🤖',
  pos_komputer: '💻',
  pos_discord: '🖥️',
  pos_support: '🎧',
  pos_plus: '➕',
  // tickety, konkursy, regulamin, legit
  koszyk: '🛒',
  klodka_otwarta: '🔓',
  prezent: '🎁',
  zwoj: '📜',
  dzwonek: '🔔',
  zegar: '🕒',
  legit: '✅',
  mlotek: '🔨',
  lupa: '🔎',
  tarcza: '🛡️',
  ostrzezenie: '⚠️',
};
// emotki.zip obok index.js (jeden plik zamiast 42) → { klucz: Buffer }
let zipCache = null;
function zipEmotek() {
  if (zipCache) return zipCache;
  zipCache = {};
  const plik = path.join(ROOT, 'emotki.zip');
  if (!fs.existsSync(plik)) return zipCache;
  try {
    for (const f of readZip(fs.readFileSync(plik))) {
      const m = /([^/\\]+)\.(png|gif)$/i.exec(f.name);
      if (m) zipCache[m[1]] = f.data;
    }
  } catch (e) {
    console.error('⚠️ Nie udało się odczytać emotki.zip:', e.message);
  }
  return zipCache;
}

async function syncAppEmojis() {
  const dir = path.join(ROOT, 'emotki');
  try {
    // 1) emotki już wgrane na konto bota (działa nawet bez folderu „emotki” na hostingu)
    const existing = await client.application.emojis.fetch();
    let added = 0;
    for (const key of Object.keys(OE)) {
      const name = `ms_${key}`;
      let emoji = existing.find((e) => e.name === name);
      // 2) brakujące – dogrywamy z folderu „emotki” albo z pliku emotki.zip, jeśli jest
      if (!emoji) {
        const file = [`${key}.gif`, `${key}.png`].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f)) || zipEmotek()[key];
        if (file) {
          emoji = await client.application.emojis.create({ attachment: file, name });
          added += 1;
        }
      }
      if (emoji) OE[key] = `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`;
    }
    const custom = Object.values(OE).filter((v) => String(v).startsWith('<')).length;
    console.log(`✅ Emotki bota: ${custom}/${Object.keys(OE).length} srebrnych${added ? ` (wgrano ${added} nowych)` : ''}`);
    if (custom < Object.keys(OE).length) console.log('⚠️ Część emotek to zwykłe emoji – wgraj emotki.zip (albo folder „emotki”) obok index.js i zrestartuj bota.');
  } catch (e) {
    console.error('⚠️ Nie udało się pobrać emotek bota – używam zwykłych emoji:', e.message);
  }
}

Object.assign(global, { OE, zipEmotek, syncAppEmojis });
