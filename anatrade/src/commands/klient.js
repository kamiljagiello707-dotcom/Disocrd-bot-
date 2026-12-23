// /klient [osoba] – te same 3 wiersze co „Twoje Statystyki” w Panelu Klienta; cudze widzi tylko nasz zespół
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const client = require('../modules/client.js');

module.exports = {
  data: new SlashCommandBuilder().setName('klient').setDescription('Ile wydane, jaka ranga i ile brakuje do kolejnej').addUserOption((o) => o.setName('osoba').setDescription('Czyje? (puste = Twoje)')),
  async execute(i) {
    const user = i.options.getUser('osoba') || i.user;
    const moje = user.id === i.user.id;
    if (!moje && !ids.isTeam(i.member)) return i.reply(ui.notice(config.texts.errors.noTeam, 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await client.kartaStatystyk(i.guild, user, moje ? undefined : 'Statystyki Klienta')));
  },
};
