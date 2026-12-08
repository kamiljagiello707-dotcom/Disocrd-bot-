// 🎄 ChristasShop ˈ METODY PŁATNOŚCI – lista metod z prowizją (i minimalną kwotą) z config.shop.methods.
// Te same prowizje bot dolicza sam przy zakupie z asortymentu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.payments;

function buildPaymentsPanel() {
  const lista = config.shop.methods
    .map((m) => `- ${ui.e(m.emoji)} ${ui.sep()} **${m.name}** - ${ui.code(`${m.fee || 0}% Prowizji${m.min ? `, min. ${ui.kwota(m.min)}` : ''}`)}`)
    .join('\n');
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('wallet'), T().p1), lista, ui.cta(T().cta)],
  });
}
registry.register('payments', () => buildPaymentsPanel());

module.exports = { buildPaymentsPanel };
