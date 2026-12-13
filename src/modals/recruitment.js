const recruitment = require('../systems/recruitment');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'rc',
  async execute(interaction, { action, args, cfg }) {
    if (action === 'form') {
      const app = await recruitment.create(interaction.guild, cfg, interaction.user, {
        nick: field(interaction, 'nick'),
        age: field(interaction, 'age'),
        experience: field(interaction, 'experience'),
        position: field(interaction, 'position'),
        why: field(interaction, 'why'),
      });
      return interaction.reply(notice(`Zgłoszenie **${num(app.number)}** wysłane! Odpowiedź dostaniesz w wiadomości prywatnej.`, 'success'));
    }
    if (action === 'decide') {
      if (!isAdmin(interaction.member, cfg)) throw new UserError('Brak uprawnień.');
      const [decision, id] = args;
      const app = await recruitment.decide(interaction.guild, cfg, id, interaction.user.id, decision === 'accept', field(interaction, 'note'));
      return interaction.reply(notice(`Zgłoszenie **${num(app.number)}** ${decision === 'accept' ? 'przyjęte' : 'odrzucone'}. Kandydat dostał wiadomość.`, 'success'));
    }
  },
};
