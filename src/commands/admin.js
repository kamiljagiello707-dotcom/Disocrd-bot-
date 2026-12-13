const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const admin = require('../systems/admin');
const structure = require('../config/structure');
const { PANELS, postPanel } = require('../systems/panels');
const { updateConfig } = require('../database/guildConfig');
const { notice, embed, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin, filterChoices } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { validEmoji, clean, money } = require('../utils/format');
const { baseCurrency } = require('../config/bot');

const channelKeys = [
  ...structure.categories.map((c) => ({ name: `Kategoria: ${c.name}`, value: c.key, category: true })),
  ...Object.entries(structure.channels).map(([k, d]) => ({ name: `${d.label} (${d.name})`, value: k })),
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin')
    .setDescription('⚙️ Konfiguracja bota')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Panel administracyjny'))
    .addSubcommand((s) =>
      s
        .setName('kanal')
        .setDescription('Przypisz kanał do funkcji bota')
        .addStringOption((o) => o.setName('klucz').setDescription('Funkcja').setRequired(true).setAutocomplete(true))
        .addChannelOption((o) => o.setName('kanal').setDescription('Kanał lub kategoria').setRequired(true).addChannelTypes(ChannelType.GuildText, ChannelType.GuildCategory, ChannelType.GuildAnnouncement)),
    )
    .addSubcommand((s) =>
      s
        .setName('rola')
        .setDescription('Przypisz rolę do funkcji bota')
        .addStringOption((o) =>
          o
            .setName('klucz')
            .setDescription('Funkcja')
            .setRequired(true)
            .addChoices(...Object.entries(structure.roles).map(([value, r]) => ({ name: r.label, value }))),
        )
        .addRoleOption((o) => o.setName('rola').setDescription('Rola').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('branding').setDescription('Nazwa, emoji, kolor, stopka i baner'))
    .addSubcommand((s) => s.setName('regulamin').setDescription('Treść regulaminu'))
    .addSubcommand((s) => s.setName('ustawienia').setDescription('Limity, godzina raportu, rekrutacja'))
    .addSubcommand((s) => s.setName('reakcje').setDescription('Panel reakcji (emoji i opisy)'))
    .addSubcommand((s) =>
      s
        .setName('antyspam')
        .setDescription('Ochrona przed spamem')
        .addBooleanOption((o) => o.setName('wlaczony').setDescription('Włączony?').setRequired(true))
        .addIntegerOption((o) => o.setName('wiadomosci').setDescription('Ile wiadomości…').setMinValue(3).setMaxValue(30))
        .addIntegerOption((o) => o.setName('sekundy').setDescription('…w ciągu ilu sekund').setMinValue(2).setMaxValue(60))
        .addIntegerOption((o) => o.setName('wzmianki').setDescription('Maks. wzmianek w jednej wiadomości').setMinValue(1).setMaxValue(50))
        .addIntegerOption((o) => o.setName('wyciszenie').setDescription('Wyciszenie w minutach').setMinValue(1).setMaxValue(1440)),
    )
    .addSubcommand((s) =>
      s
        .setName('poziomy')
        .setDescription('System poziomów za aktywność')
        .addBooleanOption((o) => o.setName('wlaczone').setDescription('Włączone?').setRequired(true))
        .addIntegerOption((o) => o.setName('xp_min').setDescription('Minimalne XP za wiadomość').setMinValue(1).setMaxValue(100))
        .addIntegerOption((o) => o.setName('xp_max').setDescription('Maksymalne XP za wiadomość').setMinValue(1).setMaxValue(200))
        .addIntegerOption((o) => o.setName('cooldown').setDescription('Sekundy między naliczeniami XP').setMinValue(5).setMaxValue(3600)),
    )
    .addSubcommand((s) =>
      s
        .setName('powitania')
        .setDescription('Wiadomości powitalne')
        .addBooleanOption((o) => o.setName('wlaczone').setDescription('Włączone?').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('logi').setDescription('Ostatnie czynności administracyjne'))
    .addSubcommandGroup((g) =>
      g
        .setName('ranga')
        .setDescription('Rangi klientów')
        .addSubcommand((s) =>
          s
            .setName('dodaj')
            .setDescription('Dodaj rangę')
            .addStringOption((o) => o.setName('nazwa').setDescription('Nazwa rangi').setRequired(true).setMaxLength(40))
            .addIntegerOption((o) => o.setName('wymiany').setDescription('Minimalna liczba wymian').setRequired(true).setMinValue(0))
            .addNumberOption((o) => o.setName('obrot').setDescription(`Minimalna wartość wymian (${baseCurrency})`).setRequired(true).setMinValue(0))
            .addStringOption((o) => o.setName('emoji').setDescription('Emoji rangi'))
            .addRoleOption((o) => o.setName('rola').setDescription('Rola nadawana automatycznie')),
        )
        .addSubcommand((s) =>
          s
            .setName('usun')
            .setDescription('Usuń rangę')
            .addStringOption((o) => o.setName('nazwa').setDescription('Ranga').setRequired(true).setAutocomplete(true)),
        )
        .addSubcommand((s) => s.setName('lista').setDescription('Lista rang')),
    ),

  async autocomplete(interaction, { cfg }) {
    const focused = interaction.options.getFocused(true);
    if (focused.name === 'klucz') return interaction.respond(filterChoices(channelKeys, focused.value));
    if (focused.name === 'nazwa') return interaction.respond(filterChoices((cfg.ranks || []).map((r) => ({ name: `${r.emoji} ${r.name}`, value: r.name })), focused.value));
    return interaction.respond([]);
  },

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const group = o.getSubcommandGroup(false);
    const sub = o.getSubcommand();
    const actor = interaction.user.id;

    if (group === 'ranga') {
      const ranks = (cfg.ranks || []).map((r) => ({ ...r }));
      if (sub === 'lista') return interaction.reply(await admin.view(guild, cfg, 'roles'));
      if (sub === 'dodaj') {
        const name = clean(o.getString('nazwa', true));
        const emoji = o.getString('emoji') || '❄️';
        if (!validEmoji(emoji)) throw new UserError('Niepoprawne emoji.');
        if (ranks.some((r) => r.name.toLowerCase() === name.toLowerCase())) throw new UserError('Ranga o tej nazwie już istnieje.');
        if (ranks.length >= 20) throw new UserError('Maksymalnie 20 rang.');
        const role = o.getRole('rola');
        const rank = { name, emoji, minExchanges: o.getInteger('wymiany', true), minVolume: Math.round(o.getNumber('obrot', true) * 100), roleId: role?.id || null };
        await updateConfig(guild.id, { $push: { ranks: rank } });
        await audit(guild, actor, 'Dodano rangę', `${emoji} ${name} – od ${rank.minExchanges} wymian i ${money(rank.minVolume, baseCurrency)}`);
        return interaction.reply(notice(`Dodano rangę ${emoji} **${name}**.`, 'success'));
      }
      if (sub === 'usun') {
        const name = o.getString('nazwa', true);
        if (!ranks.some((r) => r.name === name)) throw new UserError('Nie ma takiej rangi.');
        await updateConfig(guild.id, { $pull: { ranks: { name } } });
        await audit(guild, actor, 'Usunięto rangę', name);
        return interaction.reply(notice(`Usunięto rangę **${name}** (rola Discord nie została usunięta).`, 'success'));
      }
    }

    switch (sub) {
      case 'panel':
      case 'logi':
        return interaction.reply(await admin.view(guild, cfg, sub === 'logi' ? 'logs' : 'overview'));
      case 'kanal': {
        const key = o.getString('klucz', true);
        const def = channelKeys.find((c) => c.value === key);
        if (!def) throw new UserError('Nieznana funkcja – wybierz z listy podpowiedzi.');
        const ch = o.getChannel('kanal', true);
        const isCategory = ch.type === ChannelType.GuildCategory;
        if (def.category && !isCategory) throw new UserError('Ta funkcja wymaga kategorii.');
        if (!def.category && isCategory) throw new UserError('Ta funkcja wymaga kanału tekstowego.');
        await updateConfig(guild.id, { $set: { [`channels.${key}`]: ch.id } });
        await audit(guild, actor, 'Przypisano kanał', key, { target: `<#${ch.id}>` });
        // panele, które mieszkają na tym kanale, wysyłamy od razu
        const posted = [];
        if (!isCategory) {
          await interaction.deferReply({ flags: EPHEMERAL });
          for (const [type, p] of Object.entries(PANELS).filter(([, p]) => p.channel === key)) {
            if (await postPanel(guild, type).catch((e) => console.error('Panel:', e.message))) posted.push(p.label);
          }
          return interaction.editReply(notice(`Kanał <#${ch.id}> ustawiony jako **${def.name}**.${posted.length ? `\nWysłano panel: ${posted.join(', ')}` : ''}`, 'success', { ephemeral: false }));
        }
        return interaction.reply(notice(`Kategoria **${ch.name}** ustawiona jako **${def.name}**.`, 'success'));
      }
      case 'rola': {
        const key = o.getString('klucz', true);
        const role = o.getRole('rola', true);
        if (role.managed || role.id === guild.id) throw new UserError('Tej roli nie można użyć.');
        await updateConfig(guild.id, { $set: { [`roles.${key}`]: role.id } });
        await audit(guild, actor, 'Przypisano rolę', structure.roles[key].label, { target: `<@&${role.id}>` });
        return interaction.reply(notice(`Rola <@&${role.id}> ustawiona jako **${structure.roles[key].label}**.`, 'success'));
      }
      case 'branding':
        return interaction.showModal(admin.brandingModal(cfg));
      case 'regulamin':
        return interaction.showModal(admin.rulesModal(cfg));
      case 'ustawienia':
        return interaction.showModal(admin.settingsModal(cfg));
      case 'reakcje':
        return interaction.showModal(admin.reactionsModal(cfg));
      case 'antyspam': {
        const set = { 'settings.antiSpam.enabled': o.getBoolean('wlaczony', true) };
        if (o.getInteger('wiadomosci')) set['settings.antiSpam.maxMessages'] = o.getInteger('wiadomosci');
        if (o.getInteger('sekundy')) set['settings.antiSpam.intervalSeconds'] = o.getInteger('sekundy');
        if (o.getInteger('wzmianki')) set['settings.antiSpam.maxMentions'] = o.getInteger('wzmianki');
        if (o.getInteger('wyciszenie')) set['settings.antiSpam.timeoutMinutes'] = o.getInteger('wyciszenie');
        const c = await updateConfig(guild.id, { $set: set });
        const a = c.settings.antiSpam;
        await audit(guild, actor, 'Anty-spam', a.enabled ? `${a.maxMessages}/${a.intervalSeconds}s, wzmianki ${a.maxMentions}, wyciszenie ${a.timeoutMinutes} min` : 'wyłączony');
        return interaction.reply(notice(a.enabled ? `Anty-spam włączony: **${a.maxMessages}** wiadomości / **${a.intervalSeconds} s**, maks. **${a.maxMentions}** wzmianek, wyciszenie **${a.timeoutMinutes} min**.` : 'Anty-spam wyłączony.', 'success'));
      }
      case 'poziomy': {
        const set = { 'settings.levels.enabled': o.getBoolean('wlaczone', true) };
        const min = o.getInteger('xp_min') ?? cfg.settings.levels.xpMin;
        const max = o.getInteger('xp_max') ?? cfg.settings.levels.xpMax;
        if (min > max) throw new UserError('Minimalne XP nie może być większe od maksymalnego.');
        set['settings.levels.xpMin'] = min;
        set['settings.levels.xpMax'] = max;
        if (o.getInteger('cooldown')) set['settings.levels.cooldownSeconds'] = o.getInteger('cooldown');
        const c = await updateConfig(guild.id, { $set: set });
        const l = c.settings.levels;
        await audit(guild, actor, 'Poziomy', l.enabled ? `${l.xpMin}-${l.xpMax} XP co ${l.cooldownSeconds}s` : 'wyłączone');
        return interaction.reply(notice(l.enabled ? `Poziomy włączone: **${l.xpMin}–${l.xpMax} XP** co **${l.cooldownSeconds} s**.` : 'Poziomy wyłączone.', 'success'));
      }
      case 'powitania': {
        const on = o.getBoolean('wlaczone', true);
        await updateConfig(guild.id, { $set: { 'settings.welcomeEnabled': on } });
        await audit(guild, actor, 'Powitania', on ? 'włączone' : 'wyłączone');
        return interaction.reply(notice(`Powitania ${on ? 'włączone' : 'wyłączone'}.`, 'success'));
      }
      default:
        return interaction.reply({ embeds: [embed(cfg, { section: 'ADMIN', description: 'Nieznana opcja.' })], flags: EPHEMERAL });
    }
  },
};
