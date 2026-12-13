const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Event } = require('../models');
const events = require('../systems/events');
const { embed, notice, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin, toMinor } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { num, ts } = require('../utils/format');

async function byNumber(guildId, number) {
  const e = await Event.findOne({ guildId, number }).lean();
  if (!e) throw new UserError('Nie znaleziono eventu o tym numerze.');
  return e;
}

const numberOpt = (s) => s.addIntegerOption((o) => o.setName('numer').setDescription('Numer eventu').setRequired(true).setMinValue(1));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('🎉 Eventy')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('utworz')
        .setDescription('Utwórz event (nazwa, opis, nagroda i termin w formularzu)')
        .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Liczba zwycięzców (domyślnie 1)').setMinValue(1).setMaxValue(50))
        .addNumberOption((o) => o.setName('kwota').setDescription('Nagroda pieniężna dla każdego zwycięzcy – trafi do wypłat do zatwierdzenia').setMinValue(0)),
    )
    .addSubcommand((s) => numberOpt(s.setName('edytuj').setDescription('Edytuj nazwę, opis, nagrodę lub termin')))
    .addSubcommand((s) => numberOpt(s.setName('start').setDescription('Uruchom event teraz')))
    .addSubcommand((s) => numberOpt(s.setName('zakoncz').setDescription('Zakończ event i wylosuj zwycięzców')))
    .addSubcommand((s) => numberOpt(s.setName('anuluj').setDescription('Anuluj event')))
    .addSubcommand((s) => s.setName('lista').setDescription('Eventy zaplanowane i trwające')),

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    const actor = interaction.user.id;

    switch (sub) {
      case 'utworz':
        return interaction.showModal(events.eventModal(null, { winners: o.getInteger('zwyciezcy') ?? 1, prizeAmount: toMinor(o.getNumber('kwota')) ?? 0 }));
      case 'edytuj': {
        const e = await byNumber(guild.id, o.getInteger('numer', true));
        if (!['planned', 'active'].includes(e.status)) throw new UserError('Można edytować tylko zaplanowane lub trwające eventy.');
        return interaction.showModal(events.eventModal(e));
      }
      case 'start': {
        const e = await byNumber(guild.id, o.getInteger('numer', true));
        await events.start(guild, cfg, e._id, actor);
        return interaction.reply(notice(`Event **${num(e.number)} ${e.name}** wystartował!`, 'success'));
      }
      case 'zakoncz': {
        const e = await events.end(guild, cfg, (await byNumber(guild.id, o.getInteger('numer', true)))._id, actor);
        return interaction.reply(notice(`Event **${num(e.number)}** zakończony. Zwycięzcy: ${e.winners.map((w) => `<@${w}>`).join(', ') || 'brak uczestników'}`, 'success'));
      }
      case 'anuluj': {
        const e = await events.cancel(guild, cfg, (await byNumber(guild.id, o.getInteger('numer', true)))._id, actor);
        return interaction.reply(notice(`Event **${num(e.number)}** anulowany.`, 'success'));
      }
      case 'lista': {
        const list = await Event.find({ guildId: guild.id, status: { $in: ['planned', 'active'] } }).sort({ startsAt: 1 }).limit(20).lean();
        return interaction.reply({
          embeds: [
            embed(cfg, {
              emoji: '🎉',
              section: 'EVENTY',
              description: list.length ? null : 'Brak zaplanowanych eventów.',
              lines: list.map((e) => `> ${events.STATUS[e.status]} ︲ **${num(e.number)} ${e.name}** ︲ ${ts(e.startsAt, 'f')} → ${ts(e.endsAt, 'f')} ︲ 👥 ${e.participants.length}`),
            }),
          ],
          flags: EPHEMERAL,
        });
      }
    }
  },
};
