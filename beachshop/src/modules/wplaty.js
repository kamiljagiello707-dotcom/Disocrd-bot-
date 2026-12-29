// 🌴 BeachShop︲WPŁATY NA PROJEKT (#wpłaty·na·projekt): panel zawsze na dole → okienko (kwota, metoda, wiadomość, anonimowo) → ticket, na który bot od razu wysyła dane do wpłaty
// → zarząd klika „Potwierdź Wpłatę” → karta z podziękowaniem na kanale, ranga Wspierający i ticket zamyka się sam.
// Cel zbiórki i „Dane Do Wpłat” ustawia Panel Ownera → Wpłaty Na Projekt. Dane projektu siedzą w bazie obok danych sprzedawców, tylko pod ID serwera.
// To dobrowolne wsparcie, a nie zakup: nie liczy się do sprzedaży, rang za wydatki ani statystyk sklepu. Usunięta karta = wpłata znika z liczb.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const filtr = require('../services/filtr.js');
const paydata = require('../services/paydata.js');
const sticky = require('../services/sticky.js');
const ustawienia = require('../services/ustawienia.js');
const { Donation, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.donate;
const D = config.donate;
const TYP = 'wplata';
const MAX_CEL = 1e8; // grosze
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const zakres = (max = D.max * 100) => ui.fill(TX.badAmount, { min: ui.code(ui.kwota(D.min)), max: ui.code(ui.zl(max)) });
const dobraKwota = (gr, max = D.max * 100) => gr !== null && gr >= D.min * 100 && gr <= max;
const kanal = async (guild) => {
  const id = ids.channelId(guild.id, 'donate');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};

// ───────────── LICZBY ─────────────
async function suma(guildId, od) {
  const [s] = await Donation.aggregate([{ $match: { guildId, ...(od ? { createdAt: { $gte: new Date(od) } } : {}) } }, { $group: { _id: null, gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }]);
  return { gr: s?.gr || 0, n: s?.n || 0 };
}
// „Zbieramy Na” i „Zebrane” – tylko gdy właściciel ustawi cel
async function wierszeCelu(guildId) {
  const cel = ustawienia.wez(guildId, 'goal');
  if (!cel) return null;
  const { gr } = await suma(guildId, cel.since);
  return [ui.row(TX.goal, ui.code(cel.name), e('gwiazda')), ui.row(TX.raised, `${ui.code(ui.zl(gr))} z ${ui.code(ui.zl(cel.amountGr))}`, e('pieniadze'))].join('\n');
}

registry.register('donate', async (guild) => {
  const moje = { guildId: guild.id };
  const cel = ustawienia.wez(guild.id, 'goal');
  const [wiersze, razem, zCelu, osoby, ost] = await Promise.all([wierszeCelu(guild.id), suma(guild.id), cel ? suma(guild.id, cel.since) : null, Donation.distinct('userId', moje), Donation.findOne(moje).sort({ createdAt: -1 }).lean()]);
  const brakuje = cel ? cel.amountGr - zCelu.gr : 0;
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'serce', {
      tytul: TX.info, znak: 'pieniadze', wiersze: [
        wiersze,
        brakuje > 0 ? ui.row('Brakuje', ui.code(ui.zl(brakuje)), e('procent')) : null,
        !cel && razem.gr ? ui.row(TX.raised, ui.code(ui.zl(razem.gr)), e('pieniadze')) : null,
        osoby.length ? ui.row('Wsparło Nas', ui.code(ui.odm(osoby.length, 'osoba', 'osoby', 'osób')), e('osoby')) : null,
        ost ? ui.row('Ostatnia Wpłata', `${ui.code(ui.zl(ost.amountGr))} ${ui.ts(ost.createdAt)}`, e('zegar')) : null,
        ui.row('Wpłacasz Od', ui.code(ui.kwota(D.min)), e('karta')),
      ],
    }),
    rows: [ui.buttons(ui.button('wp:new', TX.button, e('serce')), ui.button('wp:top', TX.top, e('topka')))],
    banner: 'donate',
    footer: TX.title,
  });
});

async function topka(i) {
  const lista = await Donation.aggregate([
    { $match: { guildId: i.guildId } },
    { $group: { _id: { $cond: ['$anonymous', null, '$userId'] }, gr: { $sum: '$amountGr' } } },
    { $sort: { gr: -1 } },
    { $limit: D.top },
  ]);
  if (!lista.length) return ODP(TX.empty, 'info');
  return ui.panel({ title: TX.top, blocks: [ui.numery('Wspierają Nas', lista.map((x) => `${x._id ? `<@${x._id}>` : ui.code(TX.anon)} . ${ui.code(ui.zl(x.gr))}`))], ephemeral: true, footer: TX.title });
}

// ───────────── DANE DO WPŁAT ─────────────
const daneProjektu = (guildId) => paydata.pobierz(guildId, guildId);
const pasuje = (m, dane) => Boolean(m && (m.how || dane?.[paydata.dlaMetody(m.id)?.id]));
// metody do wyboru: te, do których są dane; właściciel jeszcze nic nie wpisał → wszystkie włączone
async function metody(guildId) {
  const wlaczone = ustawienia.wlaczone(guildId);
  const dane = await daneProjektu(guildId);
  return paydata.zapisane(dane).length ? wlaczone.filter((m) => pasuje(m, dane)) : wlaczone;
}
// dane na ticket (true = poszły); od teraz ruch jest po stronie osoby wpłacającej, więc przypomnienia i samo zamknięcie liczą się od tej chwili
async function wyslijDane(ch, t, ping) {
  if (!(await tickets.wyslijDane(ch, t, t.guildId, { ping }))) return false;
  await Ticket.updateOne({ _id: t._id }, { lastStaffAt: new Date(), waitingSince: null });
  return true;
}
// właściciel uzupełnił dane → każdy ticket, który na nie czeka, dostaje je od razu
async function dosylijDane(guild) {
  for (const t of await Ticket.find({ guildId: guild.id, type: TYP, status: 'open', payMsgId: null, closeAt: null })) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    const poszlo = await wyslijDane(ch, t, true).catch((err) => console.error('⚠️ Dane do wpłaty:', err.message));
    if (poszlo) await tickets.odswiezPodsumowanie(guild, t);
  }
}

// ───────────── NOWA WPŁATA ─────────────
const poleNicku = () => ({ id: 'nick', label: 'Pokazać Nick Na Kanale?', type: 'select', options: [
  { label: 'Tak, Pokaż Nick', value: 'tak', description: 'Do tego wpada ranga Wspierający', emoji: e('osoba'), default: true },
  { label: 'Nie, Wpłacam Anonimowo', value: 'nie', description: 'Bez nicku i bez rangi', emoji: e('klodka') },
] });
const poleKwoty = (value = '') => ({ id: 'amount', label: `Kwota (${config.currency})`, description: TX.note, placeholder: 'np. 20.00', value, max: 12 });
const poleWiadomosci = () => ({ id: 'message', label: 'Wiadomość (Opcjonalnie)', placeholder: 'np. powodzenia z projektem!', required: false, max: 150 });
const zlaWiadomosc = (tresc, guildId) => filtr.linki(tresc, { guildId }).length > 0 || filtr.zaproszenia(tresc).length > 0;

tickets.rejestrujTyp(TYP, {
  sprawdz: async (i) => ((await kanal(i.guild)) ? null : config.texts.errors.notSetup),
  pokaz: async (i) =>
    i.showModal(ui.modal('wp:newM', TX.title, [poleKwoty(), { id: 'method', label: 'Metoda Płatności', type: 'select', options: (await metody(i.guildId)).map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })) }, poleWiadomosci(), poleNicku()])),
  wiersze: (t) => [
    { label: 'Do Wpłaty', value: ui.zl(t.priceGr) },
    { label: 'Metoda Płatności', value: ustawienia.nazwaMetody(t.method) },
    { label: 'Wiadomość', value: t.donation?.message },
    { label: 'Na Kanale', value: t.donation?.anonymous ? TX.anon : '' },
  ],
  przyciski: async (t) => {
    if (await Donation.exists({ guildId: t.guildId, code: t.code })) return null;
    const maDane = pasuje(ustawienia.metoda(t.guildId, t.method), await daneProjektu(t.guildId));
    return ui.buttons(ui.button('wp:ok', 'Potwierdź Wpłatę', e('tak'), 'green'), maDane ? null : ui.button('wp:data', 'Dodaj Dane Do Wpłat', e('karta')));
  },
});

async function zaloz(i) {
  const priceGr = ui.grosze(ui.wartosc(i, 'amount'));
  const message = ui.clean(ui.wartosc(i, 'message'));
  const m = (await metody(i.guildId)).find((p) => p.id === ui.wartosc(i, 'method'));
  const stop = !dobraKwota(priceGr) ? zakres() : !m ? 'Tej metody **już nie ma**. Wybierz __inną__.' : ustawienia.zaMalo(priceGr, m) || (zlaWiadomosc(message, i.guildId) ? TX.noLinks : null);
  if (stop) return i.reply(ODP(stop, 'err'));
  const w = await tickets.zalozZFormularza(i, TYP, async () => ({ method: m.id, priceGr, donation: { message, anonymous: ui.wartosc(i, 'nick') === 'nie' } }));
  return w && wyslijDane(w.channel, w.ticket, false);
}

// ───────────── POTWIERDZONA WPŁATA ─────────────
const karta = (d, user) =>
  ui.panel({
    title: 'Nowa Wpłata',
    blocks: [
      {
        text: [
          ui.row('Od', d.anonymous ? ui.code(TX.anon) : `<@${d.userId}>`, e('osoba')),
          ui.row('Kwota', ui.gruby(ui.zl(d.amountGr)), e('pieniadze')),
          ...(d.message ? [ui.row('Wiadomość', ui.code(d.message), e('czat'))] : []),
          '',
          ui.cta(TX.thanks),
        ].join('\n'),
        thumbnail: d.anonymous ? undefined : user?.displayAvatarURL({ size: 256 }),
      },
    ],
    footer: TX.title,
  });
async function ranga(guild, userId, ma) {
  const rola = ids.roleId(guild.id, 'donor');
  const member = rola && (await guild.members.fetch(userId).catch(() => null));
  if (!member || member.roles.cache.has(rola) === ma) return;
  await (ma ? member.roles.add(rola, `${config.name} – wpłata na projekt`) : member.roles.remove(rola, `${config.name} – wpłata usunięta`)).catch((err) => console.error('⚠️ Ranga Wspierający:', err.message));
}
// zbiórka dobiła do celu → jedno ogłoszenie (także po restarcie tylko jedno)
async function sprawdzCel(guild, ch) {
  const cel = ustawienia.wez(guild.id, 'goal');
  if (!cel || cel.doneAt || (await suma(guild.id, cel.since)).gr < cel.amountGr) return;
  await ustawienia.ustaw(guild.id, 'goal', { ...cel, doneAt: Date.now() });
  await ch?.send(ui.info([ui.quote(ui.fill(TX.reached, { amount: ui.code(ui.zl(cel.amountGr)), goal: ui.gruby(cel.name) }), e('konfetti'))], { title: 'Cel Osiągnięty', footer: TX.title })).catch((err) => console.error('⚠️ Cel wpłat:', err.message));
}
// → zapisana wpłata albo null, gdy ta z tego ticketa już jest (dwa kliknięcia naraz = jedna wpłata)
async function zapisz(guild, dane, by) {
  const d = await Donation.create({ ...dane, guildId: guild.id, byId: by.id }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
  if (!d) return null;
  const user = await guild.client.users.fetch(d.userId).catch(() => null);
  if (!d.anonymous) await ranga(guild, d.userId, true);
  const ch = await kanal(guild);
  const msg = await ch?.send(karta(d, user)).catch((err) => console.error('⚠️ Karta wpłaty:', err.message));
  if (msg) {
    await Donation.updateOne({ _id: d._id }, { channelId: ch.id, messageId: msg.id });
    if (D.reaction) await msg.react(ui.reakcja('serce', D.reaction)).catch(() => {});
  }
  await sprawdzCel(guild, ch);
  if (ch) sticky.poWiadomosci(ch, 'donate', 1500);
  await log(guild, 'finanse', 'Wpłata Na Projekt', [
    ui.row('Od', user ? kto(user) : `<@${d.userId}>`, e('osoba')),
    ui.row('Kwota', ui.code(ui.zl(d.amountGr)), e('pieniadze')),
    d.method ? ui.row('Metoda', ui.code(ustawienia.nazwaMetody(d.method)), e('karta')) : null,
    d.anonymous ? ui.row('Na Kanale', ui.code(TX.anon), e('klodka')) : null,
    ui.row('Potwierdza', `<@${by.id}>`, e('korona')),
    msg ? ui.row('Wiadomość', msg.url, e('link')) : null,
  ], { user });
  return d;
}
async function potwierdz(i, t, amountGr) {
  await i.deferReply({ flags: ui.EPH });
  const d = await zapisz(i.guild, { code: t.code, userId: t.userId, amountGr, method: t.method, message: t.donation?.message || '', anonymous: Boolean(t.donation?.anonymous) }, i.user);
  if (!d) return i.editReply(ui.forReply(ODP(TX.double, 'info')));
  const koniec = Date.now() + D.closeAfterSec * 1000;
  const wpis = [
    ui.quote(ui.fill(TX.ticket, { user: t.userId, amount: ui.code(ui.zl(amountGr)), channel: ids.channelMention(i.guildId, 'donate') }), e('serce')),
    '',
    ui.cta(ui.fill(TX.closing, { when: ui.ts(koniec / 1000) })),
  ];
  await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Wpłata potwierdzona', delaySec: D.closeAfterSec, cicho: true });
  await tickets.schowajPowiadomienie(i.channel, t);
  await i.channel.send(ui.info(wpis, { title: 'Dzięki Za Wsparcie', footer: 'Ticket', top: `<@${t.userId}>`, mentions: { users: [t.userId] } })).catch(() => {});
  await tickets.odswiezPodsumowanie(i.guild, t);
  return i.editReply(ui.forReply(ODP('**Wpłata** jest już __zapisana__.')));
}
// zwrot albo pomyłka: ktoś usunął kartę z kanału → wpłata znika z liczb, a ranga razem z ostatnią
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'donate')) return;
  const d = await Donation.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id }).lean();
  if (!d) return;
  if (!(await Donation.exists({ guildId: d.guildId, userId: d.userId, anonymous: false }))) await ranga(msg.guild, d.userId, false);
  registry.refreshSoon(msg.guild, 'donate', 1000);
  await log(msg.guild, 'finanse', 'Wpłata Usunięta', [ui.row('Od', `<@${d.userId}>`, e('osoba')), ui.row('Kwota', ui.code(ui.zl(d.amountGr)), e('zwrot'))], { color: ui.KOLORY.err });
}

// ───────────── PANEL OWNERA → WPŁATY NA PROJEKT ─────────────
async function widokOwnera(guildId) {
  const [cel, wiersze, razem, dane] = [ustawienia.wez(guildId, 'goal'), await wierszeCelu(guildId), await suma(guildId), paydata.zapisane(await daneProjektu(guildId))];
  const tresc = [
    wiersze,
    razem.n ? ui.row('Łącznie', `${ui.code(ui.zl(razem.gr))} . ${ui.code(ui.odm(razem.n, 'wpłata', 'wpłaty', 'wpłat'))}`, e('statystyki')) : null,
    dane.length ? ui.row('Dane Do Wpłat', dane.map((p) => ui.code(p.nazwa)).join(' '), e('karta')) : ui.quote(TX.noData, e('info')),
  ];
  return ui.panel({
    title: TX.title,
    blocks: [tresc.filter(Boolean).join('\n')],
    rows: [
      ui.buttons(ui.button('wp:goal', cel ? 'Zmień Cel' : 'Ustaw Cel', e('gwiazda')), cel ? ui.button('wp:goalDel', 'Usuń Cel', e('kosz')) : null),
      ui.buttons(ui.button('wp:data', dane.length ? 'Zmień Dane' : 'Dodaj Dane', e('karta')), ui.button('wp:add', 'Dodaj Wpłatę', e('plus'))),
    ],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
const okienkoCelu = (cel) =>
  ui.modal('wp:goalM', cel ? 'Zmień Cel' : 'Ustaw Cel', [
    { id: 'name', label: 'Na Co Zbieramy?', placeholder: 'np. boosty na serwer', value: cel?.name || '', max: 60 },
    { id: 'amount', label: `Ile Potrzeba (${config.currency})`, placeholder: 'np. 200', value: cel ? (cel.amountGr / 100).toFixed(2) : '', max: 12 },
    cel ? { id: 'start', label: 'Co Z Zebraną Kwotą?', type: 'select', options: [{ label: 'Zostaje', value: 'nie', emoji: e('tak'), default: true }, { label: 'Liczymy Od Zera', value: 'tak', emoji: e('odswiez') }] } : null,
  ]);
async function zapiszCel(i) {
  const name = ui.clean(ui.wartosc(i, 'name'));
  const amountGr = ui.grosze(ui.wartosc(i, 'amount'));
  if (!name || !dobraKwota(amountGr, MAX_CEL)) return i.reply(ODP(zakres(MAX_CEL), 'err'));
  await i.deferUpdate();
  const stary = ustawienia.wez(i.guildId, 'goal');
  await ustawienia.ustaw(i.guildId, 'goal', { name, amountGr, since: stary && ui.wartosc(i, 'start') !== 'tak' ? stary.since : Date.now(), doneAt: null });
  await sprawdzCel(i.guild, await kanal(i.guild));
  return poZmianie(i, 'Cel Wpłat', [ui.row(TX.goal, ui.code(name), e('gwiazda')), ui.row('Potrzeba', ui.code(ui.zl(amountGr)), e('pieniadze'))]);
}
async function poZmianie(i, tytul, wiersze) {
  await i.editReply(ui.forEdit(await widokOwnera(i.guildId)));
  registry.refreshSoon(i.guild, 'donate', 1000);
  return log(i.guild, 'finanse', tytul, [...wiersze, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}
async function zapiszDane(i) {
  const stare = await daneProjektu(i.guildId);
  // przycisk stoi też na tickecie – tam odpowiedź jest osobna, a w Panelu Ownera odświeża się ten sam widok
  const wPanelu = Boolean(i.message?.flags?.has?.(64));
  await (wPanelu ? i.deferUpdate() : i.deferReply({ flags: ui.EPH }));
  const d = await paydata.zapisz(i.guildId, i.guildId, paydata.zOkienka(i));
  await i.editReply(wPanelu ? ui.forEdit(await widokOwnera(i.guildId)) : ui.forReply(await widokOwnera(i.guildId)));
  await dosylijDane(i.guild);
  // w logu same nazwy metod
  const zmienione = paydata.POLA.filter((p) => (stare?.[p.id] || '') !== (d[p.id] || '')).map((p) => p.nazwa);
  return zmienione.length ? log(i.guild, 'finanse', 'Zmiana Danych Do Wpłat', [ui.row('Zmienione', zmienione.map((n) => ui.code(n)).join(' '), e('karta')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user }) : null;
}
// kaska przyszła poza ticketem → wpłata dodana ręcznie
async function dodajRecznie(i) {
  const [userId] = ui.osoby(i, 'osoba');
  const amountGr = ui.grosze(ui.wartosc(i, 'amount'));
  const message = ui.clean(ui.wartosc(i, 'message'));
  const stop = !userId ? '**Wybierz** osobę z __listy__.' : !dobraKwota(amountGr) ? zakres() : zlaWiadomosc(message, i.guildId) ? TX.noLinks : null;
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferUpdate();
  await zapisz(i.guild, { code: ui.losowyKod(10), userId, amountGr, message, anonymous: ui.wartosc(i, 'nick') === 'nie' }, i.user);
  return i.editReply(ui.forEdit(await widokOwnera(i.guildId)));
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'new') return tickets.pokazFormularz(i, TYP);
  if (akcja === 'newM') return zaloz(i);
  if (akcja === 'top') return i.reply(await topka(i));

  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'ok' || akcja === 'okM') {
    const t = await tickets.zKanalu(i.channelId);
    if (t?.type !== TYP) return i.reply(ODP(config.texts.errors.old, 'info'));
    if (akcja === 'ok') return (await Donation.exists({ guildId: i.guildId, code: t.code })) ? i.reply(ODP(TX.double, 'info')) : i.showModal(ui.modal('wp:okM', 'Potwierdź Wpłatę', [{ ...poleKwoty((t.priceGr / 100).toFixed(2)), description: 'Tyle, ile faktycznie przyszło' }]));
    const gr = ui.grosze(ui.wartosc(i, 'amount'));
    return dobraKwota(gr) ? potwierdz(i, t, gr) : i.reply(ODP(zakres(), 'err'));
  }
  if (akcja === 'goal') return i.showModal(okienkoCelu(ustawienia.wez(i.guildId, 'goal')));
  if (akcja === 'goalM') return zapiszCel(i);
  if (akcja === 'goalDel') {
    await i.deferUpdate();
    const cel = ustawienia.wez(i.guildId, 'goal');
    await ustawienia.ustaw(i.guildId, 'goal', null);
    return poZmianie(i, 'Cel Wpłat Usunięty', cel ? [ui.row(TX.goal, ui.code(cel.name), e('gwiazda'))] : []);
  }
  if (akcja === 'data') return i.showModal(paydata.okienko('wp:dataM', await daneProjektu(i.guildId), 'Dane Do Wpłat'));
  if (akcja === 'dataM') return zapiszDane(i);
  if (akcja === 'add') return i.showModal(ui.modal('wp:addM', 'Dodaj Wpłatę', [{ id: 'osoba', label: 'Osoba', type: 'user', placeholder: 'Wybierz osobę...' }, { ...poleKwoty(), description: '' }, poleWiadomosci(), poleNicku()]));
  return akcja === 'addM' ? dodajRecznie(i) : null;
}

module.exports = { name: 'wpłaty', prefix: 'wp', handle, events: { messageDelete }, widokOwnera };
