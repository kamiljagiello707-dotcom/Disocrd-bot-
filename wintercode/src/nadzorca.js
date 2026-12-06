// ❄️ WinterCode︲NADZORCA – mały proces, który pilnuje bota. Bot chodzi jako proces-dziecko:
// • kod 42 = aktualizacja → nowy start od razu (świeży kod, bez wchodzenia na hosting),
// • nowa wersja wywali się przy starcie → nadzorca przywraca kopię starych plików i odpala bota jeszcze raz,
// • zwykły crash → restart po chwili (coraz dłuższej, jak crashuje w kółko),
// • kod 3 = zły token / brak discord.js → koniec (restart nic nie da), 0 = normalne wyłączenie.
// Nadzorca nie ładuje discord.js – zjada kilka MB. Wyłączysz go w .env: NADZORCA=0.
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DATA = process.env.BOT_DATA || path.join(ROOT, 'data');
const PLIK = path.join(DATA, 'update.json');
const KOD_AKTUALIZACJI = 42;
const KOD_KONIEC = 3;

const czytaj = () => {
  try {
    return JSON.parse(fs.readFileSync(PLIK, 'utf8'));
  } catch {
    return {};
  }
};
const zapisz = (stan) => {
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(`${PLIK}.tmp`, JSON.stringify(stan, null, 2));
  fs.renameSync(`${PLIK}.tmp`, PLIK);
};
// ścieżka z aktualizacji („src/x.js”) → plik w folderze bota; nic poza folderem i nic z data/
const wBocie = (rel) => {
  const p = path.resolve(ROOT, ...String(rel).split('/'));
  if (!p.startsWith(ROOT + path.sep) || p.startsWith(DATA + path.sep)) throw new Error(`zła ścieżka: ${rel}`);
  return p;
};

// przywraca pliki sprzed aktualizacji (kopia w data/kopie-aktualizacji/…) i zapamiętuje, że ta wersja jest zła
function cofnij(stan, powod) {
  const p = stan.pending;
  if (!p) return false;
  const kopia = path.join(DATA, p.backup || '');
  for (const rel of p.added || []) fs.rmSync(wBocie(rel), { force: true });
  for (const rel of [...(p.changed || []), ...(p.deleted || [])]) {
    const z = path.join(kopia, ...rel.split('/'));
    if (!fs.existsSync(z)) continue;
    fs.mkdirSync(path.dirname(wBocie(rel)), { recursive: true });
    fs.copyFileSync(z, wBocie(rel));
  }
  if (p.deps) {
    try {
      execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'inherit', timeout: 5 * 60 * 1000 });
    } catch (e) {
      console.error('⚠️ Nadzorca: npm install po cofnięciu:', e.message);
    }
  }
  stan.bad = [...new Set([...(stan.bad || []), p.to?.sha].filter(Boolean))].slice(-20);
  stan.result = { status: 'rollback', from: p.from || null, to: p.to || null, at: Math.floor(Date.now() / 1000), powod, zgloszone: false };
  stan.pending = null;
  zapisz(stan);
  return true;
}

function start(skrypt) {
  let dziecko = null;
  let stop = false;
  const crashe = [];
  const odpal = () => {
    dziecko = spawn(process.execPath, [...process.execArgv, skrypt, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, WC_DZIECKO: '1' } });
    const start = Date.now();
    dziecko.on('exit', (kod, sygnal) => {
      dziecko = null;
      if (stop) return process.exit(kod ?? 0);
      if (kod === KOD_AKTUALIZACJI) {
        console.log('🔄 Nadzorca: aktualizacja – odpalam nową wersję...');
        return odpal();
      }
      const stan = czytaj();
      if (stan.pending && kod !== 0) {
        console.error(`⚠️ Nadzorca: nowa wersja się wywaliła (kod ${kod ?? sygnal}) – wracam do poprzedniej.`);
        try {
          cofnij(stan, `kod ${kod ?? sygnal} po ${Math.round((Date.now() - start) / 1000)} s`);
        } catch (e) {
          console.error('❌ Nadzorca: nie udało się cofnąć aktualizacji:', e.message);
        }
        return odpal();
      }
      if (kod === 0 || kod === KOD_KONIEC) return process.exit(kod);
      // zwykły crash: 5 s, a jak sypie się w kółko – coraz dłużej (max 2 min)
      const teraz = Date.now();
      crashe.push(teraz);
      while (crashe.length && teraz - crashe[0] > 10 * 60 * 1000) crashe.shift();
      const ile = Math.min(120, 5 * 2 ** (crashe.length - 1));
      console.error(`⚠️ Nadzorca: bot padł (kod ${kod ?? sygnal}) – restart za ${ile} s.`);
      return setTimeout(odpal, ile * 1000);
    });
  };
  // wyłączenie z panelu hostingu → przekazujemy dziecku i kończymy razem z nim
  for (const s of ['SIGINT', 'SIGTERM']) {
    process.on(s, () => {
      stop = true;
      if (dziecko) dziecko.kill(s);
      else process.exit(0);
    });
  }
  odpal();
}

module.exports = { start, cofnij, czytaj, zapisz, wBocie, PLIK, DATA, ROOT, KOD_AKTUALIZACJI, KOD_KONIEC };
