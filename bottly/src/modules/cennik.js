// Cennik gotowych botów: menu → karta bota → „Kup Teraz” otwiera ticket z wybranym botem.
const config = require('../config');
const ui = require('../style/ui');
const registry = require('../panels/registry');
const { odp } = require('../util');

const T = config.teksty.cennik;
const produkt = (id) => config.produkty.find((p) => p.id === id) || null;
// '12h' → 12, '2 dni' → 48, '3-7 dni' → 72
const godziny = (s) => {
  const n = parseInt(String(s), 10) || 0;
  return /dn|dzie/i.test(s) ? n * 24 : n;
};

registry.register('cennik', {
  kanal: 'cennik',
  build: async () => {
    const ceny = config.produkty.map((p) => p.cena);
    const realizacja = config.produkty.map((p) => p.realizacja).sort((a, b) => godziny(a) - godziny(b))[0];
    return ui.panel({
      title: 'Gotowe Boty',
      blocks: [
        ui.quote(T.zaczepka, 'bot'),
        ui.row('Botów W Ofercie', ui.code(config.produkty.length), 'paczka'),
        ui.row('Ceny Już Od', ui.code(ui.zl(Math.min(...ceny))), 'kasa'),
        ui.row('Realizacja', ui.code(`od ${realizacja}`), 'rakieta'),
        ui.cta(T.cta),
      ],
      rows: [ui.select('cn:bot', T.placeholder, config.produkty.map((p) => ({ label: p.nazwa, value: p.id, description: p.opis, ikona: p.ikona })))],
      banner: 'cennik',
      footer: 'Gotowe Boty',
    });
  },
});

function kartaBota(p) {
  return ui.panel({
    title: p.nazwa,
    small: true,
    emoji: p.emoji,
    blocks: [
      ui.row('Cena', ui.code(`${p.od ? 'od ' : ''}${ui.zl(p.cena)}`), 'kasa'),
      ui.row('Realizacja', ui.code(p.realizacja), 'rakieta'),
      ui.row('Funkcje', ui.lista(p.funkcje), 'kod'),
      ui.row('W Zestawie', ui.lista(config.wZestawie), 'prezent'),
    ],
    rows: [p.custom ? ui.button('tk:typ:zamowienie', 'Zamów Teraz', 'kod', 'Primary') : ui.button(`tk:kup:${p.id}`, 'Kup Teraz', 'koszyk', 'Primary')],
    ephemeral: true,
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja !== 'bot') return null;
  registry.refreshSoon(i.guild, 'cennik', 1500); // reset wyboru w menu
  const p = produkt(i.values[0]);
  if (!p) return odp(i, ui.notice(config.teksty.odp.blad, 'err'));
  return odp(i, kartaBota(p));
}

module.exports = { name: 'cennik', prefix: 'cn', handle, kartaBota };
