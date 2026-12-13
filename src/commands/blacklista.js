const { SlashCommandBuilder } = require('discord.js');
const { Blacklist, ScamReport } = require('../models');
const blacklist = require('../systems/blacklist');
const { embed, notice, theme, EPHEMERAL } = require('../utils/embeds');
const { requireStaff, requireAdmin } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { ts, clean } = require('../utils/format');

const userOpt = (s) => s.addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blacklista')
    .setDescription('🚨 Blacklista')
    .addSubcommand((s) => userOpt(s.setName('dodaj').setDescription('Dodaj na blacklistę (administracja)')).addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(300)))
    .addSubcommand((s) => userOpt(s.setName('usun').setDescription('Usuń z blacklisty (administracja)')).addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(300)))
    .addSubcommand((s) => userOpt(s.setName('sprawdz').setDescription('Sprawdź, czy osoba jest na blackliście')))
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne wpisy (obsługa)'))
    .addSubcommand((s) => userOpt(s.setName('historia').setDescription('Historia wpisów osoby (obsługa)'))),

  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    const user = o.getUser('uzytkownik');

    if (sub === 'sprawdz') {
      const [entry, scams] = await Promise.all([Blacklist.findOne({ guildId: guild.id, userId: user.id, active: true }).lean(), ScamReport.countDocuments({ guildId: guild.id, suspectId: user.id, status: 'approved' })]);
      const lines = [entry ? `🚨 <@${user.id}> **jest na blackliście**${entry.reason ? ` – ${entry.reason}` : ''}.` : `✅ <@${user.id}> nie jest na blackliście.`];
      if (scams) lines.push(`🚫 Zweryfikowane zgłoszenia oszustwa: **${scams}**.`);
      return interaction.reply({ ...notice(lines.join('\n'), entry || scams ? 'warning' : 'success'), allowedMentions: { parse: [] } });
    }

    if (sub === 'dodaj' || sub === 'usun') {
      requireAdmin(interaction, cfg);
      if (sub === 'dodaj') {
        if (user.id === interaction.user.id) throw new UserError('Nie możesz dodać siebie.');
        if (user.bot) throw new UserError('Nie możesz dodać bota.');
        if (await blacklist.isBlacklisted(guild.id, user.id)) throw new UserError('Ta osoba już jest na blackliście.');
        await blacklist.add(guild, cfg, user.id, clean(o.getString('powod', true)), interaction.user.id);
        return interaction.reply(notice(`<@${user.id}> dodany na blacklistę.`, 'success'));
      }
      await blacklist.remove(guild, cfg, user.id, clean(o.getString('powod') || ''), interaction.user.id);
      return interaction.reply(notice(`<@${user.id}> usunięty z blacklisty.`, 'success'));
    }

    requireStaff(interaction, cfg, 'security');
    if (sub === 'lista') {
      const list = await Blacklist.find({ guildId: guild.id, active: true }).sort({ updatedAt: -1 }).limit(25).lean();
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '🚨',
            section: 'BLACKLISTA',
            color: theme.colors.danger,
            description: list.length ? null : 'Blacklista jest pusta.',
            lines: list.map((e) => `> 🚫 <@${e.userId}> \`${e.userId}\` ︲ ${e.reason || 'brak powodu'} ︲ ${ts(e.updatedAt, 'd')}`),
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }
    if (sub === 'historia') {
      const e = await Blacklist.findOne({ guildId: guild.id, userId: user.id }).lean();
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '📜',
            section: `HISTORIA BLACKLISTY ︲ ${user.username}`,
            description: e ? `Status: ${e.active ? '🚨 **na blackliście**' : '✅ nie jest na blackliście'}` : 'Brak wpisów dla tej osoby.',
            lines: (e?.history || []).map((h) => `> ${ts(h.at, 'd')} ︲ ${h.action === 'add' ? '➕ dodano' : '➖ usunięto'} ︲ <@${h.by}>${h.reason ? ` – *${h.reason}*` : ''}`),
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }
  },
};
