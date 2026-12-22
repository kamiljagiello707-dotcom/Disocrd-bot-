// /setup – role, kategorie, kanały, uprawnienia, cennik i panele (tylko administrator serwera; drugi raz niczego nie dubluje)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const { setup } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role, kanały i panele')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać panele? (domyślnie: tak)')),
  async execute(i) {
    if (!i.member?.permissions?.has(PermissionFlagsBits.Administrator)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = await setup(i.guild, { panele: i.options.getBoolean('panele') ?? true });
    const dane = `${ui.code(ui.odm(w.role, 'rola', 'role', 'ról'))} ${ui.code(ui.odm(w.kanaly, 'kanał', 'kanały', 'kanałów'))} ${ui.code(ui.odm(w.panele, 'panel', 'panele', 'paneli'))}`;
    // rola bota musi być nad rolami zespołu i sprzedawców, inaczej nie ustawi nicku „Colaq [LIMIT 20]”
    const moja = i.guild.members.me?.roles?.highest?.position ?? 0;
    const nizej = i.guild.roles.cache.some((r) => r.position > moja);
    await i.editReply(ui.forEdit(ui.notice([`**Wszystko stoi:** ${dane}`, nizej ? 'Przesuń jeszcze **rolę bota** na __samą górę__ listy ról.' : ''].join('\n'), 'ok', 'Setup')));
    return log(i.guild, 'ogolne', 'Setup', [ui.row('Nowe', dane, ui.e('plus')), ui.row('Wpisuje', `<@${i.user.id}>`, ui.e('osoba'))], { user: i.user });
  },
};
