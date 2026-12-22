// /setup – role, kategorie, kanały, uprawnienia i panele (tylko administrator serwera; drugi raz niczego nie dubluje)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const { setup } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription(`Create the ${config.name} roles, channels and panels`)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('panels').setDescription('Send or refresh the panels? (default: yes)')),
  async execute(i) {
    if (!i.member?.permissions?.has(PermissionFlagsBits.Administrator)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = await setup(i.guild, { panele: i.options.getBoolean('panels') ?? true });
    const dane = `${ui.code(ui.odm(w.role, 'role'))} ${ui.code(ui.odm(w.kanaly, 'channel'))} ${ui.code(ui.odm(w.panele, 'panel'))}`;
    // rola bota musi być nad rolami zespołu i sprzedawców, inaczej nie ustawi nicku „Colaq [LIMIT 20]”
    const moja = i.guild.members.me?.roles?.highest?.position ?? 0;
    const nizej = i.guild.roles.cache.some((r) => r.position > moja);
    await i.editReply(ui.forEdit(ui.notice([`**Setup complete:** ${dane}`, nizej ? 'Please move the **bot role** to the __top__ of the role list.' : ''].join('\n'), 'ok', 'Setup')));
    return log(i.guild, 'ogolne', 'Setup', [ui.row('Created', dane), ui.row('By', `<@${i.user.id}>`)], { user: i.user });
  },
};
