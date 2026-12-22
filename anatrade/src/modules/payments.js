// 🧨 Anatrade™︲PŁATNOŚCI: metody z configu (prowizja dolicza się sama do „Do Zapłaty”) i dane do płatności osób z obsługi (przycisk „Dane Do Płatności”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const paydata = require('../services/paydata.js');

const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

async function handle(i) {
  if (!ids.isTeam(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
  const [, akcja] = i.customId.split(':');
  if (akcja === 'data') return i.showModal(paydata.okienko('pd:dataM', await paydata.pobierz(i.guildId, i.user.id)));
  if (akcja !== 'dataM') return null;
  const d = await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
  const wiersze = paydata.wiersze(d);
  await i.reply(wiersze ? ui.panel({ title: 'Dane Do Płatności', blocks: [wiersze], ephemeral: true, color: ui.KOLORY.ok, footer: 'Dane Do Płatności' }) : ui.notice('**Dane** są teraz __puste__.', 'info', 'Dane Do Płatności'));
  return require('./tickets.js').dosylijDane(i); // uzupełnione dopiero na tickecie → klient dostaje je od razu
}

module.exports = { name: 'platnosci', prefix: 'pd', handle, metoda, zProwizja };
