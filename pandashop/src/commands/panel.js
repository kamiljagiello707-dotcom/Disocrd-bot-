// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

// cenniki trybów nie są tu – wysyła je i układa moduł cennika (Panel Admina → Tryby / Cenniki)
const TYPY = [
  ['Weryfikacja', 'verify'], ['Regulamin', 'rules'], ['Kalkulator', 'calc'], ['Metody Płatności', 'payments'], ['Stwórz Ticket', 'tickets'],
  ['Sprzedaj Itemy', 'sell'], ['Panel Klienta', 'client'], ['Nasza Kadra', 'kadra'], ['Legit Check', 'lcInfo'], ['Dzienne LC', 'daily'],
  ['Czy Legit', 'legit'], ['Opinie', 'reviews'], ['Dzienne Statystyki', 'dailyStats'], ['Drop', 'drop'], ['Drop Info', 'dropInfo'],
  ['Nagrody Za Zapro', 'inviteRewards'], ['Sprawdź Zapro', 'invites'], ['Black Lista', 'blacklist'], ['Oszuści', 'scam'], ['Regulamin Sprzedawcy', 'sellerRules'],
  ['Rozliczenia', 'settlements'], ['Procenty', 'percents'], ['Panel Sprzedawcy', 'seller'], ['Panel Admina', 'admin'], ['Panel Ownera', 'owner'],
].map(([name, value]) => ({ name, value }));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel PandaShop na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const typ = interaction.options.getString('typ');
    if (!registry.builder(typ)) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await registry.sendPanel(interaction.channel, typ);
    if (typ === 'legit') await require('../modules/legit.js').reakcje(interaction.guild);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale.`, 'ok', 'Panel')));
  },
};
