// /wezwij – wezwanie klienta z ticketu (ping na kanale + PV z terminem). Bez opcji = właściciel ticketu, w którym jesteś.
// Z opcją „osoba” – szuka jej otwartego ticketu (działa z każdego kanału).
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const tickets = require('../panels/tickets.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('wezwij')
    .setDescription('Wezwij klienta na jego ticket (kanał + PV)')
    .addUserOption((o) => o.setName('osoba').setDescription('Klient (puste = właściciel tego ticketu)')),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const osoba = interaction.options.getUser('osoba');
    const otwarte = Object.values(db.load('tickets').open).filter((t) => t.guildId === interaction.guildId && !t.closing);
    const t = osoba ? otwarte.find((x) => x.ownerId === osoba.id) : otwarte.find((x) => x.channelId === interaction.channelId);
    if (!t) return interaction.reply(ui.notice(osoba ? `<@${osoba.id}> **nie ma** otwartego __ticketu__.` : config.texts.errors.notTicket, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const w = await tickets.wezwij(interaction.client, interaction.guild, t, interaction.user.id);
    return interaction.editReply(ui.forEdit(ui.notice(`Wezwałem <@${t.ownerId}> na <#${t.channelId}> ${w.dm ? 'i na __PV__' : '(PV zablokowane)'} 🔔`, 'ok')));
  },
};
