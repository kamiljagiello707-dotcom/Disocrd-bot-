// 💧 FastBuy™︲METODY PŁATNOŚCI: lista metod z prowizją („BLIK - 0% Fee”) – bez przycisków.
// Prowizja z tej listy dolicza się sama do „Amount Due” w tickecie, gdy sprzedawca ustawi cenę.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

registry.register('payments', async () => {
  const tx = config.texts.payments;
  const linie = config.payments.map((p) => `> ${ui.S(e(p.emoji))}**${p.name}** - ${ui.code(p.fee ? `${p.fee}% Fee` : 'No Fee')}`);
  return ui.panel({ title: tx.title, blocks: [[ui.quote(tx.body, e('card')), '', ...linie].join('\n')], banner: 'payments', footer: 'Payment Methods' });
});

module.exports = { name: 'platnosci', metoda, zProwizja };
