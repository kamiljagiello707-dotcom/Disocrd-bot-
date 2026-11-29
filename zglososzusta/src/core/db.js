// Dane w folderze „dane/” obok index.js – jeden plik .json na system.
// Zapis z małym opóźnieniem (kilka zmian = jeden zapis, bez zacięć) i atomowo (.tmp → podmiana),
// więc restart hostingu w trakcie zapisu nie psuje danych. Przy wyłączaniu bot zapisuje wszystko od razu.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'dane');
const wszystkie = [];

function wczytaj(file, domyslne) {
  const base = JSON.parse(JSON.stringify(domyslne));
  if (!fs.existsSync(file)) return base;
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return { ...base, ...(raw.trim() ? JSON.parse(raw) : {}) };
  } catch (e) {
    const kopia = `${file}.uszkodzony-${Date.now()}`;
    try {
      fs.renameSync(file, kopia);
    } catch {
      /* trudno */
    }
    console.error(`⚠️ ${path.basename(file)} był uszkodzony (${e.message}) – odłożony jako ${path.basename(kopia)}`);
    return base;
  }
}

function store(nazwa, domyslne) {
  const file = path.join(DIR, `${nazwa}.json`);
  let timer = null;
  const s = {
    file,
    data: wczytaj(file, domyslne),
    save() {
      clearTimeout(timer);
      timer = setTimeout(() => s.flush(), 250);
    },
    flush() {
      clearTimeout(timer);
      timer = null;
      try {
        fs.mkdirSync(DIR, { recursive: true });
        fs.writeFileSync(`${file}.tmp`, JSON.stringify(s.data, null, 2));
        fs.renameSync(`${file}.tmp`, file);
      } catch (e) {
        console.error(`❌ Nie udało się zapisać ${nazwa}.json:`, e.message);
      }
    },
  };
  wszystkie.push(s);
  return s;
}

const zapiszWszystko = () => wszystkie.forEach((s) => s.flush());
process.on('exit', zapiszWszystko);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    zapiszWszystko();
    console.log('💾 Dane zapisane – wyłączam bota.');
    process.exit(0);
  });
}

module.exports = { store, zapiszWszystko, ROOT };
