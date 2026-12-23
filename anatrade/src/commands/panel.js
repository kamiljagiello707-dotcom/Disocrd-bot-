// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika).
// Paneli jest więcej niż 25, a tyle mieści lista wyboru Discorda – dlatego podpowiedzi pojawiają się w trakcie pisania.
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { podpowiedz, wybrane } = require('../services/podpowiedzi.js');

const nazwa = (klucz) => config.texts[klucz === 'lcInfo' ? 'lc' : klucz]?.title || klucz;
const LISTA = Object.keys(config.panels).map((k) => ({ name: nazwa(k), value: k }));

module.exports = {
  dostep: 'setup',
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).setAutocomplete(true)),
  autocomplete: (i) => podpowiedz(i, LISTA),
  async execute(i) {
    const p = wybrane(LISTA, i.options.getString('typ'));
    if (!p) return i.reply(ui.notice('**Nie ma** takiego __panelu__. Wybierz go z **listy**.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await registry.sendPanel(i.channel, p.value);
    return i.editReply(ui.forEdit(ui.notice(`**${p.name}** jest już na __tym kanale__.`, 'ok')));
  },
};
