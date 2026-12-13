const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const admin = require('../systems/admin');
const { updateConfig } = require('../database/guildConfig');
const { notice } = require('../utils/embeds');
const { requireAdmin, methodChoices, refreshPricing } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { validEmoji, clean } = require('../utils/format');

const KEY_RE = /^[a-z0-9_-]{1,20}$/;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('metoda')
    .setDescription('💳 Metody płatności i wypłaty')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj metodę')
        .addStringOption((o) => o.setName('klucz').setDescription('Krótki identyfikator (a-z, 0-9, -, _)').setRequired(true).setMaxLength(20))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nazwa widoczna dla klientów').setRequired(true).setMaxLength(40))
        .addStringOption((o) => o.setName('emoji').setDescription('Emoji')),
    )
    .addSubcommand((s) =>
      s
        .setName('edytuj')
        .setDescription('Edytuj metodę')
        .addStringOption((o) => o.setName('metoda').setDescription('Metoda').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nowa nazwa').setMaxLength(40))
        .addStringOption((o) => o.setName('emoji').setDescription('Nowe emoji'))
        .addBooleanOption((o) => o.setName('aktywna').setDescription('Czy klienci mogą ją wybrać')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń metodę')
        .addStringOption((o) => o.setName('metoda').setDescription('Metoda').setRequired(true).setAutocomplete(true)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Lista platform i metod')),

  async autocomplete(interaction, { cfg }) {
    return interaction.respond(methodChoices(cfg, interaction.options.getFocused()));
  },

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    const actor = interaction.user.id;

    if (sub === 'lista') return interaction.reply(await admin.view(guild, cfg, 'platforms'));

    if (sub === 'dodaj') {
      const key = o.getString('klucz', true).trim().toLowerCase();
      const name = clean(o.getString('nazwa', true));
      const emoji = o.getString('emoji')?.trim() || '💳';
      if (!KEY_RE.test(key)) throw new UserError('Klucz może zawierać tylko małe litery, cyfry, `-` i `_` (maks. 20 znaków).');
      if (!validEmoji(emoji)) throw new UserError('Niepoprawne emoji.');
      if (cfg.methods.some((m) => m.key === key)) throw new UserError('Metoda o tym kluczu już istnieje.');
      if (cfg.methods.length >= 25) throw new UserError('Maksymalnie 25 metod.');
      await updateConfig(guild.id, { $push: { methods: { key, name, emoji, enabled: true } } });
      await audit(guild, actor, 'Dodano metodę płatności', `${emoji} ${name} (${key})`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Dodano metodę ${emoji} **${name}**.`, 'success'));
    }

    const key = o.getString('metoda', true);
    const m = cfg.methods.find((x) => x.key === key);
    if (!m) throw new UserError('Nie ma takiej metody.');

    if (sub === 'edytuj') {
      const set = {};
      if (o.getString('nazwa')) set['methods.$.name'] = clean(o.getString('nazwa'));
      if (o.getString('emoji')) {
        if (!validEmoji(o.getString('emoji'))) throw new UserError('Niepoprawne emoji.');
        set['methods.$.emoji'] = o.getString('emoji').trim();
      }
      if (o.getBoolean('aktywna') !== null) set['methods.$.enabled'] = o.getBoolean('aktywna');
      if (!Object.keys(set).length) throw new UserError('Podaj przynajmniej jedną zmianę.');
      await updateConfig(guild.id, { $set: set }, { 'methods.key': key });
      await audit(guild, actor, 'Edytowano metodę płatności', `${m.name} (${key}): ${Object.entries(set).map(([k, v]) => `${k.split('.').pop()}=${v}`).join(', ')}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Zapisano zmiany metody **${m.name}**.`, 'success'));
    }

    if (sub === 'usun') {
      await updateConfig(guild.id, { $pull: { methods: { key } } });
      await audit(guild, actor, 'Usunięto metodę płatności', `${m.name} (${key})`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Usunięto metodę **${m.name}**.`, 'success'));
    }
  },
};
