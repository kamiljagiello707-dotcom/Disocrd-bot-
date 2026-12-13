const { getConfig } = require('../database/guildConfig');
const { respond, describeError } = require('../utils/reply');
const { notice } = require('../utils/embeds');

/** Kieruje interakcję do komendy, przycisku, menu lub formularza i obsługuje błędy. */
async function route(interaction, client) {
  const cfg = interaction.guildId ? await getConfig(interaction.guildId) : null;
  try {
    if (interaction.isChatInputCommand()) {
      const cmd = client.commands.get(interaction.commandName);
      if (!cmd) return respond(interaction, notice('Ta komenda nie jest już dostępna.'));
      if (!interaction.inGuild()) return respond(interaction, notice('Komendy działają tylko na serwerze.'));
      return await cmd.execute(interaction, { cfg });
    }
    if (interaction.isAutocomplete()) {
      const cmd = client.commands.get(interaction.commandName);
      if (cmd?.autocomplete && cfg) await cmd.autocomplete(interaction, { cfg });
      else await interaction.respond([]);
      return;
    }

    let map = null;
    if (interaction.isButton()) map = client.components.buttons;
    else if (interaction.isAnySelectMenu()) map = client.components.selectMenus;
    else if (interaction.isModalSubmit()) map = client.components.modals;
    if (!map) return;

    const [prefix, action, ...args] = interaction.customId.split(':');
    const handler = map.get(prefix);
    if (!handler) return respond(interaction, notice('Ten przycisk jest nieaktualny. Użyj nowego panelu.'));
    if (!interaction.inGuild() && !handler.allowDM) return respond(interaction, notice('Ta akcja działa tylko na serwerze.'));
    return await handler.execute(interaction, { action, args, cfg });
  } catch (e) {
    const known = describeError(e);
    if (!known) console.error(`Błąd interakcji ${interaction.customId || interaction.commandName}:`, e);
    if (interaction.isAutocomplete()) return interaction.respond([]).catch(() => {});
    return respond(interaction, notice(known || 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie za chwilę.'));
  }
}

module.exports = { route };
