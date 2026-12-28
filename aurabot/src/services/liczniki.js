// 🔮 Aurabot︲liczniki w nazwach kanałów („⭐︲opinie➔42”). Discord pozwala zmienić nazwę 2 razy na 10 minut, więc zbieramy zmiany i robimy jedną.
const czeka = new Map();
const ostatnio = new Map();
const PRZERWA = 6 * 60e3;
function ustaw(kanal, liczba) {
  if (!kanal) return;
  const nazwa = `${kanal.name.replace(/➔\d+$/, '')}➔${liczba}`.slice(-100);
  if (nazwa === kanal.name) return void czeka.delete(kanal.id);
  const byl = czeka.has(kanal.id);
  czeka.set(kanal.id, [kanal, nazwa]);
  if (byl) return;
  const t = setTimeout(async () => {
    const [k, n] = czeka.get(kanal.id) || [];
    czeka.delete(kanal.id);
    if (!k || k.name === n) return;
    ostatnio.set(k.id, Date.now());
    await k.setName(n, 'Aurabot – licznik').catch(() => {});
  }, Math.max(1500, (ostatnio.get(kanal.id) || 0) + PRZERWA - Date.now()));
  t.unref?.();
}
module.exports = { ustaw };
