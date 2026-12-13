const { Events } = require('discord.js');
const invites = require('../systems/invites');

module.exports = {
  name: Events.GuildMemberRemove,
  execute: (member) => invites.onLeave(member),
};
