// /czysc ile [osoba] – usuwa ostatnie wiadomości z tego kanału (Discord pozwala na te z ostatnich 14 dni); panele bota zostają
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const { oznacz } = require('../services/moderacja.js');
const { log } = require('../logs.js');

const DWA_TYGODNIE = 14 * 24 * 60 * 60 * 1000 - 60 * 1000;
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('czysc')
    .setDescription('Usuwa ostatnie wiadomości z tego kanału')
    .addIntegerOption((o) => o.setName('ile').setDescription('Ile wiadomości?').setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption((o) => o.setName('osoba').setDescription('Tylko od tej osoby')),
  async execute(i) {
    const ile = i.options.getInteger('ile');
    const osoba = i.options.getUser('osoba');
    await i.deferReply({ flags: ui.EPH });
    const panele = new Set(Object.values(state.get(i.guildId).panels).map((p) => p.messageId));
    const lista = [...(await i.channel.messages.fetch({ limit: 100 })).values()]
      .filter((m) => !panele.has(m.id) && !m.pinned && (!osoba || m.author.id === osoba.id) && Date.now() - m.createdTimestamp < DWA_TYGODNIE)
      .slice(0, ile);
    if (!lista.length) return i.editReply(ui.forReply(ui.notice('**Nie ma** tu nic do __usunięcia__.', 'info')));
    lista.forEach((m) => oznacz(m.id));
    const n = (await i.channel.bulkDelete(lista, true)).size;
    await log(i.guild, 'wiadomosci', 'Czyszczenie Kanału', [ui.row('Kanał', `<#${i.channelId}>`, ui.e('hashtag')), ui.row('Usunięte', ui.code(ui.odm(n, 'wiadomość', 'wiadomości', 'wiadomości')), ui.e('miotla')), osoba ? ui.row('Od Osoby', `<@${osoba.id}>`, ui.e('osoba')) : null, ui.row('Czyści', `<@${i.user.id}>`, ui.e('tarcza'))]);
    return i.editReply(ui.forReply(ui.notice(`**Usunięte:** ${ui.code(ui.odm(n, 'wiadomość', 'wiadomości', 'wiadomości'))}`, 'ok')));
  },
};
