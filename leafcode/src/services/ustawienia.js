const config = require('../config.js');
const state = require('../state.js');
const ui = require('../style/ui.js');

const DOMYSLNE = {
  pay: () => ({}),
  ochrona: () => ({}),
  zaufani: () => [],
  wpuszczone: () => [],
  recruit: () => ({}),
  faq: () => null,
  backup: () => null,
  autoPing: () => ({ on: config.autoPing.on, channels: config.autoPing.channels }),
  nagroda: () => config.reviews.reward,
  queueMax: () => config.queue.max,
  settleGr: () => Math.round(config.settlements.amount * 100),
  settleDays: () => config.settlements.everyDays,
};
const wez = (guildId, klucz) => state.get(guildId).settings[klucz] ?? DOMYSLNE[klucz]?.() ?? null;
const ustaw = (guildId, klucz, wartosc) => state.ustaw(guildId, 'settings', klucz, wartosc);

function metody(guildId) {
  const zmiany = wez(guildId, 'pay');
  return config.payments.map((p) => ({ ...p, on: zmiany[p.id]?.on ?? !p.off, fee: zmiany[p.id]?.fee ?? p.fee ?? 0, minGr: zmiany[p.id]?.minGr ?? Math.round((p.min || 0) * 100) }));
}
const wlaczone = (guildId) => metody(guildId).filter((p) => p.on);
const metoda = (guildId, id) => metody(guildId).find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
const nazwaMetody = (id) => config.payments.find((p) => p.id === id)?.name || id || '—';
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));
const zaMalo = (gr, m) => (m?.minGr && gr < m.minGr ? `**${m.name}** działa od ${ui.code(ui.zl(m.minGr))}.` : null);

const stanowiska = (guildId) => config.recruit.positions.map((p) => ({ ...p, ...wez(guildId, 'recruit')[p.id] }));
const zmienStanowisko = (guildId, id, zmiany) => ustaw(guildId, 'recruit', { ...wez(guildId, 'recruit'), [id]: { ...wez(guildId, 'recruit')[id], ...zmiany } });

const ochrona = (guildId) => ({ ...config.ochrona, ...wez(guildId, 'ochrona') });
const zmienOchrone = (guildId, zmiany) => ustaw(guildId, 'ochrona', { ...wez(guildId, 'ochrona'), ...zmiany });

module.exports = { ochrona, zmienOchrone, stanowiska, zmienStanowisko, wez, ustaw, metody, wlaczone, metoda, nazwaMetody, zProwizja, zaMalo };
