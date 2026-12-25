// ⚔️ AnarchiaShop︲REGULAMIN: panel z dwoma przyciskami – cały regulamin (prywatnie) i zgłoszenie problemu (od razu formularz ticketa).
// Punkty są w config.js (rules), a liczby w nich bot bierze z ustawień. Tu jest też „Sprawdź nasz regulamin” z #witamy i #zaproszenia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { pokazFormularz } = require('./tickets.js');

const { e } = ui;
const TX = config.texts.rules;
const WSTAWKI = {
  maxOpen: ui.odm(config.tickets.maxOpen, 'otwarty ticket', 'otwarte tickety', 'otwartych ticketów'),
  breakDays: ui.odm(config.legit.breakDays, 'dzień', 'dni', 'dni'),
};
// punkt o karze wyłączonej w configu (0) znika z regulaminu
const punkty = (d) => d.lines.filter((l) => config.legit.breakDays || !l.includes('{breakDays}')).map((l) => `> - ${ui.fill(l, WSTAWKI)}`);

registry.register('rules', async () =>
  ui.panel({ title: TX.title, blocks: [ui.quote(TX.body)], rows: ui.stack(ui.button('rg:show', TX.button, e('info')), ui.button('rg:report', TX.report, e('nie'))), banner: 'rules', footer: TX.title }),
);

async function handle(i) {
  if (i.customId === 'rg:report') return pokazFormularz(i, 'pomoc');
  if (i.customId !== 'rg:show') return null;
  return i.reply(ui.panel({ title: TX.title, blocks: [config.rules.map((d) => [ui.sekcja(e(d.icon), `${d.title}:`), ...punkty(d)].join('\n')).join('\n')], ephemeral: true }));
}

// linia + „Sprawdź nasz regulamin” z przyciskiem po prawej + szary dopisek; bez kanału regulaminu sekcji nie ma
function sekcja(guildId) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: ui.sekcja(e('info'), TX.check), button: ui.linkButton(url, TX.open, e('info')) }, `-# ${TX.note}`] : [];
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, sekcja };
