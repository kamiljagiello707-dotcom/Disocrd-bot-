const { Events } = require('discord.js');
const { route } = require('../interactions/router');

module.exports = {
  name: Events.InteractionCreate,
  execute: (interaction, client) => route(interaction, client),
};
