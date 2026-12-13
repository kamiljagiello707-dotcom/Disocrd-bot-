const scammers = require('../systems/scammers');
const { field, fieldUser } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'sc',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (action === 'form') {
      const r = await scammers.create(guild, cfg, interaction.user, {
        suspect: fieldUser(interaction, 'suspect'),
        description: field(interaction, 'description'),
        evidence: field(interaction, 'evidence'),
      });
      return interaction.reply(notice(`Zgłoszenie **${num(r.number)}** wysłane do weryfikacji. Dostaniesz odpowiedź w wiadomości prywatnej.`, 'success'));
    }
    if (!isStaff(interaction.member, cfg, 'security')) throw new UserError('Brak uprawnień.');
    if (action === 'approveform') {
      const r = await scammers.review(guild, cfg, args[0], interaction.user.id, true, {
        summary: field(interaction, 'summary'),
        addToBlacklist: field(interaction, 'blacklist') === 'yes',
      });
      return interaction.reply(notice(`Zgłoszenie **${num(r.number)}** opublikowane.`, 'success'));
    }
    if (action === 'rejectform') {
      const r = await scammers.review(guild, cfg, args[0], interaction.user.id, false, { note: field(interaction, 'note') });
      return interaction.reply(notice(`Zgłoszenie **${num(r.number)}** odrzucone.`, 'success'));
    }
  },
};
