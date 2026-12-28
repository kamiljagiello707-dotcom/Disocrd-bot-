// 🔮 Aurabot︲rzeczy na tym samym serwerze robimy po kolei (dwa szybkie kliknięcia nie zrobią dwóch kanałów)
const ogony = new Map();
function poKolei(klucz, fn) {
  const p = (ogony.get(klucz) || Promise.resolve()).catch(() => {}).then(fn);
  ogony.set(klucz, p);
  p.catch(() => {}).finally(() => ogony.get(klucz) === p && ogony.delete(klucz));
  return p;
}
const zajete = (klucz) => ogony.has(klucz);
const sen = (ms) => new Promise((r) => setTimeout(r, ms));
// lista zadań, max `ile` naraz
async function rownolegle(lista, ile, fn) {
  const wyniki = [];
  let n = 0;
  await Promise.all(Array.from({ length: Math.min(ile, lista.length) }, async () => {
    while (n < lista.length) {
      const i = n;
      n += 1;
      wyniki[i] = await fn(lista[i], i);
    }
  }));
  return wyniki;
}
module.exports = { poKolei, zajete, sen, rownolegle };
