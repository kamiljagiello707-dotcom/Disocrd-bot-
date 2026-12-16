// Panel Admina: obrót, otwarte tickety, ostatnie zamówienia, ręczne zamówienie, odświeżenie paneli.
const config = require('../config');
const ui = require('../style/ui');
const ids = require('../ids');
const registry = require('../panels/registry');
const klienci = require('../services/klienci');
const platnosc = require('../services/platnosc');
const { log } = require('../logs');
const { odp, kwota: parsujKwote, poczatekDnia } = require('../util');
const { Order, Ticket, LegitCheck } = require('../db/models');

const T = config.teksty;
const STREFA = config.marka.strefa;
const nr = (n) => `#${String(n).padStart(4, '0')}`;

async function obrot(guildId, od) {
  const [w] = await Order.aggregate([
    { $match: { guildId, ...(od ? { createdAt: { $gte: od } } : {}) } },
    { $group: { _id: null, suma: { $sum: '$kwota' }, ile: { $sum: 1 } } },
  ]);
  return { suma: w?.suma || 0, ile: w?.ile || 0 };
}
const fmtObrot = (o) => ui.code(`${ui.zl(o.suma)} • ${o.ile} zam.`);

registry.register('admin', {
  kanal: 'admin',
  build: async (guild) => {
    const dzis = await obrot(guild.id, poczatekDnia(STREFA));
    const otwarte = await Ticket.countDocuments({ guildId: guild.id, status: 'otwarty' });
    const wRealizacji = await Ticket.countDocuments({ guildId: guild.id, status: 'otwarty', etap: 'oplacone' });
    return ui.panel({
      title: 'Panel Admina',
      blocks: [
        ui.quote(T.admin.zaczepka, 'korona'),
        ui.row('Dzisiaj', fmtObrot(dzis), 'kasa'),
        ui.row('Otwarte Tickety', ui.code(otwarte), 'ticket'),
        ui.row('W Realizacji', ui.code(wRealizacji), 'klepsydra'),
        ui.cta(T.admin.cta),
      ],
      rows: [
        ui.select('ad:widok', 'Wybierz, co chcesz zobaczyć...', [
          { label: 'Statystyki', value: 'staty', description: 'Obrót, zamówienia, oceny', ikona: 'wykres' },
          { label: 'Otwarte Tickety', value: 'tickety', description: 'Lista z etapami', ikona: 'ticket' },
          { label: 'Ostatnie Zamówienia', value: 'zamowienia', description: '10 ostatnich sprzedaży', ikona: 'historia' },
          { label: 'Dodaj Zamówienie', value: 'dodaj', description: 'Sprzedaż poza ticketem', ikona: 'dodaj' },
          { label: 'Odśwież Panele', value: 'odswiez', description: 'Popraw wszystkie panele', ikona: 'odswiez' },
        ]),
      ],
      banner: 'panel-admina',
      footer: 'Panel Admina',
    });
  },
});

async function staty(i) {
  const g = i.guildId;
  const [dzis, d7, d30, lacznie] = await Promise.all([
    obrot(g, poczatekDnia(STREFA)),
    obrot(g, poczatekDnia(STREFA, new Date(), -6)),
    obrot(g, poczatekDnia(STREFA, new Date(), -29)),
    obrot(g),
  ]);
  const [oc] = await Ticket.aggregate([{ $match: { guildId: g, ocena: { $ne: null } } }, { $group: { _id: null, sr: { $avg: '$ocena' }, ile: { $sum: 1 } } }]);
  const lc = await LegitCheck.countDocuments({ guildId: g });
  const klientow = (await Order.distinct('userId', { guildId: g })).length;
  return ui.panel({
    title: 'Statystyki',
    small: true,
    emoji: '📊',
    blocks: [
      ui.row('Dzisiaj', fmtObrot(dzis), 'kalendarz'),
      ui.row('7 Dni', fmtObrot(d7)),
      ui.row('30 Dni', fmtObrot(d30)),
      ui.row('Łącznie', fmtObrot(lacznie), 'kasa'),
      'sep',
      ui.row('Średnia Ocena', ui.code(oc ? `${oc.sr.toFixed(2)} ⭐ (${oc.ile})` : 'Brak'), 'gwiazda'),
      ui.row('Legit Checki', ui.code(lc), 'rep'),
      ui.row('Klienci', ui.code(klientow), 'ludzie'),
    ],
    ephemeral: true,
  });
}

async function tickety(i) {
  const { ETAPY, typy } = require('./tickety');
  const lista = await Ticket.find({ guildId: i.guildId, status: 'otwarty' }).sort({ createdAt: 1 }).limit(25).lean();
  if (!lista.length) return ui.notice('**Zero** otwartych ticketów - __luzik__!', 'info');
  return ui.panel({
    title: 'Otwarte Tickety',
    small: true,
    emoji: '🎫',
    blocks: lista.map((t) => ui.li(`<#${t.channelId}> ${ui.code(nr(t.num))} . ${ui.code(typy.get(t.typ)?.label || t.typ)} . ${ui.code(ETAPY[t.etap])}`)),
    ephemeral: true,
  });
}

async function zamowienia(i) {
  const lista = await Order.find({ guildId: i.guildId }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Jeszcze** nic nie sprzedane.', 'info');
  return ui.panel({
    title: 'Ostatnie Zamówienia',
    small: true,
    emoji: '🕘',
    blocks: lista.map((o) => ui.li(`<@${o.userId}> ${ui.code(o.produkt)} . ${ui.code(ui.zl(o.kwota))} ${ui.ts(o.createdAt, 'R')}`)),
    ephemeral: true,
  });
}

const modalDodaj = () =>
  ui.modal('ad:dodaj', 'Dodaj Zamówienie', [
    { id: 'kto', label: 'Kto kupił?', typ: 'user', placeholder: 'Wybierz klienta...' },
    { id: 'produkt', label: 'Co kupił?', placeholder: 'np. Bot Ticketów', max: 80 },
    { id: 'kwota', label: 'Ile zapłacił?', placeholder: 'np. 49.99', max: 10 },
    {
      id: 'metoda',
      label: 'Jak zapłacił?',
      typ: 'select',
      placeholder: 'Wybierz metodę...',
      opcje: config.platnosci.map((m) => ({ label: m.nazwa, value: m.id, ikona: m.ikona })),
    },
  ]);

async function handle(i) {
  if (!ids.czyObsluga(i.member)) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
  const [, akcja] = i.customId.split(':');

  if (akcja === 'widok') {
    registry.refreshSoon(i.guild, 'admin', 1500);
    const co = i.values[0];
    if (co === 'dodaj') return i.showModal(modalDodaj());
    if (co === 'odswiez') {
      await i.deferReply({ flags: 64 });
      const ile = await registry.refreshAll(i.guild, { wyslij: true });
      return odp(i, ui.notice(`**Gotowe!** Odświeżone panele: ${ui.code(ile)}.`, 'ok'));
    }
    const widoki = { staty, tickety, zamowienia };
    return widoki[co] ? odp(i, await widoki[co](i)) : null;
  }

  if (akcja === 'dodaj') {
    const kto = i.fields.getSelectedUsers('kto')?.first();
    const produkt = i.fields.getTextInputValue('produkt').trim();
    const kw = parsujKwote(i.fields.getTextInputValue('kwota'));
    const metoda = i.fields.getStringSelectValues('metoda')?.[0] || null;
    if (!kto || kto.bot) return odp(i, ui.notice('Wybierz **prawdziwego** klienta.', 'err'));
    if (!kw) return odp(i, ui.notice('Zła kwota! Wpisz np. __49.99__.', 'err'));
    await Order.create({ guildId: i.guildId, userId: kto.id, produkt, kwota: kw, metoda, zrealizowal: i.user.id, reczne: true });
    const k = await klienci.poZakupie(i.guild, kto.id);
    await odp(i, ui.notice(`**Dodane!** ${kto} wydał już ${ui.code(ui.zl(k.suma))}.`, 'ok'));
    registry.refreshSoon(i.guild, 'admin');
    return log(i.guild, 'zamowienia', 'Zamówienie Ręczne', [
      ['Kto', `${i.user}`],
      ['Klient', `${kto}`],
      ['Produkt', ui.code(produkt)],
      ['Kwota', ui.code(ui.zl(kw))],
      ['Metoda', ui.code(platnosc.metoda(metoda)?.nazwa || '-')],
    ]);
  }
  return null;
}

module.exports = { name: 'admin', prefix: 'ad', handle, obrot };
