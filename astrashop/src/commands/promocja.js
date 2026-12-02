// /promocja nowa | koniec | lista – promocje na produkty z cennika (ogłoszenie + ceny w cenniku liczą się same)
const { SlashCommandBuilder, PermissionFlagsBits, ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const promos = require('../panels/promos.js');

const pole = (id, label, styl, { max = 100, placeholder, wymagane = true, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc) i.setValue(wartosc);
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const kategorie = () => config.pricing.categories.map((k) => k.id).join(', ');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('promocja')
    .setDescription('Promocje w sklepie')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('nowa').setDescription('Nowa promocja (okienko)'))
    .addSubcommand((s) => s.setName('koniec').setDescription('Zakończ promocję wcześniej').addIntegerOption((o) => o.setName('id').setDescription('Numer promocji (z /promocja lista)').setRequired(true)))
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne promocje')),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'nowa')
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('pmn:modal')
          .setTitle('Nowa promocja')
          .addLabelComponents(
            pole('tytul', 'Nazwa promocji', TextInputStyle.Short, { max: 60, placeholder: 'np. Świąteczne Nitro' }),
            pole('rabat', 'Rabat w %', TextInputStyle.Short, { max: 3, placeholder: 'np. 20' }),
            pole('produkty', 'Na co? (all / kategoria / id produktu)', TextInputStyle.Short, { max: 200, wartosc: 'all', placeholder: `all albo: ${kategorie()}` }),
            pole('czas', 'Ile trwa? (3d, 12h, 2d12h albo 24.12)', TextInputStyle.Short, { max: 20, placeholder: 'np. 3d' }),
            pole('opis', 'Opis (opcjonalnie)', TextInputStyle.Paragraph, { max: 300, wymagane: false, placeholder: 'np. Mikołaj przyniósł restock 🎅' }),
          ),
      );
    if (sub === 'koniec') {
      const p = db.load('promos').promos.find((x) => x.id === interaction.options.getInteger('id') && x.active);
      if (!p) return interaction.reply(ui.notice('Nie ma **aktywnej** promocji o takim __numerze__ 🤔', 'err'));
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await promos.zakonczPromocje(interaction.client, p, `zakończona przez ${interaction.user.username}`);
      return interaction.editReply(ui.forEdit(ui.notice(`Promocja **${p.title}** zakończona – ceny w __cenniku__ wróciły ✅`, 'ok')));
    }
    const lista = promos.aktywne();
    return interaction.reply(
      ui.panel({
        title: 'Aktywne Promocje',
        blocks: [lista.length ? lista.map((p) => ui.quote(ui.e('fire'), `${ui.code(`#${p.id}`)} **${p.title}** — ${ui.code(`−${p.percent}%`)} na ${ui.code(promos.opisZakresu(p.products))} do ${ui.ts(p.end, 'R')}`)).join('\n') : ui.quote(ui.e('info'), '**Brak** aktywnych promocji.')],
        footer: 'Promocje',
        ephemeral: true,
      }),
    );
  },
  // pmn:modal
  async handle(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const v = (id) => interaction.fields.getTextInputValue(id)?.trim() || '';
    const procent = Number(v('rabat').replace('%', ''));
    if (!Number.isInteger(procent) || procent < 1 || procent > 95) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 – rabat wpisz jako __liczbę od 1 do 95__.', 'err'));
    const zakres = promos.parseZakres(v('produkty'));
    if (!zakres.ok) return interaction.reply(ui.notice(`Nie znam ${ui.code(zakres.blad)} 🤔 Wpisz __all__, kategorię (${kategorie()}) albo id produktu z configu.`, 'err'));
    const koniec = promos.parseCzas(v('czas'));
    if (!koniec || koniec <= ui.now()) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 – czas wpisz jak __3d__, __12h__ albo datę __24.12__.', 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const p = await promos.utworzPromocje(interaction.guild, { title: v('tytul'), desc: v('opis'), percent: procent, products: zakres.zakres, end: koniec, by: interaction.user.id });
    return interaction.editReply(ui.forEdit(ui.notice(`**Promocja wystartowała!** 🔥 ${ui.code(`#${p.id}`)} ${p.title} – ${ui.code(`−${procent}%`)} do ${ui.ts(koniec, 'R')}. Ceny w __cenniku__ już się zmieniły.`, 'ok')));
  },
};
