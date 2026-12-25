// ⚔️ AnarchiaShop︲ustawienia zmieniane na Discordzie (Panel Ownera i Panel Rozliczeń) – siedzą w MongoDB (guilds.settings).
// Czego nikt jeszcze nie zmienił, to bot bierze z config.js.
const config = require('../config.js');
const state = require('../state.js');

const DOMYSLNE = {
  pay: () => ({}), // metody płatności: { blik: { on, fee } }
  settleGr: () => Math.round(config.settlements.amount * 100), // ile płaci każda osoba przy rozliczeniu (grosze)
  settleDays: () => config.settlements.everyDays, // co ile dni jest rozliczenie
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

// ───────────── metody płatności ─────────────
// wszystkie z configu + zmiany właściciela → [{ id, name, emoji, fee, on }]
function metody(guildId) {
  const zmiany = wez(guildId, 'pay');
  return config.payments.map((p) => ({ ...p, on: zmiany[p.id]?.on ?? !p.off, fee: zmiany[p.id]?.fee ?? p.fee ?? 0 }));
}
const wlaczone = (guildId) => metody(guildId).filter((p) => p.on);
// po id albo nazwie (także wyłączona – stare zamówienia dalej mają swoją metodę)
const metoda = (guildId, id) => metody(guildId).find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
const nazwaMetody = (id) => config.payments.find((p) => p.id === id)?.name || id || '—';
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

module.exports = { wez, ustaw, metody, wlaczone, metoda, nazwaMetody, zProwizja };
