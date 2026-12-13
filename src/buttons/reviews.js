const reviews = require('../systems/reviews');

module.exports = {
  prefix: 'rv',
  async execute(interaction, { action, cfg }) {
    if (action !== 'open') return;
    await reviews.assertCanReview(interaction.guildId, cfg, interaction.user.id);
    return interaction.showModal(reviews.reviewModal());
  },
};
