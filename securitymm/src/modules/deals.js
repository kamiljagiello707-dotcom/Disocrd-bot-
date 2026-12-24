// 🛡️ SecurityMm™︲TRANSAKCJE Z MIDDLEMANEM (zakup i wymiana) – krok po kroku na tickecie:
//   zakup:   druga strona → warunki → middleman → wpłata → depozyt → odbiór → wypłata → koniec (legit check, zarobek, rangi)
//   wymiana: druga strona → warunki → middleman → prowizja → oba przedmioty u middlemana → odbiór → koniec
// Na dole ticketa zawsze wisi jedna karta z tym, co teraz trzeba zrobić (panels/kroki.js), a zmianę kroku pilnuje baza (services/transakcje.js):
// dwa kliknięcia naraz nie zrobią dwóch rzeczy. Problem → spór: wszystko staje i dalej decyduje administracja.
// Automaty (tick): przypomnienia, anulowanie przed wpłatą, zakończenie po wysłanej wypłacie – liczone od dat w bazie, więc działają po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kroki = require('../panels/kroki.js');
const T = require('../services/transakcje.js');
const klodka = require('../services/klodka.js');
const paydata = require('../services/paydata.js');
const proofy = require('../services/proofy.js');
const prowizje = require('../services/prowizje.js');
const ustawienia = require('../services/ustawienia.js');
const middlemani = require('../services/middlemani.js');
const tickets = require('./tickets.js');
const { Deal, Ticket, Scammer, Warn } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const D = config.deals;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const at = (id) => `<@${id}>`;
const zl = (gr) => ui.code(ui.zl(gr));
const znajdz = (t) => Deal.findOne({ guildId: t.guildId, code: t.code });
const ticketDla = (d) => Ticket.findOne({ guildId: d.guildId, code: d.code, status: 'open' });
const PUSTA_WPLATA = { method: '', surchargeGr: 0, pay: { name: '', value: '' }, payMissed: false };

// ───────────── kolejka na transakcję (karty nigdy się nie dublują, nawet gdy klikną dwie osoby naraz) ─────────────
const lancuchy = new Map();
function kolejno(klucz, fn) {
  const p = (lancuchy.get(klucz) || Promise.resolve()).then(fn);
  const cicho = p.catch(() => {});
  lancuchy.set(klucz, cicho);
  cicho.then(() => lancuchy.get(klucz) === cicho && lancuchy.delete(klucz));
  return p;
}

// ───────────── KARTA KROKU NA TICKECIE ─────────────
// ten sam krok = edycja, nowy krok (albo nowa: true) = świeża karta na dole z pingiem, a po starej zostaje jedna linijka
async function pokazKrok(guild, id, { nowa = false, slad = null } = {}) {
  const d = await kolejno(String(id), async () => {
    const x = await Deal.findById(id);
    const ch = x?.channelId && (await guild.channels.fetch(x.channelId).catch(() => null));
    if (!ch) return null;
    const klucz = T.krok(x);
    const tenSam = kroki.grupa(klucz) === kroki.grupa(x.stepKey);
    const p = await kroki.pokaz(guild, x);
    const stara = x.stepMsgId && (await ch.messages.fetch(x.stepMsgId).catch(() => null));
    if (stara && tenSam && !nowa) {
      await ui.edytuj(stara, p);
      if (klucz !== x.stepKey) await Deal.updateOne({ _id: x._id }, { stepKey: klucz });
      return x;
    }
    const msg = await ch.send(p);
    await Deal.updateOne({ _id: x._id }, { stepMsgId: msg.id, stepKey: klucz });
    if (stara) {
      const s = slad || (tenSam ? null : kroki.slad(x.stepKey, x));
      await (s ? stara.edit({ ...s, attachments: [] }) : stara.delete()).catch((err) => console.error('⚠️ Poprzedni krok:', err.message));
    }
    return x;
  });
  if (!d) return null;
  // strony czekają na middlemana → ticket pilnuje „Nikt jeszcze nie odpisał?”
  const k = T.kolej(d);
  const t = await ticketDla(d);
  if (t) await tickets.czekaNaZespol(guild, t._id, Boolean((k.mm || k.team) && !k.users.length));
  return d;
}
async function odswiezKarte(guild, d) {
  const t = await ticketDla(d);
  if (t) await tickets.odswiezPodsumowanie(guild, t);
}
const odswiezPanele = (guild) => {
  for (const k of ['stats', 'escrow']) registry.refreshSoon(guild, k);
  require('./daily.js').zaplanuj(guild);
};
// #logi-transakcji
const wpis = (guild, d, tytul, wiersze = [], opcje) =>
  log(guild, 'transakcje', tytul, [ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ...wiersze, d.channelId && !T.koniec(d) ? ui.row('Ticket', `<#${d.channelId}>`, e('ticket')) : null], opcje);
const wierszeStron = (d) => [
  d.buyerId ? ui.row(T.nazwaStrony(d, 'buyer'), at(d.buyerId), e('osoba')) : null,
  d.sellerId ? ui.row(T.nazwaStrony(d, 'seller'), at(d.sellerId), e('osoba')) : null,
];
const wierszeKwot = (d) => [ui.row('Przedmiot', ui.code(T.przedmiot(d)), e('paczka')), ui.row(d.kind === 'swap' ? 'Wartość' : 'Kwota', zl(d.amountGr), e('pieniadze')), ui.row('Prowizja', zl(d.feeGr), e('procent'))];

// ───────────── GŁÓWNA KARTA (przypięta) ─────────────
const PLACI = { buyer: 'płaci __kupujący__', seller: 'płaci __sprzedający__', half: '__po połowie__' };
const ktoPlaci = (d) => (d.kind === 'swap' ? (T.platnik(d) ? `płaci ${at(T.platnik(d))}` : 'płaci __druga strona__') : PLACI[d.feeFrom]);
async function karta(guild, t) {
  const d = await znajdz(t);
  if (!d) return null;
  const osoba = async (s) => {
    const uid = d[`${s}Id`];
    if (!uid) return [];
    const { ile } = await T.klient(guild.id, uid);
    const blok = await tickets.blokOsoby(guild, uid, T.nazwaStrony(d, s), [ile ? ui.row('Udane Transakcje', ui.code(ile), e('legit')) : null]);
    return [blok, 'sep'];
  };
  const info = [
    ui.sekcja(e('info'), 'Informacje O Transakcji:'),
    ui.row('ID Transakcji', ui.code(d.code), e('hashtag')),
    // wymiana: obie strony coś oddają, więc zamiast jednego „Przedmiotu” są dwa wiersze
    ...(d.kind === 'swap' ? [ui.row('Pierwsza Strona', ui.code(d.item), e('paczka')), ui.row('Druga Strona', ui.code(d.item2), e('wymiana'))] : [ui.row('Przedmiot', ui.code(d.item), e('paczka'))]),
    ui.row(d.kind === 'swap' ? 'Szacowana Wartość' : 'Kwota', zl(d.amountGr), e('pieniadze')),
    d.feeGr ? ui.row('Prowizja', `${zl(d.feeGr)} - ${ktoPlaci(d)}`, e('procent')) : null,
    d.method ? ui.row('Metoda', ui.code(ustawienia.nazwaMetody(d.method)), e('karta')) : null,
    d.mmId ? ui.row('Middleman', at(d.mmId), e('middleman')) : null,
  ];
  return { title: d.kind === 'swap' ? 'Wymiana' : 'Transakcja', blocks: [...(await osoba('buyer')), ...(await osoba('seller')), info.filter(Boolean).join('\n')] };
}

// ───────────── FORMULARZ ─────────────
const KTO_PLACI = {
  mm: [{ label: 'Kupujący', value: 'buyer' }, { label: 'Sprzedający', value: 'seller' }, { label: 'Po Połowie', value: 'half' }],
  swap: [{ label: 'Osoba, która otwiera ticket', value: 'buyer' }, { label: 'Druga strona', value: 'seller' }],
};
const zaznacz = (opcje, wartosc) => opcje.map((o) => ({ ...o, default: o.value === wartosc }));
// d = zmiana warunków (pola są już wypełnione), bez d = nowa transakcja
function pola(kind, d, { osoba = true } = {}) {
  const partner = osoba && { id: 'partner', label: 'Druga Strona', type: 'user', required: false, maxValues: 1, placeholder: 'Wybierz drugą stronę...', value: d ? T.drugaStrona(d, d.authorId) : null, description: d ? undefined : 'Nie ma jej na serwerze? Zostaw puste - dostaniesz dla niej link.' };
  const fee = { id: 'fee', label: 'Kto Pokrywa Prowizję?', type: 'select', placeholder: 'Wybierz z listy...', options: zaznacz(KTO_PLACI[kind], d?.feeFrom) };
  const amount = { id: 'amount', label: kind === 'swap' ? 'Szacowana Wartość (PLN)' : 'Kwota (PLN)', placeholder: 'np. 250', value: d ? (d.amountGr / 100).toFixed(2) : '', max: 12 };
  if (kind === 'swap')
    return [
      partner,
      { id: 'item', label: d ? 'Co Oddaje Pierwsza Strona?' : 'Co Oddajesz?', placeholder: 'np. skin AWP Asiimov (FT)', value: d?.item, max: 150 },
      { id: 'item2', label: d ? 'Co Oddaje Druga Strona?' : 'Co Otrzymujesz?', placeholder: 'np. nóż Navaja (MW)', value: d?.item2, max: 150 },
      amount,
      fee,
    ];
  const role = d ? [{ label: 'Osoba, która otworzyła ticket', value: 'buyer' }, { label: 'Druga strona', value: 'seller' }] : [{ label: 'Kupuję', value: 'buyer' }, { label: 'Sprzedaję', value: 'seller' }];
  return [
    partner,
    { id: 'role', label: d ? 'Kto Kupuje?' : 'Twoja Rola', type: 'select', placeholder: 'Wybierz z listy...', options: zaznacz(role, d && (d.buyerId === d.authorId ? 'buyer' : 'seller')) },
    { id: 'item', label: 'Przedmiot Transakcji', placeholder: 'np. konto do gry z 40 skinami', value: d?.item, max: 150 },
    amount,
    fee,
  ];
}
// odczyt i sprawdzenie okienka → { dane } albo { blad }
async function zOkienka(i, kind, authorId) {
  const v = (id) => ui.clean(ui.wartosc(i, id));
  const amountGr = ui.grosze(v('amount'));
  if (amountGr === null) return { blad: `**Kwotę** wpisz samą liczbą, np. ${ui.code('250')} albo ${ui.code('99.99')}.` };
  if (amountGr < D.minAmount * 100 || amountGr > D.maxAmount * 100) return { blad: `**Kwota** może wynosić od ${zl(D.minAmount * 100)} do ${zl(D.maxAmount * 100)}.` };
  const item = v('item').slice(0, 150);
  const item2 = kind === 'swap' ? v('item2').slice(0, 150) : '';
  if (!item || (kind === 'swap' && !item2)) return { blad: '**Wpisz**, czego dotyczy __transakcja__.' };
  const feeFrom = KTO_PLACI[kind].some((o) => o.value === v('fee')) ? v('fee') : 'buyer';
  const uid = ui.osoby(i, 'partner')[0] || null;
  const partner = uid && (await sprawdzPartnera(i.guild, authorId, uid));
  if (partner?.blad) return partner;
  const kupuje = kind === 'swap' || v('role') !== 'seller'; // swap: pierwsza strona = osoba, która otworzyła ticket
  return { dane: { item, item2, amountGr, feeFrom, ...prowizje.licz(i.guildId, { kind, amountGr, feeFrom }) }, partner: partner?.member || null, kupuje };
}
async function sprawdzPartnera(guild, authorId, uid) {
  if (!uid) return { blad: '**Wybierz** drugą stronę z __listy__.' };
  if (uid === authorId) return { blad: '**Drugą stroną** musi być __inna osoba__.' };
  const member = await guild.members.fetch(uid).catch(() => null);
  if (!member) return { blad: 'Tej osoby **nie ma** na serwerze. Zostaw pole puste, a dostaniesz dla niej __link__.' };
  if (member.user.bot) return { blad: '**Bot** nie może być __stroną__ transakcji.' };
  if (ids.maRole(member, ['scammer']) || (await Scammer.exists({ guildId: guild.id, userId: uid }))) return { blad: `${at(uid)} jest na **__liście oszustów__**. Nie zawieraj z tą osobą __żadnej__ transakcji!` };
  return { member };
}
const stronyZ = (kupuje, authorId, partnerId) => (kupuje ? { buyerId: authorId, sellerId: partnerId } : { buyerId: partnerId, sellerId: authorId });

// jednorazowy link: osoba, która nim wejdzie, trafia prosto do ticketa
async function nowyLink(guild) {
  const id = ids.channelId(guild.id, 'verify') || ids.channelId(guild.id, 'rules');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const inv = await ch?.createInvite?.({ maxAge: Math.min(D.partnerH, 168) * 3600, maxUses: 1, unique: true, reason: 'Druga strona transakcji' }).catch((err) => console.error('⚠️ Link dla drugiej strony:', err.message));
  return inv?.code || '';
}
async function skasujLink(guild, d) {
  if (!d.inviteCode) return;
  require('./invites.js').zapomnij(guild.id, d.inviteCode);
  await guild.invites.delete?.(d.inviteCode, 'Link nie jest już potrzebny').catch(() => {});
}

async function nowa(i, kind) {
  return tickets.zalozZFormularza(i, kind, async () => {
    const { blad, dane, partner, kupuje } = await zOkienka(i, kind, i.user.id);
    if (blad) return { stop: blad };
    let d = null;
    return {
      partnerId: partner?.id || null,
      partnerTag: partner?.user.username || '',
      przedKarta: async (t, ch) => {
        d = await Deal.create({
          guildId: i.guildId, code: t.code, kind, channelId: ch.id, authorId: i.user.id, ...stronyZ(kupuje, i.user.id, partner?.id || null), ...dane,
          stage: partner ? 'terms' : 'partner', inviteCode: partner ? '' : await nowyLink(i.guild),
        });
      },
      poKarcie: async () => {
        await wpis(i.guild, d, kind === 'swap' ? 'Nowa Wymiana' : 'Nowa Transakcja', [...wierszeStron(d), ...wierszeKwot(d)], { user: i.user });
        await pokazKrok(i.guild, d._id);
        if (partner) await zaprosNaPv(i.guild, d, partner.id);
        odswiezPanele(i.guild);
      },
    };
  });
}

// ───────────── DRUGA STRONA ─────────────
const zaprosNaPv = (guild, d, uid) =>
  tickets.pv(guild, uid, ui.panel({
    title: 'Zaproszenie Do Transakcji',
    small: true,
    blocks: [`${ui.quote(`${at(d.authorId)} **zaprasza Cię** do transakcji z naszym __middlemanem__.`, e('umowa'))}\n\n${ui.row('Przedmiot', ui.code(T.przedmiot(d)), e('paczka'))}\n${ui.row(d.kind === 'swap' ? 'Wartość' : 'Kwota', zl(d.amountGr), e('pieniadze'))}`],
    rows: tickets.przejdz(d),
  }));
// ticket po zmianie drugiej strony: dostęp, nazwa kanału, karta
async function ustawPartnera(guild, d, member) {
  const t = await Ticket.findOneAndUpdate({ guildId: guild.id, code: d.code, status: 'open' }, { $set: { partnerId: member.id, partnerTag: member.user.username }, $pull: { members: member.id } }, { new: true });
  const ch = t && (await guild.channels.fetch(t.channelId).catch(() => null));
  if (!ch) return;
  tickets.zapamietaj(t);
  await klodka.zastosuj(guild, ch, t, tickets.typ(t.type).chEmoji);
}
async function dolacz(guild, d, member) {
  const n = await T.przejdz(d, 'partner', 'terms', { [d.buyerId ? 'sellerId' : 'buyerId']: member.id });
  if (!n) return null;
  await ustawPartnera(guild, n, member);
  await odswiezKarte(guild, n);
  await pokazKrok(guild, n._id);
  await zaprosNaPv(guild, n, member.id);
  await skasujLink(guild, n);
  await wpis(guild, n, 'Druga Strona Dołączyła', wierszeStron(n), { user: member.user });
  return n;
}
// wejście na serwer przez link z ticketa (modules/invites.js) → transakcja albo null
async function poLinku(member, kod) {
  const d = kod && (await Deal.findOne({ guildId: member.guild.id, inviteCode: kod }));
  if (!d) return null;
  if (d.stage !== 'partner') return d;
  const { blad } = await sprawdzPartnera(member.guild, d.authorId, member.id);
  await (blad ? innyLink(member.guild, d, blad) : dolacz(member.guild, d, member));
  return d;
}
// link jest jednorazowy, a zużyła go osoba, która nie może być stroną (np. z listy oszustów) → nowy link na karcie i ostrzeżenie na tickecie
async function innyLink(guild, d, blad) {
  const n = await T.zmien(d, 'partner', { $set: { inviteCode: await nowyLink(guild) } }, { inviteCode: d.inviteCode });
  if (!n) return;
  await pokazKrok(guild, n._id);
  const ch = await guild.channels.fetch(n.channelId).catch(() => null);
  await ch?.send(ui.info([ui.quote(blad, e('uwaga'))], { title: 'Uwaga', color: ui.KOLORY.err, top: at(n.authorId), mentions: { users: [n.authorId] } }));
}

// ───────────── WOLNE TRANSAKCJE (kanał middlemanów) ─────────────
function pingiPuli(guild, wszyscy) {
  const dyzur = !wszyscy && ids.roleId(guild.id, 'duty');
  if (dyzur && guild.members.cache.some((m) => m.roles.cache.has(dyzur))) return [dyzur];
  return config.team.mm.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
}
async function kartaPuli(guild, d) {
  const id = ids.channelId(guild.id, 'pool');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  return { ch, msg: ch && d.poolMsgId ? await ch.messages.fetch(d.poolMsgId).catch(() => null) : null };
}
async function doPuli(guild, d, { wszyscy = false } = {}) {
  const { ch, msg } = await kartaPuli(guild, d);
  if (!ch) return;
  const roles = pingiPuli(guild, wszyscy);
  const nowaKarta = await ch.send(
    ui.panel({
      title: 'Nowa Transakcja',
      emoji: d.kind === 'swap' ? '🔁' : undefined,
      blocks: [`${ui.quote(d.kind === 'swap' ? '**Wymiana** czeka na __middlemana__.' : '**Transakcja** czeka na __middlemana__.', e(d.kind === 'swap' ? 'wymiana' : 'umowa'))}\n\n${wierszeKwot(d).join('\n')}`],
      rows: [ui.buttons(ui.button(`mm:take:${d.code}`, 'Przejmij Transakcję', e('tarcza'), 'green'), ui.linkButton(T.link(d), 'Przejdź Do Ticketa', e('ticket')))],
      top: roles.map((r) => `<@&${r}>`).join(' ') || undefined,
      mentions: { roles },
    }),
  );
  await Deal.updateOne({ _id: d._id }, { poolMsgId: nowaKarta.id });
  if (msg) await msg.delete().catch(() => {});
}
// transakcja ma middlemana (zostaje jedna linijka) albo już jej nie ma (karta znika)
async function zPuli(guild, d) {
  if (!d.poolMsgId) return;
  const { msg } = await kartaPuli(guild, d);
  await Deal.updateOne({ _id: d._id }, { poolMsgId: null });
  if (!msg) return;
  await (d.mmId ? msg.edit({ ...ui.slad(`${ui.code(d.code)} **prowadzi** ${at(d.mmId)} - ${ui.ts(ui.now(), 't')}`, e('middleman')), attachments: [] }) : msg.delete()).catch(() => {});
}
async function przejmijZPuli(i, code) {
  const STOP = (tresc, rodzaj = 'err') => i.reply(ODP(tresc, rodzaj));
  if (!ids.isMm(i.member)) return STOP(config.texts.errors.noMm);
  const t = await Ticket.findOne({ guildId: i.guildId, code, status: 'open' });
  if (!t) return STOP('Ta transakcja jest **już** __nieaktualna__.', 'info');
  if (t.claimedBy) return STOP(`Tę transakcję **prowadzi** już ${at(t.claimedBy)}.`, 'info');
  const stop = await tickets.odmowaPrzejecia(i.guild, i.member, t);
  if (stop) return STOP(stop);
  await i.deferReply({ flags: ui.EPH });
  const ch = await i.guild.channels.fetch(t.channelId).catch(() => null);
  if (!ch) return i.editReply(ui.forEdit(ODP('Ta transakcja jest **już** __nieaktualna__.', 'info')));
  const odp = await tickets.zmienOpiekuna(i, t, true, ch);
  return i.editReply(ui.forEdit(odp || ODP(`**Prowadzisz:** <#${t.channelId}>`, 'ok', 'Transakcja')));
}

// ───────────── PRZEJŚCIA ─────────────
// obie strony się zgodziły: jest middleman → wpłata (wymiana bez prowizji → od razu przedmioty), nie ma → szukamy
const poWarunkach = (d) => (!d.mmId ? 'claim' : d.kind === 'swap' && !d.payInGr ? 'collect' : 'pay');
async function akceptuj(guild, d, uid) {
  const x = await T.zmien(d, 'terms', { $addToSet: { accepted: uid } });
  if (!x) return;
  const strony = T.strony(x);
  if (!strony.every((s) => x.accepted.includes(s))) return void (await pokazKrok(guild, x._id));
  const n = await T.przejdz(x, 'terms', poWarunkach(x), {}, { accepted: { $all: strony } });
  if (!n) return;
  await pokazKrok(guild, n._id);
  if (n.stage === 'claim') await doPuli(guild, n);
}

// zmiana warunków: tylko przed wpłatą, po niej obie strony akceptują je od nowa
async function zmienWarunki(i, d, { dane, partner, kupuje }) {
  const partnerId = partner?.id || T.drugaStrona(d, d.authorId);
  const strony = stronyZ(kupuje, d.authorId, partnerId);
  const nowe = { ...dane, ...strony };
  if (Object.entries(nowe).every(([k, v]) => d[k] === v)) return 'Warunki są **takie same** jak __wcześniej__.';
  const n = await Deal.findOneAndUpdate(
    { _id: d._id, stage: { $in: ['terms', 'claim', 'pay'] }, paidClaimAt: null, 'dispute.at': null },
    { $set: { ...nowe, stage: 'terms', stageAt: new Date(), reminders: 0, accepted: [], ...PUSTA_WPLATA } },
    { new: true, runValidators: true },
  );
  if (!n) return 'Warunków **nie da się** już __zmienić__.';
  if (d.stage === 'claim') await zPuli(i.guild, { ...n.toObject(), mmId: null });
  if (partner && !T.strony(d).includes(partner.id)) {
    await ustawPartnera(i.guild, n, partner);
    await zaprosNaPv(i.guild, n, partner.id);
  }
  await zaDuzoNaLimit(i.guild, n, i.user.id);
  await odswiezKarte(i.guild, n);
  await pokazKrok(i.guild, n._id, { nowa: true, slad: ui.slad(`**Warunki** zmienione przez ${at(i.user.id)} - ${ui.ts(ui.now(), 't')}`, e('olowek')) });
  await wpis(i.guild, n, 'Zmienione Warunki', [ui.row('Zmienia', at(i.user.id), e('osoba')), ...wierszeStron(n), ...wierszeKwot(n)], { user: i.user });
  odswiezPanele(i.guild);
  return null;
}
// nowa kwota nie mieści się w limicie middlemana → transakcja szuka kogoś z wyższym
async function zaDuzoNaLimit(guild, d, by) {
  const s = d.mmId && (await middlemani.aktywny(guild.id, d.mmId));
  if (!s || (await middlemani.trzyma(guild.id, d.mmId)).gr <= s.limitGr) return;
  const t = await ticketDla(d);
  const ch = t && (await guild.channels.fetch(t.channelId).catch(() => null));
  if (ch) await tickets.przejmij(guild, ch, t, null, by);
}

// przed wpłatą: nikt nic nie traci, więc po prostu kończymy
async function anuluj(guild, d, { by = null, reason = '', karta: zKarta = true } = {}) {
  const n = await T.przejdz(d, Deal.PRZED, 'cancelled', { doneAt: new Date(), endReason: reason.slice(0, 200) }, { paidClaimAt: null });
  if (!n) return null;
  if (zKarta) await pokazKrok(guild, n._id);
  await rozlicz(guild, n._id, by);
  return n;
}
async function zakoncz(guild, d, { auto = false } = {}) {
  const n = await T.przejdz(d, ['sent', 'deliver'], 'done', { doneAt: new Date(), auto });
  if (!n) return null;
  await pokazKrok(guild, n._id);
  await rozlicz(guild, n._id);
  return n;
}
async function zwrocone(guild, d, { auto = false } = {}) {
  const n = await T.przejdz(d, ['refund', 'refundSent'], 'refunded', { doneAt: new Date(), auto });
  if (!n) return null;
  await pokazKrok(guild, n._id);
  await rozlicz(guild, n._id);
  return n;
}

// koniec transakcji: zarobek, legit check, rangi, logi, sprzątanie danych i zamknięcie ticketa.
// Każda część robi się najwyżej raz, a gdy bot padnie w połowie – dokończy ją tick (finalized dopiero na samym końcu).
const TYTUL_KONCA = { done: 'Transakcja Zakończona', cancelled: 'Transakcja Anulowana', refunded: 'Zwrot Zakończony' };
const rozlicz = (guild, id, by = null) =>
  kolejno(`koniec:${id}`, async () => {
    const d = await Deal.findById(id);
    if (!d || !T.koniec(d) || d.finalized) return;
    if (d.stage === 'done') {
      await middlemani.zapiszZarobek(guild, d);
      await require('./lc.js').wystaw(guild, d);
      for (const uid of T.strony(d)) await require('./client.js').nadajRange(guild, uid);
    }
    await zPuli(guild, { ...d.toObject(), mmId: null });
    if (d.stage === 'cancelled') await skasujLink(guild, d);
    const t = await ticketDla(d);
    if (t && !t.closeAt) await tickets.zaplanujZamkniecie(guild, t, { cicho: true, delaySec: D.closeAfterMin * 60, reason: TYTUL_KONCA[d.stage] });
    // danych do przelewów i kodów nie trzymamy ani chwili dłużej, niż trzeba
    await Deal.updateOne({ _id: d._id }, { $set: { finalized: true, payCode: '', 'pay.value': '', 'payout.value': '' } });
    const czas = d.doneAt.getTime() - d.createdAt.getTime();
    await wpis(guild, d, TYTUL_KONCA[d.stage], [
      ...wierszeStron(d),
      d.mmId ? ui.row('Middleman', at(d.mmId), e('middleman')) : null,
      ...wierszeKwot(d),
      d.method ? ui.row('Metoda', ui.code(ustawienia.nazwaMetody(d.method)), e('karta')) : null,
      by ? ui.row('Kończy', at(by), e('osoba')) : null,
      d.decidedBy ? ui.row('Decyzja', at(d.decidedBy), e('waga')) : null,
      d.endReason ? ui.row('Powód', ui.code(d.endReason), e('info')) : null,
      ui.row('Czas', ui.code(ui.trwanie(czas)), e('zegar')),
    ], { color: d.stage === 'done' ? ui.KOLORY.ok : undefined });
    if (d.stage === 'done' && d.feeGr) {
      const mm = await middlemani.saldo(guild.id, d.mmId);
      await log(guild, 'finanse', 'Prowizja', [ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ui.row('Middleman', at(d.mmId), e('middleman')), ui.row('Prowizja', zl(d.feeGr), e('procent')), ui.row('Do Oddania Łącznie', zl(mm.oddacGr), e('portfel'))]);
    }
    odswiezPanele(guild);
    for (const k of ['kadra', 'settlements']) registry.refreshSoon(guild, k);
  });

// ───────────── SPÓR ─────────────
const SPORNE = ['pay', ...Deal.DEPOZYT];
async function otworzSpor(guild, d, user, reason, pliki = []) {
  const n = await Deal.findOneAndUpdate(
    { _id: d._id, stage: { $in: SPORNE }, 'dispute.at': null },
    { $set: { dispute: { at: new Date(), by: user.id, reason: reason.slice(0, 500) }, reminders: 0 } },
    { new: true, runValidators: true },
  );
  if (!n) return null;
  const proofs = await dowody(guild, n, 'Dowody Do Sporu', user, pliki);
  await pokazKrok(guild, n._id);
  await wpis(guild, n, 'Spór Otwarty', [ui.row('Zgłasza', kto(user), e('osoba')), ui.row('Powód', ui.code(reason), e('info')), d.mmId ? ui.row('Middleman', at(d.mmId), e('middleman')) : null, ui.row('Kwota', zl(n.amountGr), e('pieniadze')), proofs.length ? ui.row('Dowody', proofy.linki(proofs), e('aparat')) : null], { user, color: ui.KOLORY.err });
  odswiezPanele(guild);
  return n;
}
const DECYZJE = { resume: 'Transakcja Wznowiona', seller: 'Wypłata Dla Sprzedającego', buyer: 'Zwrot', cancel: 'Transakcja Anulowana' };
async function decyzja(guild, d, co, user, reason) {
  const krok = d.stage;
  const zmiany = {
    resume: { stage: krok },
    seller: { stage: 'payout', decidedBy: user.id, ...(krok === 'payout' || krok === 'sent' ? {} : { payout: { name: '', value: '' } }) },
    buyer: { stage: 'refund', decidedBy: user.id, endReason: reason || 'Decyzja administracji', ...(krok === 'refund' || krok === 'refundSent' ? {} : { payout: { name: '', value: '' } }) },
    cancel: { stage: 'cancelled', decidedBy: user.id, endReason: reason || 'Decyzja administracji', doneAt: new Date() },
  }[co];
  if (!zmiany || (co === 'seller' && (d.kind === 'swap' || krok === 'pay')) || (co === 'cancel') !== (krok === 'pay' && co !== 'resume')) return null;
  const n = await Deal.findOneAndUpdate({ _id: d._id, stage: krok, 'dispute.at': { $ne: null } }, { $set: { ...zmiany, 'dispute.at': null, decision: reason.slice(0, 300), stageAt: new Date(), reminders: 0 } }, { new: true, runValidators: true });
  if (!n) return null;
  await pokazKrok(guild, n._id);
  await wpis(guild, n, 'Spór Zakończony', [ui.row('Decyzja', ui.code(DECYZJE[co]), e('waga')), ui.row('Podejmuje', at(user.id), e('korona')), reason ? ui.row('Uzasadnienie', ui.code(reason), e('info')) : null, ui.row('Zgłoszenie', `${at(d.dispute.by)} ${ui.code(d.dispute.reason)}`, e('uwaga'))], { user });
  if (co === 'cancel') await rozlicz(guild, n._id, user.id);
  odswiezPanele(guild);
  return n;
}
// screeny → #dowody, linki zostają przy transakcji
async function dowody(guild, d, tytul, user, pliki) {
  if (!pliki.length) return [];
  const proofs = await proofy.zapisz(guild, tytul, [ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ui.row('Dodaje', kto(user), e('osoba')), ui.row('Kwota', zl(d.amountGr), e('pieniadze'))], pliki, { user });
  if (proofs.length) await Deal.updateOne({ _id: d._id }, { $push: { proofs: { $each: proofs, $slice: -20 } } });
  return proofs;
}

// ───────────── DANE DO WYPŁATY / ZWROTU ─────────────
const maska = (v) => `••• ${String(v).replace(/\s+/g, '').slice(-4)}`;
const okienkoDanych = () =>
  ui.modal('mm:payoutM', 'Dane Do Przelewu', [
    { id: 'method', label: 'Metoda', type: 'select', placeholder: 'Wybierz metodę...', options: paydata.POLA.map((p) => ({ label: p.nazwa, value: p.id, emoji: e(p.emoji) })) },
    { id: 'value', label: 'Dane', placeholder: 'np. 123 456 789 albo numer konta i odbiorca', max: 160 },
    { id: 'save', label: 'Zapamiętać Te Dane Na Przyszłość?', type: 'select', placeholder: 'Wybierz z listy...', options: [{ label: 'Tak', value: 'tak', default: true }, { label: 'Nie', value: 'nie' }] },
  ]);
async function ustawWyplate(guild, d, name, value) {
  const n = await T.zmien(d, ['payout', 'refund'], { $set: { payout: { name, value: value.slice(0, 300) }, stageAt: new Date(), reminders: 0 } });
  if (n) await pokazKrok(guild, n._id);
  return n;
}

// ───────────── SPRAWDŹ STRONY (obsługa) ─────────────
async function widokStron(guild, d) {
  const blok = async (uid, s) => {
    const m = await guild.members.fetch(uid).catch(() => null);
    const u = m?.user || (await guild.client.users.fetch(uid).catch(() => null));
    const [{ ile }, spory, ostrzezenia, oszust] = await Promise.all([T.klient(guild.id, uid), T.spory(guild.id, uid), Warn.countDocuments({ guildId: guild.id, userId: uid, active: true, expiresAt: { $gt: new Date() } }), Scammer.exists({ guildId: guild.id, userId: uid })]);
    return [
      ui.sekcja(e('osoba'), `${T.nazwaStrony(d, s)}:`),
      ui.row('Ping', at(uid), e('dzwonek')),
      u ? ui.row('Konto Założone', ui.ts(u.createdTimestamp / 1000), e('kalendarz')) : null,
      ui.row('Na Serwerze', m ? `od ${ui.ts(m.joinedTimestamp / 1000)}` : '**__nie ma__** tej osoby', e('dom')),
      ui.row('Udane Transakcje', ui.code(ile), e('legit')),
      spory ? ui.row('Zgłoszone Problemy', ui.code(spory), e('waga')) : null,
      ostrzezenia ? ui.row('Ostrzeżenia', ui.code(ostrzezenia), e('uwaga')) : null,
      oszust ? ui.row('Lista Oszustów', '**__tak__**', e('oszust')) : null,
    ].filter(Boolean).join('\n');
  };
  const bloki = [];
  for (const s of ['buyer', 'seller']) if (d[`${s}Id`]) bloki.push(...(bloki.length ? ['sep'] : []), await blok(d[`${s}Id`], s));
  return ui.panel({ title: 'Sprawdź Strony', blocks: bloki, ephemeral: true });
}

// ───────────── KTO MOŻE CO KLIKNĄĆ ─────────────
const prowadzi = (i, d) => (i.user.id === d.mmId || ids.isAdmin(i.member)) && !T.strona(d, i.user.id);
const obslugaTicketu = (i, d) => !T.strona(d, i.user.id) && (prowadzi(i, d) || (!d.mmId && (ids.isMm(i.member) || ids.isStaff(i.member))));
const nazwaPlatnika = (d) => (d.kind === 'swap' ? 'osoba, która pokrywa prowizję' : 'kupujący');
const KTO = {
  autor: (i, d) => (i.user.id === d.authorId || obslugaTicketu(i, d) ? null : 'Ten krok wykonuje **osoba**, która otworzyła __ticket__.'),
  strona: (i, d) => (T.strona(d, i.user.id) ? null : 'Ten krok wykonują **strony** __transakcji__.'),
  stronaAlboObsluga: (i, d) => (T.strona(d, i.user.id) || obslugaTicketu(i, d) ? null : 'Ten krok wykonują **strony** __transakcji__.'),
  platnik: (i, d) => (i.user.id === T.platnik(d) ? null : `Ten krok wykonuje **${nazwaPlatnika(d)}**.`),
  kupujacy: (i, d) => (i.user.id === d.buyerId ? null : 'Ten krok wykonuje **kupujący**.'),
  sprzedajacy: (i, d) => (i.user.id === d.sellerId ? null : 'Ten krok wykonuje **sprzedający**.'),
  odbiorca: (i, d) => (i.user.id === (['refund', 'refundSent'].includes(d.stage) ? d.buyerId : d.sellerId) ? null : `Ten krok wykonuje **${['refund', 'refundSent'].includes(d.stage) ? 'kupujący' : 'sprzedający'}**.`),
  mm: (i, d) => (prowadzi(i, d) ? null : T.strona(d, i.user.id) && ids.isMm(i.member) ? 'Nie możesz **prowadzić** własnej __transakcji__.' : 'Ten krok wykonuje **middleman**.'),
  admin: (i, d) => (!ids.isAdmin(i.member) ? config.texts.errors.noAdmin : T.strona(d, i.user.id) ? 'We **własnej** transakcji nie podejmiesz __decyzji__.' : null),
};
// po okienku otwartym z karty wystarczy sama karta; z prywatnego menu – jedno zdanie zamiast menu
const prywatna = (i) => Boolean(i.message?.flags?.has?.(64));
const powiedz = (i, tresc, rodzaj = 'ok') => (prywatna(i) ? i.editReply(ui.forEdit(ODP(tresc, rodzaj))) : rodzaj === 'ok' ? null : i.followUp(ODP(tresc, rodzaj)));
const SPOZNIONY = 'Ten krok jest **już** __za nami__.';
const plikiPola = (label) => ({ id: 'file', label, type: 'file', required: false, maxValues: 3 });

// akcja → { kto, krok: karty, na których działa, zrob(i, d) }
const AKCJE = {
  // ── druga strona
  partner: { kto: 'autor', krok: ['partner'], zrob: (i) => i.showModal(ui.modal('mm:partnerM', 'Druga Strona', [{ id: 'user', label: 'Druga Strona', type: 'user', maxValues: 1, placeholder: 'Wybierz drugą stronę...' }])) },
  partnerM: {
    kto: 'autor', krok: ['partner'],
    zrob: async (i, d) => {
      const { blad, member } = await sprawdzPartnera(i.guild, d.authorId, ui.osoby(i, 'user')[0]);
      if (blad) return i.reply(ODP(blad, 'err'));
      await i.deferUpdate();
      return (await dolacz(i.guild, d, member)) ? null : powiedz(i, SPOZNIONY, 'info');
    },
  },
  // ── warunki
  accept: {
    kto: 'strona', krok: ['terms'],
    zrob: async (i, d) => {
      if (d.accepted.includes(i.user.id)) return i.reply(ODP('**Masz już** zaakceptowane __warunki__. Czekamy na drugą stronę.', 'info'));
      await i.deferUpdate();
      return akceptuj(i.guild, d, i.user.id);
    },
  },
  edit: { kto: 'strona', krok: ['terms'], zrob: (i, d) => i.showModal(ui.modal('mm:editM', 'Zmień Warunki', pola(d.kind, d, { osoba: i.user.id === d.authorId }))) },
  editM: {
    kto: 'stronaAlboObsluga', krok: ['terms', 'claim', 'pay:method', 'pay:data'],
    zrob: async (i, d) => {
      const w = await zOkienka(i, d.kind, d.authorId);
      if (w.blad) return i.reply(ODP(w.blad, 'err'));
      await i.deferUpdate();
      const blad = await zmienWarunki(i, d, w);
      return powiedz(i, blad || '**Warunki** zostały __zmienione__.', blad ? 'info' : 'ok');
    },
  },
  reject: { kto: 'strona', krok: ['terms'], zrob: (i) => i.showModal(ui.modal('mm:rejectM', 'Odrzuć Warunki', [{ id: 'reason', label: 'Powód (Opcjonalnie)', placeholder: 'np. inna kwota, niż ustalaliśmy', required: false, max: 150 }])) },
  rejectM: {
    kto: 'stronaAlboObsluga', krok: ['partner', 'terms', 'claim', 'pay:method', 'pay:data'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const powod = ui.clean(ui.wartosc(i, 'reason'));
      const n = await anuluj(i.guild, d, { by: i.user.id, reason: powod || (T.strona(d, i.user.id) ? 'Warunki odrzucone' : '') });
      return powiedz(i, n ? '**Transakcja** została __anulowana__.' : SPOZNIONY, n ? 'ok' : 'info');
    },
  },
  // ── wpłata
  mydata: { kto: 'mm', krok: ['pay:method'], zrob: async (i, d) => (i.user.id === d.mmId ? i.showModal(paydata.okienko('mm:mydataM', await paydata.wplaty.pobierz(i.guildId, i.user.id), 'Dane Do Wpłat')) : i.reply(ODP(`Swoje dane uzupełnia ${at(d.mmId)}.`, 'info'))) },
  mydataM: {
    kto: 'mm', krok: ['pay:method'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      await paydata.wplaty.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
      return daneMiddlemana(i.guild, d.mmId);
    },
  },
  method: {
    kto: 'platnik', krok: ['pay:method'],
    zrob: async (i, d) => {
      const m = (await kroki.metodyWplaty(d)).find((x) => x.id === i.values[0]);
      if (!m) {
        await i.reply(ODP('Ta metoda jest **chwilowo** __niedostępna__.', 'err'));
        return pokazKrok(i.guild, d._id);
      }
      await i.deferUpdate();
      const pole = paydata.dlaMetody(m.id);
      const dane = m.code ? null : await paydata.wplaty.pobierz(i.guildId, d.mmId);
      const n = await T.zmien(d, 'pay', { $set: { method: m.id, surchargeGr: ustawienia.doplata(d.payInGr, m), pay: m.code ? { name: '', value: '' } : { name: pole.nazwa, value: dane[pole.id] }, payMissed: false } }, { paidClaimAt: null });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      return odswiezKarte(i.guild, n);
    },
  },
  methodNo: {
    kto: 'platnik', krok: ['pay:data'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await T.zmien(d, 'pay', { $set: PUSTA_WPLATA }, { paidClaimAt: null });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      return odswiezKarte(i.guild, n);
    },
  },
  paid: {
    kto: 'platnik', krok: ['pay:data'],
    zrob: (i, d) => {
      const m = ustawienia.metoda(d.guildId, d.method);
      return i.showModal(m?.code ? ui.modal('mm:paidM', m.code, [{ id: 'code', label: m.code, placeholder: 'np. 0123 4567 8901 2345', max: 100, min: 4 }]) : ui.modal('mm:paidM', 'Wysłano Płatność', [plikiPola('Potwierdzenie Przelewu (Opcjonalnie)')]));
    },
  },
  paidM: {
    kto: 'platnik', krok: ['pay:data'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await T.zmien(d, 'pay', { $set: { paidClaimAt: new Date(), payMissed: false, payCode: ui.clean(ui.wartosc(i, 'code')).slice(0, 200), stageAt: new Date(), reminders: 0 } }, { paidClaimAt: null, method: d.method });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      const proofs = await dowody(i.guild, n, 'Potwierdzenie Wpłaty', i.user, ui.pliki(i, 'file'));
      return wpis(i.guild, n, 'Wpłata Zgłoszona', [ui.row('Wpłaca', kto(i.user), e('osoba')), ui.row('Kwota Wpłaty', zl(T.doWplaty(n)), e('pieniadze')), ui.row('Metoda', ui.code(ustawienia.nazwaMetody(n.method)), e('karta')), ui.row('Middleman', at(n.mmId), e('middleman')), proofs.length ? ui.row('Dowody', proofy.linki(proofs), e('aparat')) : null], { user: i.user });
    },
  },
  got: {
    kto: 'mm', krok: ['pay:check'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await T.przejdz(d, 'pay', d.kind === 'swap' ? 'collect' : 'deposit', { depositAt: new Date(), payCode: '', payMissed: false }, { paidClaimAt: { $ne: null } });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      odswiezPanele(i.guild);
      return wpis(i.guild, n, n.kind === 'swap' ? 'Prowizja Wpłacona' : 'Środki Zabezpieczone', [ui.row('Potwierdza', kto(i.user), e('middleman')), ui.row('Kwota Wpłaty', zl(T.doWplaty(n)), e('depozyt'))], { user: i.user });
    },
  },
  notgot: {
    kto: 'mm', krok: ['pay:check'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await T.zmien(d, 'pay', { $set: { paidClaimAt: null, payMissed: true, payCode: '', stageAt: new Date(), reminders: 0 } }, { paidClaimAt: { $ne: null } });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      return wpis(i.guild, n, 'Wpłata Nie Dotarła', [ui.row('Sprawdza', kto(i.user), e('middleman')), ui.row('Kwota Wpłaty', zl(T.doWplaty(n)), e('pieniadze'))], { user: i.user });
    },
  },
  show: {
    kto: 'mm', krok: ['pay:check', 'payout:send', 'refund:send'],
    zrob: (i, d) => {
      const wplata = d.stage === 'pay';
      const nazwa = wplata ? ustawienia.metoda(d.guildId, d.method)?.code || 'Kod' : d.payout.name;
      const wartosc = wplata ? d.payCode : d.payout.value;
      return i.reply(ui.panel({ title: wplata ? 'Wpłata' : d.stage === 'refund' ? 'Zwrot' : 'Dane Do Wypłaty', blocks: [[ui.row(nazwa, ui.code(wartosc), e('karta')), ui.row('Kwota', zl(wplata || d.stage === 'refund' ? T.doWplaty(d) : d.payOutGr), e('pieniadze')), wplata ? null : ui.row('Tytuł Przelewu', ui.code(d.code), e('hashtag'))].filter(Boolean).join('\n')], ephemeral: true }));
    },
  },
  // ── odbiór przedmiotu
  received: {
    kto: 'strona', krok: ['deposit', 'deliver'],
    zrob: (i, d) => {
      if (d.kind === 'mm' && i.user.id !== d.buyerId) return i.reply(ODP(KTO.kupujacy(i, d), 'err'));
      if (d.received.includes(i.user.id)) return i.reply(ODP('**Odbiór** masz już __potwierdzony__. Czekamy na drugą stronę.', 'info'));
      return i.reply(
        ui.panel({
          title: 'Potwierdzenie Odbioru',
          blocks: [ui.zaczepka({ body: '**Czy** przedmiot jest już u Ciebie i __wszystko się zgadza__?', cta: '**Potwierdzenia** odbioru __nie da się__ cofnąć!' }, 'paczka')],
          rows: [ui.buttons(ui.button('mm:receivedOk', 'Tak, Potwierdzam Odbiór', e('tak'), 'green'))],
          ephemeral: true,
        }),
      );
    },
  },
  receivedOk: {
    kto: 'strona', krok: ['deposit', 'deliver'],
    zrob: async (i, d) => {
      if (d.kind === 'mm' && i.user.id !== d.buyerId) return i.reply(ODP(KTO.kupujacy(i, d), 'err'));
      await i.deferUpdate();
      const n = d.kind === 'mm' ? await T.przejdz(d, 'deposit', 'payout') : await T.zmien(d, 'deliver', { $addToSet: { received: i.user.id }, $set: { stageAt: new Date(), reminders: 0 } }, { received: { $ne: i.user.id } });
      await i.editReply(ui.forEdit(n ? ODP('**Odbiór** został __potwierdzony__.') : ODP(SPOZNIONY, 'info')));
      if (!n) return null;
      await wpis(i.guild, n, 'Odbiór Potwierdzony', [ui.row('Potwierdza', kto(i.user), e('osoba'))], { user: i.user });
      if (n.kind === 'swap' && T.strony(n).every((x) => n.received.includes(x))) return zakoncz(i.guild, n);
      return pokazKrok(i.guild, n._id);
    },
  },
  // ── wypłata i zwrot
  payout: {
    kto: 'odbiorca', krok: ['payout:data', 'payout:send', 'refund:data', 'refund:send'],
    zrob: async (i) => {
      const d = await paydata.wyplaty.pobierz(i.guildId, i.user.id);
      const dane = paydata.zapisane(d);
      if (!dane.length) return i.showModal(okienkoDanych());
      return i.reply(
        ui.panel({
          title: 'Dane Do Wypłaty',
          blocks: [ui.zaczepka({ body: '**Gdzie** mamy wysłać __środki__?', cta: '**Wybierz** zapisane dane albo podaj __nowe__, poniżej!' }, 'karta')],
          rows: [ui.select('mm:payoutS', 'Wybierz dane do przelewu...', [...dane.map((p) => ({ label: `${p.nazwa} (${maska(d[p.id])})`, value: p.id, emoji: e(p.emoji) })), { label: 'Inne Dane', value: 'nowe', emoji: e('plus') }])],
          ephemeral: true,
        }),
      );
    },
  },
  payoutS: {
    kto: 'odbiorca', krok: ['payout:data', 'payout:send', 'refund:data', 'refund:send'],
    zrob: async (i, d) => {
      if (i.values[0] === 'nowe') return i.showModal(okienkoDanych());
      const pole = paydata.pole(i.values[0]);
      const wartosc = pole && (await paydata.wyplaty.pobierz(i.guildId, i.user.id))?.[pole.id];
      await i.deferUpdate();
      const n = wartosc && (await ustawWyplate(i.guild, d, pole.nazwa, wartosc));
      return i.editReply(ui.forEdit(n ? ODP('**Dane** trafiły do __middlemana__.') : ODP(SPOZNIONY, 'info')));
    },
  },
  payoutM: {
    kto: 'odbiorca', krok: ['payout:data', 'payout:send', 'refund:data', 'refund:send'],
    zrob: async (i, d) => {
      const pole = paydata.pole(ui.wartosc(i, 'method'));
      const wartosc = String(ui.wartosc(i, 'value') || '').replace(/[`\s]+/g, ' ').trim().slice(0, 160);
      if (!pole || wartosc.length < 3) return i.reply(ODP('**Wpisz** pełne dane do __przelewu__.', 'err'));
      await i.deferUpdate();
      if (ui.wartosc(i, 'save') === 'tak') await paydata.wyplaty.zapisz(i.guildId, i.user.id, { [pole.id]: wartosc });
      const n = await ustawWyplate(i.guild, d, pole.nazwa, wartosc);
      return powiedz(i, n ? '**Dane** trafiły do __middlemana__.' : SPOZNIONY, n ? 'ok' : 'info');
    },
  },
  sent: { kto: 'mm', krok: ['payout:send', 'refund:send'], zrob: (i, d) => i.showModal(ui.modal('mm:sentM', d.stage === 'refund' ? 'Zwrot Wysłany' : 'Wypłata Wysłana', [plikiPola('Potwierdzenie Przelewu (Opcjonalnie)')])) },
  sentM: {
    kto: 'mm', krok: ['payout:send', 'refund:send'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const zwrot = d.stage === 'refund';
      const n = await T.przejdz(d, d.stage, zwrot ? 'refundSent' : 'sent', {}, { 'payout.value': { $ne: '' } });
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      const proofs = await dowody(i.guild, n, zwrot ? 'Potwierdzenie Zwrotu' : 'Potwierdzenie Wypłaty', i.user, ui.pliki(i, 'file'));
      return wpis(i.guild, n, zwrot ? 'Zwrot Wysłany' : 'Wypłata Wysłana', [ui.row('Wysyła', kto(i.user), e('middleman')), ui.row('Dla', at(zwrot ? n.buyerId : n.sellerId), e('osoba')), ui.row('Kwota', zl(zwrot ? T.doWplaty(n) : n.payOutGr), e('wyplata')), ui.row('Metoda', ui.code(n.payout.name), e('karta')), proofs.length ? ui.row('Dowody', proofy.linki(proofs), e('aparat')) : null], { user: i.user });
    },
  },
  paidout: {
    kto: 'odbiorca', krok: ['sent', 'refundSent'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      return d.stage === 'sent' ? zakoncz(i.guild, d) : zwrocone(i.guild, d);
    },
  },
  // ── wymiana przedmiotów
  item: {
    kto: 'mm', krok: ['collect'],
    zrob: async (i, d, uid) => {
      if (!T.strony(d).includes(uid)) return i.reply(ODP(config.texts.errors.old, 'info'));
      await i.deferUpdate();
      const n = await T.zmien(d, 'collect', { $addToSet: { collected: uid } }, { collected: { $ne: uid } });
      if (!n) return null;
      await wpis(i.guild, n, 'Przedmiot Zabezpieczony', [ui.row('Od', at(uid), e('osoba')), ui.row('Przedmiot', ui.code(uid === n.buyerId ? n.item : n.item2), e('paczka')), ui.row('Middleman', kto(i.user), e('middleman'))], { user: i.user });
      const strony = T.strony(n);
      const dalej = strony.every((x) => n.collected.includes(x)) && (await T.przejdz(n, 'collect', 'deliver', {}, { collected: { $all: strony } }));
      return pokazKrok(i.guild, (dalej || n)._id);
    },
  },
  returned: {
    kto: 'mm', krok: ['refund:items'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      return zwrocone(i.guild, d);
    },
  },
  // ── problem i spór
  problem: {
    kto: 'stronaAlboObsluga', krok: ['deposit', 'collect', 'deliver', 'sent', 'refundSent'],
    zrob: (i, d) => {
      // sprzedający może się po prostu wycofać – wtedy kupujący od razu dostaje zwrot, bez czekania na decyzję
      if (d.stage === 'deposit' && i.user.id === d.sellerId)
        return i.reply(
          ui.panel({
            title: 'Zgłoś Problem',
            blocks: [ui.zaczepka({ body: '**Rezygnujesz** z transakcji czy potrzebujesz __decyzji administracji__?', cta: '**Wybierz** jedną z opcji __**poniżej**__!' }, 'waga')],
            rows: [ui.buttons(ui.button('mm:giveup', 'Rezygnuję - Zwrot Dla Kupującego', e('zwrot')), ui.button('mm:problemNo', 'Zgłoś Problem', e('uwaga'), 'red'))],
            ephemeral: true,
          }),
        );
      return i.showModal(okienkoProblemu());
    },
  },
  problemNo: { kto: 'stronaAlboObsluga', krok: ['deposit'], zrob: (i) => i.showModal(okienkoProblemu()) },
  giveup: {
    kto: 'sprzedajacy', krok: ['deposit'],
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await T.przejdz(d, 'deposit', 'refund', { endReason: 'Sprzedający zrezygnował', payout: { name: '', value: '' } });
      await i.editReply(ui.forEdit(n ? ODP('**Kupujący** otrzyma __zwrot__ środków.') : ODP(SPOZNIONY, 'info')));
      if (!n) return null;
      await pokazKrok(i.guild, n._id);
      odswiezPanele(i.guild);
      return wpis(i.guild, n, 'Sprzedający Rezygnuje', [ui.row('Sprzedający', kto(i.user), e('osoba')), ui.row('Do Zwrotu', zl(T.doWplaty(n)), e('zwrot'))], { user: i.user });
    },
  },
  problemM: {
    kto: 'stronaAlboObsluga', krok: null,
    zrob: async (i, d) => {
      await i.deferUpdate();
      const n = await otworzSpor(i.guild, d, i.user, ui.clean(ui.wartosc(i, 'reason')), ui.pliki(i, 'file'));
      return powiedz(i, n ? '**Administracja** dostała Twoje __zgłoszenie__.' : 'Ta transakcja **nie może** teraz trafić do __sporu__.', n ? 'ok' : 'info');
    },
  },
  dec: { kto: 'admin', krok: ['dispute'], zrob: (i, d, co) => i.showModal(ui.modal(`mm:decM:${co}`, { resume: 'Wznów Transakcję', seller: 'Wypłać Sprzedającemu', buyer: d.kind === 'swap' ? 'Zwróć Przedmioty' : 'Zwróć Kupującemu', cancel: 'Anuluj Transakcję' }[co] || 'Decyzja', [{ id: 'reason', label: 'Uzasadnienie (Opcjonalnie)', placeholder: 'np. dowody potwierdzają przekazanie przedmiotu', required: false, max: 200 }])) },
  decM: {
    kto: 'admin', krok: ['dispute'],
    zrob: async (i, d, co) => {
      await i.deferUpdate();
      const n = await decyzja(i.guild, d, co, i.user, ui.clean(ui.wartosc(i, 'reason')));
      return n ? null : i.followUp(ODP(SPOZNIONY, 'info'));
    },
  },
};
const okienkoProblemu = () =>
  ui.modal('mm:problemM', 'Zgłoś Problem', [
    { id: 'reason', label: 'Co Się Stało?', style: 'paragraph', placeholder: 'np. przedmiot nie zgadza się z opisem', min: 5, max: 400 },
    plikiPola('Dowody (Opcjonalnie)'),
  ]);

async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (akcja === 'new') return nowa(i, a1 === 'swap' ? 'swap' : 'mm');
  if (akcja === 'take') return przejmijZPuli(i, a1);
  const A = AKCJE[akcja];
  const d = A && (await Deal.findOne({ guildId: i.guildId, channelId: i.channelId }));
  if (!d) return i.reply(ODP(config.texts.errors.old, 'info'));
  if (T.koniec(d)) return i.reply(ODP('Ta transakcja jest **już** __zakończona__.', 'info'));
  const odmowa = KTO[A.kto](i, d);
  if (odmowa) return i.reply(ODP(odmowa, 'err'));
  if (A.krok && !A.krok.includes(T.krok(d))) return i.reply(ODP(T.spor(d) ? '**Transakcja** jest __wstrzymana__ do decyzji administracji.' : SPOZNIONY, 'info'));
  return A.zrob(i, d, a1);
}

// middleman uzupełnił dane do wpłat (na tickecie albo w swoim panelu) → karty, które na nie czekają, dostają listę metod
async function daneMiddlemana(guild, mmId) {
  for (const d of await Deal.find({ guildId: guild.id, mmId, stage: 'pay', method: '', paidClaimAt: null, 'dispute.at': null })) await pokazKrok(guild, d._id, { nowa: true });
}

// ───────────── PODPIĘCIE POD TICKETY ─────────────
const hooki = (kind) => ({
  wlasneTerminy: true,
  sprawdz: async (i) => {
    if (ustawienia.wez(i.guildId, 'paused')) return config.texts.errors.paused;
    return (await Scammer.exists({ guildId: i.guildId, userId: i.user.id })) ? config.texts.errors.scammer : null;
  },
  pokaz: (i) => i.showModal(ui.modal(`mm:new:${kind}`, tickets.typ(kind).label, pola(kind))),
  karta,
  wezwanie: async (t) => {
    const d = await znajdz(t);
    const { users } = d ? T.kolej(d) : { users: [] };
    return users.length ? users : [t.userId, t.partnerId].filter(Boolean);
  },
  // Przejmij / Przekaż: tylko middleman, w ramach swojego limitu
  przejecie: async (guild, member, t) => {
    const d = await znajdz(t);
    if (!d || T.koniec(d)) return 'Ta transakcja jest **już** __zakończona__.';
    if (!ids.isMm(member)) return config.texts.errors.noMm;
    return middlemani.odmowaLimitu(guild, member, d);
  },
  poPrzejeciu: async (guild, ch, t, uid, by, bylo) => {
    const d = await znajdz(t);
    if (!d || T.koniec(d)) return;
    const wplata = d.stage === 'pay' && !d.paidClaimAt; // inna osoba = inne dane do wpłaty
    await Deal.updateOne({ _id: d._id }, { $set: { mmId: uid, ...(wplata ? PUSTA_WPLATA : {}) } });
    const n = { ...d.toObject(), mmId: uid };
    if (uid && d.stage === 'claim') await T.przejdz(d, 'claim', poWarunkach(n));
    if (!uid && wplata) await T.przejdz(d, 'pay', 'claim');
    await pokazKrok(guild, d._id, { nowa: Boolean(uid && bylo) });
    if (uid) await zPuli(guild, n);
    else if (['claim', 'pay'].includes(d.stage)) await doPuli(guild, await Deal.findById(d._id));
    odswiezPanele(guild);
  },
  // środki u middlemana → transakcję może przekazać tylko administracja i tylko komuś konkretnemu
  oddanie: async (member, t, naKogo) => {
    const d = await znajdz(t);
    if (!d || !T.maSrodki(d)) return null;
    if (!ids.isAdmin(member)) return '**Środki** są już u Ciebie, więc transakcję przekaże tylko __administracja__.';
    return naKogo ? null : 'Przy zabezpieczonych środkach wybierz w Ustawieniach **„Przekaż Ticketa”**.';
  },
  zamkniecie: async (member, t) => {
    const d = await znajdz(t);
    if (!d || T.koniec(d) || (!T.maSrodki(d) && !T.spor(d))) return null;
    if (!ids.isAdmin(member)) return { stop: '**Transakcja** trwa, więc ten ticket zamknie tylko __administracja__.' };
    return { uwaga: `**U middlemana** są środki z tej transakcji: ${zl(d.payInGr || d.amountGr)}. Zamknięcie ticketa zakończy ją **bez** __wypłaty i zwrotu__!`, przycisk: 'Zamknij Mimo To' };
  },
  przedZamknieciem: async (guild, t, { by, reason }) => {
    const d = await znajdz(t);
    if (d && !T.koniec(d)) await przerwij(guild, d, { by, reason: reason || 'Ticket zamknięty' });
  },
  poZamknieciu: async (guild, t) => {
    const d = await znajdz(t);
    if (d && !T.koniec(d)) await przerwij(guild, d, { by: t.closedBy, reason: t.closeReason || 'Kanał usunięty' });
  },
  opcje: async (member, t) => {
    const d = await znajdz(t);
    if (!d) return [];
    const trwa = !T.koniec(d);
    return [
      { label: 'Sprawdź Strony', value: 'sides', emoji: e('lupa') },
      trwa && T.przedWplata(d) && d.stage !== 'partner' && !T.spor(d) ? { label: 'Zmień Warunki', value: 'terms', emoji: e('olowek') } : null,
      trwa && SPORNE.includes(d.stage) && !T.spor(d) ? { label: 'Otwórz Spór', value: 'dispute', emoji: e('waga') } : null,
      trwa && T.przedWplata(d) && !T.spor(d) ? { label: 'Anuluj Transakcję', value: 'cancel', emoji: e('nie') } : null,
    ].filter(Boolean);
  },
  opcja: async (i, t, v) => {
    const d = await znajdz(t);
    if (!d) return null;
    if (v === 'sides') {
      await i.deferUpdate();
      return i.editReply(ui.forEdit(await widokStron(i.guild, d)));
    }
    if (v === 'terms') return i.showModal(ui.modal('mm:editM', 'Zmień Warunki', pola(d.kind, d)));
    if (v === 'dispute') return i.showModal(okienkoProblemu());
    if (v === 'cancel') return i.showModal(ui.modal('mm:rejectM', 'Anuluj Transakcję', [{ id: 'reason', label: 'Powód', placeholder: 'np. strony się rozmyśliły', max: 150 }]));
    return null;
  },
  transkrypt: async (t) => {
    const d = await znajdz(t);
    if (!d) return null;
    const wynik = { done: 'Zakończona', cancelled: 'Anulowana', refunded: 'Zwrot' }[d.stage] || 'W Toku';
    return {
      blok: [
        ui.sekcja(e(d.kind === 'swap' ? 'wymiana' : 'umowa'), 'Transakcja:'),
        ui.row('Wynik', ui.code(wynik), e({ done: 'tak', cancelled: 'nie', refunded: 'zwrot' }[d.stage] || 'zegar')),
        ...wierszeStron(d),
        ...wierszeKwot(d),
        d.method ? ui.row('Metoda', ui.code(ustawienia.nazwaMetody(d.method)), e('karta')) : null,
      ].filter(Boolean).join('\n'),
      wiersze: [ui.row('Przedmiot', ui.code(T.przedmiot(d)), e('paczka')), ui.row(d.kind === 'swap' ? 'Wartość' : 'Kwota', zl(d.amountGr), e('pieniadze'))],
      dane: [[d.kind === 'swap' ? 'Wartość' : 'Kwota', ui.zl(d.amountGr)], ['Wynik', wynik]],
    };
  },
});
tickets.rejestrujTyp('mm', hooki('mm'));
tickets.rejestrujTyp('swap', hooki('swap'));

// ticket zamknięty w trakcie transakcji (administracja albo skasowany kanał) → transakcja kończy się razem z nim
async function przerwij(guild, d, { by, reason }) {
  const zeSrodkami = T.maSrodki(d);
  const n = await Deal.findOneAndUpdate({ _id: d._id, stage: { $in: Deal.AKTYWNE } }, { $set: { stage: 'cancelled', stageAt: new Date(), doneAt: new Date(), endReason: reason.slice(0, 200), 'dispute.at': null } }, { new: true });
  if (!n) return;
  if (zeSrodkami)
    await log(guild, 'bezpieczenstwo', 'Ticket Zamknięty Ze Środkami', [ui.row('ID Transakcji', ui.code(n.code), e('hashtag')), by ? ui.row('Zamyka', at(by), e('korona')) : null, ...wierszeStron(n), n.mmId ? ui.row('Middleman', at(n.mmId), e('middleman')) : null, ui.row('Wpłacone', zl(T.doWplaty(n)), e('depozyt')), ui.row('Powód', ui.code(reason), e('info'))], { color: ui.KOLORY.err, ping: { roles: [ids.roleId(guild.id, 'admin')].filter(Boolean) } });
  await rozlicz(guild, n._id, by);
}

// ───────────── AUTOMATY ─────────────
// przypomnienia: po config.deals.remindH, a przy środkach w depozycie dodatkowo co holdRemindH – do skutku
const ilePrzypomnien = (d, h) => D.remindH.filter((x) => h >= x).length + (T.termin(d) ? 0 : Math.floor(h / D.holdRemindH));
async function przypomnij(guild, d, ile) {
  const r = await Deal.updateOne({ _id: d._id, stage: d.stage, reminders: d.reminders }, { reminders: ile });
  if (!r.modifiedCount) return;
  if (d.stage === 'claim') return void (await doPuli(guild, d, { wszyscy: true }));
  await pokazKrok(guild, d._id, { nowa: true }); // ta sama karta wraca na dół z pingiem
  const k = T.kolej(d);
  const doKiedy = T.termin(d);
  const tresc = `${ui.quote(`**Transakcja** ${ui.code(d.code)} czeka na __Twój krok__.`, e('zegar'))}${doKiedy ? `\n\n${ui.cta(`**Bez** niego anuluje się __sama__ ${ui.ts(doKiedy)}.`)}` : ''}`;
  for (const uid of [...k.users, ...(k.mm ? [d.mmId] : [])]) await tickets.pv(guild, uid, ui.panel({ title: 'Przypomnienie', small: true, blocks: [tresc], rows: tickets.przejdz(d) }));
  // ktoś trzyma środki i długo milczy → administracja ma o tym wiedzieć
  if (T.maSrodki(d) && ile > D.remindH.length)
    await log(guild, 'bezpieczenstwo', 'Transakcja Stoi', [ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ui.row('Middleman', at(d.mmId), e('middleman')), ui.row('Kwota', zl(d.amountGr), e('pieniadze')), ui.row('Czekamy Na', k.admin ? '**administrację**' : [...k.users, ...(k.mm ? [d.mmId] : [])].map(at).join(' '), e('klepsydra')), ui.row('Od', ui.ts(d.dispute?.at || d.stageAt), e('zegar'))], { rows: tickets.przejdz(d), ping: { roles: [ids.roleId(guild.id, 'admin')].filter(Boolean) } });
}
const POWODY = { partner: 'Druga strona nie dołączyła', terms: 'Warunki nie zostały zaakceptowane', pay: 'Brak wpłaty w terminie' };
async function pilnuj(guild, d) {
  const teraz = Date.now();
  const odKiedy = (T.spor(d) ? d.dispute.at : d.stageAt).getTime();
  if (T.koniec(d)) return teraz - odKiedy > MIN ? rozlicz(guild, d._id) : null;
  // bot padł między zmianą kroku a kartą → karta się dorabia
  if (teraz - odKiedy > MIN && kroki.grupa(T.krok(d)) !== kroki.grupa(d.stepKey)) await pokazKrok(guild, d._id);
  if (d.stage === 'claim' && !d.poolMsgId && teraz - odKiedy > MIN) await doPuli(guild, d);
  const h = (teraz - odKiedy) / H;
  const klucz = T.krok(d);
  // middleman nie podał jeszcze danych do wpłat → czas kupującego nie leci
  const winaMm = klucz === 'pay:method' && !(await kroki.metodyWplaty(d)).length;
  const doKiedy = winaMm ? null : T.termin(d);
  if (doKiedy && doKiedy.getTime() <= teraz) return anuluj(guild, d, { reason: POWODY[d.stage] });
  if (h >= D.confirmH && klucz === 'sent') return zakoncz(guild, d, { auto: true });
  if (h >= D.confirmH && klucz === 'refundSent') return zwrocone(guild, d, { auto: true });
  if (h >= D.confirmH && klucz === 'deliver' && d.received.length) return zakoncz(guild, d, { auto: true }); // jedna strona potwierdziła, druga milczy
  const ile = ilePrzypomnien(d, h);
  return ile > d.reminders ? przypomnij(guild, d, ile) : null;
}
async function tick(guild) {
  await middlemani.skonczoneDyzury(guild);
  for (const d of await Deal.find({ guildId: guild.id, $or: [{ stage: { $in: Deal.AKTYWNE } }, { finalized: false }] })) await pilnuj(guild, d).catch((err) => console.error(`⚠️ Transakcja ${d.code}:`, err.message));
}

// ktoś wychodzi z serwera, trafia na listę oszustów (modules/oszusci.js) albo przestaje być middlemanem (modules/mmTeam.js) w trakcie transakcji:
// zanim są w niej środki – bot ją kończy albo szuka nowego middlemana; gdy środki już są – na ticket od razu wchodzi administracja
const UBYTEK = {
  wyjscie: { zdanie: '**opuszcza** serwer w trakcie __transakcji__.', ikona: 'wyjscie', reason: 'Jedna ze stron opuściła serwer', strona: 'Druga Strona Wyszła', mm: 'Middleman Wyszedł' },
  oszust: { zdanie: 'jest teraz na naszej **__liście oszustów__**.', ikona: 'oszust', reason: 'Jedna ze stron jest na liście oszustów', strona: 'Oszust W Transakcji', mm: 'Oszust W Transakcji' },
  ranga: { zdanie: '**nie jest** już naszym __middlemanem__.', ikona: 'uwaga', mm: 'Transakcja Bez Middlemana' },
};
async function bezOsoby(guild, user, powod) {
  const P = UBYTEK[powod];
  const kim = P.strona ? [{ buyerId: user.id }, { sellerId: user.id }, { mmId: user.id }] : [{ mmId: user.id }];
  for (const d of await Deal.find({ guildId: guild.id, stage: { $in: Deal.AKTYWNE }, $or: kim })) {
    const strona = T.strona(d, user.id);
    if (strona && T.przedWplata(d) && !T.spor(d)) {
      await anuluj(guild, d, { reason: P.reason });
      continue;
    }
    const t = await ticketDla(d);
    const ch = t && (await guild.channels.fetch(t.channelId).catch(() => null));
    if (!strona && !T.maSrodki(d) && !T.spor(d)) {
      if (ch) await tickets.przejmij(guild, ch, t, null, null); // middleman bez środków → transakcja szuka następnego
      continue;
    }
    const admin = ids.roleId(guild.id, 'admin');
    const tytul = strona ? P.strona : P.mm;
    const reszta = [d.mmId, ...T.strony(d)].filter((x) => x && x !== user.id);
    if (ch)
      await ch.send(
        ui.info([ui.quote(`${at(user.id)} ${P.zdanie}`, e(P.ikona)), '', ui.cta('**Nie wysyłajcie** już niczego i poczekajcie na __administrację__!')], {
          title: tytul, color: ui.KOLORY.err,
          top: [admin ? `<@&${admin}>` : '', ...reszta.map(at)].filter(Boolean).join(' '),
          mentions: { users: reszta, roles: [admin].filter(Boolean) },
        }),
      ).catch(() => {});
    await log(guild, 'bezpieczenstwo', tytul, [ui.row('Osoba', kto(user), e('osoba')), ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ui.row('Kwota', zl(d.amountGr), e('pieniadze'))], { user, color: ui.KOLORY.err, rows: tickets.przejdz(d), ping: { roles: [admin].filter(Boolean) } });
  }
}

module.exports = {
  name: 'transakcje', prefix: 'mm', handle, tick, onReady: middlemani.onReady, events: { guildMemberUpdate: middlemani.guildMemberUpdate, guildMemberRemove: (m) => bezOsoby(m.guild, m.user, 'wyjscie') },
  poLinku, daneMiddlemana, rozlicz, bezOsoby,
};
