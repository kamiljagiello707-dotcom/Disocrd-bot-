// 📢 Reklamuj™︲PANEL SPRZEDAWCY: Dane Do Płatności (bot sam wysyła je na tickecie po przejęciu), Twoje Statystyki i Twoje Zamówienia.
const { MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const uslugi = require('../services/sellers.js');
const paydata = require('../services/paydata.js');
const { ZAKUPY, dosylijDane } = require('./tickets.js');
const { Sale, Ticket, LegitCheck } = require('../db/models');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('seller', async () => {
  const tx = config.texts.seller;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'konto')],
    rows: [
      ui.select('sp:opt', tx.placeholder, [
        { label: 'Dane Do Płatności', value: 'data', emoji: e('karta') },
        { label: 'Twoje Statystyki', value: 'stats', emoji: e('statystyki') },
        { label: 'Twoje Zamówienia', value: 'open', emoji: e('koszyk') },
      ]),
    ],
    banner: 'seller',
    footer: 'Panel Sprzedawcy',
  });
});

// dane do płatności: podgląd + zmiana
async function widokDanych(i) {
  const d = await paydata.pobierz(i.guildId, i.user.id);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Dane Do Płatności',
    blocks: [sa ? paydata.wiersze(d) : ui.quote('**Nie masz** jeszcze zapisanych __danych__.', e('info'))],
    rows: [ui.buttons(ui.button('sp:data', sa ? 'Zmień Dane' : 'Dodaj Dane', e('olowek')))],
    ephemeral: true,
  });
}

// zarobek, sprzedaże, legit checki i saldo (też na karcie sprzedawcy w Panelu Admina)
async function wierszeStatow(guildId, userId) {
  const [{ shopGr }, s, lc, [w]] = await Promise.all([
    uslugi.saldo(guildId, userId),
    uslugi.aktywny(guildId, userId),
    LegitCheck.countDocuments({ guildId, sellerId: userId }),
    Sale.aggregate([{ $match: { guildId, sellerId: userId } }, { $group: { _id: null, n: { $sum: 1 }, zarobek: { $sum: { $subtract: ['$amountGr', '$shopGr'] } } } }]),
  ]);
  return [
    ui.row('Zarobek', ui.code(ui.zl(w?.zarobek || 0)), e('pieniadze')),
    ui.row('Sprzedane Reklamy', ui.code(w?.n || 0), e('megafon')),
    ui.row('Legit Checki', ui.code(lc), e('legit')),
    ui.row('Do Oddania', `${ui.code(ui.zl(shopGr))}${s ? ` z ${ui.code(ui.zl(s.limitGr))}` : ''}`, e('portfel')),
  ];
}
const staty = async (i) => ui.panel({ title: 'Twoje Statystyki', blocks: [{ text: (await wierszeStatow(i.guildId, i.user.id)).join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });

// zamówienia, które ta osoba ma teraz przejęte
async function zamowienia(i) {
  const lista = await Ticket.find({ guildId: i.guildId, claimedBy: i.user.id, status: 'open', realizedAt: null, type: { $in: ZAKUPY } }).sort({ createdAt: 1 }).limit(15).lean();
  if (!lista.length) return ODP('**Nie masz** teraz żadnych __zamówień__.', 'info', 'Twoje Zamówienia');
  return ui.panel({ title: 'Twoje Zamówienia', blocks: [lista.map((t) => ui.li([`<#${t.channelId}>`, t.product ? ui.code(ui.tnij(t.product, 60)) : '', t.priceGr ? ui.code(ui.zl(t.priceGr)) : ''].filter(Boolean).join(' '))).join('\n')], ephemeral: true });
}

const WIDOKI = { data: widokDanych, stats: staty, open: zamowienia };
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  // dane do płatności zapisuje też obsługa, która przejmuje zamówienia
  if (!ids.isSeller(i.member) && !(['data', 'dataM'].includes(akcja) && ids.isStaff(i.member))) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  if (akcja === 'data') return i.showModal(paydata.okienko('sp:dataM', await paydata.pobierz(i.guildId, i.user.id)));
  if (akcja === 'dataM') {
    await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
    // z „Dane Do Płatności” odświeżamy ten sam widok, z innych miejsc – krótkie potwierdzenie
    if (i.isFromMessage?.() && i.message?.flags?.has?.(MessageFlags.Ephemeral)) await i.update(ui.forEdit(await widokDanych(i)));
    else await i.reply(ODP('**Zapisane!**', 'ok', 'Dane Do Płatności'));
    return dosylijDane(i);
  }
  const widok = akcja === 'opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.reply(await widok(i));
  return registry.reset(i, 'seller');
}

module.exports = { name: 'panel sprzedawcy', prefix: 'sp', handle, wierszeStatow, zamowienia };
