// 💙 kxnto™︲PANEL SPRZEDAWCY: Dane Płatności (bot wkleja je na tickecie jednym kliknięciem), Statystyki, Moje Zlecenia,
// Sprawdź Urlop, Zgłoś Urlop. Pilnowanie nicku „nick [Limit 40PLN]” – zdarzenie guildMemberUpdate (services/sellers.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const paydata = require('../services/paydata.js');
const urlopy = require('./urlopy.js');
const { Seller, Sale, LegitCheck, Ticket } = require('../db/models');

const { e } = ui;

async function panelSprzedawcy() {
  const tx = config.texts.seller;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('person')), '', ui.cta(tx.cta)].join('\n')],
    rows: [
      ui.select('sp:opt', tx.placeholder, [
        { label: 'DANE PŁATNOŚCI', value: 'dane', emoji: e('card'), description: 'Zarządzaj swoimi danymi do płatności' },
        { label: 'STATYSTYKI', value: 'staty', emoji: e('chart'), description: 'Sprawdź swoje statystyki sprzedawcy' },
        { label: 'MOJE ZLECENIA', value: 'zlecenia', emoji: e('rocket'), description: 'Zobacz zlecenia, które teraz robisz' },
        { label: 'SPRAWDŹ URLOP', value: 'urlop', emoji: e('calendar'), description: 'Ile dni urlopu zostało w tym miesiącu' },
        { label: 'ZGŁOŚ URLOP', value: 'zglos', emoji: e('plus'), description: 'Wyślij wniosek o urlop sprzedawcy' },
      ]),
    ],
    banner: 'sprzedawcy',
    footer: 'Panel Sprzedawcy',
  });
}
registry.register('seller', panelSprzedawcy);

// dane do płatności: podgląd + „Zmień Dane”
async function widokDanych(guildId, userId) {
  const d = await paydata.pobierz(guildId, userId);
  return ui.panel({
    title: 'Dane Płatności',
    blocks: [[ui.quote('**Te dane** bot wklei klientowi, gdy na tickecie klikniesz __Wyślij Dane Do Płatności__!', e('card')), '', paydata.wiersze(d), '', ui.cta('**Kliknij** przycisk __**poniżej**__, żeby je zmienić!')].join('\n')],
    rows: [ui.buttons(ui.button('sp:dane', paydata.zapisane(d).length ? 'Zmień Dane' : 'Uzupełnij Dane', e('pencil')))],
    ephemeral: true,
    footer: 'Panel Sprzedawcy',
  });
}

// statystyki sprzedawcy (też dla administracji)
async function staty(guild, userId) {
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  const { shopGr, doZaplatyGr, ile } = await sellers.saldo(guild.id, userId);
  const od30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [w] = await Sale.aggregate([
    { $match: { guildId: guild.id, sellerId: userId } },
    { $group: { _id: null, n: { $sum: 1 }, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', od30] }, '$profitGr', 0] } } } },
  ]);
  const lc = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: userId });
  const warny = await require('./team.js').warny(guild.id, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  return ui.panel({
    title: 'Statystyki Sprzedawcy',
    blocks: [
      {
        text: [
          ui.row('Sprzedawca', `<@${userId}>`),
          ui.row('Zrobione Zlecenia', ui.code(ui.odm(w?.n || 0, 'zlecenie', 'zlecenia', 'zleceń'))),
          ui.row('Zarobiłeś __łącznie__', ui.code(ui.zl(w?.zarobek || 0))),
          ui.row('Ostatnie 30 Dni', ui.code(ui.zl(w?.mies || 0))),
          ui.row('Legit Checki', ui.code(lc)),
          ui.row('Ostrzeżenia', ui.code(`${warny.length}/${config.team.warnLimit}`)),
        ].join('\n'),
        thumbnail: member?.displayAvatarURL({ size: 256 }),
      },
      'sep',
      [
        ui.row('Limit', s?.active ? `${ui.code(ui.zl(s.limitGr))} ${ui.code(ui.pasek(shopGr / s.limitGr))}` : ui.code('Bez Limitu')),
        ui.row('Do Zapłaty', `${ui.code(ui.zl(doZaplatyGr))}${ile ? ` ${ui.code(`za ${ui.odm(ile, 'zlecenie', 'zlecenia', 'zleceń')}`)}` : ''}`),
        ui.row('Opłata Studia', ui.code(`${await sellers.procentDla(guild, userId)}% zarobku`)),
      ].join('\n'),
      ile ? ui.cta(`**Rozlicz się** na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')} - LTC albo __zwykłym przelewem__!`) : null,
    ].filter(Boolean),
    ephemeral: true,
    footer: 'Panel Sprzedawcy',
  });
}

// zlecenia, które sprzedawca ma teraz przejęte
async function mojeZlecenia(guild, userId) {
  const { ZLECENIA, etapTxt } = require('./tickets.js');
  const lista = await Ticket.find({ guildId: guild.id, claimedBy: userId, status: 'open', type: { $in: ZLECENIA } }).sort({ createdAt: 1 }).limit(12).lean();
  if (!lista.length) return ui.notice('**Pusto!** Przejmij wolny __ticket ze zleceniem__ i **odpalaj edytor**!', 'info', 'Moje Zlecenia');
  const linie = lista.map((t) => ui.li(`<#${t.channelId}> **${ui.tnij(ui.clean(t.product), 40)}** ${t.realizedAt ? ui.code('Czeka Na LC') : etapTxt(t.stage)} ${ui.code(t.priceGr ? ui.zl(t.priceGr) : 'bez wyceny')}`));
  return ui.panel({ title: 'Moje Zlecenia', blocks: [linie.join('\n')], ephemeral: true, footer: 'Panel Sprzedawcy' });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (!ids.isSeller(i.member) && !(akcja !== 'opt' && ids.isStaff(i.member))) {
    await i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
    return akcja === 'opt' ? registry.reset(i, 'seller') : null;
  }
  // okienko z danymi (z panelu albo z ustawień ticketa)
  if (akcja === 'dane') return i.showModal(paydata.okienko('sp:daneM', await paydata.pobierz(i.guildId, i.user.id)));
  if (akcja === 'daneM') {
    const dane = paydata.zOkienka(i);
    await paydata.zapisz(i.guildId, i.user.id, dane);
    const ilosc = paydata.zapisane(dane).length;
    return i.reply(ui.notice(ilosc ? `**Zapisane!** Masz ustawione ${ui.code(ui.odm(ilosc, 'metodę', 'metody', 'metod'))} - na tickecie wyślesz je __jednym kliknięciem__.` : '**Wyczyszczone** - nie masz teraz zapisanych __żadnych__ danych.', 'ok', 'Dane Płatności'));
  }
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  if (v === 'zglos') await i.showModal(urlopy.okienko());
  else {
    await i.deferReply({ flags: ui.EPH });
    const widoki = { dane: () => widokDanych(i.guildId, i.user.id), staty: () => staty(i.guild, i.user.id), zlecenia: () => mojeZlecenia(i.guild, i.user.id), urlop: () => urlopy.widok(i.guild, i.user) };
    await i.editReply(ui.forEdit(await widoki[v]()));
  }
  return registry.reset(i, 'seller');
}

module.exports = { name: 'sprzedawcy', prefix: 'sp', handle, staty, onReady: sellers.onReady, events: { guildMemberUpdate: sellers.guildMemberUpdate } };
