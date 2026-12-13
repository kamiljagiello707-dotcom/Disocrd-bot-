const reviews = require('../systems/reviews');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'rv',
  async execute(interaction, { action, cfg }) {
    if (action !== 'form') return;
    const r = await reviews.create(interaction.guild, cfg, interaction.user.id, {
      rating: field(interaction, 'rating'),
      content: field(interaction, 'content'),
      suggestion: field(interaction, 'suggestion'),
    });
    return interaction.reply(notice(`Dziękujemy za opinię **${num(r.number)}**! ⭐`, 'success'));
  },
};
