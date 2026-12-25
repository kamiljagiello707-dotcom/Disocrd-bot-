// 🔮 WizardShop︲PŁATNOŚCI: włączone metody na #metody-płatności (Panel Ownera → Metody Płatności; prowizja dolicza się sama do „Do Zapłaty”)
// i DANE PŁATNICZE ekipy (Panel Sprzedawcy, Panel Realizatora, /dane): BLIK, PayPal, PSC, LTC i reszta – każda osoba ma swoje.
// Dane sprzedawcy bot sam wysyła klientowi na tickecie, gdy tylko ktoś go przejmie (klient widzi tylko metodę, którą wybrał).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const paydata = require('../services/paydata.js');
const ustawienia = require('../services/ustawienia.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.payments;

// ───────────── #metody-płatności ─────────────
// zaczepka, wiersze „ikona︲Blik - 0% Prowizji” i gdzie szukać danych do płatności
const prowizja = (p) => ui.fill(TX.fee, { pct: String(p.fee).replace('.', ',') }) + (p.minGr ? ui.fill(TX.min, { min: ui.zl(p.minGr) }) : '');
registry.register('payments', async (guild) =>
  ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'karta', ...ustawienia.wlaczone(guild.id).map((p) => ui.linia(e(p.emoji), `**${p.name}** - ${ui.gruby(prowizja(p))}`)))], banner: 'payments', footer: ui.MARKA }),
);

// ───────────── DANE PŁATNICZE ─────────────
// wplaty = na te dane płaci klient • wyplaty = na te dane administracja wypłaca pieniądze za partnerstwa
const ZESTAWY = {
  wplaty: { stopka: 'Panel Sprzedawcy', moze: ids.isTeam, odmowa: 'noTeam' },
  wyplaty: { stopka: 'Panel Realizatora', moze: ids.isRealizator, odmowa: 'noRealizator' },
};
async function widokDanych(i, kind = 'wplaty') {
  const d = await paydata[kind].pobierz(i.guildId, i.user.id);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Twoje Dane',
    blocks: [sa ? paydata.wiersze(d) : ui.quote('**Nie masz** jeszcze zapisanych __danych__.', e('info'))],
    rows: [ui.buttons(ui.button(`pd:data:${kind}`, sa ? 'Zmień Dane' : 'Dodaj Dane', e('olowek')), sa ? ui.button(`pd:del:${kind}`, 'Usuń Dane', e('kosz')) : null)],
    ephemeral: true,
    footer: ZESTAWY[kind].stopka,
  });
}

async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  const kind = arg === 'wyplaty' ? 'wyplaty' : 'wplaty';
  const Z = ZESTAWY[kind];
  if (!Z.moze(i.member)) return i.reply(ui.notice(config.texts.errors[Z.odmowa], 'err'));
  if (akcja === 'data') return i.showModal(paydata.okienko(`pd:dataM:${kind}`, await paydata[kind].pobierz(i.guildId, i.user.id)));
  if (akcja === 'del') {
    await paydata[kind].usun(i.guildId, i.user.id);
    return i.update(ui.forEdit(await widokDanych(i, kind)));
  }
  if (akcja !== 'dataM') return null;
  const stare = await paydata[kind].pobierz(i.guildId, i.user.id);
  const d = await paydata[kind].zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
  // w podglądzie („Twoje Dane”) odświeża się ten sam widok, z innych miejsc – nowa odpowiedź z tym, co jest zapisane
  if (i.isFromMessage?.() && i.message?.flags?.has?.(64)) await i.update(ui.forEdit(await widokDanych(i, kind)));
  else await i.reply(await widokDanych(i, kind));
  // w logu same nazwy metod – numery i konta widzi tylko ich właściciel
  const zmienione = paydata.POLA.filter((p) => (stare?.[p.id] || '') !== (d[p.id] || '')).map((p) => p.nazwa);
  if (zmienione.length) await log(i.guild, 'finanse', 'Zmiana Danych Płatniczych', [ui.row('Osoba', `<@${i.user.id}>`, e('osoba')), ui.row('Do Czego', ui.code(kind === 'wplaty' ? 'Wpłaty Klientów' : 'Wypłata Za Partnerstwa'), e('info')), ui.row('Zmienione', zmienione.map((n) => ui.code(n)).join(' '), e('karta'))], { user: i.user });
  return kind === 'wplaty' ? require('./tickets.js').dosylijDane(i) : null; // uzupełnione dopiero na tickecie → klient dostaje je od razu
}

module.exports = { name: 'płatności', prefix: 'pd', handle, widokDanych };
