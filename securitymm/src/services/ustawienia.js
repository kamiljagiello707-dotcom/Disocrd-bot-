// 🛡️ SecurityMm™︲ustawienia zmieniane na Discordzie (Panel Admina) – siedzą w MongoDB (guilds.settings).
// Czego nikt jeszcze nie zmienił, to bot bierze z config.js.
const config = require('../config.js');
const state = require('../state.js');

const DOMYSLNE = {
  headerEmoji: () => config.headerEmoji, // 'panel' = pasująca emotka w każdym nagłówku • 'marka' = wszędzie emotka marki
  fees: () => ({ min: config.fees.min, tiers: config.fees.tiers }), // progi prowizji
  sharePct: () => config.middlemen.sharePct, // ile % prowizji zostaje u middlemana
  settleInfo: () => '', // gdzie middlemani wpłacają część serwera
  paused: () => false, // true = nowe transakcje wstrzymane
  lcStart: () => 0, // legit checki sprzed tego bota (doliczane do licznika)
  pay: () => ({}), // metody płatności: { blik: { on, fee } }
  recruit: () => ({}), // rekrutacja: { mm: true, mod: false }
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

// ───────────── metody płatności ─────────────
// wszystkie z configu + zmiany administracji → [{ id, name, emoji, fee, on, code }]
function metody(guildId) {
  const zmiany = wez(guildId, 'pay');
  return config.payments.map((p) => ({ ...p, on: zmiany[p.id]?.on ?? !p.off, fee: zmiany[p.id]?.fee ?? p.fee ?? 0 }));
}
const wlaczone = (guildId) => metody(guildId).filter((p) => p.on);
// po id albo nazwie (także wyłączona – stare transakcje dalej mają swoją metodę)
const metoda = (guildId, id) => metody(guildId).find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
const nazwaMetody = (id) => config.payments.find((p) => p.id === id)?.name || id || '—';
// dopłata za metodę (w górę do grosza)
const doplata = (gr, m) => Math.ceil((gr * (m?.fee || 0)) / 100);

// ───────────── rekrutacja ─────────────
const stanowiska = (guildId) => {
  const zmiany = wez(guildId, 'recruit');
  return config.recruit.positions.map((p) => ({ ...p, open: zmiany[p.id] ?? Boolean(p.open) }));
};

module.exports = { wez, ustaw, metody, wlaczone, metoda, nazwaMetody, doplata, stanowiska };
