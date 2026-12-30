// 🐒 JungleExchange︲KURSY WALUT do kalkulatora prowizji: średnie kursy NBP (tabela A). Odświeżają się co kilka godzin (config.kalkulator.cacheH),
// a gdy NBP nie odpowiada, bot liczy po ostatnim znanym kursie. Same wymiany i tickety są zawsze w PLN.
const config = require('../config.js');

const ADRES = 'https://api.nbp.pl/api/exchangerates/tables/A?format=json';
const TIMEOUT = 6000;
const PONOWNIE = 60 * 1000; // po nieudanej próbie bot nie męczy NBP przy każdym kliknięciu
let pamiec = { at: 0, kursy: {} };
let trwa = null;

async function pobierz() {
  const res = await fetch(ADRES, { signal: AbortSignal.timeout(TIMEOUT), headers: { Accept: 'application/json', 'User-Agent': 'exchange-bot' } });
  if (!res.ok) throw new Error(`NBP odpowiedział ${res.status}`);
  const rates = (await res.json())?.[0]?.rates || [];
  const kursy = Object.fromEntries(rates.filter((r) => /^[A-Z]{3}$/.test(r.code) && Number(r.mid) > 0).map((r) => [r.code, Number(r.mid)]));
  if (!Object.keys(kursy).length) throw new Error('NBP nie podał kursów');
  return kursy;
}
// ile PLN kosztuje 1 sztuka waluty („EUR” → 4.2691); null = nie wiadomo
async function kurs(kod) {
  if (kod === config.currency) return 1;
  if (Date.now() - pamiec.at > config.kalkulator.cacheH * 3600 * 1000) {
    trwa ||= pobierz()
      .then((kursy) => (pamiec = { at: Date.now(), kursy }))
      .catch((err) => {
        console.error('⚠️ Kursy walut:', err.message);
        pamiec.at = Date.now() - config.kalkulator.cacheH * 3600 * 1000 + PONOWNIE;
      })
      .finally(() => (trwa = null));
    await trwa;
  }
  return pamiec.kursy[kod] || null;
}
const waluty = config.kalkulator.waluty.filter((w) => /^[A-Z]{3}$/.test(w.id));

module.exports = { kurs, waluty };
