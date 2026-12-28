// 🔮 Aurabot︲start (hosting odpala ten plik). Za stary Node = czytelny komunikat zamiast dziwnego błędu.
const [glowna, druga] = process.versions.node.split('.').map(Number);
if (glowna < 22 || (glowna === 22 && druga < 12)) {
  console.error(`❌ Bot potrzebuje Node.js 22.12 albo nowszego, a tu jest ${process.version}. W panelu hostingu zmień wersję (Startup → Docker Image → Node 22).`);
  process.exit(1);
}
require('./src/index.js');
