const { PermissionFlagsBits: P } = require('../lib.js');
const ids = require('../ids.js');

const DOSTEP = {
  team: { nazwa: 'Dla zespołu', ikona: 'kadra', prawo: P.PrioritySpeaker, ma: ids.isTeam, odmowa: 'noTeam' },
  mod: { nazwa: 'Dla moderacji', ikona: 'tarcza', prawo: P.ModerateMembers, ma: ids.isMod, odmowa: 'noMod' },
  admin: { nazwa: 'Dla administracji', ikona: 'korona', prawo: P.ModerateMembers, ma: ids.isAdmin, odmowa: 'noAdmin' },
  setup: { nazwa: 'Ustawianie bota', ikona: 'ustawienia', prawo: P.Administrator, ma: (m) => Boolean(m?.permissions?.has?.(P.Administrator)), odmowa: 'noAdmin' },
};
const odmowa = (komenda, member) => (komenda.dostep && !DOSTEP[komenda.dostep].ma(member) ? DOSTEP[komenda.dostep].odmowa : null);
const dane = (komenda) => ({ ...komenda.data.toJSON(), ...(komenda.dostep ? { default_member_permissions: String(DOSTEP[komenda.dostep].prawo) } : {}) });

module.exports = { DOSTEP, odmowa, dane };
