// /setup – role, kategorie, kanały, uprawnienia, produkty startowe i panele (tylko administrator serwera; drugi raz niczego nie dubluje)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const config = require('../config.js');
const { setup, wCiszy, pracuje } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  dostep: 'setup',
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role, kanały i panele')
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać panele? (domyślnie: tak)')),
  async execute(i) {
    if (pracuje(i.guildId)) return i.reply(ui.notice(config.texts.oldChannels.busy, 'info'));
    const w = await wCiszy(i.guild, async () => {
      await i.deferReply({ flags: ui.EPH });
      return setup(i.guild, { panele: i.options.getBoolean('panele') ?? true });
    });
    const dane = `${ui.code(ui.odm(w.role, 'rola', 'role', 'ról'))} ${ui.code(ui.odm(w.kanaly, 'kanał', 'kanały', 'kanałów'))} ${ui.code(ui.odm(w.panele, 'panel', 'panele', 'paneli'))}`;
    // bot nadaje rangi i układa ich kolejność, więc jego rola musi być nad nimi
    const moja = i.guild.members.me?.roles?.highest?.position ?? 0;
    const nizej = !w.kolejnosc || Object.values(state.get(i.guildId).roles).some((id) => (i.guild.roles.cache.get(id)?.position ?? -1) >= moja);
    await i.editReply(ui.forReply(ui.notice([`**Wszystko stoi:** ${dane}`, nizej ? 'Przesuń **rolę bota** na __samą górę__ listy ról i wpisz **/setup** jeszcze raz.' : ''].filter(Boolean).join('\n'), 'ok', 'Setup', [ui.buttons(ui.button('su:list', config.texts.oldChannels.button, ui.e('kosz')))])));
    return log(i.guild, 'serwer', 'Setup', [ui.row('Nowe', dane, ui.e('plus')), ui.row('Wpisuje', `<@${i.user.id}>`, ui.e('osoba'))], { user: i.user });
  },
};
