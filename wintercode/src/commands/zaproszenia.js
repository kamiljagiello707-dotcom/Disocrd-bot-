// /zaproszenia [osoba] – ile ktoś zaprosił (prawdziwe, wyszli, fałszywe, miejsce w topce). Bez osoby = Ty.
const { SlashCommandBuilder } = require('../lib.js');
const invites = require('../panels/invites.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zaproszenia')
    .setDescription('Sprawdź, ile ktoś zaprosił osób')
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić (puste = Ty)')),
  async execute(interaction) {
    const user = interaction.options.getUser('osoba') || interaction.user;
    return interaction.reply(invites.buildMe(user));
  },
};
