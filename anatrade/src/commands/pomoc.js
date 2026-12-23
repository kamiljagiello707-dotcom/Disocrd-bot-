// /pomoc – komendy, których może użyć ta osoba (klient widzi swoje, zespół i administracja też swoje)
const fs = require('fs');
const path = require('path');
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { DOSTEP, odmowa } = require('../services/dostep.js');

const { e } = ui;
const komendy = () =>
  fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.js') && f !== path.basename(__filename))
    .map((f) => require(path.join(__dirname, f)));
const wiersz = (k) => ui.li(`${ui.code(`/${k.data.name}`)} ${k.data.description}`);

module.exports = {
  data: new SlashCommandBuilder().setName('pomoc').setDescription('Komendy bota'),
  execute(i) {
    const moje = komendy().filter((k) => !odmowa(k, i.member));
    const grupa = (dostep) => moje.filter((k) => k.dostep === dostep).map(wiersz);
    const url = ids.channelUrl(i.guildId, 'tickets');
    const bloki = [[ui.sekcja(e('osoby'), 'Dla Każdego:'), ...grupa(undefined)].join('\n')];
    for (const [klucz, d] of Object.entries(DOSTEP)) if (grupa(klucz).length) bloki.push('sep', [ui.sekcja(e(d.ikona), `${d.nazwa}:`), ...grupa(klucz)].join('\n'));
    return i.reply(ui.panel({ title: 'Komendy', blocks: bloki, rows: url ? [ui.buttons(ui.linkButton(url, 'Stwórz Ticket', e('ticket')))] : [], ephemeral: true, footer: 'Komendy' }));
  },
};
