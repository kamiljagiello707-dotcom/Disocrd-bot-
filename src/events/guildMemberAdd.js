const { Events } = require('discord.js');
const invites = require('../systems/invites');
const lobby = require('../systems/lobby');
const { getConfig } = require('../database/guildConfig');
const { fetchMember } = require('../utils/discord');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    const cfg = await getConfig(member.guild.id);
    const joined = await invites.onJoin(member, cfg).catch((e) => {
      console.error('Zaproszenia:', e.message);
      return {};
    });
    await lobby.welcome(member, cfg, joined.inviterId, joined.total);
    // osoba z blacklisty wraca na serwer – przywracamy rolę
    const { isBlacklisted } = require('../systems/blacklist');
    if (cfg.roles?.blacklisted && (await isBlacklisted(member.guild.id, member.id))) {
      const m = await fetchMember(member.guild, member.id);
      await m?.roles.add(cfg.roles.blacklisted, 'Blacklista (powrót na serwer)').catch(() => {});
    }
  },
};
