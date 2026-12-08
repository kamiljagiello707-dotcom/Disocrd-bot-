const { Events } = require('discord.js');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, context) {
    await context.route(interaction);
  },
};
