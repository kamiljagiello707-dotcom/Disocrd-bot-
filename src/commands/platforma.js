const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Rate, Commission } = require('../models');
const admin = require('../systems/admin');
const { updateConfig } = require('../database/guildConfig');
const { notice } = require('../utils/embeds');
const { requireAdmin, platformChoices, refreshPricing } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { validEmoji, clean } = require('../utils/format');
const { withTransaction } = require('../database/transaction');

const KEY_RE = /^[a-z0-9_-]{1,20}$/;
const CUR_RE = /^[A-Z0-9]{2,10}$/;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('platforma')
    .setDescription('💠 Platformy wymiany')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj platformę')
        .addStringOption((o) => o.setName('klucz').setDescription('Krótki identyfikator (a-z, 0-9, -, _), np. "serwer1"').setRequired(true).setMaxLength(20))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nazwa widoczna dla klientów').setRequired(true).setMaxLength(40))
        .addStringOption((o) => o.setName('emoji').setDescription('Emoji'))
        .addStringOption((o) => o.setName('waluta').setDescription('Waluta / jednostka na platformie (domyślnie PLN)').setMaxLength(10)),
    )
    .addSubcommand((s) =>
      s
        .setName('edytuj')
        .setDescription('Edytuj platformę')
        .addStringOption((o) => o.setName('platforma').setDescription('Platforma').setRequired(true).setAutocomplete(true))
        .addStringOption((o) => o.setName('nazwa').setDescription('Nowa nazwa').setMaxLength(40))
        .addStringOption((o) => o.setName('emoji').setDescription('Nowe emoji'))
        .addStringOption((o) => o.setName('waluta').setDescription('Nowa waluta').setMaxLength(10))
        .addBooleanOption((o) => o.setName('aktywna').setDescription('Czy klienci mogą ją wybrać')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń platformę (razem z jej kursami i prowizjami)')
        .addStringOption((o) => o.setName('platforma').setDescription('Platforma').setRequired(true).setAutocomplete(true)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Lista platform i metod')),

  async autocomplete(interaction, { cfg }) {
    return interaction.respond(platformChoices(cfg, interaction.options.getFocused()));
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
      const emoji = o.getString('emoji')?.trim() || '💠';
      const currency = (o.getString('waluta') || 'PLN').trim().toUpperCase();
      if (!KEY_RE.test(key)) throw new UserError('Klucz może zawierać tylko małe litery, cyfry, `-` i `_` (maks. 20 znaków).');
      if (!validEmoji(emoji)) throw new UserError('Niepoprawne emoji.');
      if (!CUR_RE.test(currency)) throw new UserError('Waluta: 2–10 wielkich liter lub cyfr, np. `PLN`.');
      if (cfg.platforms.some((p) => p.key === key)) throw new UserError('Platforma o tym kluczu już istnieje.');
      if (cfg.platforms.length >= 25) throw new UserError('Maksymalnie 25 platform.');
      await updateConfig(guild.id, { $push: { platforms: { key, name, emoji, currency, enabled: true } } });
      await audit(guild, actor, 'Dodano platformę', `${emoji} ${name} (${key}, ${currency})`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Dodano platformę ${emoji} **${name}**. Teraz ustaw kurs: \`/kurs ustaw platforma:${key}\` i prowizję: \`/prowizja ustaw\`.`, 'success'));
    }

    const key = o.getString('platforma', true);
    const p = cfg.platforms.find((x) => x.key === key);
    if (!p) throw new UserError('Nie ma takiej platformy.');

    if (sub === 'edytuj') {
      const set = {};
      if (o.getString('nazwa')) set['platforms.$.name'] = clean(o.getString('nazwa'));
      if (o.getString('emoji')) {
        if (!validEmoji(o.getString('emoji'))) throw new UserError('Niepoprawne emoji.');
        set['platforms.$.emoji'] = o.getString('emoji').trim();
      }
      if (o.getString('waluta')) {
        const c = o.getString('waluta').trim().toUpperCase();
        if (!CUR_RE.test(c)) throw new UserError('Waluta: 2–10 wielkich liter lub cyfr.');
        set['platforms.$.currency'] = c;
      }
      if (o.getBoolean('aktywna') !== null) set['platforms.$.enabled'] = o.getBoolean('aktywna');
      if (!Object.keys(set).length) throw new UserError('Podaj przynajmniej jedną zmianę.');
      await updateConfig(guild.id, { $set: set }, { 'platforms.key': key });
      await audit(guild, actor, 'Edytowano platformę', `${p.name} (${key}): ${Object.entries(set).map(([k, v]) => `${k.split('.').pop()}=${v}`).join(', ')}`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Zapisano zmiany platformy **${p.name}**.`, 'success'));
    }

    if (sub === 'usun') {
      await withTransaction(async (session) => {
        await Rate.deleteMany({ guildId: guild.id, platform: key }, { session });
        await Commission.deleteMany({ guildId: guild.id, platform: key }, { session });
      });
      await updateConfig(guild.id, { $pull: { platforms: { key } } });
      await audit(guild, actor, 'Usunięto platformę', `${p.name} (${key})`);
      await refreshPricing(guild);
      return interaction.reply(notice(`Usunięto platformę **${p.name}** wraz z jej kursami i prowizjami. Historia wymian pozostaje bez zmian.`, 'success'));
    }
  },
};
