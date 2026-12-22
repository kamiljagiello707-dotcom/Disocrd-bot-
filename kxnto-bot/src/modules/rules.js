// 💙 kxnto™︲REGULAMIN: panel (zaczepka + „Kliknij…”) z dwoma przyciskami – pełny regulamin prywatnie (sekcje z configu)
// i „Zgłoś problem” → formularz ticketa Pomoc.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const IKONY = ['cart', 'tools', 'shield', 'chat', 'info', 'scroll'];

async function panelRegulaminu() {
  const tx = config.texts.rules;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.lines[0], e('scroll')), ui.quote(tx.lines[1], e('question')), '', ui.cta('**Kliknij** przycisk __**poniżej**__ i sprawdź **zasady**!')].join('\n')],
    rows: ui.stack(ui.button('rg:czytaj', tx.read, e('info')), ui.button('rg:zglos', tx.report, e('no'))),
    banner: 'regulamin',
    footer: 'Regulamin',
  });
}
registry.register('rules', panelRegulaminu);

function pelny() {
  const bloki = [];
  config.rules.forEach((r, n) => {
    if (n) bloki.push('sep');
    bloki.push([ui.sekcja(e(IKONY[n] || 'info'), `${n + 1}. ${r.title}:`), ...r.lines.map((l) => ui.li(l))].join('\n'));
  });
  bloki.push('sep', ui.cta(`**Zamawiając** u nas, akceptujesz __regulamin__ ${ui.marka()}!`));
  return ui.panel({ title: 'Regulamin', blocks: bloki, ephemeral: true, footer: 'Regulamin' });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'czytaj') return i.reply(pelny());
  if (akcja === 'zglos') return require('./tickets.js').pokazFormularz(i, 'pomoc');
  return null;
}

module.exports = { name: 'regulamin', prefix: 'rg', handle, pelny };
