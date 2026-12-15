// 🎮 TanieGierki︲ceny ze Steama (oficjalne API sklepu, ceny w złotówkach). Nasza cena = cena Steam × mnożnik kategorii,
// zaokrąglona do „,99” (min. 4.99 zł). Gry z auto=false (ręczna cena z panelu admina) dostają tylko nową cenę Steam do porównania.
const config = require('../config.js');
const gry = require('../data/gry.js');
const { Product, Guild } = require('../db/models');

const API = 'https://store.steampowered.com/api/appdetails';
const PACZKA = 40;

const mnoznik = (cat) => gry.categories.find((c) => c.id === cat)?.mult ?? 1;
// 129.00 zł × 0.22 = 28.38 → 28.99 zł (w groszach)
const naszaCena = (steamGr, cat) => Math.max(499, Math.floor((steamGr * mnoznik(cat)) / 100) * 100 + 99);

async function pobierz(appIds) {
  const wynik = new Map();
  for (let i = 0; i < appIds.length; i += PACZKA) {
    const paczka = appIds.slice(i, i + PACZKA);
    const url = `${API}?appids=${paczka.join(',')}&cc=${config.shop.steamCountry || 'pl'}&filters=price_overview`;
    const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'Accept-Language': 'pl' } });
    if (!res.ok) throw new Error(`Steam odpowiedział ${res.status}`);
    const json = await res.json();
    for (const id of paczka) {
      const p = json?.[id]?.success && json[id].data?.price_overview;
      if (p && Number.isInteger(p.initial)) wynik.set(id, { initialGr: p.initial, finalGr: p.final, promo: p.discount_percent || 0 });
    }
  }
  return wynik;
}

// odśwież ceny jednego serwera → { sprawdzone, zmienione, bezCeny }
async function odswiez(guildId) {
  const lista = await Product.find({ guildId, appId: { $ne: null } });
  const ceny = await pobierz([...new Set(lista.map((p) => p.appId))]);
  let zmienione = 0;
  const bezCeny = [];
  for (const p of lista) {
    const c = ceny.get(p.appId);
    if (!c) {
      bezCeny.push(p.name);
      continue;
    }
    const nowa = p.auto ? naszaCena(c.initialGr, p.cat) : p.priceGr;
    if (p.steamGr !== c.initialGr || p.priceGr !== nowa) zmienione += 1;
    p.set({ steamGr: c.initialGr, priceGr: nowa, steamAt: new Date() });
    await p.save();
  }
  await Guild.updateOne({ guildId }, { lastSteamRefresh: new Date() });
  return { sprawdzone: lista.length, zmienione, bezCeny };
}

module.exports = { pobierz, odswiez, naszaCena, mnoznik };
