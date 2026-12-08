// Wysyła gotową wiadomość z messageBuildera jako odpowiedź na interakcję,
// niezależnie od tego, czy była już odroczona (deferReply) albo odpowiedziana.
const { MessageFlags } = require('discord.js');

function withoutEphemeral(payload) {
  return { ...payload, flags: payload.flags & ~MessageFlags.Ephemeral };
}

async function respond(interaction, payload) {
  if (interaction.deferred && !interaction.replied) return interaction.editReply(withoutEphemeral(payload));
  if (interaction.replied || interaction.deferred) return interaction.followUp(payload);
  return interaction.reply(payload);
}

module.exports = { respond, withoutEphemeral };
