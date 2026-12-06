// ❄️ WinterCode︲REGULAMIN – widoczny od razu (przed weryfikacją). Każda zasada w osobnej linii, z własną emotką.
// Zasady zmieniasz w config.rules – panel przemaluje się sam po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.rules;
// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);

function buildRegulamin() {
  const zasady = (config.rules || []).slice(0, 15);
  return ui.panel({
    title: T().title,
    blocks: [[linia('rules', T().p1), '', ...zasady.map((r) => linia(r.emoji, r.text)), '', szara('arrow', T().cta)].join('\n')],
    banner: 'regulamin',
    footer: T().title,
  });
}
registry.register('rules', () => buildRegulamin());

module.exports = { buildRegulamin };
