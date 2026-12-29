// 🌴 BeachShop︲KALKULATOR (#metody·płatności): klient wpisuje kwotę i metodę, a bot od razu mówi, ile wyjdzie do zapłaty razem z prowizją
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const TX = config.texts.calculator;
const MAX = config.katalog.maxOrder * 100;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);

const okienko = (guildId) =>
  ui.modal('kl:form', TX.title, [
    { id: 'kwota', label: `Kwota Zakupów (${config.currency})`, placeholder: 'np. 50', max: 12 },
    { id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz Metodę Płatności!', options: ustawienia.wlaczone(guildId).map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })) },
  ]);
async function handle(i) {
  if (i.customId === 'kl:start') return ustawienia.wlaczone(i.guildId).length ? i.showModal(okienko(i.guildId)) : i.reply(ODP(config.texts.errors.closed, 'info'));
  if (i.customId !== 'kl:form') return null;
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!gr || gr > MAX) return i.reply(ODP(ui.fill(TX.bad, { max: ui.code(ui.zl(MAX)) }), 'err'));
  const m = ustawienia.wlaczone(i.guildId).find((x) => x.id === ui.wartosc(i, 'method'));
  if (!m) return i.reply(ODP('**Wybierz** metodę __płatności__.', 'err'));
  const malo = ustawienia.zaMalo(gr, m);
  if (malo) return i.reply(ODP(malo, 'info'));
  const razem = ustawienia.zProwizja(gr, m);
  const url = ids.channelUrl(i.guildId, 'products');
  return i.reply(
    ui.panel({
      title: TX.title,
      blocks: [
        [
          ui.row('Zakupy', ui.code(ui.zl(gr)), e('koszyk')),
          ui.row('Metoda Płatności', ui.code(m.name), e(m.emoji)),
          razem > gr ? ui.row('Prowizja', ui.code(ui.zl(razem - gr)), e('procent')) : null,
          ui.row('Do Zapłaty', ui.code(ui.zl(razem)), e('pieniadze')),
        ].filter(Boolean).join('\n'),
      ],
      rows: [ui.buttons(ui.button('kl:start', TX.again, e('odswiez')), url ? ui.linkButton(url, config.texts.products.title, e('koszyk')) : null)],
      ephemeral: true,
      footer: config.texts.payments.title,
    }),
  );
}

module.exports = { name: 'kalkulator', prefix: 'kl', handle };
