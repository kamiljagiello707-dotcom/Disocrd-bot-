const payouts = require('../systems/payouts');
const { field, fieldUser } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { parseAmount, num } = require('../utils/format');

module.exports = {
  prefix: 'po',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Brak uprawnień.');
    if (action === 'form') {
      const user = fieldUser(interaction, 'user');
      if (!user) throw new UserError('Wybierz odbiorcę.');
      const amount = parseAmount(field(interaction, 'amount'));
      if (!amount) throw new UserError('Podaj poprawną kwotę.');
      const p = await payouts.create(guild, cfg, {
        userId: user.id,
        amount,
        method: field(interaction, 'method'),
        reason: field(interaction, 'reason'),
        createdBy: interaction.user.id,
      });
      return interaction.reply(notice(`Utworzono wypłatę **${num(p.number)}** (oczekuje na zatwierdzenie).`, 'success'));
    }
    if (action === 'rejectform') {
      const p = await payouts.load(args[0], guild.id);
      await payouts.transition(guild, cfg, p._id, ['pending', 'approved'], 'rejected', interaction.user.id, field(interaction, 'reason'));
      return interaction.reply(notice(`Wypłata **${num(p.number)}** odrzucona.`, 'success'));
    }
  },
};
