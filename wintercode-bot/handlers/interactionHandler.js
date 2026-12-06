// Kieruje każdą interakcję do właściwej komendy / przycisku / menu / modala.

const { MessageFlags } = require('discord.js');
const { parseCustomId } = require('../utils/customId');
const { createUI } = require('../utils/ui');
const { UserError } = require('../utils/errors');
const { line } = require('../utils/format');
const logger = require('../utils/logger').child('interactions');

const systemUI = createUI({ title: 'Błąd' });

async function replyError(interaction, ctx, message) {
  if (!interaction.isRepliable()) return;
  const ui = ctx?.ui ?? systemUI;
  const text = String(message).split('\n').map((l, i) => (i === 0 ? line('nie', l) : `> ${l}`));
  const payload = ui.build({ content: text, ephemeral: true }, interaction.guild);
  try {
    if (interaction.deferred || interaction.replied) await interaction.followUp(payload);
    else await interaction.reply(payload);
  } catch (error) {
    logger.error('Nie udało się wysłać informacji o błędzie:', error.message);
  }
}

function componentType(interaction) {
  if (interaction.isButton()) return 'button';
  if (interaction.isAnySelectMenu()) return 'select';
  if (interaction.isModalSubmit()) return 'modal';
  return null;
}

async function handleInteraction(interaction, registry) {
  let ctx = null;
  try {
    if (interaction.isAutocomplete()) {
      const entry = registry.getCommand(interaction.commandName);
      if (entry?.command.autocomplete) await entry.command.autocomplete(interaction, entry.ctx);
      return;
    }

    if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
      const entry = registry.getCommand(interaction.commandName);
      if (!entry) return replyError(interaction, null, 'Ta komenda nie jest już dostępna.');
      ctx = entry.ctx;
      return await entry.command.execute(interaction, ctx);
    }

    const type = componentType(interaction);
    if (!type) return;
    const parsed = parseCustomId(interaction.customId);
    if (!parsed) return; // komponent obsługiwany przez collector

    const entry = registry.getComponent(type, parsed.feature, parsed.id);
    if (!entry) {
      if (registry.features.has(parsed.feature)) return; // collector wewnątrz funkcji
      return replyError(interaction, null, 'Ta funkcja jest wyłączona lub ta interakcja wygasła.');
    }
    ctx = entry.ctx;
    await entry.handler.execute(interaction, ctx, parsed.args);
  } catch (error) {
    if (interaction.isAutocomplete()) return logger.error('Błąd autouzupełniania:', error);
    if (error instanceof UserError) return replyError(interaction, ctx, error.message);
    logger.error(`Błąd interakcji (${interaction.customId ?? interaction.commandName}):`, error);
    await replyError(interaction, ctx, 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie później.');
  }
}

module.exports = { handleInteraction, replyError, EPHEMERAL: MessageFlags.Ephemeral };
