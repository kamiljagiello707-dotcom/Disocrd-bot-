const hunt = require('../systems/hunt');
const { User } = require('../models');
const { notice } = require('../utils/embeds');

module.exports = {
  prefix: 'hn',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (action === 'catch') {
      const r = await hunt.catchAnimal(guild, interaction.user.id, args[0]);
      return interaction.reply(notice(`Upolowałeś **${r.animal}**! +${r.points} pkt (razem: **${r.total}**) 🎯`, 'success'));
    }
    if (action === 'me') {
      const u = await User.findOne({ guildId: guild.id, userId: interaction.user.id }).lean();
      return interaction.reply(notice(`Masz **${u?.huntPoints || 0} pkt** polowania. 🎯`, 'info'));
    }
    if (action === 'top') return interaction.reply(await hunt.ranking(guild, cfg, interaction.user.id));
  },
};
