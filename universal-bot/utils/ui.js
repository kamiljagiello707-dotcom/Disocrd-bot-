// Pomocnik wysyłania wiadomości przypisany do konkretnej funkcji.
// Automatycznie uzupełnia emotkę i nazwę funkcji oraz nazwę serwera,
// więc w funkcjach wystarczy podać treść, zdjęcie i przyciski:
//
//   await ctx.ui.reply(interaction, { content: 'Gotowe!', ephemeral: true });
//   await ctx.ui.send(channel, { content: '...', image: 'https://...', buttons: [...] });
//   await ctx.ui.reply(interaction, { title: 'Inny tytuł', emoji: '📌', content: '...' });

const { createMessage, withoutEphemeral } = require('./messageBuilder');

function createUI(defaults = {}) {
  const build = (options = {}, guild) =>
    createMessage({ emoji: defaults.emoji, title: defaults.title, ...options, guild: options.guild ?? guild });

  return {
    /** Sam payload (np. do przekazania gdzie indziej). */
    build,

    /** Odpowiedź na interakcję – sama wybiera reply / editReply / followUp. */
    async reply(interaction, options) {
      const payload = build(options, interaction.guild);
      if (interaction.deferred && !interaction.replied) return interaction.editReply(withoutEphemeral(payload));
      if (interaction.replied) return interaction.followUp(payload);
      return interaction.reply(payload);
    },

    followUp: (interaction, options) => interaction.followUp(build(options, interaction.guild)),

    editReply: (interaction, options) =>
      interaction.editReply(withoutEphemeral(build(options, interaction.guild))),

    /** Podmienia wiadomość, z której pochodzi przycisk / menu. */
    update: (interaction, options) => interaction.update(withoutEphemeral(build(options, interaction.guild))),

    /** Wysyła nową wiadomość na kanał. */
    send: (channel, options) => channel.send(withoutEphemeral(build(options, channel.guild))),

    /** Edytuje istniejącą wiadomość bota. */
    edit: (message, options) => message.edit(withoutEphemeral(build(options, message.guild))),

    /** Wiadomość prywatna – guild określa nazwę serwera w nagłówku i stopce. */
    dm: (user, options, guild) => user.send(withoutEphemeral(build(options, guild))),
  };
}

module.exports = { createUI };
