// Metody płatności z prowizją + kalkulator (modal: kwota + metoda).
const config = require('../config');
const ui = require('../style/ui');
const registry = require('../panels/registry');
const platnosc = require('../services/platnosc');
const { odp, kwota: parsujKwote } = require('../util');

const T = config.teksty.platnosci;

registry.register('platnosci', {
  kanal: 'platnosci',
  build: async () =>
    ui.panel({
      title: 'Płatności',
      blocks: [
        ui.quote(T.zaczepka, 'portfel'),
        ...config.platnosci.map((m) => ui.row(m.nazwa, ui.code(m.prowizja ? `+${m.prowizja}%` : 'Bez Prowizji'), m.ikona)),
        ui.cta(T.cta),
      ],
      rows: [ui.button('pl:kalkulator', 'Kalkulator Prowizji', 'kalkulator')],
      banner: 'platnosci',
      footer: 'Płatności',
    }),
});

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'kalkulator')
    return i.showModal(
      ui.modal('pl:wynik', 'Kalkulator Prowizji', [
        { id: 'kwota', label: 'Ile kosztuje bot?', placeholder: 'np. 49.99', max: 10 },
        {
          id: 'metoda',
          label: 'Jak zapłacisz?',
          typ: 'select',
          placeholder: 'Wybierz metodę...',
          opcje: config.platnosci.map((m) => ({ label: m.nazwa, value: m.id, description: `Prowizja ${m.prowizja}%`, ikona: m.ikona })),
        },
      ]),
    );
  if (akcja === 'wynik') {
    const kw = parsujKwote(i.fields.getTextInputValue('kwota'));
    if (!kw) return odp(i, ui.notice('Zła kwota! Wpisz np. __49.99__.', 'err'));
    const id = i.fields.getStringSelectValues('metoda')[0];
    const m = platnosc.metoda(id);
    return odp(
      i,
      ui.panel({
        title: 'Kalkulator',
        small: true,
        emoji: '🧮',
        blocks: [
          ui.row('Kwota', ui.code(ui.zl(kw)), 'kasa'),
          ui.row('Metoda', ui.code(m?.nazwa || id), m?.ikona || 'karta'),
          ui.row('Prowizja', ui.code(`${ui.zl(platnosc.prowizja(kw, id))} (${m?.prowizja || 0}%)`), 'procent'),
          ui.row('Do Zapłaty', ui.code(ui.zl(platnosc.doZaplaty(kw, id))), 'wplata'),
        ],
        ephemeral: true,
      }),
    );
  }
  return null;
}

module.exports = { name: 'platnosci', prefix: 'pl', handle };
