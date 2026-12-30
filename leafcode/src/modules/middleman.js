// 🍂 LeafCode︲MIDDLEMAN (#utwórz-middlemana): przycisk → druga osoba, przedmiot, kwota i kto kupuje → wspólny ticket obu stron z rangą Middleman.
// Druga strona potwierdza warunki przyciskiem, kupujący wpłaca środki middlemanowi, a po wszystkim „Transakcja zakończona” zamyka ticket.
// Middlemana dodaje Panel ownera (Dodaj osobę do zespołu) albo /middleman. Prowizja: config.middleman.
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
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('middleman', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'tarcza')], rows: [ui.buttons(ui.button('mm:start', TX.button, e('tarcza')))], banner: 'middleman', footer: TX.title }));

const okienko = () =>
  ui.modal('mm:form', TX.title, [
    { id: 'strona', label: 'Druga strona transakcji', type: 'user', placeholder: 'Wybierz osobę...', maxValues: 1 },
    { id: 'kim', label: 'Twoja rola', type: 'select', options: [{ label: 'Kupuję', value: 'kupuje', emoji: e('koszyk'), default: true }, { label: 'Sprzedaję', value: 'sprzedaje', emoji: e('pieniadze') }] },
    { id: 'co', label: 'Przedmiot transakcji', placeholder: 'np. gotowy bot, strona albo serwer', max: 200 },
    { id: 'kwota', label: `Kwota (${config.currency})`, placeholder: 'np. 100', max: 12 },
  ]);

// formularz → dane ticketa albo { stop: powód }
async function przygotuj(i) {
  const [sideId] = ui.osoby(i, 'strona');
  const strona = sideId && (await i.guild.members.fetch(sideId).catch(() => null));
  if (!strona || strona.user.bot) return { stop: '**Tej osoby** nie ma na naszym __serwerze__.' };
  if (sideId === i.user.id) return { stop: '**Wybierz** drugą osobę, a nie __siebie__!' };
  if (ids.maRole(strona, ['blacklisted', 'scammer'])) return { stop: '**Uważaj!** Ta osoba jest na naszej __blackliście__.' };
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!gr || gr > M.max * 100) return { stop: `**Kwotę** wpisz jako liczbę do ${ui.code(ui.kwota(M.max))}.` };
  const item = ui.clean(ui.wartosc(i, 'co')).slice(0, 200);
  if (!item) return { stop: '**Wpisz**, co jest przedmiotem __transakcji__.' };
  const feeGr = Math.max(Math.ceil((gr * M.pct) / 100), Math.round(M.min * 100));
  return { members: [sideId], deal: { item, sideId, buyerId: ui.wartosc(i, 'kim') === 'sprzedaje' ? sideId : i.user.id, feeGr, outGr: gr } };
}
const strony = (t) => ({ kupuje: t.deal.buyerId, sprzedaje: t.deal.buyerId === t.userId ? t.deal.sideId : t.userId });
const wiersze = (t) => [
  { label: 'Kupuje', value: `<@${strony(t).kupuje}>`, gotowe: true },
  { label: 'Sprzedaje', value: `<@${strony(t).sprzedaje}>`, gotowe: true },
  { label: 'Przedmiot', value: t.deal.item },
  { label: 'Kwota', value: ui.zl(t.deal.outGr) },
  t.deal.feeGr ? { label: 'Prowizja', value: ui.zl(t.deal.feeGr) } : null,
  { label: 'Do wpłaty', value: ui.zl(t.deal.outGr + t.deal.feeGr) },
].filter(Boolean);
tickets.rejestrujTyp('middleman', {
  pokaz: (i) => i.showModal(okienko()),
  wiersze,
  przyciski: () => ui.buttons(ui.button('mm:done', TX.done, e('tak'))),
  // po potwierdzeniu warunków u middlemana mogą już leżeć pieniądze, więc cisza niczego nie zamyka
  czeka: (t) => Boolean(t.deal?.confirmedAt),
});

// karta pod podsumowaniem, którą potwierdza druga strona
const warunki = (t) => {
  const ok = Boolean(t.deal.confirmedAt);
  return ui.panel({
    title: TX.terms,
    blocks: [ui.zaczepka(ok ? { body: ui.fill(TX.agreed, { user: `<@${t.deal.sideId}>` }), cta: TX.agreedCta } : { body: TX.ask, cta: TX.askCta }, ok ? 'tak' : 'pytajnik')],
    rows: [ui.buttons(ui.button('mm:ok', ok ? TX.confirmed : TX.confirm, e('tak'), 'gray', ok))],
    footer: TX.terms,
    top: `<@${t.deal.sideId}>`,
    mentions: ok ? undefined : { users: [t.deal.sideId] },
  });
};

async function potwierdz(i, t) {
  if (i.user.id !== t.deal.sideId) return i.reply(ODP(TX.onlyOther, 'err'));
  if (!t.deal.confirmedAt) {
    t.deal.confirmedAt = new Date();
    await Ticket.updateOne({ _id: t._id, 'deal.confirmedAt': null }, { 'deal.confirmedAt': t.deal.confirmedAt });
  }
  return i.update(ui.forEdit(warunki(t)));
}
// kończy middleman albo administracja, nigdy żadna ze stron
async function zakoncz(i, t) {
  if (!tickets.obsluga(i.member, t) || Object.values(strony(t)).includes(i.user.id)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ODP(`Ten ticket prowadzi <@${t.claimedBy}>.`, 'err'));
  if (!t.deal.confirmedAt) return i.reply(ODP(TX.notYet, 'err'));
  await i.deferReply({ flags: ui.EPH });
  if (!(await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: TX.done, delaySec: M.closeAfterMin * 60 }))) return i.editReply(ui.forReply(ODP('**Ten ticket** już się __zamyka__.', 'info')));
  await log(i.guild, 'finanse', TX.done, [...wiersze(t).map((w) => ui.row(w.label, w.gotowe ? w.value : ui.code(w.value))), ui.row('Middleman', `<@${i.user.id}>`, e('tarcza')), ui.row('ID ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
  return i.editReply(ui.forReply(ODP('**Gotowe!** Transakcja jest __zakończona__.')));
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'start') return tickets.pokazFormularz(i, 'middleman');
  if (akcja === 'form') {
    const w = await tickets.zalozZFormularza(i, 'middleman', () => przygotuj(i));
    return w && w.channel.send(warunki(w.ticket));
  }
  const t = await tickets.zKanalu(i.channelId);
  if (!t?.deal) return i.reply(ODP(config.texts.errors.old, 'info'));
  if (akcja === 'ok') return potwierdz(i, t);
  return akcja === 'done' ? zakoncz(i, t) : null;
}

module.exports = { name: 'middleman', prefix: 'mm', handle };
