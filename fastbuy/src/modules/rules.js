// 💧 FastBuy™︲REGULAMIN: panel z dwoma przyciskami – pełny regulamin prywatnie (sekcje z configu) i „Report A Problem” → ticket Support.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;

registry.register('rules', async () => {
  const tx = config.texts.rules;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'scroll')], rows: [ui.buttons(ui.button('rg:read', tx.read, e('scroll')), ui.button('rg:report', tx.report, e('support')))], banner: 'rules', footer: 'Server Rules' });
});

const pelny = () =>
  ui.panel({
    title: config.texts.rules.title,
    blocks: config.rules.flatMap((r, n) => [...(n ? ['sep'] : []), [ui.sekcja(e(r.icon), `${r.title}:`), ...r.lines.map((l) => ui.li(l))].join('\n')]),
    ephemeral: true,
  });

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'read') return i.reply(pelny());
  if (akcja === 'report') return require('./tickets.js').pokazFormularz(i, 'support');
  return null;
}

module.exports = { name: 'regulamin', prefix: 'rg', handle };
