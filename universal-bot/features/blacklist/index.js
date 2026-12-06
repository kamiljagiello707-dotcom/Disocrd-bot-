// ⛔ Blacklista – osoby na liście nie mogą otwierać ticketów, zamawiać produktów
// ani brać udziału w konkursach.

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { fetchChannel, timestamp } = require('../../utils/helpers');
const blacklist = require('./service');

async function log(ctx, guild, content) {
  const channel = await fetchChannel(ctx.client, ctx.settings.logChannelId);
  if (channel) await ctx.ui.send(channel, { content, allowedMentions: { parse: [] } });
}

const command = {
  data: new SlashCommandBuilder()
    .setName('blacklist')
    .setDescription('Zarządzanie blacklistą serwera')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaje użytkownika do blacklisty')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(300)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuwa użytkownika z blacklisty')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('sprawdz')
        .setDescription('Sprawdza, czy użytkownik jest na blackliście')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Pokazuje blacklistę')),

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId;
    const user = interaction.options.getUser('uzytkownik');

    if (sub === 'dodaj') {
      if (user.id === interaction.user.id) throw new UserError('Nie możesz dodać samego siebie.');
      if (user.bot) throw new UserError('Nie można dodać bota do blacklisty.');
      if (blacklist.getEntry(guildId, user.id)) throw new UserError(`${user} jest już na blackliście.`);
      const reason = interaction.options.getString('powod') ?? 'Brak powodu';
      blacklist.add(guildId, user.id, { reason, addedBy: interaction.user.id });
      await ctx.ui.reply(interaction, {
        content: [`### ⛔ Dodano do blacklisty`, `**Użytkownik:** ${user} (\`${user.id}\`)`, `**Powód:** ${reason}`],
        ephemeral: true,
      });
      return log(ctx, interaction.guild, [
        `### ⛔ Dodano do blacklisty`,
        `**Użytkownik:** ${user} (\`${user.id}\`)`,
        `**Powód:** ${reason}`,
        `**Dodał:** ${interaction.user}`,
      ]);
    }

    if (sub === 'usun') {
      if (!blacklist.remove(guildId, user.id)) throw new UserError(`${user} nie jest na blackliście.`);
      await ctx.ui.reply(interaction, { content: `### ✅ Usunięto z blacklisty\n**Użytkownik:** ${user}`, ephemeral: true });
      return log(ctx, interaction.guild, [`### ✅ Usunięto z blacklisty`, `**Użytkownik:** ${user}`, `**Usunął:** ${interaction.user}`]);
    }

    if (sub === 'sprawdz') {
      const entry = blacklist.getEntry(guildId, user.id);
      return ctx.ui.reply(interaction, {
        ephemeral: true,
        content: entry
          ? [
              `### ⛔ ${user} jest na blackliście`,
              `**Powód:** ${entry.reason}`,
              `**Dodał:** <@${entry.addedBy}>`,
              `**Data:** ${timestamp(entry.addedAt)}`,
            ]
          : `### ✅ ${user} nie jest na blackliście`,
      });
    }

    const entries = blacklist.list(guildId);
    const lines = entries.slice(0, 40).map((e, i) => `\`${i + 1}.\` <@${e.userId}> — ${e.reason}`);
    if (entries.length > 40) lines.push(`-# …oraz ${entries.length - 40} więcej`);
    return ctx.ui.reply(interaction, {
      ephemeral: true,
      content: entries.length ? [`### ⛔ Blacklista (${entries.length})`, '', ...lines] : 'Blacklista jest pusta.',
    });
  },
};

module.exports = {
  name: 'blacklist',
  displayName: 'Blacklista',
  emoji: '⛔',
  commands: [command],
};
