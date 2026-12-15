// 🎮 TanieGierki︲METODY PŁATNOŚCI: lista metod z prowizją („BLIK — 0% Prowizji”) + kalkulator „ile zapłacę”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const metoda = (id) => config.payments.find((p) => p.id === id);
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

async function panelPlatnosci() {
  const tx = config.texts.payments;
  const linie = config.payments.map((p) => `> ${e(p.emoji)} ${ui.sep()} **${p.name}** — ${ui.code(`${p.fee}% Prowizji`)}${p.min ? ` ${ui.code(`od ${ui.kwota(p.min)}`)}` : ''}`);
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('card')), '', ...linie, '', ui.cta('**Nie wiesz**, ile wyjdzie z prowizją? **Kliknij** __poniżej__ i policz!')].join('\n')],
    rows: [ui.buttons(ui.button('pl:kalk', 'Oblicz Kwotę Z Prowizją', e('money')))],
    banner: 'platnosci',
    footer: 'Metody Płatności',
  });
}
registry.register('payments', panelPlatnosci);

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'kalk')
    return i.showModal(
      ui.modal('pl:kalkM', 'Kalkulator Prowizji', [
        { id: 'kwota', label: 'Kwota zamówienia (zł)', placeholder: 'np. 54.99', max: 10 },
        { id: 'metoda', label: 'Metoda płatności', type: 'select', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: `${p.fee}% Prowizji${p.min ? ` • od ${p.min} zł` : ''}` })) },
      ]),
    );
  if (akcja === 'kalkM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    const m = metoda(ui.wartosc(i, 'metoda'));
    if (!gr || !m) return i.reply(ui.notice('Ups, coś tu nie gra - kwotę wpisz jak __54.99__.', 'err'));
    const razem = zProwizja(gr, m);
    const linie = [
      ui.row('Kwota Zamówienia', ui.code(ui.zl(gr))),
      ui.row('Metoda', ui.code(m.name)),
      ui.row('Prowizja', ui.code(`${m.fee}% • ${ui.zl(razem - gr)}`)),
      ui.row('Do Zapłaty', ui.code(ui.zl(razem))),
    ];
    if (m.min && razem / 100 < m.min) linie.push('', ui.quote(`**Uwaga!** ${m.name} działa __od ${ui.code(ui.kwota(m.min))}__ - wybierz inną metodę albo dorzuć coś do koszyka.`, e('warn')));
    return i.reply(ui.panel({ title: 'Kalkulator Prowizji', blocks: [linie.join('\n')], ephemeral: true, footer: 'Metody Płatności' }));
  }
  return null;
}

module.exports = { name: 'platnosci', prefix: 'pl', handle, zProwizja };
