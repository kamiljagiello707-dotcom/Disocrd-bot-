const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const happyHour = require('../systems/happyHour');
const { getConfig } = require('../database/guildConfig');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin, platformKeys, refreshPricing } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { parseHHMM, fmtHHMM } = require('../utils/time');
const { percent } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('happyhour')
    .setDescription('🗓️ Happy Hour – obniżona prowizja w wybranych godzinach')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('ustaw')
        .setDescription('Codzienny harmonogram')
        .addBooleanOption((o) => o.setName('wlaczony').setDescription('Czy harmonogram ma działać').setRequired(true))
        .addStringOption((o) => o.setName('start').setDescription('Od (GG:MM), np. 18:00').setMaxLength(5))
        .addStringOption((o) => o.setName('koniec').setDescription('Do (GG:MM), np. 20:00').setMaxLength(5))
        .addNumberOption((o) => o.setName('prowizja').setDescription('Prowizja w trakcie Happy Hour (%)').setMinValue(0).setMaxValue(100))
        .addStringOption((o) => o.setName('platformy').setDescription('Klucze platform po przecinku (puste = wszystkie)').setMaxLength(300)),
    )
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Uruchom Happy Hour teraz')
        .addIntegerOption((o) => o.setName('minuty').setDescription('Na ile minut').setRequired(true).setMinValue(1).setMaxValue(10080))
        .addNumberOption((o) => o.setName('prowizja').setDescription('Prowizja w trakcie Happy Hour (%)').setRequired(true).setMinValue(0).setMaxValue(100))
        .addStringOption((o) => o.setName('platformy').setDescription('Klucze platform po przecinku (puste = wszystkie)').setMaxLength(300)),
    )
    .addSubcommand((s) => s.setName('stop').setDescription('Zakończ trwający Happy Hour'))
    .addSubcommand((s) => s.setName('status').setDescription('Aktualny stan')),

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    const actor = interaction.user.id;
    const hh = cfg.happyHour || {};

    if (sub === 'status') {
      const { embeds } = happyHour.buildPanel(guild, cfg);
      return interaction.reply({ embeds, flags: EPHEMERAL });
    }
    if (sub === 'ustaw') {
      const enabled = o.getBoolean('wlaczony', true);
      const startRaw = o.getString('start') ?? hh.start;
      const endRaw = o.getString('koniec') ?? hh.end;
      const s = parseHHMM(startRaw);
      const e = parseHHMM(endRaw);
      if (s == null || e == null) throw new UserError('Godziny podaj w formacie GG:MM, np. `18:00`.');
      if (s === e) throw new UserError('Początek i koniec nie mogą być takie same.');
      const pct = o.getNumber('prowizja') ?? hh.percent ?? 0;
      const platforms = o.getString('platformy') !== null ? platformKeys(cfg, o.getString('platformy')) : hh.platforms || [];
      await happyHour.setSchedule(guild, { start: fmtHHMM(s), end: fmtHHMM(e), percent: Math.round(pct * 100) / 100, platforms, enabled }, actor);
      await refreshPricing(guild);
      return interaction.reply(
        notice(enabled ? `Harmonogram: codziennie **${fmtHHMM(s)}–${fmtHHMM(e)}**, prowizja **${percent(pct)}** (${happyHour.names(cfg, platforms)}).` : 'Harmonogram Happy Hour wyłączony.', 'success'),
      );
    }
    if (sub === 'start') {
      const pct = Math.round(o.getNumber('prowizja', true) * 100) / 100;
      const platforms = platformKeys(cfg, o.getString('platformy'));
      await happyHour.startManual(guild, { minutes: o.getInteger('minuty', true), percent: pct, platforms }, actor);
      await refreshPricing(guild);
      return interaction.reply(notice(`Happy Hour trwa! Prowizja **${percent(pct)}** przez **${o.getInteger('minuty', true)} min** (${happyHour.names(cfg, platforms)}).`, 'success'));
    }
    if (sub === 'stop') {
      const fresh = await getConfig(guild.id, { fresh: true });
      if (!fresh.happyHour?.active) throw new UserError('Happy Hour obecnie nie trwa.');
      await happyHour.stop(guild, actor);
      await refreshPricing(guild);
      return interaction.reply(notice('Happy Hour zakończony – obowiązują standardowe prowizje.', 'success'));
    }
  },
};
