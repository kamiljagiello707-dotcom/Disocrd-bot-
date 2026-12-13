// Wspólne pomocniki komend: uprawnienia, autouzupełnianie, kwoty
const { UserError } = require('./reply');
const { isAdmin, isStaff } = require('./permissions');

function requireAdmin(interaction, cfg) {
  if (!isAdmin(interaction.member, cfg)) throw new UserError('Ta komenda jest dostępna tylko dla administracji.');
}

function requireStaff(interaction, cfg, kind = 'any') {
  if (!isStaff(interaction.member, cfg, kind)) throw new UserError('Ta komenda jest dostępna tylko dla obsługi.');
}

/** Filtruje listę {name, value} wg wpisanego tekstu (max 25 pozycji). */
function filterChoices(list, typed) {
  const q = String(typed || '').toLowerCase();
  return list
    .filter((c) => !q || c.name.toLowerCase().includes(q) || String(c.value).toLowerCase().includes(q))
    .slice(0, 25)
    .map((c) => ({ name: String(c.name).slice(0, 100), value: String(c.value).slice(0, 100) }));
}

const platformChoices = (cfg, typed) => filterChoices(cfg.platforms.map((p) => ({ name: `${p.name} (${p.key})${p.enabled ? '' : ' – wyłączona'}`, value: p.key })), typed);
const methodChoices = (cfg, typed) => filterChoices(cfg.methods.map((m) => ({ name: `${m.name} (${m.key})${m.enabled ? '' : ' – wyłączona'}`, value: m.key })), typed);

/** Kwota w złotówkach (opcja number) → grosze */
const toMinor = (n) => (n == null ? null : Math.round(Number(n) * 100));

/** Lista kluczy platform "a, b" → sprawdzone klucze */
function platformKeys(cfg, raw) {
  if (!raw) return [];
  const keys = [...new Set(String(raw).split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
  const unknown = keys.filter((k) => !cfg.platforms.some((p) => p.key === k));
  if (unknown.length) throw new UserError(`Nieznane platformy: ${unknown.map((k) => `\`${k}\``).join(', ')}. Sprawdź \`/platforma lista\`.`);
  return keys;
}

/** Odświeża panele zależne od cen. */
const refreshPricing = (guild) => require('../systems/panels').refresh(guild, 'lista-prowizji', 'oblicz-prowizje', 'wymiana', 'happy-hour');

module.exports = { requireAdmin, requireStaff, filterChoices, platformChoices, methodChoices, toMinor, platformKeys, refreshPricing };
