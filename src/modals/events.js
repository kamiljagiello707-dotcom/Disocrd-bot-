const events = require('../systems/events');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num, ts } = require('../utils/format');

const read = (interaction) => ({
  name: field(interaction, 'name'),
  description: field(interaction, 'description'),
  prize: field(interaction, 'prize'),
  start: field(interaction, 'start'),
  end: field(interaction, 'end'),
});

module.exports = {
  prefix: 'evt',
  async execute(interaction, { action, args, cfg }) {
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Brak uprawnień.');
    const guild = interaction.guild;
    if (action === 'createform') {
      const [winners, prizeAmount] = args.map((x) => Number(x) || 0);
      const e = await events.create(guild, cfg, { ...read(interaction), winners: Math.max(1, winners || 1), prizeAmount }, interaction.user.id);
      return interaction.reply(notice(`Utworzono event **${num(e.number)} ${e.name}** – start ${ts(e.startsAt, 'R')}.`, 'success'));
    }
    if (action === 'editform') {
      const e = await events.edit(guild, cfg, args[0], read(interaction), interaction.user.id);
      return interaction.reply(notice(`Zapisano zmiany eventu **${num(e.number)}**.`, 'success'));
    }
  },
};
