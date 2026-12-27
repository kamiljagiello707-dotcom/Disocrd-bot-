// 🌊 Wymień Kaskę︲MIDDLEMAN (#middleman): przycisk → druga osoba, przedmiot, kwota i kto kupuje → wspólny ticket obu stron z rolą Middleman.
// Druga strona potwierdza warunki przyciskiem, kupujący wpłaca middlemanowi, a po wszystkim „Transakcja Zakończona” zamyka ticket.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const { Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.middleman;
const M = config.middleman;
const ZAMYKA_PO = 10 * 60; // s – tyle ticket jeszcze wisi po zakończeniu
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('middleman', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'partner')], rows: [ui.buttons(ui.button('mm:start', TX.button, e('partner')))], banner: 'middleman', footer: TX.title }));

const okienko = () =>
  ui.modal('mm:form', TX.title, [
    { id: 'strona', label: 'Druga Strona', type: 'user', placeholder: 'Wybierz osobę...', maxValues: 1 },
    { id: 'kim', label: 'Co Robisz?', type: 'select', options: [{ label: 'Kupuję', value: 'kupuje', emoji: e('wplata'), default: true }, { label: 'Sprzedaję', value: 'sprzedaje', emoji: e('wyplata') }] },
    { id: 'co', label: 'Co Jest Przedmiotem?', placeholder: 'np. konto, skin albo kod', max: 200 },
    { id: 'kwota', label: `Za Ile? (${config.currency})`, placeholder: 'np. 100', max: 12 },
  ]);

async function przygotuj(i) {
  const [sideId] = ui.osoby(i, 'strona');
  const strona = sideId && (await i.guild.members.fetch(sideId).catch(() => null));
  if (!strona || strona.user.bot) return { stop: 'Tej osoby **nie ma** na naszym __serwerze__.' };
  if (sideId === i.user.id) return { stop: '**Wybierz** drugą osobę, a nie __siebie__!' };
  if (ids.maRole(strona, ['blacklisted', 'scammer'])) return { stop: 'Ta osoba jest na naszej **__blackliście__** - uważaj!' };
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!gr || gr > M.max * 100) return { stop: `**Kwotę** wpisz jako liczbę do ${ui.code(ui.kwota(M.max))}.` };
  const feeGr = Math.max(Math.ceil((gr * M.pct) / 100), Math.round(M.minProwizja * 100));
  const item = ui.clean(ui.wartosc(i, 'co')).slice(0, 200);
  const buyerId = ui.wartosc(i, 'kim') === 'sprzedaje' ? sideId : i.user.id;
  return { members: [sideId], product: item, priceGr: gr + feeGr, order: { item, sideId, buyerId, pct: M.pct, feeGr, outGr: gr } };
}
const wiersze = (t) => {
  const o = t.order;
  return [
    { label: 'Kupuje', value: `<@${o.buyerId}>`, gotowe: true },
    { label: 'Sprzedaje', value: `<@${o.buyerId === t.userId ? o.sideId : t.userId}>`, gotowe: true },
    { label: 'Przedmiot', value: o.item },
    { label: 'Kwota', value: ui.zl(o.outGr) },
    { label: 'Prowizja', value: ui.zl(o.feeGr) },
    { label: 'Do Wpłaty', value: ui.zl(t.priceGr) },
  ];
};
tickets.rejestrujTyp('middleman', {
  pokaz: (i) => i.showModal(okienko()),
  wiersze,
  przyciski: () => ui.buttons(ui.button('mm:done', 'Transakcja Zakończona', e('tak'))),
});

// karta, którą potwierdza druga strona
const warunki = (t) =>
  ui.panel({
    title: TX.terms,
    blocks: [
      wiersze(t).map((w) => ui.row(w.label, w.gotowe ? w.value : ui.code(w.value))).join('\n'),
      'sep',
      t.order.confirmedAt ? ui.quote(`<@${t.order.sideId}> **potwierdza** warunki __transakcji__!`, e('tak')) : ui.zaczepka({ body: TX.ask, cta: TX.askCta }, 'pytajnik'),
    ],
    rows: [ui.buttons(ui.button('mm:ok', t.order.confirmedAt ? TX.confirmed : TX.confirm, e('tak'), t.order.confirmedAt ? 'gray' : 'green', Boolean(t.order.confirmedAt)))],
    footer: TX.title,
    top: `<@${t.order.sideId}>`,
    mentions: t.order.confirmedAt ? undefined : { users: [t.order.sideId] },
  });

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'start') return tickets.pokazFormularz(i, 'middleman');
  if (akcja === 'form') {
    const w = await tickets.zalozZFormularza(i, 'middleman', () => przygotuj(i));
    return w && w.channel.send(warunki(w.ticket));
  }
  const t = await tickets.zKanalu(i.channelId);
  if (!t || t.type !== 'middleman') return i.reply(ODP(config.texts.errors.old, 'info'));
  if (akcja === 'ok') {
    if (i.user.id !== t.order.sideId) return i.reply(ODP(TX.onlyOther, 'err'));
    if (!t.order.confirmedAt) {
      t.order.confirmedAt = new Date();
      await Ticket.updateOne({ _id: t._id, 'order.confirmedAt': null }, { 'order.confirmedAt': t.order.confirmedAt });
    }
    return i.update(ui.forEdit(warunki(t)));
  }
  if (akcja !== 'done') return null;
  // kończy middleman (albo administracja), nigdy żadna ze stron
  if (!tickets.obsluga(i.member, t) || [t.userId, t.order.sideId].includes(i.user.id)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));
  if (!t.order.confirmedAt) return i.reply(ODP('**Druga strona** nie potwierdziła jeszcze __warunków__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  if (!(await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Transakcja zakończona', delaySec: ZAMYKA_PO }))) return i.editReply(ui.forReply(ODP('Ten ticket **już się** __zamyka__.', 'info')));
  await log(i.guild, 'finanse', 'Transakcja Zakończona', [...wiersze(t).slice(0, 5).map((w) => ui.row(w.label, w.gotowe ? w.value : ui.code(w.value))), ui.row('Middleman', `<@${i.user.id}>`, e('partner')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
  return i.editReply(ui.forReply(ODP('**Gotowe!** Transakcja jest __zakończona__.')));
}

module.exports = { name: 'middleman', prefix: 'mm', handle };
