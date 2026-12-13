const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { runSetup } = require('../systems/setup');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin } = require('../utils/command');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('❄️ Tworzy brakujące role, kategorie i kanały oraz wysyła panele')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('role').setDescription('Tworzyć brakujące role? (domyślnie tak)'))
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać brakujące panele? (domyślnie tak)')),
  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    await interaction.deferReply({ flags: EPHEMERAL });
    const r = await runSetup(
      interaction.guild,
      { createRoles: interaction.options.getBoolean('role') ?? true, postPanels: interaction.options.getBoolean('panele') ?? true },
      interaction.user.id,
    );
    return interaction.editReply({
      embeds: [
        embed(cfg, {
          emoji: '✅',
          section: 'INSTALACJA ZAKOŃCZONA',
          color: theme.colors.success,
          lines: [line('🎭', 'Nowe role', r.roles.length), line('📁', 'Nowe kanały i kategorie', r.channels.length), line('📌', 'Wysłane panele', r.panels.length)],
          blocks: [
            r.skipped.length ? `> ⚠️ ︲ **Pominięte:** ${r.skipped.join(', ').slice(0, 900)}` : null,
            [
              quote('1️⃣', 'Dodaj platformy: `/platforma dodaj`'),
              quote('2️⃣', 'Dodaj metody płatności: `/metoda dodaj`'),
              quote('3️⃣', 'Ustaw kursy i prowizje: `/kurs ustaw`, `/prowizja ustaw`'),
              quote('4️⃣', 'Nadaj role obsłudze i przesuń rolę bota nad role rang'),
              quote('⚙️', 'Wszystko inne: `/admin panel`'),
            ],
          ],
        }),
      ],
    });
  },
};
