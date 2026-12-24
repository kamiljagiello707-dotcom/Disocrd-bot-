// /sprawdz osoba – to samo co przycisk „Sprawdź Osobę”: lista oszustów, nasz zespół, podszywanie się
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { sprawdz } = require('../modules/check.js');

module.exports = {
  data: new SlashCommandBuilder().setName('sprawdz').setDescription('Sprawdza osobę przed transakcją').addUserOption((o) => o.setName('osoba').setDescription('Kogo? (można wkleić ID)').setRequired(true)),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await sprawdz(i, { uid: i.options.getUser('osoba').id })));
  },
};
