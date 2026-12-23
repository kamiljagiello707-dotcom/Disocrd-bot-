// /promocja dodaj | lista – więcej kaski albo tańsze CFG na czas (ogłoszenie, ceny i koniec robią się same)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const promos = require('../modules/promos.js');
const { podpowiedz, wybrane, cenniki } = require('../services/podpowiedzi.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('promocja')
    .setDescription('Promocje na cennikach')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Nowa promocja')
        .addIntegerOption((o) => o.setName('procent').setDescription('Ile % więcej kaski (CFG: ile % taniej)').setRequired(true).setMinValue(1).setMaxValue(config.promos.maxPct))
        .addStringOption((o) => o.setName('czas').setDescription('np. 24h albo 3d').setRequired(true).setMaxLength(12))
        .addStringOption((o) => o.setName('cennik').setDescription('Na co? (puste = wszystko)').setAutocomplete(true))
        .addStringOption((o) => o.setName('start').setDescription('Start za, np. 2h (puste = od razu)').setMaxLength(12)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Trwające i zaplanowane promocje')),
  autocomplete: async (i) => podpowiedz(i, await cenniki(i.guildId)),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    if (i.options.getSubcommand() === 'lista') return i.editReply(ui.forEdit(await promos.widok(i.guild)));
    const wpis = i.options.getString('cennik');
    const cennik = wpis && wybrane(await cenniki(i.guildId), wpis);
    if (wpis && !cennik) return i.editReply(ui.forEdit(ui.notice('**Nie ma** takiego __cennika__. Wybierz go z **listy**.', 'err')));
    return i.editReply(ui.forEdit(await promos.zWpisu(i.guild, { pct: i.options.getInteger('procent'), target: cennik ? cennik.value : '*', czas: i.options.getString('czas'), start: i.options.getString('start') }, i.user.id)));
  },
};
