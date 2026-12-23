// /zadanie dodaj | lista – zadania dla zespołu na #zadania (bez osoby = dla wszystkich)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const zadania = require('../modules/zadania.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('zadanie')
    .setDescription('Zadania dla zespołu')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Nowe zadanie')
        .addStringOption((o) => o.setName('tytul').setDescription('np. Sprawdź ceny konkurencji').setRequired(true).setMaxLength(100))
        .addStringOption((o) => o.setName('opis').setDescription('Szczegóły').setMaxLength(1000))
        .addUserOption((o) => o.setName('osoba').setDescription('Dla kogo? (puste = cały zespół)'))
        .addStringOption((o) => o.setName('czas').setDescription('Termin, np. 24h albo 3d').setMaxLength(12)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Otwarte zadania')),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    if (i.options.getSubcommand() === 'lista') return i.editReply(ui.forEdit(await zadania.widok(i.guild)));
    const osoba = i.options.getUser('osoba');
    const w = await zadania.dodaj(i.guild, { title: i.options.getString('tytul'), text: i.options.getString('opis') || '', userIds: osoba ? [osoba.id] : [], czas: i.options.getString('czas') || '' }, i.user.id);
    return i.editReply(ui.forEdit(zadania.poDodaniu(w)));
  },
};
