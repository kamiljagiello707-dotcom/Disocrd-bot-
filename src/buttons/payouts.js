const payouts = require('../systems/payouts');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { btn, row, modal } = require('../utils/discord');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num, money } = require('../utils/format');

module.exports = {
  prefix: 'po',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Wypłatami zarządza tylko administracja.');

    if (action === 'new') return interaction.showModal(payouts.newModal());
    if (action === 'list') return interaction.reply({ embeds: [await payouts.listOpen(guild, cfg)], flags: EPHEMERAL, allowedMentions: { parse: [] } });

    const p = await payouts.load(args[0], guild.id);
    switch (action) {
      case 'approve':
        await payouts.transition(guild, cfg, p._id, ['pending'], 'approved', interaction.user.id);
        return interaction.reply(notice(`Wypłata **${num(p.number)}** zatwierdzona.`, 'success'));
      case 'done':
        return interaction.reply({
          ...notice(`Potwierdzasz, że wysłałeś **${money(p.amount, p.currency)}** do <@${p.userId}> (wypłata **${num(p.number)}**)?`, 'warning'),
          components: [row(btn(`po:doneok:${p._id}`, 'Tak, środki wysłane', '💸', 'success'))],
          flags: EPHEMERAL,
        });
      case 'doneok':
        await payouts.transition(guild, cfg, p._id, ['approved'], 'completed', interaction.user.id);
        return interaction.update({ ...notice(`Wypłata **${num(p.number)}** oznaczona jako zrealizowana.`, 'success', { ephemeral: false }), components: [] });
      case 'reject':
        return interaction.showModal(modal(`po:rejectform:${p._id}`, `Odrzuć wypłatę ${num(p.number)}`, [{ id: 'reason', label: 'Powód odrzucenia', style: 'paragraph', max: 300 }]));
      case 'history':
        return interaction.reply({ embeds: [payouts.historyEmbed(cfg, p)], flags: EPHEMERAL, allowedMentions: { parse: [] } });
      default:
        throw new UserError('Nieznana akcja.');
    }
  },
};
