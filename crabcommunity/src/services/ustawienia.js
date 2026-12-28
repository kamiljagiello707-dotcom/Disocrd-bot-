// 🦀 CrabCommunity︲ustawienia zmieniane na Discordzie (Panel Ownera) – siedzą w MongoDB (guilds.settings).
// Czego nikt jeszcze nie zmienił, to bot bierze z config.js.
const config = require('../config.js');
const state = require('../state.js');
const ui = require('../style/ui.js');

const DOMYSLNE = {
  pay: () => ({}), // metody płatności: { blik: { on } }
  ochrona: () => ({}), // Ochrona Serwera: { links, ads, raid, words, allow, banned }
  recruit: () => ({}), // stanowiska z #rekrutacja: { pomocnik: { open, slots, minAge, accountDays } }
  faq: () => null, // własna lista pytań z #faq (null = ta z config.js)
  goal: () => null, // cel wpłat na projekt: { name, amountGr, since, doneAt }
  social: () => null, // linki z #social·media: [{ name, url }] (null = te z config.js)
  xp: () => null, // mnożnik XP z Panelu Ownera: { x, until }
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

// ───────────── metody płatności ─────────────
// wszystkie z configu + zmiany właściciela → [{ id, name, emoji, on }]
const metody = (guildId) => config.payments.map((p) => ({ ...p, on: wez(guildId, 'pay')[p.id]?.on ?? !p.off }));
const wlaczone = (guildId) => metody(guildId).filter((p) => p.on);
// po id albo nazwie (także wyłączona – stare wpłaty dalej mają swoją metodę)
const metoda = (guildId, id) => metody(guildId).find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
const nazwaMetody = (id) => config.payments.find((p) => p.id === id)?.name || id || '—';
// ───────────── rekrutacja ─────────────
// stanowiska z configu + zmiany właściciela → [{ id, name, role, icon, text, questions, open, slots, minAge, accountDays }]
const stanowiska = (guildId) => config.recruit.positions.map((p) => ({ ...p, ...wez(guildId, 'recruit')[p.id] }));
const zmienStanowisko = (guildId, id, zmiany) => ustaw(guildId, 'recruit', { ...wez(guildId, 'recruit'), [id]: { ...wez(guildId, 'recruit')[id], ...zmiany } });

// ───────────── ochrona serwera ─────────────
const ochrona = (guildId) => ({ ...config.ochrona, ...wez(guildId, 'ochrona') });
const zmienOchrone = (guildId, zmiany) => ustaw(guildId, 'ochrona', { ...wez(guildId, 'ochrona'), ...zmiany });

module.exports = { ochrona, zmienOchrone, stanowiska, zmienStanowisko, wez, ustaw, metody, wlaczone, metoda, nazwaMetody };
