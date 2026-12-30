// 🐒 JungleExchange︲KTO UŻYWA KOMEND: pole „dostep” w pliku komendy (brak = każdy). Discord chowa komendę przed resztą (prawo),
// a bot i tak sprawdza każde użycie (ma) – nawet gdy ktoś przestawi widoczność komend w ustawieniach serwera.
const { PermissionFlagsBits: P } = require('../lib.js');
const ids = require('../ids.js');

const DOSTEP = {
  team: { nazwa: 'Dla Zespołu', ikona: 'kadra', prawo: P.PrioritySpeaker, ma: ids.isTeam, odmowa: 'noTeam' },
  mod: { nazwa: 'Dla Moderacji', ikona: 'tarcza', prawo: P.ModerateMembers, ma: ids.isMod, odmowa: 'noMod' },
  admin: { nazwa: 'Dla Administracji', ikona: 'korona', prawo: P.ModerateMembers, ma: ids.isAdmin, odmowa: 'noAdmin' },
  setup: { nazwa: 'Ustawianie Bota', ikona: 'ustawienia', prawo: P.Administrator, ma: (m) => Boolean(m?.permissions?.has?.(P.Administrator)), odmowa: 'noAdmin' },
};
// → klucz tekstu z config.texts.errors albo null (można)
const odmowa = (komenda, member) => (komenda.dostep && !DOSTEP[komenda.dostep].ma(member) ? DOSTEP[komenda.dostep].odmowa : null);
// komenda gotowa do rejestracji w Discordzie (z ustawioną widocznością)
const dane = (komenda) => ({ ...komenda.data.toJSON(), ...(komenda.dostep ? { default_member_permissions: String(DOSTEP[komenda.dostep].prawo) } : {}) });

module.exports = { DOSTEP, odmowa, dane };
