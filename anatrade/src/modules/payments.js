// 🧨 Anatrade™︲PŁATNOŚCI: metody z configu na #metody-płatności (prowizja dolicza się sama do „Do Zapłaty”)
// i DANE PŁATNICZE zespołu (#dane-płatnicze, /dane): numer BLIK, konto, PayPal, PSC, LTC – każda osoba ma swoje.
// Bot sam wysyła je klientowi na tickecie, gdy tylko ktoś go przejmie (klient widzi tylko metodę, którą wybrał).
const { MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const paydata = require('../services/paydata.js');
const { log } = require('../logs.js');

const { e } = ui;
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id ?? '').toLowerCase());
// kwota z prowizją (w górę do grosza)
const zProwizja = (gr, m) => Math.ceil(gr * (1 + (m?.fee || 0) / 100));

// ───────────── #metody-płatności ─────────────
registry.register('payments', async (guild) => {
  const tx = config.texts.payments;
  const url = ids.channelUrl(guild.id, 'tickets');
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'portfel', ...config.payments.map((p) => ui.row(p.name, ui.code(p.fee ? `${p.fee}% Prowizji` : 'Bez Prowizji'), e(p.emoji))))],
    rows: url ? [ui.buttons(ui.linkButton(url, tx.button, e('ticket')))] : [],
    banner: 'payments',
    footer: tx.title,
  });
});

// ───────────── #dane-płatnicze ─────────────
registry.register('payData', async () => {
  const tx = config.texts.payData;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'karta')],
    rows: [ui.buttons(ui.button('pd:data', 'Dodaj Albo Zmień Dane', e('olowek')), ui.button('pd:view', 'Twoje Dane', e('lupa')))],
    banner: 'payData',
    footer: tx.title,
  });
});

// podgląd swoich danych + zmiana i usunięcie (Panel Sprzedawcy, #dane-płatnicze, /dane)
async function widokDanych(i) {
  const d = await paydata.pobierz(i.guildId, i.user.id);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Dane Płatnicze',
    blocks: [sa ? paydata.wiersze(d) : ui.quote('**Nie masz** jeszcze zapisanych __danych__.', e('info'))],
    rows: [ui.buttons(ui.button('pd:data', sa ? 'Zmień Dane' : 'Dodaj Dane', e('olowek')), sa ? ui.button('pd:del', 'Usuń Dane', e('kosz')) : null)],
    ephemeral: true,
  });
}
const prywatna = (i) => Boolean(i.message?.flags?.has?.(MessageFlags.Ephemeral));

async function handle(i) {
  if (!ids.isTeam(i.member)) return i.reply(ui.notice(config.texts.errors.noTeam, 'err'));
  const [, akcja] = i.customId.split(':');
  if (akcja === 'data') return i.showModal(paydata.okienko('pd:dataM', await paydata.pobierz(i.guildId, i.user.id)));
  if (akcja === 'view') return i.reply(await widokDanych(i));
  if (akcja === 'del') {
    await paydata.zapisz(i.guildId, i.user.id, paydata.puste());
    return i.update(ui.forEdit(await widokDanych(i)));
  }
  if (akcja !== 'dataM') return null;
  const stare = await paydata.pobierz(i.guildId, i.user.id);
  const d = await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
  // w podglądzie odświeża się ten sam widok, z innych miejsc – nowa odpowiedź z tym, co jest zapisane
  if (i.isFromMessage?.() && prywatna(i)) await i.update(ui.forEdit(await widokDanych(i)));
  else await i.reply(await widokDanych(i));
  // w logu same nazwy metod – numery i konta widzi tylko ich właściciel
  const zmienione = paydata.POLA.filter((p) => (stare?.[p.id] || '') !== (d[p.id] || '')).map((p) => p.nazwa);
  if (zmienione.length) await log(i.guild, 'finanse', 'Zmiana Danych Płatniczych', [ui.row('Osoba', `<@${i.user.id}>`, e('osoba')), ui.row('Zmienione', zmienione.map((n) => ui.code(n)).join(' '), e('karta'))], { user: i.user });
  return require('./tickets.js').dosylijDane(i); // uzupełnione dopiero na tickecie → klient dostaje je od razu
}

module.exports = { name: 'płatności', prefix: 'pd', handle, metoda, zProwizja, widokDanych };
