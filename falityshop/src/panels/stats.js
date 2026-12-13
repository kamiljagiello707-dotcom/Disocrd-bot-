// 💎 FalityShop︲STATYSTYKI – legitki, sprzedany hajs, ilu klientów nam zaufało, osoby na serwerze, największe zamówienie.
// Odświeża się samo co X minut (config.stats.every) + chwilę po każdym LC i zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const registry = require('./registry.js');

const T = () => config.texts.stats;
let ostatnia = ui.now();

function buildStatsPanel(guild) {
  const s = sales.sklep();
  ostatnia = ui.now();
  const linia = (em, etykieta, wartosc) => `- ${ui.e(em)}${ui.sep()}${etykieta}: ${ui.code(wartosc)}`;
  const lista = [
    linia('legit', 'Zgromadzone legitki', s.lc),
    linia('money', 'Sprzedaliśmy za', ui.kwota(s.wartosc)),
    linia('cart', 'Zrealizowane zamówienia', s.transakcje),
    linia('heart', 'Zaufało nam', `${ui.odm(s.klienci, 'osoba', 'osoby', 'osób')}`),
    linia('users', 'Osoby na serwerze', guild?.memberCount ?? 0),
    linia('crown', 'Największe zamówienie', ui.kwota(s.najwieksza)),
  ].join('\n');
  const ikona = guild?.iconURL?.({ extension: 'png', size: 256 }) || guild?.client?.user?.displayAvatarURL?.({ extension: 'png', size: 256 }) || null;
  const every = config.stats?.every || 5;
  return ui.panel({
    title: T().title,
    blocks: [
      ikona ? { text: `${ui.quote(ui.e('chart'), T().p1)}\n\n${lista}`, thumbnail: ikona } : `${ui.quote(ui.e('chart'), T().p1)}\n\n${lista}`,
      'sep',
      [ui.quote(ui.e('time'), `Statystyki aktualizują się **co ${every} min**!`), ui.quote(ui.e('time'), `Ostatnia aktualizacja: ${ui.ts(ostatnia)}`)].join('\n'),
    ],
  });
}
registry.register('stats', (guild) => buildStatsPanel(guild));

// co X minut (index.js)
const odswiez = (client) => registry.refresh(client, 'stats');

module.exports = { buildStatsPanel, odswiez };
