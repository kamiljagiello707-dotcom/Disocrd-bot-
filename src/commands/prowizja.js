const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Commission } = require('../models');
const admin = require('../systems/admin');
const pricing = require('../systems/pricing');
const { notice, theme } = require('../utils/embeds');
const { requireAdmin, platformChoices, refreshPricing, toMinor } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { money, percent, clean } = require('../utils/format');

const DIRECTIONS = Object.entries(theme.directions).map(([value, d]) => ({ name: `${d.emoji} ${d.short} – ${d.label}`, value }));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('prowizja')
    .setDescription('📉 Prowizje i limity kwot')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('ustaw')
        .setDescription('Ustaw prowizję dla platformy i kierunku')
        .addStringOption((o) => o.setName('platforma').setDescription('Platforma').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('kierunek').setDescription('Kierunek').setRequired(true).addChoices(...DIRECTIONS))
        .addNumberOption((o) => o.setName('procent').setDescription('Prowizja w %').setRequired(true).setMinValue(0).setMaxValue(100))
        .addNumberOption((o) => o.setName('stala').setDescription('Stała opłata (w walucie oddawanej)').setMinValue(0))
        .addNumberOption((o) => o.setName('min').setDescription('Minimalna kwota wymiany (0 = brak)').setMinValue(0))
        .addNumberOption((o) => o.setName('max').setDescription('Maksymalna kwota wymiany (0 = brak)').setMinValue(0))
        .addStringOption((o) => o.setName('warunki').setDescription('Dodatkowe warunki (widoczne na liście prowizji)').setMaxLength(200)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń prowizję (będzie 0%)')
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
    const { give } = pricing.currencies(p, direction);
    const dir = theme.directions[direction].short;

    if (sub === 'ustaw') {
      const pct = Math.round(o.getNumber('procent', true) * 100) / 100;
      const fixed = toMinor(o.getNumber('stala')) ?? 0;
      const minAmount = toMinor(o.getNumber('min')) ?? 0;
      const maxAmount = toMinor(o.getNumber('max')) ?? 0;
      if (maxAmount && minAmount > maxAmount) throw new UserError('Minimalna kwota nie może być większa od maksymalnej.');
      const conditions = clean(o.getString('warunki') || '');
      await Commission.findOneAndUpdate(
        { guildId: guild.id, platform: key, direction },
        { $set: { percent: pct, fixed, minAmount, maxAmount, conditions, updatedBy: interaction.user.id } },
        { upsert: true, runValidators: true },
      );
      const desc = `${percent(pct)}${fixed ? ` + ${money(fixed, give)}` : ''}${minAmount ? `, min ${money(minAmount, give)}` : ''}${maxAmount ? `, max ${money(maxAmount, give)}` : ''}`;
      await audit(guild, interaction.user.id, 'Ustawiono prowizję', `${p.name} ${dir}: ${desc}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Prowizja **${p.name}** (${dir}): \`${desc}\``, 'success'));
    }
    if (sub === 'usun') {
      const res = await Commission.deleteOne({ guildId: guild.id, platform: key, direction });
      if (!res.deletedCount) throw new UserError('Ta prowizja nie była ustawiona.');
      await audit(guild, interaction.user.id, 'Usunięto prowizję', `${p.name} ${dir}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Usunięto prowizję **${p.name}** (${dir}) – obowiązuje 0%.`, 'success'));
    }
  },
};
