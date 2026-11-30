// 🌙 Notharis Studio ︲ pliki z danymi (zakupy, kadra, opinie, blacklista, rekrutacja, tickety)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// Wszystkie pliki .json leżą obok index.js. Zapis jest „atomowy” (najpierw plik .tmp, potem podmiana),
// więc restart / ubicie bota przez hosting w trakcie zapisu nie psuje danych.
// Gdyby plik był uszkodzony, bot odkłada go jako „nazwa.json.uszkodzony-<czas>” i startuje dalej.

// pierwszy start na nowym hostingu: brakujący plik bierzemy z folderu „dane-startowe” (ID paneli z serwera).
// Istniejące pliki NIGDY nie są nadpisywane.
function startowe(file) {
  const wzor = path.join(ROOT, 'dane-startowe', path.basename(file));
  if (fs.existsSync(file) || !fs.existsSync(wzor)) return;
  try {
    fs.copyFileSync(wzor, file);
    console.log(`📦 ${path.basename(file)} – wczytano dane startowe (ID paneli z serwera)`);
  } catch {
    /* brak uprawnień – startujemy z pustym */
  }
}

function wczytajJson(file, domyslne) {
  startowe(file);
  if (!fs.existsSync(file)) return { ...domyslne };
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return { ...domyslne, ...(raw.trim() ? JSON.parse(raw) : {}) };
  } catch (e) {
    const kopia = `${file}.uszkodzony-${Date.now()}`;
    try {
      fs.renameSync(file, kopia);
    } catch {
      /* nie da się odłożyć – i tak startujemy */
    }
    console.error(`⚠️ Plik ${path.basename(file)} był uszkodzony (${e.message}) – odłożono jako ${path.basename(kopia)}, startuję z pustym.`);
    return { ...domyslne };
  }
}

function zapiszJson(file, dane) {
  const tmp = `${file}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(dane, null, 2));
    fs.renameSync(tmp, file);
  } catch (e) {
    console.error(`❌ Nie udało się zapisać ${path.basename(file)}:`, e.message);
  }
}

// zakupy (zakupy.json)
const DB_FILE = path.join(ROOT, 'zakupy.json');
const db = wczytajJson(DB_FILE, { counter: 0, purchases: [] });
const saveDb = () => zapiszJson(DB_FILE, db);

// kadra (kadra.json) – twórcy + wysłane panele, żeby je odświeżać
const KADRA_FILE = path.join(ROOT, 'kadra.json');
const kadra = wczytajJson(KADRA_FILE, { members: {}, panels: [] });
const saveKadra = () => zapiszJson(KADRA_FILE, kadra);

// opinie (opinie.json)
const OPINIE_FILE = path.join(ROOT, 'opinie.json');
const opdb = wczytajJson(OPINIE_FILE, { counter: 0, opinions: [], sticky: {}, cooldowns: {} });
const saveOpinie = () => zapiszJson(OPINIE_FILE, opdb);

// blacklista (blacklista.json)
const BL_FILE = path.join(ROOT, 'blacklista.json');
const bldb = wczytajJson(BL_FILE, { counter: 0, entries: {}, appeals: {} });
const saveBl = () => zapiszJson(BL_FILE, bldb);
const blOf = (guildId, userId) => {
  const b = bldb.entries[`${guildId}:${userId}`];
  return b && !b.removed ? b : null;
};

// rekrutacja (rekrutacja.json)
const RK_FILE = path.join(ROOT, 'rekrutacja.json');
const rkdb = wczytajJson(RK_FILE, { tickets: {} });
const saveRk = () => zapiszJson(RK_FILE, rkdb);

// tickety, konkursy, liczniki, przypięte panele (dane.json)
const SYS_FILE = path.join(ROOT, 'dane.json');
const sys = wczytajJson(SYS_FILE, { ticketCounter: 0, tickets: {}, giveaways: {}, counters: {}, sticky: {} });
const saveSys = () => zapiszJson(SYS_FILE, sys);
// nowe pola (update Notharis) – stare pliki dane.json ich nie mają
sys.channels ||= {}; // kanały założone przez bota (czy legit, portfolio, cennik)
sys.panels ||= {}; // ID wysłanych paneli – bot sam je odświeża
sys.studio ||= { open: true, note: '' }; // przyjmujemy zamówienia?
sys.dzienne ||= {}; // legit checki z każdego dnia: { '2026-11-30': { lc: 3 } }
sys.kody ||= {}; // kody rabatowe: { ZIMA10: { procent, limit, uzyte, wazneDo } }
sys.ankiety ||= {}; // ankiety: { id: { pytanie, opcje, glosy, koniec, … } }
// ID kanału: z config.js, a jak puste – założony przez bota
const kanalId = (key) => (isId(config.channels[key]) ? config.channels[key] : sys.channels[key] || null);

// portfolio (portfolio.json)
const PF_FILE = path.join(ROOT, 'portfolio.json');
const pfdb = wczytajJson(PF_FILE, { counter: 0, items: {} });
const savePf = () => zapiszJson(PF_FILE, pfdb);

function opinionsOf(userId) {
  const mine = opdb.opinions.filter((o) => o.creatorId === userId);
  const avg = mine.length ? mine.reduce((s, o) => s + (Number(o.rating) || 0), 0) / mine.length : 0;
  return { count: mine.length, avg };
}

const purchasesOf = (userId, guildId) => db.purchases.filter((p) => p.clientId === userId && p.guildId === guildId);

Object.assign(global, {
  startowe,
  wczytajJson,
  zapiszJson,
  DB_FILE,
  db,
  saveDb,
  KADRA_FILE,
  kadra,
  saveKadra,
  OPINIE_FILE,
  opdb,
  saveOpinie,
  BL_FILE,
  bldb,
  saveBl,
  blOf,
  RK_FILE,
  rkdb,
  saveRk,
  SYS_FILE,
  sys,
  saveSys,
  kanalId,
  PF_FILE,
  pfdb,
  savePf,
  opinionsOf,
  purchasesOf,
});
