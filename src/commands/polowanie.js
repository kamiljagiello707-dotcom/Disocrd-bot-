const { SlashCommandBuilder } = require('discord.js');
const hunt = require('../systems/hunt');
const { getConfig } = require('../database/guildConfig');
const { notice } = require('../utils/embeds');
const { requireAdmin } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { parseDuration } = require('../utils/time');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('polowanie')
    .setDescription('🦌 Polowanie')
    .addSubcommand((s) => s.setName('ranking').setDescription('Ranking polowania i Twoje punkty'))
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Rozpocznij polowanie (administracja)')
        .addIntegerOption((o) => o.setName('interwal').setDescription('Co ile minut pojawia się zwierzę').setRequired(true).setMinValue(1).setMaxValue(1440))
        .addIntegerOption((o) => o.setName('punkty').setDescription('Bazowe punkty za złapanie').setRequired(true).setMinValue(1).setMaxValue(10000))
        .addStringOption((o) => o.setName('czas').setDescription('Jak długo, np. 2h, 1d (domyślnie do zatrzymania)').setMaxLength(10)),
    )
    .addSubcommand((s) => s.setName('stop').setDescription('Zatrzymaj polowanie (administracja)'))
    .addSubcommand((s) => s.setName('spawn').setDescription('Wypuść zwierzę teraz (administracja)'))
    .addSubcommand((s) =>
      s
        .setName('punkty')
        .setDescription('Dodaj lub odejmij punkty (administracja)')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Komu').setRequired(true))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile (ujemne = odejmij)').setRequired(true).setMinValue(-100000).setMaxValue(100000))
        .addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(200)),
    ),

  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    if (sub === 'ranking') return interaction.reply(await hunt.ranking(guild, cfg, interaction.user.id));

    requireAdmin(interaction, cfg);
    const actor = interaction.user.id;
    switch (sub) {
      case 'start': {
        let minutes = null;
        if (o.getString('czas')) {
          const ms = parseDuration(o.getString('czas'));
          if (!ms) throw new UserError('Czas podaj np. jako `2h`, `1d` lub `90m`.');
          minutes = Math.round(ms / 60000);
        }
        if (!cfg.channels?.hunt) throw new UserError('Najpierw ustaw kanał polowania (`/admin kanal klucz:hunt`).');
        await hunt.startHunt(guild, { minutes, interval: o.getInteger('interwal', true), points: o.getInteger('punkty', true) }, actor);
        return interaction.reply(notice(`Polowanie rozpoczęte! Pierwsze zwierzę pojawi się za chwilę na <#${cfg.channels.hunt}>.`, 'success'));
      }
      case 'stop':
        if (!cfg.hunt?.active) throw new UserError('Polowanie nie trwa.');
        await hunt.stopHunt(guild, actor);
        return interaction.reply(notice('Polowanie zakończone.', 'success'));
      case 'spawn':
        await hunt.spawn(guild, await getConfig(guild.id, { fresh: true }));
        return interaction.reply(notice('Zwierzę zostało wypuszczone! 🦌', 'success'));
      case 'punkty': {
        const u = o.getUser('uzytkownik', true);
        const amount = o.getInteger('ilosc', true);
        if (!amount) throw new UserError('Ilość nie może być zerem.');
        const total = await hunt.addPoints(guild, u.id, amount, actor, o.getString('powod') || '');
        return interaction.reply(notice(`<@${u.id}> ma teraz **${total} pkt** polowania.`, 'success'));
      }
    }
  },
};
