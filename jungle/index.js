// 🐒 JungleExchange︲plik startowy dla hostingów z panelem (MAIN_FILE = index.js)
const [glowna, mniejsza] = process.versions.node.split('.').map(Number);
if (glowna < 20 || (glowna === 20 && mniejsza < 19)) {
  console.error(`❌ Za stary Node.js (${process.versions.node}). Ustaw wersję 22 w zakładce Startup na hostingu i odpal bota jeszcze raz.`);
  process.exit(1);
}
require('./src/index.js').uruchom();
