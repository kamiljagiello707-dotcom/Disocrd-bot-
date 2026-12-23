// 💧 Anatrade™︲SPRZEDAJ ITEMY (#sprzedaj-itemy): odkupujemy itemki i kaskę od graczy.
// Ticket „Sprzedaj Itemy” → sprzedawca klika „Wyceń” → klient przyjmuje i podaje, gdzie wysłać pieniądze → „Wypłacone” (screen)
// → karta legit check, którą klient potwierdza → ticket zamyka się sam. Każdy skup jest w #logi-finansów.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const cennik = require('./cennik.js');
const tickets = require('./tickets.js');
const proofy = require('../services/proofy.js');
const ustawienia = require('../services/ustawienia.js');
const { Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const INNY = 'Inny Tryb';

registry.register('skup', async () => {
  const tx = config.texts.skup;
  return ui.staly({ title: tx.title, blocks: [ui.zaczepka(tx, 'worek')], rows: [ui.buttons(ui.button('sk:start', tx.button, e('worek')))], banner: 'skup', footer: 'Sprzedaj Itemy' });
});

// ───────────── FORMULARZ ─────────────
async function pokaz(i) {
  const tryby = await cennik.lista(i.guildId, { kind: 'kurs' });
  return i.showModal(
    ui.modal('sk:form', 'Sprzedaj Itemy', [
      { id: 'mode', label: 'Tryb', type: 'select', placeholder: 'Wybierz tryb...', options: [...tryby.slice(0, 24).map((p) => ({ label: p.name, value: p.name, emoji: e(p.icon) })), { label: INNY, value: INNY, emoji: e('metki') }] },
      { id: 'co', label: 'Co Sprzedajesz?', style: 'paragraph', placeholder: 'np. 2 mln kaski, 3x elytra, set z netherite', max: 700 },
      { id: 'ile', label: `Ile Chcesz? (${config.currency}, Opcjonalnie)`, placeholder: 'np. 40', required: false, max: 12 },
      { id: 'nick', label: 'Nick W Grze', placeholder: 'np. Steve', min: 2, max: 20 },
      { id: 'method', label: 'Jak Wypłacić Pieniądze?', type: 'select', placeholder: 'Wybierz metodę...', options: ustawienia.wlaczone(i.guildId).map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji) })) },
    ]),
  );
}
const zFormularza = (i) =>
  tickets.zalozZFormularza(i, 'skup', async () => {
    const v = (id) => String(ui.wartosc(i, id) || '').trim();
    const m = ustawienia.metoda(i.guildId, v('method'));
    const ileGr = v('ile') ? ui.grosze(v('ile')) : 0;
    if (ileGr === null) return { stop: '**Kwotę** wpisz jako liczbę, np. __40__.' };
    if (!m || !v('co')) return { stop: '**Uzupełnij** wszystkie __pola__.' };
    const answers = [{ label: 'Tryb', value: v('mode') }, { label: 'Sprzedaje', value: v('co') }, ileGr ? { label: 'Chce Dostać', value: ui.zl(ileGr) } : null, { label: 'Nick W Grze', value: ui.clean(v('nick')).slice(0, 20) }, { label: 'Wypłata', value: m.name }];
    return { answers: answers.filter(Boolean), method: m.id };
  });
tickets.rejestrujTyp('skup', {
  sprawdz: async (i) => (ustawienia.wlaczone(i.guildId).length ? null : config.texts.errors.closed),
  pokaz,
  lcKarta: () => ({ product: 'Skup Itemów', kind: 'skup' }),
  zdanie: '**Pieniądze** są już u __Ciebie__, dzięki za **zaufanie**!',
  wiersze: (t) => [...t.answers, { label: t.realizedAt ? 'Wypłacone' : 'Nasza Wycena', value: t.offerGr ? ui.zl(t.offerGr) : '' }],
  przyciski: async (t) => (t.realizedAt ? [] : [ui.button('sk:offer', t.offerGr ? 'Zmień Wycenę' : 'Wyceń', e('cena')), t.acceptedAt ? ui.button('sk:paid', 'Wypłacone', e('pieniadze')) : null].filter(Boolean)),
});

// ───────────── WYCENA ─────────────
const kartaWyceny = (t, stan = '') =>
  ui.panel({
    title: stan || 'Wycena',
    blocks: [[ui.row('Dajemy', ui.code(ui.zl(t.offerGr)), e('pieniadze')), ui.row('Wypłata', ui.code(ustawienia.nazwaMetody(t.method)), e(ustawienia.metoda(t.guildId, t.method)?.emoji || 'karta')), ...(stan ? [] : ['', ui.cta('**Pasuje?** Kliknij przycisk __**poniżej**__!')])].join('\n')],
    rows: stan ? [] : [ui.buttons(ui.button('sk:yes', 'Biorę', e('tak')), ui.button('sk:no', 'Za Mało', e('nie')))],
    footer: 'Sprzedaj Itemy',
    ...(stan ? {} : { top: `<@${t.userId}>`, mentions: { users: [t.userId] } }),
  });
async function wycen(i, t, offerGr) {
  const stara = t.offerMsgId && (await i.channel.messages.fetch(t.offerMsgId).catch(() => null));
  t.set({ offerGr, acceptedAt: null });
  const msg = await i.channel.send(kartaWyceny(t));
  if (stara) await stara.delete().catch(() => {}); // stara kwota nie może wisieć obok nowej
  t.offerMsgId = msg.id;
  await t.save();
  return tickets.odswiezPodsumowanie(i.guild, t);
}
// kto prowadzi ticket → ping (nikt = rola działu)
const pingi = (guild, t) => {
  const p = tickets.kogoPingowac(guild, t);
  return { top: [...p.roles.map((r) => `<@&${r}>`), ...p.users.map((u) => `<@${u}>`)].join(' ') || undefined, mentions: p };
};

// ───────────── WYPŁATA ─────────────
async function wyplac(i, t, pliki) {
  const sellerId = t.claimedBy || i.user.id;
  const teraz = new Date();
  // rezerwacja w bazie: dwa kliknięcia naraz to dalej jedna wypłata
  const r = await Ticket.updateOne({ _id: t._id, realizedAt: null }, { realizedAt: teraz, realizedBy: sellerId });
  if (!r.modifiedCount) return false;
  const co = t.answers.find((a) => a.label === 'Sprzedaje')?.value || '';
  t.set({ realizedAt: teraz, realizedBy: sellerId, priceGr: t.offerGr, product: 'Sprzedaż Itemów', waitingSince: null });
  await t.save();
  const sprzedawca = (await i.client.users.fetch(sellerId).catch(() => null)) || i.user;
  const wiersze = [ui.row('Klient', `<@${t.userId}>`, e('konto')), ui.row('Kupione Od Klienta', ui.code(ui.tnij(co, 300)), e('worek')), ui.row('Wypłacone', ui.code(ui.zl(t.offerGr)), e('pieniadze')), ui.row('Metoda', ui.code(ustawienia.nazwaMetody(t.method)), e('karta')), ui.row('Wypłaca', `<@${sellerId}>`, e('osoba')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))];
  const proofs = await proofy.zapisz(i.guild, 'Dowód Wypłaty', wiersze, pliki, { user: sprzedawca });
  await log(i.guild, 'finanse', 'Skup Itemów', [...wiersze, proofs.length ? ui.row('Dowód', proofy.linki(proofs), e('obraz')) : null], { user: sprzedawca });
  await require('./lc.js').wystaw(i.guild, t);
  await tickets.odswiezPodsumowanie(i.guild, t);
  return true;
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'start') return tickets.pokazFormularz(i, 'skup');
  if (akcja === 'form') return zFormularza(i);

  const t = await tickets.zKanalu(i.channelId);
  if (!t || t.type !== 'skup') return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  if (t.realizedAt) return i.reply(ODP('Ta wypłata jest **już zrobiona**.', 'info'));

  // klient: przyjmuje wycenę albo chce więcej
  if (akcja === 'yes' || akcja === 'yesM' || akcja === 'no') {
    if (i.user.id !== t.userId) return i.reply(ODP('To przycisk dla **klienta**.', 'err'));
    if (!t.offerGr || t.acceptedAt) return i.reply(ODP(t.acceptedAt ? 'Ta wycena jest **już przyjęta**.' : 'Ta wycena jest **już nieaktualna**.', 'info'));
    if (akcja === 'yes') return i.showModal(ui.modal('sk:yesM', 'Biorę', [{ id: 'dane', label: 'Gdzie Wysłać Pieniądze?', placeholder: 'np. numer BLIK albo e-mail PayPal', min: 3, max: 200 }]));
    const przyjete = akcja === 'yesM';
    const teraz = new Date();
    const r = await Ticket.updateOne({ _id: t._id, acceptedAt: null, offerGr: t.offerGr }, przyjete ? { acceptedAt: teraz, lastUserAt: teraz, waitingSince: teraz } : { offerGr: 0, lastUserAt: teraz, waitingSince: teraz });
    if (!r.modifiedCount) return i.reply(ODP('Ta wycena jest **już nieaktualna**.', 'info'));
    await i.reply(ODP(przyjete ? '**Super!** Sprzedawca zaraz się __odezwie__.' : '**Dajemy znać** sprzedawcy, że to __za mało__.'));
    const msg = t.offerMsgId && (await i.channel.messages.fetch(t.offerMsgId).catch(() => null));
    if (msg) await msg.edit(ui.forEdit(kartaWyceny(t, przyjete ? 'Wycena Przyjęta' : 'Wycena Odrzucona'))).catch(() => {});
    await i.channel.send(
      przyjete
        ? ui.info([ui.row('Do Wypłaty', ui.code(ui.zl(t.offerGr)), e('pieniadze')), ui.row('Metoda', ui.code(ustawienia.nazwaMetody(t.method)), e('karta')), ui.row('Dane', ui.code(ui.wartosc(i, 'dane')), e('kopiuj')), '', ui.cta('**Odbierz** itemy w grze, a po __wypłacie__ kliknij przycisk **poniżej**!')], { title: 'Do Wypłaty', rows: [ui.buttons(ui.button('sk:paid', 'Wypłacone', e('pieniadze')))], footer: 'Sprzedaj Itemy', ...pingi(i.guild, t) })
        : ui.info([ui.quote('**Klient** chce __więcej__. Dogadajcie się i **wyślij** nową wycenę!', e('cena'))], { title: 'Za Mało', footer: 'Sprzedaj Itemy', ...pingi(i.guild, t) }),
    );
    return tickets.odswiezPodsumowanie(i.guild, await Ticket.findById(t._id));
  }

  // sprzedawca
  if (!tickets.obsluga(i.member, t) || (i.user.id === t.userId && !ids.isAdmin(i.member))) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));
  if (akcja === 'offer') return i.showModal(ui.modal('sk:offerM', 'Wycena', [{ id: 'kwota', label: `Ile Dajemy? (${config.currency})`, placeholder: 'np. 35.00', value: t.offerGr ? (t.offerGr / 100).toFixed(2) : '', max: 12 }]));
  if (akcja === 'offerM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (!gr) return i.reply(ODP('**Kwotę** wpisz jako liczbę, np. __35.00__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await wycen(i, t, gr);
    return i.editReply(ui.forEdit(ODP('**Wycena** jest już u __klienta__.')));
  }
  if (akcja === 'paid' || akcja === 'paidM') {
    if (!t.acceptedAt) return i.reply(ODP('**Klient** nie przyjął jeszcze __wyceny__.', 'err'));
    if (akcja === 'paid') return i.showModal(ui.modal('sk:paidM', 'Wypłacone', [{ id: 'proof', label: 'Screen Przelewu (Opcjonalnie)', type: 'file', required: false, maxValues: 5 }]));
    await i.deferReply({ flags: ui.EPH });
    const ok = await wyplac(i, t, ui.pliki(i, 'proof'));
    return i.editReply(ui.forEdit(ok ? ODP('**Zrobione!** Karta czeka już na __potwierdzenie__ klienta.') : ODP('Ta wypłata jest **już zrobiona**.', 'info')));
  }
  return null;
}

module.exports = { name: 'skup itemów', prefix: 'sk', handle };
