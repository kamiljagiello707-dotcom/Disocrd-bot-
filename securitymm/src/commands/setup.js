// /setup – role, kategorie, kanały, uprawnienia i panele (tylko administrator serwera; drugi raz niczego nie dubluje)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const { setup } = require('../setup.js');
const daily = require('../modules/daily.js');
const { log } = require('../logs.js');

module.exports = {
  dostep: 'setup',
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role, kanały i panele')
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać panele? (domyślnie: tak)')),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    const w = await setup(i.guild, { panele: i.options.getBoolean('panele') ?? true });
    daily.zaplanuj(i.guild); // dzisiejsza karta statystyk pojawia się od razu
    const dane = `${ui.code(ui.odm(w.role, 'rola', 'role', 'ról'))} ${ui.code(ui.odm(w.kanaly, 'kanał', 'kanały', 'kanałów'))} ${ui.code(ui.odm(w.panele, 'panel', 'panele', 'paneli'))}`;
    // bot nadaje rangi i układa ich kolejność, więc jego rola musi być nad nimi
    const moja = i.guild.members.me?.roles?.highest?.position ?? 0;
    const nizej = !w.kolejnosc || Object.values(state.get(i.guildId).roles).some((id) => (i.guild.roles.cache.get(id)?.position ?? -1) >= moja);
    await i.editReply(ui.forEdit(ui.notice(['**Serwer** jest __gotowy__!', dane, nizej ? 'Przesuń **rolę bota** na __samą górę__ listy ról i odpal **/setup** jeszcze raz.' : ''].join('\n'), 'ok', 'Setup')));
    return log(i.guild, 'ogolne', 'Setup', [ui.row('Nowe', dane, ui.e('plus')), ui.row('Wpisuje', `<@${i.user.id}>`, ui.e('osoba'))], { user: i.user });
  },
};
