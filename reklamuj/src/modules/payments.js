// 📢 Reklamuj™︲METODY PŁATNOŚCI: lista metod z prowizją („BLIK - 0% Prowizji”) – bez przycisków, same dane.
// Prowizja z tej listy dolicza się sama do „Do Zapłaty” w tickecie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

registry.register('payments', async () => {
  const linie = config.payments.map((p) => ui.li(`**${p.name}** - ${ui.code(`${p.fee || 0}% Prowizji`)}`, e(p.emoji)));
  return ui.panel({ title: config.texts.payments.title, blocks: [linie.join('\n')], banner: 'payments', footer: 'Metody Płatności' });
});

module.exports = { name: 'platnosci', metoda, zProwizja };
