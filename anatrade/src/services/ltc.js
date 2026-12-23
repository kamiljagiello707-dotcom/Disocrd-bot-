// 🧨 Anatrade™︲LITECOIN: kurs LTC → config.currency (CoinGecko, zapas: Coinbase) i sprawdzanie transakcji po TXID w blockchainie
// (BlockCypher, zapas: litecoinspace.org). Bez kluczy API – opcjonalny BLOCKCYPHER_TOKEN w .env daje większe limity.
const config = require('../config.js');

const LITOSHI = 100000000;
const TIMEOUT = 15000;
// adres LTC: stary (L…/M…/3…) albo bech32 (ltc1…)
const ADRES = /^(?:[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}|ltc1[a-z0-9]{39,59})$/;
const TXID = /^[a-f0-9]{64}$/i;
const czyAdres = (a) => ADRES.test(String(a || '').trim());
const czyTxid = (t) => TXID.test(String(t || '').trim());
const takiSam = (a, b) => (/^ltc1/i.test(a) ? String(a).toLowerCase() === String(b).toLowerCase() : a === b);

async function json(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), headers: { Accept: 'application/json', 'User-Agent': 'shop-bot' } });
  if (res.status === 404) throw Object.assign(new Error('Nie znaleziono'), { brak: true });
  if (res.status === 400) throw Object.assign(new Error('Zły TXID'), { brak: true });
  if (!res.ok) throw new Error(`API odpowiedziało ${res.status}`);
  return res.json();
}

// ───────────── KURS ─────────────
let kursPamiec = null; // { cena, at, zrodlo }
async function kurs() {
  if (kursPamiec && Date.now() - kursPamiec.at < 60 * 1000) return kursPamiec;
  const W = String(config.currency).toLowerCase();
  const zrodla = [
    ['CoinGecko', async () => (await json(`https://api.coingecko.com/api/v3/simple/price?ids=litecoin&vs_currencies=${W}`))?.litecoin?.[W]],
    ['Coinbase', async () => Number((await json('https://api.coinbase.com/v2/exchange-rates?currency=LTC'))?.data?.rates?.[W.toUpperCase()])],
  ];
  let ostatniBlad = null;
  for (const [zrodlo, fn] of zrodla) {
    try {
      const cena = Number(await fn());
      if (cena > 0 && Number.isFinite(cena)) {
        kursPamiec = { cena, at: Date.now(), zrodlo };
        return kursPamiec;
      }
    } catch (err) {
      ostatniBlad = err;
    }
  }
  throw new Error(`Brak kursu LTC (${ostatniBlad?.message || 'pusta odpowiedź'})`);
}
// grosze → litoshi (w górę, żeby serwer nie dostał mniej)
const naLitoshi = (gr, cena) => Math.ceil(((gr / 100) / cena) * LITOSHI);
const ltcTxt = (litoshi) => `${(litoshi / LITOSHI).toFixed(8)} LTC`;

// ───────────── TRANSAKCJA ─────────────
// → { txid, confirmations, time: Date|null, outputs: [{ address, litoshi }], zrodlo }
async function blockcypher(txid) {
  const token = config.ltc.blockcypherToken ? `&token=${encodeURIComponent(config.ltc.blockcypherToken)}` : '';
  const d = await json(`https://api.blockcypher.com/v1/ltc/main/txs/${txid}?limit=100${token}`);
  return {
    txid: d.hash,
    confirmations: Number(d.confirmations || 0),
    time: d.confirmed ? new Date(d.confirmed) : d.received ? new Date(d.received) : null,
    outputs: (d.outputs || []).flatMap((o) => (o.addresses || []).map((a) => ({ address: a, litoshi: Number(o.value || 0) }))),
    zrodlo: 'BlockCypher',
  };
}
async function litecoinspace(txid) {
  const d = await json(`https://litecoinspace.org/api/tx/${txid}`);
  let confirmations = 0;
  if (d.status?.confirmed && d.status.block_height) {
    const tip = Number(await (await fetch('https://litecoinspace.org/api/blocks/tip/height', { signal: AbortSignal.timeout(TIMEOUT) })).text());
    confirmations = tip >= d.status.block_height ? tip - d.status.block_height + 1 : 1;
  }
  return {
    txid: d.txid,
    confirmations,
    time: d.status?.block_time ? new Date(d.status.block_time * 1000) : null,
    outputs: (d.vout || []).filter((o) => o.scriptpubkey_address).map((o) => ({ address: o.scriptpubkey_address, litoshi: Number(o.value || 0) })),
    zrodlo: 'litecoinspace',
  };
}
// pierwsze API, które odpowie; „brak” tylko gdy ŻADNE nie zna tej transakcji
async function transakcja(txid) {
  const bledy = [];
  for (const fn of [blockcypher, litecoinspace]) {
    try {
      return await fn(txid);
    } catch (err) {
      bledy.push(err);
    }
  }
  if (bledy.every((b) => b.brak)) throw Object.assign(new Error('Nie ma takiej transakcji w sieci Litecoin'), { brak: true });
  throw new Error(`Blockchain nie odpowiada (${bledy.map((b) => b.message).join(' / ')})`);
}
// ile litoshi ta transakcja wysłała na nasz adres
const naAdres = (tx, adres) => tx.outputs.filter((o) => takiSam(o.address, adres)).reduce((a, o) => a + o.litoshi, 0);

module.exports = { LITOSHI, czyAdres, czyTxid, kurs, naLitoshi, ltcTxt, transakcja, naAdres, takiSam };
