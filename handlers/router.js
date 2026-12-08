// Jeden router dla komend, przycisków, menu i formularzy.
// customId: funkcja:akcja:argumenty (argumenty oddzielone dwukropkiem).
const builder = require('../utils/messageBuilder');
const { respond } = require('../utils/respond');

function parseCustomId(customId) {
  const [feature, action, ...args] = String(customId).split(':');
  return { feature, action, args };
}

function createRouter(features, commands) {
  return async function route(interaction) {
    let feature = null;
    try {
      if (interaction.isChatInputCommand?.()) {
        const entry = commands.get(interaction.commandName);
        if (!entry) return;
        feature = entry.feature;
        return await entry.command.execute(interaction, { feature });
      }

      if (!interaction.isMessageComponent?.() && !interaction.isModalSubmit?.()) return;
      const { feature: name, action, args } = parseCustomId(interaction.customId);
      feature = features.get(name);
      const handler = feature?.interactions?.[action];
      if (!handler) {
        return await respond(interaction, builder.error(interaction.guild, 'Ta akcja jest już nieaktualna. Użyj nowszej wiadomości.'));
      }
      return await handler(interaction, args, { feature });
    } catch (err) {
      console.error(`[router] ${interaction.customId ?? interaction.commandName}:`, err);
      const title = feature?.title ?? 'Błąd';
      try {
        await respond(interaction, builder.error(interaction.guild, 'Coś poszło nie tak. Spróbuj ponownie za chwilę, a jeśli problem wróci, napisz do administracji.', title));
      } catch { /* interakcja wygasła */ }
    }
  };
}

module.exports = { createRouter, parseCustomId };
