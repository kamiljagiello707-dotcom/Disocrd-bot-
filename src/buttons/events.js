const events = require('../systems/events');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'evt',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    const userId = interaction.user.id;

    if (action === 'join' || action === 'leave') {
      const e = await events.join(guild, cfg, args[0], userId, action === 'join');
      return interaction.reply(notice(action === 'join' ? `Dołączyłeś do eventu **${e.name}**! 🎉` : `Wypisałeś się z eventu **${e.name}**.`, 'success'));
    }

    if (!isAdmin(interaction.member, cfg)) throw new UserError('Eventami zarządza administracja.');
    switch (action) {
      case 'create':
        return interaction.showModal(events.eventModal());
      case 'manage':
        return interaction.reply({ ...(await events.pickerView(guild, cfg)), flags: EPHEMERAL });
      case 'edit':
        return interaction.showModal(events.eventModal(await events.load(args[0], guild.id)));
      case 'start': {
        const e = await events.start(guild, cfg, args[0], userId);
        return interaction.update(events.manageView(cfg, { ...e.toObject(), status: 'active' }));
      }
      case 'end': {
        const e = await events.end(guild, cfg, args[0], userId);
        return interaction.update({ ...notice(`Event **${num(e.number)}** zakończony. Zwycięzcy: ${e.winners.map((w) => `<@${w}>`).join(', ') || 'brak'}`, 'success', { ephemeral: false }), components: [] });
      }
      case 'cancel': {
        const e = await events.cancel(guild, cfg, args[0], userId);
        return interaction.update({ ...notice(`Event **${num(e.number)}** anulowany.`, 'success', { ephemeral: false }), components: [] });
      }
      default:
        throw new UserError('Nieznana akcja.');
    }
  },
};
