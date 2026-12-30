// /hosting [osoba] – hostingi klientów: termin, dane serwera, dodawanie i usuwanie
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const hosting = require('../modules/hosting.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('hosting')
    .setDescription('Hostingi klientów')
    .addUserOption((o) => o.setName('osoba').setDescription('Tylko hostingi tej osoby')),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await hosting.zarzadzanie(i.guildId, i.options.getUser('osoba')?.id)));
  },
};
