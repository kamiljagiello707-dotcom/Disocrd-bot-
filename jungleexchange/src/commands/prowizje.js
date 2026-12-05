// /prowizje ustaw | wylacz | reset – zmiana prowizji bez restartu (panele „Lista Prowizji” i „Oblicz Prowizję” odświeżają się same)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const fees = require('../panels/fees.js');
const { log } = require('../logs.js');

const metody = () => config.exchange.methods.slice(0, 25).map((m) => ({ name: m.name, value: m.id }));
const para = (s) => s.addStringOption((o) => o.setName('z').setDescription('Z czego (co klient wysyła)?').setRequired(true).addChoices(...metody())).addStringOption((o) => o.setName('na').setDescription('Na co (co klient dostaje)?').setRequired(true).addChoices(...metody()));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('prowizje')
    .setDescription('Prowizje wymian (administracja)')
    .addSubcommand((s) => para(s.setName('ustaw').setDescription('Ustaw prowizję dla pary')).addNumberOption((o) => o.setName('procent').setDescription('Prowizja w % (np. 5 albo 2.5)').setRequired(true).setMinValue(0).setMaxValue(99)))
    .addSubcommand((s) => para(s.setName('wylacz').setDescription('Wyłącz wymianę tej pary')))
    .addSubcommand((s) => s.setName('reset').setDescription('Wróć do prowizji z config.js')),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'reset') {
      await fees.reset(interaction.client);
      return interaction.reply(ui.notice('Prowizje **wróciły** do tych z __config.js__ - panele już odświeżone ✅', 'ok'));
    }
    const z = interaction.options.getString('z');
    const na = interaction.options.getString('na');
    if (z === na) return interaction.reply(ui.notice('Hmm 🤔 **z czego** i **na co** to ta sama metoda - wybierz __dwie różne__.', 'err'));
    const proc = sub === 'ustaw' ? interaction.options.getNumber('procent') : null;
    await fees.ustaw(interaction.client, z, na, proc);
    const opis = `${fees.krotka(fees.metoda(z))} ➜ ${fees.krotka(fees.metoda(na))}`;
    await interaction.reply(ui.notice(proc === null ? `Wymiana ${ui.code(opis)} **wyłączona** - zniknęła z __listy prowizji__ ✅` : `Prowizja ${ui.code(opis)} to teraz ${ui.code(fees.fmtProc(proc))} - panele **już odświeżone** ✅`, 'ok'));
    return log(interaction.guild, 'Zmiana Prowizji', [ui.row(ui.e('exchange'), 'Para', ui.code(opis)), ui.row(ui.e('chart'), 'Prowizja', ui.code(proc === null ? 'wyłączona' : fees.fmtProc(proc))), ui.row(ui.e('claim'), 'Kto', `<@${interaction.user.id}>`)]);
  },
};
