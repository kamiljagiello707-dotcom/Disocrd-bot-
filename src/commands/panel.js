const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { PANELS, postPanel } = require('../systems/panels');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('📌 Wysyła (lub wysyła ponownie) wybrany panel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel')
        .setRequired(true)
        .addChoices(...Object.entries(PANELS).map(([value, p]) => ({ name: p.label, value }))),
    )
    .addChannelOption((o) => o.setName('kanal').setDescription('Kanał (domyślnie skonfigurowany)').addChannelTypes(ChannelType.GuildText)),
  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const type = interaction.options.getString('typ', true);
    const channel = interaction.options.getChannel('kanal');
    await interaction.deferReply({ flags: EPHEMERAL });
    const msg = await postPanel(interaction.guild, type, channel);
    if (!msg) throw new UserError(`Nie ustawiono kanału dla tego panelu. Użyj \`/admin kanal klucz:${PANELS[type].channel}\` albo opcji \`kanal\`.`);
    await audit(interaction.guild, interaction.user.id, `Wysłano panel ${PANELS[type].label}`, '', { target: `<#${msg.channelId}>` });
    return interaction.editReply(notice(`Panel **${PANELS[type].label}** wysłany ➜ ${msg.url}`, 'success', { ephemeral: false }));
  },
};
