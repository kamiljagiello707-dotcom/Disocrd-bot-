// ❄️ WinterCode︲ustawienia zmieniane z Discorda (panel „Ustawienia Bota”, „Kody Rabatowe”) – data/settings.json.
// Każda sekcja = wartości z config.js + to, co zmieniłeś na serwerze (zmiany z Discorda wygrywają).
const config = require('./config.js');
const db = require('./db.js');

const DOMYSLNE = {
  welcomeCode: () => ({ enabled: false, proc: 10, godz: 48, ...(config.codes?.welcome || {}) }),
  boost: () => ({ enabled: true, rola: '', proc: 10, dni: 30, zabierz: true, newMinutes: 15, ...(config.boosts || {}) }),
  invites: () => ({ fakeDays: 7, showUnknown: false, top: 10, rewards: [], stickyDelay: 3, ...(config.invites || {}) }),
  ideas: () => ({ onlyClients: true, cooldownMin: 30, dmAuthor: true, stickyDelay: 3, ...(config.ideas || {}) }),
  earn: () => ({ enabled: true, tekst: '', perHour: 10, rola: 'promoter', dni: 14, rewards: [], top: 10, ...(config.earn || {}) }),
  devPay: () => ({ enabled: true, proc: 70, min: 20, ...(config.devPay || {}) }),
  recruitment: () => ({ open: (config.recruitment?.positions || []).filter((p) => p.open).map((p) => p.id), cooldownDays: config.recruitment?.cooldownDays ?? 7 }),
};

function get(sekcja) {
  return { ...(DOMYSLNE[sekcja] ? DOMYSLNE[sekcja]() : {}), ...(db.load('settings')[sekcja] || {}) };
}
function set(sekcja, zmiany) {
  const d = db.load('settings');
  d[sekcja] = { ...(d[sekcja] || {}), ...zmiany };
  db.save('settings');
  return get(sekcja);
}

module.exports = { get, set };
