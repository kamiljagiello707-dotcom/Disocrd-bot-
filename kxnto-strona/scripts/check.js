// npm run check – składnia wszystkich plików JS (serwer + przeglądarka)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const katalogi = ['.', 'src', 'scripts', 'public/assets/js', 'public/assets/js/admin'];
let ile = 0;
for (const k of katalogi) {
  for (const f of fs.readdirSync(k)) {
    if (!f.endsWith('.js')) continue;
    const p = path.join(k, f);
    try {
      execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
      ile++;
    } catch (e) {
      console.error(`❌ ${p}\n${e.stderr}`);
      process.exit(1);
    }
  }
}
console.log(`✅ Wszystkie pliki OK (${ile})`);
