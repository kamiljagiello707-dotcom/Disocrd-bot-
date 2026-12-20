// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYPY = [
  ['Weryfikacja', 'verify'], ['Regulamin', 'rules'], ['Wybierz Pinga', 'pings'], ['Nasze Gierki', 'products'], ['Metody Płatności', 'payments'],
  ['Stwórz Ticket', 'tickets'], ['Legit Check', 'lcInfo'], ['Dzienne LC', 'daily'], ['Czy Jesteśmy Legit', 'legit'], ['Wystaw Opinię', 'reviews'],
  ['Zaproszenia', 'invites'], ['Rekrutacja', 'recruitment'], ['Middleman', 'middleman'], ['Black Lista', 'blacklist'], ['Zgłoś Oszusta', 'scam'],
  ['Partnerstwa', 'partnersInfo'], ['Stawka', 'rate'], ['Panel Realizatora', 'realizator'], ['Panel Sprzedawcy', 'seller'],
  ['Rozliczenia Sprzedawców', 'settlements'], ['Panel Admina', 'admin'], ['Panel Ownera', 'owner'],
].map(([name, value]) => ({ name, value }));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel Tanie Gierki na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const typ = interaction.options.getString('typ');
    if (!registry.builders[typ]) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await registry.sendPanel(interaction.channel, typ);
    if (typ === 'legit') await require('../modules/legit.js').reakcje(interaction.guild);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale.`, 'ok', 'Panel')));
  },
};
