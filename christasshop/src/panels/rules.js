// 🎄 ChristasShop ˈ REGULAMIN – krótki panel z 2 przyciskami: pełny regulamin (prywatnie, z configu) • zgłoś problem (ticket Pomoc)
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.rules;

function buildRulesPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('arrow'), T().p1)}\n${ui.quote(ui.e('arrow'), T().p2)}`],
    rows: [ui.buttons(ui.button('rg:read', T().read, ui.e('search'))), ui.buttons(ui.button('rg:problem', T().problem, ui.e('no')))],
    banner: 'regulamin',
  });
}
registry.register('rules', () => buildRulesPanel());

function buildPelny() {
  const sekcje = config.rules.map((s, i) => `${ui.quote(ui.e('scroll'), `**§${i + 1} ${s.title}**`)}\n${s.points.map((p, j) => `${j + 1}. ${p}`).join('\n')}`);
  return ui.panel({ title: T().title, blocks: sekcje, ephemeral: true });
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'read') return interaction.reply(buildPelny());
  if (akcja === 'problem') return require('./tickets.js').openTicketModal(interaction, 'pomoc');
  return null;
}

module.exports = { buildRulesPanel, buildPelny, handle };
