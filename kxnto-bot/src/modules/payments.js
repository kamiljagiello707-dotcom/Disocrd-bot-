// 💙 kxnto™︲METODY PŁATNOŚCI: sama lista metod z prowizją („BLIK - 0% Prowizji”) – bez przycisków.
// Prowizja z tej listy dolicza się sama do „Do Zapłaty” w tickecie, gdy sprzedawca ustawi cenę.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const metoda = (id) => config.payments.find((p) => p.id === id || p.name === id);
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

async function panelPlatnosci() {
  const linie = config.payments.map((p) => `> ${ui.S(e(p.emoji))}**${p.name}** - ${ui.code(`${p.fee}% Prowizji`)}${p.min ? ` ${ui.code(`od ${ui.kwota(p.min)}`)}` : ''}`);
  return ui.panel({ title: config.texts.payments.title, blocks: [linie.join('\n')], banner: 'platnosci', footer: 'Metody Płatności' });
}
registry.register('payments', panelPlatnosci);

module.exports = { name: 'platnosci', metoda, zProwizja };
