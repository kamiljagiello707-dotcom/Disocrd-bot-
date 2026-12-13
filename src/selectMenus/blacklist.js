const { Blacklist, ScamReport } = require('../models');
const { notice } = require('../utils/embeds');

module.exports = {
  prefix: 'bl',
  async execute(interaction, { action }) {
    if (action !== 'checkuser') return;
    const userId = interaction.values[0];
    const [entry, scams] = await Promise.all([
      Blacklist.findOne({ guildId: interaction.guildId, userId, active: true }).lean(),
      ScamReport.countDocuments({ guildId: interaction.guildId, suspectId: userId, status: 'approved' }),
    ]);
    const parts = [];
    parts.push(entry ? `🚨 <@${userId}> **jest na blackliście**${entry.reason ? ` – ${entry.reason}` : ''}.` : `✅ <@${userId}> nie jest na blackliście.`);
    if (scams) parts.push(`🚫 Zweryfikowane zgłoszenia oszustwa: **${scams}**.`);
    return interaction.update({ ...notice(parts.join('\n'), entry || scams ? 'warning' : 'success', { ephemeral: false }), components: [] });
  },
};
