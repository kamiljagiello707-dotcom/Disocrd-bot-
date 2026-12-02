// /kod dodaj | usun | lista – kody rabatowe wpisywane w tickecie przy zakupie
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const promos = require('../panels/promos.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kod')
    .setDescription('Kody rabatowe')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Nowy kod rabatowy')
        .addStringOption((o) => o.setName('kod').setDescription('np. SWIETA20').setRequired(true).setMaxLength(32))
        .addIntegerOption((o) => o.setName('procent').setDescription('Rabat w %').setRequired(true).setMinValue(1).setMaxValue(95))
        .addIntegerOption((o) => o.setName('limit').setDescription('Ile razy można użyć (puste = bez limitu)').setMinValue(1))
        .addIntegerOption((o) => o.setName('dni').setDescription('Ważny przez X dni (puste = bez końca)').setMinValue(1))
        .addStringOption((o) => o.setName('produkty').setDescription('all / kategoria / id produktu (domyślnie all)'))
        .addBooleanOption((o) => o.setName('publiczny').setDescription('Pokazać kod na panelu promocji?')),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Usuń kod').addStringOption((o) => o.setName('kod').setDescription('Który kod?').setRequired(true)))
    .addSubcommand((s) => s.setName('lista').setDescription('Wszystkie kody')),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const d = db.load('promos');
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') {
      const kod = interaction.options.getString('kod').trim().toUpperCase().replace(/\s+/g, '');
      if (d.codes.some((c) => c.code === kod)) return interaction.reply(ui.notice(`Kod ${ui.code(kod)} **już istnieje** 🤔`, 'err'));
      const zakres = promos.parseZakres(interaction.options.getString('produkty') || 'all');
      if (!zakres.ok) return interaction.reply(ui.notice(`Nie znam ${ui.code(zakres.blad)} 🤔 Wpisz __all__, kategorię albo id produktu.`, 'err'));
      const dni = interaction.options.getInteger('dni');
      const k = {
        code: kod,
        percent: interaction.options.getInteger('procent'),
        limit: interaction.options.getInteger('limit') || 0,
        used: 0,
        expires: dni ? ui.now() + dni * 86400 : 0,
        products: zakres.zakres,
        public: Boolean(interaction.options.getBoolean('publiczny')),
        createdBy: interaction.user.id,
      };
      d.codes.push(k);
      db.save('promos');
      await promos.odswiezPanele(interaction.client);
      await interaction.reply(ui.notice(`Kod ${ui.code(kod)} gotowy: **−${k.percent}%** na ${ui.code(promos.opisZakresu(k.products))}${k.limit ? ` • ${k.limit} użyć` : ''}${k.expires ? ` • do ${ui.ts(k.expires, 'R')}` : ''} ✅`, 'ok'));
      return log(interaction.guild, 'Nowy Kod', [ui.row(ui.e('tag'), 'Kod', `${ui.code(kod)} ${ui.code(`−${k.percent}%`)}`), ui.row(ui.e('user'), 'Dodał', `<@${interaction.user.id}>`)]);
    }
    if (sub === 'usun') {
      const kod = interaction.options.getString('kod').trim().toUpperCase();
      const i = d.codes.findIndex((c) => c.code === kod);
      if (i < 0) return interaction.reply(ui.notice(`Nie ma kodu ${ui.code(kod)} 🤔`, 'err'));
      d.codes.splice(i, 1);
      db.save('promos');
      await promos.odswiezPanele(interaction.client);
      return interaction.reply(ui.notice(`Kod ${ui.code(kod)} **usunięty** ✅`, 'ok'));
    }
    return interaction.reply(
      ui.panel({
        title: 'Kody Rabatowe',
        blocks: [
          d.codes.length
            ? d.codes
                .slice(0, 30)
                .map((c) => ui.quote(ui.e('tag'), `${ui.code(c.code)} — ${ui.code(`−${c.percent}%`)} • użyty ${ui.code(`${c.used}${c.limit ? `/${c.limit}` : ''}`)}${c.expires ? ` • ${c.expires < ui.now() ? 'wygasł' : `do ${ui.ts(c.expires, 'R')}`}` : ''}${c.public ? ' • publiczny' : ''}`))
                .join('\n')
            : ui.quote(ui.e('info'), '**Brak** kodów – dodasz przez __/kod dodaj__.'),
        ],
        footer: 'Promocje',
        ephemeral: true,
      }),
    );
  },
};
