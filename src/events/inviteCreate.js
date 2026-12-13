const { Events } = require('discord.js');
const invites = require('../systems/invites');

module.exports = { name: Events.InviteCreate, execute: (invite) => invites.onInviteCreate(invite) };
