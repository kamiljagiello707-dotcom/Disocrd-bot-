const { Events } = require('discord.js');
const { handleInteraction } = require('../handlers/interactionHandler');

module.exports = {
  name: Events.InteractionCreate,
  execute: (client, interaction) => handleInteraction(interaction, client.registry),
};
