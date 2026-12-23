// /kod dodaj | usun | lista – kody rabatowe, które klient wpisuje przy zakupie
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const rabaty = require('../modules/rabaty.js');
const kody = require('../services/kody.js');
const { podpowiedz } = require('../services/podpowiedzi.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('kod')
    .setDescription('Kody rabatowe')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Nowy kod')
        .addStringOption((o) => o.setName('kod').setDescription('np. KASKA10').setRequired(true).setMaxLength(20))
        .addIntegerOption((o) => o.setName('procent').setDescription('Ile % taniej?').setRequired(true).setMinValue(1).setMaxValue(config.codes.maxPct))
        .addIntegerOption((o) => o.setName('osoby').setDescription('Dla ilu osób? (puste = bez limitu)').setMinValue(1).setMaxValue(10000))
        .addStringOption((o) => o.setName('czas').setDescription('np. 7d (puste = do wyłączenia)').setMaxLength(12)),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Wyłącza kod').addStringOption((o) => o.setName('kod').setDescription('Który?').setRequired(true).setMaxLength(20).setAutocomplete(true)))
    .addSubcommand((s) => s.setName('lista').setDescription('Działające kody')),
  autocomplete: async (i) => podpowiedz(i, (await kody.lista(i.guildId)).map((d) => ({ name: `${d.code} -${d.pct}%`, value: d.code }))),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    const RUCHY = {
      lista: () => rabaty.widok(i.guildId),
      usun: () => rabaty.wylacz(i.guild, i.options.getString('kod'), i.user.id),
      dodaj: () => rabaty.zWpisu(i.guild, { code: i.options.getString('kod'), pct: i.options.getInteger('procent'), uses: i.options.getInteger('osoby'), czas: i.options.getString('czas') }, i.user.id),
    };
    return i.editReply(ui.forEdit(await RUCHY[i.options.getSubcommand()]()));
  },
};
