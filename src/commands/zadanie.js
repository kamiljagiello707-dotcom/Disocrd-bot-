const { SlashCommandBuilder } = require('discord.js');
const { Task } = require('../models');
const tasks = require('../systems/tasks');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin, toMinor } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { parseDuration } = require('../utils/time');
const { num } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zadanie')
    .setDescription('🎅 Zadania')
    .addSubcommand((s) => s.setName('postep').setDescription('Twój postęp w zadaniach'))
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj zadanie (administracja)')
        .addStringOption((o) =>
          o
            .setName('typ')
            .setDescription('Co trzeba zrobić')
            .setRequired(true)
            .addChoices(...Object.entries(tasks.TYPES).map(([value, t]) => ({ name: `${t.emoji} ${t.label}`, value }))),
        )
        .addStringOption((o) => o.setName('tytul').setDescription('Tytuł').setRequired(true).setMaxLength(80))
        .addIntegerOption((o) => o.setName('cel').setDescription('Ile (zaproszeń / wiadomości / wymian / pkt)').setRequired(true).setMinValue(1).setMaxValue(1000000))
        .addStringOption((o) => o.setName('nagroda').setDescription('Opis nagrody, np. "Ranga VIP"').setMaxLength(100))
        .addIntegerOption((o) => o.setName('punkty').setDescription('Nagroda: punkty polowania').setMinValue(0).setMaxValue(100000))
        .addNumberOption((o) => o.setName('kwota').setDescription('Nagroda pieniężna (trafi do wypłat do zatwierdzenia)').setMinValue(0))
        .addStringOption((o) => o.setName('opis').setDescription('Opis zadania').setMaxLength(500))
        .addStringOption((o) => o.setName('czas').setDescription('Czas trwania, np. 7d, 12h (domyślnie bez limitu)').setMaxLength(10))
        .addIntegerOption((o) => o.setName('limit').setDescription('Ile osób może ukończyć (0 = bez limitu)').setMinValue(0)),
    )
    .addSubcommand((s) =>
      s
        .setName('zakoncz')
        .setDescription('Zakończ zadanie (administracja)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zadania').setRequired(true).setMinValue(1)),
    )
    .addSubcommand((s) =>
      s
        .setName('zalicz')
        .setDescription('Zalicz zadanie użytkownikowi (administracja)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zadania').setRequired(true).setMinValue(1))
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Komu').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne zadania')),

  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    if (sub === 'postep') return interaction.reply(await tasks.progressView(guild, cfg, interaction.user.id));
    if (sub === 'lista') {
      const { embeds } = await tasks.buildPanel(guild, cfg);
      return interaction.reply({ embeds, flags: EPHEMERAL });
    }

    requireAdmin(interaction, cfg);
    const actor = interaction.user.id;
    if (sub === 'dodaj') {
      let endsAt = null;
      if (o.getString('czas')) {
        const ms = parseDuration(o.getString('czas'));
        if (!ms) throw new UserError('Czas podaj np. jako `7d`, `12h` lub `90m`.');
        endsAt = new Date(Date.now() + ms);
      }
      const t = await tasks.create(
        guild,
        cfg,
        {
          type: o.getString('typ', true),
          title: o.getString('tytul', true),
          description: o.getString('opis') || '',
          target: o.getInteger('cel', true),
          reward: o.getString('nagroda') || '',
          rewardPoints: o.getInteger('punkty') ?? 0,
          rewardAmount: toMinor(o.getNumber('kwota')) ?? 0,
          maxCompletions: o.getInteger('limit') ?? 0,
          endsAt,
        },
        actor,
      );
      return interaction.reply(notice(`Dodano zadanie **${num(t.number)} ${t.title}** (nagroda: ${tasks.rewardText(t)}).`, 'success'));
    }
    if (sub === 'zakoncz') {
      const t = await tasks.endTask(guild, o.getInteger('numer', true), actor);
      return interaction.reply(notice(`Zakończono zadanie **${num(t.number)} ${t.title}**.`, 'success'));
    }
    if (sub === 'zalicz') {
      const u = o.getUser('uzytkownik', true);
      const exists = await Task.exists({ guildId: guild.id, number: o.getInteger('numer', true) });
      if (!exists) throw new UserError('Nie ma zadania o tym numerze.');
      const t = await tasks.complete(guild, cfg, o.getInteger('numer', true), u.id, actor);
      return interaction.reply(notice(`Zaliczono zadanie **${t.title}** dla <@${u.id}>.`, 'success'));
    }
  },
};
