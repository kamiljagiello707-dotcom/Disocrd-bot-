// 🍂 LeafCode︲PŁATNOŚCI: włączone metody na #metody·płatności (Panel ownera → Metody płatności; prowizja dolicza się sama do „Do zapłaty”)
// i DANE DO PŁATNOŚCI zespołu (Panel developera, /dane): BLIK, PayPal, PSC, LTC i reszta – każda osoba ma swoje.
// Dane developera bot sam wysyła klientowi w tickecie, gdy tylko ktoś go przejmie (klient widzi tylko metodę, którą wybrał).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const paydata = require('../services/paydata.js');
const ustawienia = require('../services/ustawienia.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.payments;

// ───────────── #metody·płatności ─────────────
// zaczepka, lista „ikona︲**PSC** - `15%`” (przy minimum jeszcze „(od 30.00 PLN)”) i szare zdanie z drogą na ticket
const prowizja = (p) => `${ui.code(`${String(p.fee).replace('.', ',')}%`)}${p.minGr ? ` ${ui.fill(TX.min, { min: ui.code(ui.zl(p.minGr)) })}` : ''}`;
registry.register('payments', async (guild) =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka({ body: TX.body, cta: ui.fill(TX.cta, { channel: ids.channelMention(guild.id, 'products', '#cennik') }) }, 'portfel', [ui.linia(e('procent'), `**${TX.fees}:**`), ...ustawienia.wlaczone(guild.id).map((p) => ui.linia(e(p.emoji), `**${p.name}** - ${prowizja(p)}`))].join('\n'))],
    rows: [ui.buttons(ui.button('kl:start', TX.calc, e('pieniadze')))],
    banner: 'payments',
    footer: TX.title,
  }),
);

// ───────────── DANE DO PŁATNOŚCI ─────────────
const STOPKA = config.texts.seller.title;
async function widokDanych(i) {
  const d = await paydata.pobierz(i.guildId, i.user.id);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Dane do płatności',
    blocks: [sa ? paydata.wiersze(d) : ui.zaczepka({ body: '**Nie masz** jeszcze żadnych __danych__ do płatności.', cta: '**Kliknij** przycisk **__poniżej__** i dodaj swoje __dane__!' }, 'info')],
    rows: [ui.buttons(ui.button('pd:data', sa ? 'Edytuj dane' : 'Dodaj dane', e('olowek')), sa ? ui.button('pd:del', 'Usuń dane', e('kosz')) : null)],
    ephemeral: true,
    footer: STOPKA,
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isTeam(i.member)) return i.reply(ui.notice(config.texts.errors.noTeam, 'err'));
  const stare = await paydata.pobierz(i.guildId, i.user.id);
  if (akcja === 'data') return i.showModal(paydata.okienko('pd:dataM', stare));
  if (akcja === 'del') {
    await paydata.usun(i.guildId, i.user.id);
    return i.update(ui.forEdit(await widokDanych(i)));
  }
  if (akcja !== 'dataM') return null;
  const d = await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
  // w podglądzie („Dane do płatności”) odświeża się ten sam widok, z innych miejsc – nowa odpowiedź z tym, co jest zapisane
  if (i.isFromMessage?.() && i.message?.flags?.has?.(64)) await i.update(ui.forEdit(await widokDanych(i)));
  else await i.reply(await widokDanych(i));
  // w logu same nazwy – numery i konta widzi tylko ich właściciel
  const zmienione = paydata.POLA.filter((p) => (stare?.[p.id] || '') !== (d[p.id] || '')).map((p) => p.nazwa);
  if (zmienione.length) await log(i.guild, 'finanse', 'Zmiana danych płatniczych', [ui.row('Osoba', `<@${i.user.id}>`, e('osoba')), ui.row('Zmienione', zmienione.map((n) => ui.code(n)).join(' '), e('karta'))], { user: i.user });
  return require('./tickets.js').dosylijDane(i); // uzupełnione dopiero w tickecie → klient dostaje je od razu
}

module.exports = { name: 'płatności', prefix: 'pd', handle, widokDanych };
