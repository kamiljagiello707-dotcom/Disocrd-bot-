const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const dailyReport = require('../systems/dailyReport');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { sendTo } = require('../utils/discord');
const { requireAdmin } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { parseDateTime } = require('../utils/time');
const { audit } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('raport')
    .setDescription('📊 Podsumowanie dnia (wymiany, kwota, LC)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('dzien').setDescription('Dzień, np. 24.12.2026 (domyślnie dziś)').setMaxLength(10))
    .addBooleanOption((o) => o.setName('opublikuj').setDescription('Wysłać na kanał dziennych LC?')),

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const raw = interaction.options.getString('dzien');
    const date = raw ? parseDateTime(`${raw} 12:00`) : new Date();
    if (!date) throw new UserError('Podaj dzień w formacie `DD.MM.RRRR`.');
    const embedReport = dailyReport.reportEmbed(cfg, await dailyReport.stats(interaction.guildId, date), date);
    if (interaction.options.getBoolean('opublikuj')) {
      const msg = await sendTo(interaction.guild, cfg, 'dailyLc', { embeds: [embedReport] });
      if (!msg) throw new UserError('Nie ustawiono kanału dziennych LC (`/admin kanal klucz:dailyLc`).');
      await audit(interaction.guild, interaction.user.id, 'Opublikowano raport dzienny', raw || 'dziś');
      return interaction.reply(notice(`Raport opublikowany ➜ ${msg.url}`, 'success'));
    }
    return interaction.reply({ embeds: [embedReport], flags: EPHEMERAL });
  },
};
