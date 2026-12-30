// /klient [osoba] – ta sama karta co „Twoje statystyki” w Panelu klienta; cudze widzi tylko zespół
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { kartaStatystyk } = require('../modules/client.js');

module.exports = {
  data: new SlashCommandBuilder().setName('klient').setDescription('Wydatki, ranga i ostatnie zamówienia klienta').addUserOption((o) => o.setName('osoba').setDescription('Osoba (puste = Ty)')),
  async execute(i) {
    const user = i.options.getUser('osoba') || i.user;
    const cudze = user.id !== i.user.id;
    if (cudze && !ids.isTeam(i.member)) return i.reply(ui.notice(config.texts.errors.noTeam, 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await kartaStatystyk(i.guild, user, cudze)));
  },
};
