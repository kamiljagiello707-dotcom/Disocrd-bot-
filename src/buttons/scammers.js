const { ScamReport } = require('../models');
const scammers = require('../systems/scammers');
const { modal } = require('../utils/discord');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'sc',
  async execute(interaction, { action, args, cfg }) {
    if (action === 'report') return interaction.showModal(scammers.reportModal());
    if (!isStaff(interaction.member, cfg, 'security')) throw new UserError('Zgłoszenia weryfikuje moderacja.');
    const r = /^[a-f0-9]{24}$/.test(args[0] || '') ? await ScamReport.findOne({ _id: args[0], guildId: interaction.guildId }).lean() : null;
    if (!r) throw new UserError('Nie znaleziono zgłoszenia.');
    if (r.status !== 'pending') throw new UserError('To zgłoszenie zostało już rozpatrzone.');
    if (action === 'approve') return interaction.showModal(scammers.approveModal(r));
    if (action === 'reject') {
      return interaction.showModal(modal(`sc:rejectform:${r._id}`, `Odrzuć ${num(r.number)}`, [{ id: 'note', label: 'Powód (trafi do zgłaszającego)', style: 'paragraph', required: false, max: 300 }]));
    }
  },
};
