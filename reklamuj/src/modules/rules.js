// 📢 Reklamuj™︲REGULAMIN: panel z dwoma przyciskami – pełny regulamin prywatnie (sekcje z configu) i „zgłosić problem” → ticket Pomoc.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;

registry.register('rules', async () => {
  const tx = config.texts.rules;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'regulamin')], rows: ui.stack(ui.button('rg:read', tx.read, e('regulamin')), ui.button('rg:report', tx.report, e('uwaga'))), banner: 'rules', footer: 'Regulamin' });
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
  if (akcja === 'report') return require('./tickets.js').pokazFormularz(i, 'pomoc');
  return null;
}

module.exports = { name: 'regulamin', prefix: 'rg', handle };
