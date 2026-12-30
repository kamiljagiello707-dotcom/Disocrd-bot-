// 🐒 JungleExchange︲ustawienia zmieniane na Discordzie (Panel Ownera i Panel Rozliczeń) – siedzą w MongoDB (guilds.settings).
// Czego nikt jeszcze nie zmienił, to bot bierze z config.js.
const config = require('../config.js');
const state = require('../state.js');
const { bezOgonkow } = require('../style/symbols.js');

const DOMYSLNE = {
  waluty: () => ({}), // włączone i wyłączone: { blik: true }
  prowizje: () => ({}), // zmienione prowizje w %: { 'blik>ltc': 6 } (null = takiej wymiany nie robimy)
  minFeeGr: () => Math.round(config.wymiana.minProwizja * 100), // najmniejsza prowizja (grosze)
  recruit: () => ({}), // stanowiska: { exchanger: { open, slots, minAge, minLc, accountDays } }
  ochrona: () => ({}), // Ochrona Serwera: co jest włączone i dozwolone strony { links, ads, raid, …, allow }
  zaufani: () => [], // osoby i boty, których ochrona nie zatrzymuje (ustawia je tylko założyciel serwera)
  wpuszczone: () => [], // boty, które wolno dodać („Wpuść Bota”)
  backup: () => null, // zaproszenie na serwer zapasowy: { code, members }
  autoPing: () => ({ on: config.autoPing.on, channels: config.autoPing.channels }), // Auto Ping po wymianie: { on, channels }
  nagroda: () => config.reviews.reward, // Zniżka Za Opinię: { pct, days } (pct 0 = wyłączona)
  settleGr: () => Math.round(config.settlements.amount * 100), // ile płaci każda osoba przy rozliczeniu (grosze)
  settleDays: () => config.settlements.everyDays, // co ile dni jest rozliczenie
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

// ───────────── waluty ─────────────
const waluty = (guildId) => config.waluty.map((w) => ({ ...w, on: wez(guildId, 'waluty')[w.id] ?? !w.off }));
const wlaczone = (guildId) => waluty(guildId).filter((w) => w.on);
// po id, nazwie albo aliasie („litecoin” → LTC) – także wyłączona, bo stare wymiany dalej mają swoją walutę
const zwykly = (s) => bezOgonkow(s).toLowerCase().replace(/[\s_.-]+/g, ' ').trim();
const waluta = (co) => config.waluty.find((w) => [w.id, w.name, ...(w.alias || [])].some((x) => zwykly(x) === zwykly(co))) || null;
const nazwaWaluty = (id) => waluta(id)?.name || id || '—';
const przelaczWalute = (guildId, id, on) => ustaw(guildId, 'waluty', { ...wez(guildId, 'waluty'), [id]: on });

// ───────────── prowizje ─────────────
// „5”, „4,5%” → liczba od 0 do 100 (null = zły zapis)
const procent = (txt) => {
  const t = String(txt ?? '').replace(',', '.').replace('%', '').trim();
  const n = Math.round(Number(t) * 10) / 10;
  return t && n >= 0 && n <= 100 ? n : null;
};
const pctTxt = (n) => `${String(n).replace('.', ',')}%`;
const para = (z, na) => `${z}>${na}`;
// prowizja w % na tę wymianę (null = takiej nie robimy)
function prowizja(guildId, z, na) {
  if (z === na) return null;
  const zmiana = wez(guildId, 'prowizje')[para(z, na)];
  if (zmiana !== undefined) return zmiana;
  const cennik = config.prowizje[z] || {};
  if (cennik[na] !== undefined) return cennik[na];
  return config.waluty.find((w) => w.id === na)?.tylkoZ ? null : cennik['*'] ?? null; // PSC, Vinted czy wpłatomat można tylko wysłać
}
const zmienProwizje = (guildId, z, zmiany) => ustaw(guildId, 'prowizje', { ...wez(guildId, 'prowizje'), ...Object.fromEntries(Object.entries(zmiany).map(([na, pct]) => [para(z, na), pct])) });
// na co można wymienić tę walutę → [{ waluta, pct }]
const wymiany = (guildId, z) => wlaczone(guildId).map((w) => ({ waluta: w, pct: prowizja(guildId, z, w.id) })).filter((x) => x.pct !== null);
// wymiana 1:1 nie ma prowizji, reszta – co najmniej minimalną; promocja i kod obniżają samą prowizję, a nie kwotę
const ulga = (gr, pct) => Math.round(gr * (1 - Math.min(100, pct || 0) / 100));
function policz(guildId, { kwotaGr, pct, promoPct = 0, codePct = 0 }) {
  const pelna = pct ? Math.max(Math.ceil((kwotaGr * pct) / 100), wez(guildId, 'minFeeGr')) : 0;
  const feeGr = ulga(ulga(pelna, promoPct), codePct);
  return { feeGr, outGr: kwotaGr - feeGr };
}
// odwrotnie: ile wysłać, żeby na rękę zostało tyle (szukamy najmniejszej takiej kwoty)
function ileWyslac(guildId, { naReke, pct, promoPct = 0 }) {
  let [od, doGr] = [naReke, naReke * 3 + 100000];
  while (od < doGr) {
    const srodek = Math.floor((od + doGr) / 2);
    if (policz(guildId, { kwotaGr: srodek, pct, promoPct }).outGr >= naReke) doGr = srodek;
    else od = srodek + 1;
  }
  return od;
}

// ───────────── rekrutacja ─────────────
// stanowiska z configu + zmiany właściciela → [{ id, name, role, icon, questions, open, slots, minAge, minLc, accountDays }]
const stanowiska = (guildId) => config.recruit.positions.map((p) => ({ ...p, ...wez(guildId, 'recruit')[p.id] }));
const zmienStanowisko = (guildId, id, zmiany) => ustaw(guildId, 'recruit', { ...wez(guildId, 'recruit'), [id]: { ...wez(guildId, 'recruit')[id], ...zmiany } });

// ───────────── ochrona serwera ─────────────
const ochrona = (guildId) => ({ ...config.ochrona, ...wez(guildId, 'ochrona') });
const zmienOchrone = (guildId, zmiany) => ustaw(guildId, 'ochrona', { ...wez(guildId, 'ochrona'), ...zmiany });

module.exports = { ochrona, zmienOchrone, stanowiska, zmienStanowisko, wez, ustaw, waluty, wlaczone, waluta, nazwaWaluty, przelaczWalute, procent, pctTxt, prowizja, zmienProwizje, wymiany, policz, ileWyslac };
