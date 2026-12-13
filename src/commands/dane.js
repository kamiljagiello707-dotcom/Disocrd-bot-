const { SlashCommandBuilder } = require('discord.js');
const customerData = require('../systems/customerData');
const { notice } = require('../utils/embeds');
const { requireStaff } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dane')
    .setDescription('📝 Dane do wypłaty (szyfrowane, widoczne tylko dla obsługi)')
    .addSubcommand((s) => s.setName('moje').setDescription('Podgląd Twoich danych (zamaskowany)'))
    .addSubcommand((s) => s.setName('edytuj').setDescription('Dodaj lub zmień swoje dane'))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuń swoje dane'))
    .addSubcommand((s) =>
      s
        .setName('podglad')
        .setDescription('Dane klienta (obsługa – podgląd jest logowany)')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Klient').setRequired(true)),
    ),
  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const sub = interaction.options.getSubcommand();
    const me = interaction.user.id;
    switch (sub) {
      case 'moje':
        return interaction.reply(customerData.view(cfg, await customerData.read(guild.id, me)));
      case 'edytuj':
        return interaction.showModal(await customerData.editModal(cfg, guild.id, me));
      case 'usun':
        if (!(await customerData.remove(guild.id, me))) throw new UserError('Nie masz zapisanych danych.');
        await audit(guild, me, 'Klient usunął swoje dane');
        return interaction.reply(notice('Twoje dane zostały usunięte.', 'success'));
      case 'podglad': {
        requireStaff(interaction, cfg, 'exchange');
        const user = interaction.options.getUser('uzytkownik', true);
        const data = await customerData.read(guild.id, user.id);
        await audit(guild, me, 'Podgląd danych klienta', data ? 'dane wyświetlone' : 'brak danych', { target: `<@${user.id}>` });
        return interaction.reply(customerData.view(cfg, data, { full: true, userId: user.id }));
      }
    }
  },
};
