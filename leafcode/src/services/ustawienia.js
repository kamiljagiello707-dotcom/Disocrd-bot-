// 🍂 LeafCode︲ustawienia zmieniane na Discordzie (Panel ownera i Panel rozliczeń) – siedzą w MongoDB (guilds.settings).
// Czego nikt jeszcze nie zmienił, to bot bierze z config.js.
const config = require('../config.js');
const state = require('../state.js');
const ui = require('../style/ui.js');

const DOMYSLNE = {
  pay: () => ({}), // metody płatności: { blik: { on, fee, min } }
  ochrona: () => ({}), // Ochrona Serwera: co jest włączone i dozwolone strony { links, ads, raid, …, allow }
  zaufani: () => [], // osoby i boty, których ochrona nie zatrzymuje (ustawia je tylko założyciel serwera)
  wpuszczone: () => [], // boty, które wolno dodać („Wpuść bota”)
  recruit: () => ({}), // stanowiska z #rekrutacja: { developer: { open, slots, minAge, minLc, accountDays } }
  faq: () => null, // własna lista pytań z #faq (null = ta z config.js)
  backup: () => null, // zaproszenie na serwer zapasowy: { code, members }
  autoPing: () => ({ on: config.autoPing.on, channels: config.autoPing.channels }), // Auto Ping po „Zrealizowano”: { on, channels }
  nagroda: () => config.reviews.reward, // Rabat za opinię: { pct, days } (pct 0 = wyłączona)
  queueMax: () => config.queue.max, // ile projektów zespół prowadzi jednocześnie (0 = bez limitu)
  settleGr: () => Math.round(config.settlements.amount * 100), // ile płaci każda osoba przy rozliczeniu (grosze)
  settleDays: () => config.settlements.everyDays, // co ile dni jest rozliczenie
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

// ───────────── metody płatności ─────────────
// wszystkie z configu + zmiany właściciela → [{ id, name, emoji, fee, minGr, on }]
function metody(guildId) {
  const zmiany = wez(guildId, 'pay');
  return config.payments.map((p) => ({ ...p, on: zmiany[p.id]?.on ?? !p.off, fee: zmiany[p.id]?.fee ?? p.fee ?? 0, minGr: zmiany[p.id]?.minGr ?? Math.round((p.min || 0) * 100) }));
}
const wlaczone = (guildId) => metody(guildId).filter((p) => p.on);
// po id albo nazwie (także wyłączona – stare zamówienia dalej mają swoją metodę)
const metoda = (guildId, id) => metody(guildId).find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
const nazwaMetody = (id) => config.payments.find((p) => p.id === id)?.name || id || '—';
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));
// za mała kwota na tę metodę → zdanie dla osoby, która to wpisała (null = w porządku)
const zaMalo = (gr, m) => (m?.minGr && gr < m.minGr ? `Minimalna kwota dla metody **${m.name}** to ${ui.code(ui.zl(m.minGr))}.` : null);

// ───────────── rekrutacja ─────────────
// stanowiska z configu + zmiany właściciela → [{ id, name, role, icon, text, questions, open, slots, minAge, minLc, accountDays }]
const stanowiska = (guildId) => config.recruit.positions.map((p) => ({ ...p, ...wez(guildId, 'recruit')[p.id] }));
const zmienStanowisko = (guildId, id, zmiany) => ustaw(guildId, 'recruit', { ...wez(guildId, 'recruit'), [id]: { ...wez(guildId, 'recruit')[id], ...zmiany } });

// ───────────── ochrona serwera ─────────────
const ochrona = (guildId) => ({ ...config.ochrona, ...wez(guildId, 'ochrona') });
const zmienOchrone = (guildId, zmiany) => ustaw(guildId, 'ochrona', { ...wez(guildId, 'ochrona'), ...zmiany });

module.exports = { ochrona, zmienOchrone, stanowiska, zmienStanowisko, wez, ustaw, metody, wlaczone, metoda, nazwaMetody, zProwizja, zaMalo };
