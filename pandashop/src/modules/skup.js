// 🐼 PandaShop︲SPRZEDAJ ITEMY (#sprzedaj-itemy): jeden przycisk → formularz skupu (tryb, itemy, ile chcesz, nick, wypłata)
// → ticket „Sprzedaż Itemów”, w którym sprzedawca daje wycenę („Otrzymasz: X PLN”) i klika „Wypłacono”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const T = () => config.texts.sell;

function panelSkupu() {
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(T().body, e('pickaxe')), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.buttons(ui.button('sk:sprzedaj', T().button, e('money')))],
    banner: 'skup',
    footer: 'Sprzedaj Itemy',
  });
}
registry.register('sell', panelSkupu);

async function handle(i) {
  if (i.customId !== 'sk:sprzedaj') return null;
  return require('./tickets.js').pokazFormularz(i, 'skup');
}

module.exports = { name: 'sprzedaj itemy', prefix: 'sk', handle };
