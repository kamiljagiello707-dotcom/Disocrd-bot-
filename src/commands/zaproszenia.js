const { SlashCommandBuilder } = require('discord.js');
const invites = require('../systems/invites');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zaproszenia')
    .setDescription('📩 Zaproszenia')
    .addSubcommand((s) =>
      s
        .setName('sprawdz')
        .setDescription('Ile osób zaprosiłeś')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Kogo sprawdzić (domyślnie Ciebie)')),
    )
    .addSubcommand((s) => s.setName('ranking').setDescription('Ranking zapraszających')),
  async execute(interaction, { cfg }) {
    if (interaction.options.getSubcommand() === 'ranking') return interaction.reply(await invites.rankingView(interaction.guild, cfg));
    const user = interaction.options.getUser('uzytkownik') || interaction.user;
    return interaction.reply(await invites.statsView(interaction.guild, cfg, user.id));
  },
};
