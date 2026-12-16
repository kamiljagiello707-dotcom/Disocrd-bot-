// Panel Klienta: statystyki, historia, otwarte tickety, topka – wszystko „po kliknięciu”, prywatnie.
const config = require('../config');
const ui = require('../style/ui');
const registry = require('../panels/registry');
const klienci = require('../services/klienci');
const { odp } = require('../util');
const { Order, Ticket, LegitCheck } = require('../db/models');

const T = config.teksty.klient;
const nr = (n) => `#${String(n).padStart(4, '0')}`;
const MEDALE = ['🥇', '🥈', '🥉'];

registry.register('klient', {
  kanal: 'klient',
  build: async () =>
    ui.panel({
      title: 'Panel Klienta',
      blocks: [ui.quote(T.zaczepka, 'portfel'), ui.cta(T.cta)],
      rows: [
        ui.select('kl:widok', 'Wybierz, co chcesz zobaczyć...', [
          { label: 'Moje Statystyki', value: 'staty', description: 'Ile wydałeś i zamówień', ikona: 'wykres' },
          { label: 'Historia Zamówień', value: 'historia', description: 'Ostatnie 10 zakupów', ikona: 'historia' },
          { label: 'Moje Tickety', value: 'tickety', description: 'Otwarte tickety i etap', ikona: 'ticket' },
          { label: 'Topka Klientów', value: 'topka', description: 'Kto wydał najwięcej', ikona: 'topka' },
        ]),
      ],
      banner: 'panel-klienta',
      footer: 'Panel Klienta',
    }),
});

async function staty(i) {
  const { suma, ile } = await klienci.wydatki(i.guildId, i.user.id);
  const { obecna, nastepna } = klienci.ranga(suma);
  const lc = await LegitCheck.countDocuments({ guildId: i.guildId, userId: i.user.id, auto: false });
  const linie = [
    ui.row('Wydałeś U Nas', ui.code(ui.zl(suma)), 'kasa'),
    ui.row('Zamówienia', ui.code(ile), 'paczka'),
    ui.row('Ranga', ui.code(obecna ? `${obecna.emoji} ${obecna.nazwa}` : 'Brak'), 'korona'),
    ...(nastepna
      ? [ui.row(`Do Rangi ${nastepna.nazwa}`, `${ui.code(ui.pasek(suma - (obecna?.od || 0), nastepna.od - (obecna?.od || 0)))} ${ui.code(ui.zl(nastepna.od - suma))}`, 'staty')]
      : []),
    ui.row('Legit Checki', ui.code(lc), 'rep'),
  ].join('\n');
  return ui.panel({ title: 'Moje Statystyki', small: true, emoji: '📊', blocks: [{ text: linie, thumbnail: i.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}

async function historia(i) {
  const lista = await Order.find({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Jeszcze nic** nie kupiłeś - __czas to zmienić__!', 'info');
  return ui.panel({
    title: 'Historia Zamówień',
    small: true,
    emoji: '🕘',
    blocks: lista.map((o) => ui.li(`${o.ticketNum ? `${ui.code(nr(o.ticketNum))} . ` : ''}${ui.code(o.produkt)} . ${ui.code(ui.zl(o.kwota))} ${ui.ts(o.createdAt, 'R')}`)),
    ephemeral: true,
  });
}

async function tickety(i) {
  const { ETAPY } = require('./tickety');
  const lista = await Ticket.find({ guildId: i.guildId, ownerId: i.user.id, status: 'otwarty' }).lean();
  if (!lista.length) return ui.notice('Nie masz **otwartych** ticketów.', 'info');
  return ui.panel({
    title: 'Moje Tickety',
    small: true,
    emoji: '🎫',
    blocks: lista.map((t) => ui.li(`<#${t.channelId}> ${ui.code(nr(t.num))} . ${ui.code(ETAPY[t.etap])}`)),
    ephemeral: true,
  });
}

async function topka(i) {
  const top = await Order.aggregate([
    { $match: { guildId: i.guildId } },
    { $group: { _id: '$userId', suma: { $sum: '$kwota' } } },
    { $sort: { suma: -1 } },
  ]);
  if (!top.length) return ui.notice('Topka jest **jeszcze pusta** - __bądź pierwszy__!', 'info');
  const miejsce = top.findIndex((x) => x._id === i.user.id);
  return ui.panel({
    title: 'Topka Klientów',
    small: true,
    emoji: '🏆',
    blocks: [
      ...top.slice(0, 10).map((x, n) => ui.li(`${ui.code(MEDALE[n] || `${n + 1}.`)} <@${x._id}> ${ui.code(ui.zl(x.suma))}`)),
      'sep',
      ui.row('Twoje Miejsce', ui.code(miejsce >= 0 ? `#${miejsce + 1}` : 'Brak'), 'medal'),
    ],
    ephemeral: true,
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja !== 'widok') return null;
  registry.refreshSoon(i.guild, 'klient', 1500);
  const widoki = { staty, historia, tickety, topka };
  const f = widoki[i.values[0]];
  return f ? odp(i, await f(i)) : null;
}

module.exports = { name: 'klient', prefix: 'kl', handle };
