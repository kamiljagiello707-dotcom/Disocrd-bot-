const { SlashCommandBuilder } = require('discord.js');
const { Ticket } = require('../models');
const tickets = require('../systems/tickets');
const { notice } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

async function current(interaction, cfg) {
  const t = await Ticket.findOne({ guildId: interaction.guildId, channelId: interaction.channelId, type: 'ticket' });
  if (!t) throw new UserError('Tej komendy użyj na kanale ticketu.');
  if (t.status !== 'open') throw new UserError('Ten ticket jest już zamknięty.');
  const staff = isStaff(interaction.member, cfg, t.category === 'exchange' ? 'exchange' : 'ticket');
  return { t, staff, owner: t.ownerId === interaction.user.id };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('🎫 Zarządzanie ticketem (użyj na kanale ticketu)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj osobę do ticketu')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Kogo dodać').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń osobę z ticketu')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Kogo usunąć').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('zamknij')
        .setDescription('Zamknij ticket (transkrypt trafi do logów)')
        .addStringOption((o) => o.setName('powod').setDescription('Powód zamknięcia').setMaxLength(300)),
    )
    .addSubcommand((s) => s.setName('przejmij').setDescription('Przejmij ticket')),

  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const sub = interaction.options.getSubcommand();
    const { t, staff, owner } = await current(interaction, cfg);
    const channel = interaction.channel;

    switch (sub) {
      case 'dodaj': {
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        const u = interaction.options.getUser('uzytkownik', true);
        if (u.bot) throw new UserError('Nie możesz dodać bota.');
        await tickets.addMember(guild, cfg, t, u.id, interaction.user.id, channel);
        return interaction.reply(notice(`Dodano <@${u.id}> do ticketu.`, 'success'));
      }
      case 'usun': {
        if (!staff) throw new UserError('Usuwać osoby może tylko obsługa.');
        const u = interaction.options.getUser('uzytkownik', true);
        await tickets.removeMember(guild, t, u.id, interaction.user.id, channel);
        return interaction.reply(notice(`Usunięto <@${u.id}> z ticketu.`, 'success'));
      }
      case 'przejmij':
        if (!staff) throw new UserError('Ticket może przejąć tylko obsługa.');
        await tickets.claim(guild, cfg, t, interaction.user.id, channel);
        return interaction.reply(notice('Przejąłeś ticket.', 'success'));
      case 'zamknij':
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        await interaction.reply(notice(`Zamykam ticket za ${cfg.settings?.closeDelaySeconds ?? 5} s…`, 'info', { ephemeral: false }));
        return tickets.close(guild, cfg, t, interaction.user.id, channel, interaction.options.getString('powod') || '');
    }
  },
};
