const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Rate } = require('../models');
const admin = require('../systems/admin');
const pricing = require('../systems/pricing');
const { notice, theme } = require('../utils/embeds');
const { requireAdmin, platformChoices, refreshPricing } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { rateStr } = require('../utils/format');

const DIRECTIONS = Object.entries(theme.directions).map(([value, d]) => ({ name: `${d.emoji} ${d.short} – ${d.label}`, value }));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kurs')
    .setDescription('💱 Kursy wymiany')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('ustaw')
        .setDescription('Ustaw kurs (1 jednostka oddawana = X jednostek otrzymywanych)')
        .addStringOption((o) => o.setName('platforma').setDescription('Platforma').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('kierunek').setDescription('Kierunek').setRequired(true).addChoices(...DIRECTIONS))
        .addNumberOption((o) => o.setName('kurs').setDescription('Ile klient dostaje za 1 jednostkę, np. 0.85').setRequired(true).setMinValue(0.000001).setMaxValue(1000000)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń kurs (kierunek przestanie być dostępny)')
        .addStringOption((o) => o.setName('platforma').setDescription('Platforma').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('kierunek').setDescription('Kierunek').setRequired(true).addChoices(...DIRECTIONS)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Kursy i prowizje')),

  async autocomplete(interaction, { cfg }) {
    return interaction.respond(platformChoices(cfg, interaction.options.getFocused()));
  },

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    if (sub === 'lista') return interaction.reply(await admin.view(guild, cfg, 'rates'));

    const key = o.getString('platforma', true);
    const direction = o.getString('kierunek', true);
    const p = cfg.platforms.find((x) => x.key === key);
    if (!p) throw new UserError('Nie ma takiej platformy.');
    const { give, get } = pricing.currencies(p, direction);

    if (sub === 'ustaw') {
      const rate = Math.round(o.getNumber('kurs', true) * 1e6) / 1e6;
      if (!(rate > 0)) throw new UserError('Kurs musi być większy od zera.');
      await Rate.findOneAndUpdate({ guildId: guild.id, platform: key, direction }, { $set: { rate, updatedBy: interaction.user.id } }, { upsert: true, runValidators: true });
      await audit(guild, interaction.user.id, 'Ustawiono kurs', `${p.name} ${theme.directions[direction].short}: 1 ${give} = ${rateStr(rate)} ${get}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Kurs **${p.name}** (${theme.directions[direction].short}): \`1 ${give} = ${rateStr(rate)} ${get}\``, 'success'));
    }
    if (sub === 'usun') {
      const res = await Rate.deleteOne({ guildId: guild.id, platform: key, direction });
      if (!res.deletedCount) throw new UserError('Ten kurs nie był ustawiony.');
      await audit(guild, interaction.user.id, 'Usunięto kurs', `${p.name} ${theme.directions[direction].short}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Usunięto kurs **${p.name}** (${theme.directions[direction].short}).`, 'success'));
    }
  },
};
