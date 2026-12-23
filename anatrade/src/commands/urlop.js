// /urlop – Twoje urlopy; nowy: przycisk „Weź Urlop” na #urlopy
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const urlopy = require('../modules/urlopy.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('urlop')
    .setDescription('Twoje urlopy')
    .addSubcommand((s) => s.setName('nowy').setDescription('Wpisujesz termin urlopu'))
    .addSubcommand((s) => s.setName('moje').setDescription('Twoje urlopy i ile dni zostało')),
  async execute(i) {
    if (i.options.getSubcommand() === 'nowy') return i.showModal(urlopy.okienko());
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await urlopy.widok(i.guild, i.user)));
  },
};
