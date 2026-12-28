// /poziom [osoba] – poziom, ranga i ile brakuje do następnego
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widokPoziom } = require('../modules/poziomy.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('poziom')
    .setDescription('Pokazuje poziom i rangę')
    .addUserOption((o) => o.setName('osoba').setDescription('Czyj? (puste = Twój)')),
  async execute(i) {
    const user = i.options.getUser('osoba') || i.user;
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widokPoziom(i.guild, user, user.id === i.user.id)));
  },
};
