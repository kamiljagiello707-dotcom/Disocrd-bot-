// Pomocnik wysyłania wiadomości przypisany do konkretnej funkcji.
// Uzupełnia emotkę, nazwę funkcji i nazwę serwera – w funkcjach podajesz tylko treść:
//
//   await ctx.ui.reply(interaction, { blocks: [...], ephemeral: true });
//   await ctx.ui.send(channel, { blocks: [...], banner: ctx.settings.banner, select });

const { createMessage, withoutEphemeral } = require('./messageBuilder');

function createUI(defaults = {}) {
  const build = (options = {}, guild) =>
    createMessage({ emoji: defaults.emoji, title: defaults.title, ...options, guild: options.guild ?? guild });
  const buildEdit = (options, guild) => withoutEphemeral(build({ ...options, edit: true }, guild));

  return {
    /** Sam payload. */
    build,

    /** Odpowiedź na interakcję – sama wybiera reply / editReply / followUp. */
    async reply(interaction, options) {
      if (interaction.deferred && !interaction.replied) return interaction.editReply(buildEdit(options, interaction.guild));
      const payload = build(options, interaction.guild);
      if (interaction.replied) return interaction.followUp(payload);
      return interaction.reply(payload);
    },

    followUp: (interaction, options) => interaction.followUp(build(options, interaction.guild)),

    editReply: (interaction, options) => interaction.editReply(buildEdit(options, interaction.guild)),

    /** Podmienia wiadomość, z której pochodzi przycisk / menu (resetuje też wybór w menu). */
    update: (interaction, options) => interaction.update(buildEdit(options, interaction.guild)),

    /** Nowa wiadomość na kanale. */
    send: (channel, options) => channel.send(withoutEphemeral(build(options, channel.guild))),

    /** Edycja istniejącej wiadomości bota. */
    edit: (message, options) => message.edit(buildEdit(options, message.guild)),

    /** Wiadomość prywatna – guild określa nazwę serwera w nagłówku i stopce. */
    dm: (user, options, guild) => user.send(withoutEphemeral(build(options, guild))),
  };
}

module.exports = { createUI };
