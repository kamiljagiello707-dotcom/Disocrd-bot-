// /wyczysc ile [osoba] – kasuje ostatnie wiadomości z kanału (panele bota i przypięte zostają)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const { log } = require('../logs.js');

const { e } = ui;
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('wyczysc')
    .setDescription('Kasuje ostatnie wiadomości na tym kanale')
    .addIntegerOption((o) => o.setName('ile').setDescription('Ile? (do 100)').setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption((o) => o.setName('osoba').setDescription('Tylko tej osoby')),
  async execute(i) {
    const osoba = i.options.getUser('osoba');
    await i.deferReply({ flags: ui.EPH });
    const panele = new Set(Object.values(state.get(i.guildId).panels).map((p) => p.messageId));
    const ostatnie = [...(await i.channel.messages.fetch({ limit: 100 })).values()].filter((m) => !m.pinned && !panele.has(m.id) && (!osoba || m.author.id === osoba.id));
    const usuniete = await i.channel.bulkDelete(ostatnie.slice(0, i.options.getInteger('ile')), true); // true = pomija starsze niż 14 dni (Discord ich nie kasuje hurtem)
    if (!usuniete.size) return i.editReply(ui.forEdit(ui.notice('**Nie ma** tu nic do __skasowania__.', 'info')));
    await log(i.guild, 'wiadomosci', 'Wyczyszczony Kanał', [ui.row('Kanał', `<#${i.channelId}>`, e('hashtag')), ui.row('Wiadomości', ui.code(usuniete.size), e('kosz')), osoba ? ui.row('Osoby', `<@${osoba.id}>`, e('osoba')) : null, ui.row('Kasuje', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Skasowane:** ${ui.code(ui.odm(usuniete.size, 'wiadomość', 'wiadomości', 'wiadomości'))}`, 'ok')));
  },
};
