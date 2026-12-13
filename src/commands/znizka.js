const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Discount } = require('../models');
const discounts = require('../systems/discounts');
const { refresh } = require('../systems/panels');
const { embed, notice, theme, EPHEMERAL } = require('../utils/embeds');
const { requireAdmin, platformKeys, filterChoices } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { parseDateTime } = require('../utils/time');
const { clean, num, ts, money } = require('../utils/format');

const CODE_RE = /^[A-Z0-9_-]{3,20}$/;
const STATUS = { reserved: '⏳ zarezerwowany', used: '✅ wykorzystany', released: '↩️ zwolniony' };

/** Wspólne opcje dodawania / edycji */
function options(s, required) {
  return s
    .addStringOption((o) => o.setName('typ').setDescription('Rodzaj rabatu').setRequired(required).addChoices({ name: 'Procent – obniża stawkę prowizji o X pkt %', value: 'percent' }, { name: 'Kwota – obniża prowizję o X zł', value: 'fixed' }))
    .addNumberOption((o) => o.setName('wartosc').setDescription('Wartość rabatu').setRequired(required).setMinValue(0.01).setMaxValue(100000))
    .addIntegerOption((o) => o.setName('limit').setDescription('Łączna liczba użyć (0 = bez limitu)').setMinValue(0))
    .addIntegerOption((o) => o.setName('na_osobe').setDescription('Użyć na osobę (0 = bez limitu, domyślnie 1)').setMinValue(0))
    .addStringOption((o) => o.setName('wygasa').setDescription('Data wygaśnięcia, np. 31.12.2026 23:59 ("brak" = bez limitu)').setMaxLength(16))
    .addStringOption((o) => o.setName('platformy').setDescription('Klucze platform po przecinku ("wszystkie" = bez ograniczeń)').setMaxLength(300))
    .addUserOption((o) => o.setName('uzytkownik').setDescription('Kod tylko dla tej osoby'))
    .addBooleanOption((o) => o.setName('publiczny').setDescription('Pokazywać na kanale zniżek?'))
    .addStringOption((o) => o.setName('opis').setDescription('Krótki opis').setMaxLength(100));
}

function readOptions(o, cfg, existing = null) {
  const set = {};
  const type = o.getString('typ') ?? existing?.type;
  if (o.getString('typ')) set.type = type;
  if (o.getNumber('wartosc') !== null) {
    const v = o.getNumber('wartosc');
    if (type === 'percent' && v > 100) throw new UserError('Rabat procentowy nie może przekraczać 100.');
    set.value = type === 'percent' ? Math.round(v * 100) / 100 : Math.round(v * 100);
  } else if (o.getString('typ') && existing && existing.type !== type) {
    throw new UserError('Zmieniając typ, podaj też nową wartość.');
  }
  if (o.getInteger('limit') !== null) set.maxUses = o.getInteger('limit');
  if (o.getInteger('na_osobe') !== null) set.perUser = o.getInteger('na_osobe');
  const exp = o.getString('wygasa');
  if (exp) {
    if (/^(brak|nie|-)$/i.test(exp.trim())) set.expiresAt = null;
    else {
      const d = parseDateTime(exp);
      if (!d) throw new UserError('Datę podaj jako `31.12.2026 23:59`.');
      if (d <= new Date()) throw new UserError('Data wygaśnięcia musi być w przyszłości.');
      set.expiresAt = d;
    }
  }
  const pl = o.getString('platformy');
  if (pl) set.platforms = /^wszystkie$/i.test(pl.trim()) ? [] : platformKeys(cfg, pl);
  const user = o.getUser('uzytkownik');
  if (user) {
    set.allowedUsers = [user.id];
    set.public = false;
  }
  if (o.getBoolean('publiczny') !== null) set.public = o.getBoolean('publiczny');
  if (o.getString('opis') !== null) set.description = clean(o.getString('opis'));
  return set;
}

async function load(guildId, code) {
  const d = await Discount.findOne({ guildId, code: String(code).trim().toUpperCase() });
  if (!d) throw new UserError('Nie ma takiego kodu.');
  return d;
}

const codeOpt = (s) => s.addStringOption((o) => o.setName('kod').setDescription('Kod').setRequired(true).setAutocomplete(true));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('znizka')
    .setDescription('🎁 Kody rabatowe')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => options(s.setName('dodaj').setDescription('Dodaj kod').addStringOption((o) => o.setName('kod').setDescription('Kod, np. ZIMA10').setRequired(true).setMaxLength(20)), true))
    .addSubcommand((s) => options(codeOpt(s.setName('edytuj').setDescription('Edytuj kod')), false).addBooleanOption((o) => o.setName('aktywny').setDescription('Włącz / wyłącz kod')))
    .addSubcommand((s) => codeOpt(s.setName('usun').setDescription('Wyłącz kod (historia użyć zostaje)')))
    .addSubcommand((s) => codeOpt(s.setName('info').setDescription('Szczegóły i historia użyć')))
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne kody')),

  async autocomplete(interaction) {
    const list = await Discount.find({ guildId: interaction.guildId }).sort({ active: -1, createdAt: -1 }).limit(100).select('code active').lean();
    return interaction.respond(filterChoices(list.map((d) => ({ name: `${d.code}${d.active ? '' : ' (wyłączony)'}`, value: d.code })), interaction.options.getFocused()));
  },

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const guild = interaction.guild;
    const o = interaction.options;
    const sub = o.getSubcommand();
    const actor = interaction.user.id;

    if (sub === 'lista') {
      const list = await Discount.find({ guildId: guild.id, active: true }).sort({ createdAt: -1 }).limit(25).lean();
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '🎁',
            section: 'KODY RABATOWE',
            description: list.length ? null : 'Brak aktywnych kodów.',
            lines: list.map((d) => `> 🎁 **${d.code}** ︲ ${discounts.valueLabel(d)} ︲ \`${d.uses}${d.maxUses ? `/${d.maxUses}` : ''}\` użyć${d.expiresAt ? ` ︲ do ${ts(d.expiresAt, 'd')}` : ''}${d.public ? '' : ' ︲ 🔒 prywatny'}${d.allowedUsers?.length ? ` ︲ <@${d.allowedUsers[0]}>` : ''}`),
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }

    if (sub === 'dodaj') {
      const code = o.getString('kod', true).trim().toUpperCase();
      if (!CODE_RE.test(code)) throw new UserError('Kod: 3–20 znaków (litery, cyfry, `-`, `_`).');
      if (await Discount.exists({ guildId: guild.id, code })) throw new UserError('Taki kod już istnieje – użyj `/znizka edytuj`.');
      const set = readOptions(o, cfg);
      const d = await Discount.create({ guildId: guild.id, code, perUser: 1, ...set, createdBy: actor });
      await audit(guild, actor, `Dodano kod rabatowy ${code}`, discounts.valueLabel(d));
      await refresh(guild, 'znizki');
      return interaction.reply(notice(`Dodano kod **${code}** (${discounts.valueLabel(d)}).`, 'success'));
    }

    const d = await load(guild.id, o.getString('kod', true));

    if (sub === 'edytuj') {
      const set = readOptions(o, cfg, d);
      if (o.getBoolean('aktywny') !== null) set.active = o.getBoolean('aktywny');
      if (!Object.keys(set).length) throw new UserError('Podaj przynajmniej jedną zmianę.');
      if (set.maxUses && set.maxUses < d.uses) throw new UserError(`Kod ma już ${d.uses} użyć – limit nie może być mniejszy.`);
      const upd = await Discount.findOneAndUpdate({ _id: d._id }, { $set: set }, { returnDocument: 'after', runValidators: true });
      await audit(guild, actor, `Edytowano kod rabatowy ${d.code}`, Object.keys(set).join(', '));
      await refresh(guild, 'znizki');
      return interaction.reply(notice(`Zapisano zmiany kodu **${upd.code}** (${discounts.valueLabel(upd)}).`, 'success'));
    }
    if (sub === 'usun') {
      if (!d.active) throw new UserError('Ten kod jest już wyłączony.');
      await Discount.updateOne({ _id: d._id }, { $set: { active: false } });
      await audit(guild, actor, `Wyłączono kod rabatowy ${d.code}`);
      await refresh(guild, 'znizki');
      return interaction.reply(notice(`Kod **${d.code}** wyłączony. Rezerwacje w trwających wymianach pozostają ważne.`, 'success'));
    }
    if (sub === 'info') {
      const usage = [...(d.usage || [])].reverse().slice(0, 15);
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '🎁',
            section: `KOD ${d.code}`,
            color: d.active ? theme.colors.success : theme.colors.neutral,
            description: [d.active ? '🟢 Aktywny' : '🔴 Wyłączony', d.description].filter(Boolean).join(' ︲ '),
            lines: [...discounts.describe(d, cfg.platforms), `> 👤 ︲ **Na osobę:** \`${d.perUser || 'bez limitu'}\``, d.allowedUsers?.length ? `> 🔒 ︲ **Tylko dla:** ${d.allowedUsers.map((u) => `<@${u}>`).join(', ')}` : null],
            blocks: [usage.length ? ['> **📜 Historia użyć**', ...usage.map((u) => `> ${STATUS[u.status]} ︲ <@${u.userId}> ︲ wymiana ${num(u.exchangeNumber)} ︲ −${money(u.amount, '')} ︲ ${ts(u.at, 'R')}`)] : '> `Kod nie był jeszcze używany`'],
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }
  },
};
