// 🛡️ SecurityMm™︲PANEL ADMINA (#panel-admina): żywe liczby (dzisiaj, tickety, depozyt, spory, ile do oddania, rozliczenia do sprawdzenia) i jedno menu:
// middlemani z limitami i rozliczeniami, prowizje, metody płatności, ogłoszenia, rekrutacja, wstrzymanie transakcji i ustawienia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const ustawienia = require('../services/ustawienia.js');
const prowizje = require('../services/prowizje.js');
const middlemani = require('../services/middlemani.js');
const liczniki = require('../services/liczniki.js');
const mmTeam = require('./mmTeam.js');
const team = require('./team.js');
const rozliczenia = require('./settlements.js');
const { Deal, Ticket, Settlement } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.admin;
const NA_STRONIE = 15; // osób na jednej stronie listy
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const zl = (gr) => ui.code(ui.zl(gr));

// ───────────── PANEL ─────────────
registry.register('admin', async (guild) => {
  const guildId = guild.id;
  const [dzis, tickety, depozyt, spory, sprawdz, dlugi] = await Promise.all([
    T.zrealizowane(guildId, ui.poczatekDnia()),
    Ticket.countDocuments({ guildId, status: 'open' }),
    T.wDepozycie(guildId),
    Deal.countDocuments({ guildId, stage: { $in: Deal.AKTYWNE }, 'dispute.at': { $ne: null } }),
    Settlement.countDocuments({ guildId, status: 'pending' }),
    middlemani.dlugi(guildId),
  ]);
  const stop = Boolean(ustawienia.wez(guildId, 'paused'));
  const wiersze = [
    dzis.ile ? ui.row('Dzisiaj', `${ui.code(ui.odm(dzis.ile, 'ticket', 'tickety', 'ticketów'))} - ${zl(dzis.kwotaGr)}`, e('wykres')) : null,
    tickety ? ui.row('Otwarte Tickety', ui.code(tickety), e('ticket')) : null,
    depozyt.length ? ui.row('W Depozycie', zl(T.suma(depozyt, 'amountGr')), e('depozyt')) : null,
    spory ? ui.row('Spory', `${ui.code(spory)} ${ids.channelMention(guildId, 'escrow')}`, e('waga')) : null,
    dlugi.length ? ui.row('Do Oddania', zl(T.suma(dlugi, 'gr')), e('portfel')) : null,
    sprawdz ? ui.row('Rozliczenia Do Sprawdzenia', `${ui.code(sprawdz)} ${ids.channelMention(guildId, 'settleAcc')}`, e('paragon')) : null,
    stop ? ui.row('Nowe Transakcje', ui.code('Wstrzymane'), e('pauza')) : null,
  ].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'ustawienia', wiersze.join('\n'))],
    rows: [
      ui.select('ad:opt', TX.placeholder, [
        { label: 'Dodaj Middlemana', value: 'add', emoji: e('dodajOsobe') },
        { label: 'Middlemani I Rozliczenia', value: 'mms', emoji: e('middleman') },
        { label: 'Zmień Prowizje', value: 'fees', emoji: e('procent') },
        { label: 'Metody Płatności', value: 'pay', emoji: e('karta') },
        { label: 'Dodaj Ogłoszenie', value: 'news', emoji: e('megafon') },
        { label: 'Rekrutacja', value: 'recruit', emoji: e('kadra') },
        { label: stop ? 'Wznów Transakcje' : 'Wstrzymaj Transakcje', value: 'pause', emoji: e(stop ? 'start' : 'pauza') },
        { label: 'Ustawienia', value: 'set', emoji: e('ustawienia') },
      ]),
    ],
    banner: 'admin',
  });
});

// ───────────── MIDDLEMANI: LISTA ─────────────
const nazwaOsoby = async (guild, id) => (await guild.members.fetch(id).catch(() => null))?.displayName || (await guild.client.users.fetch(id).catch(() => null))?.username || id;
async function widokListy(guild, strona = 0) {
  const [aktywni, dlugi] = await Promise.all([middlemani.lista(guild.id), middlemani.dlugi(guild.id)]);
  const dlug = Object.fromEntries(dlugi.map((d) => [d.mmId, d.gr]));
  // osoby, które już nie prowadzą transakcji, ale mają coś do oddania, też muszą tu być
  // limit widać w nicku – dopisujemy go tylko osobom, którym bot nie może zmienić nicku (np. właściciel serwera)
  const lista = aktywni.map((s) => ({ id: s.userId, nazwa: middlemani.nickDla(s), limitGr: guild.members.cache.get(s.userId)?.displayName === middlemani.nickDla(s) ? 0 : s.limitGr }));
  for (const d of dlugi) if (!lista.some((s) => s.id === d.mmId)) lista.push({ id: d.mmId, nazwa: await nazwaOsoby(guild, d.mmId) });
  if (!lista.length) return ui.panel({ title: 'Middlemani', blocks: [ui.quote('**Nie ma** tu jeszcze żadnego __middlemana__.', e('info'))], rows: [ui.buttons(ui.button('ad:add', 'Dodaj Middlemana', e('dodajOsobe')))], ephemeral: true });
  const stron = Math.ceil(lista.length / NA_STRONIE);
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const teraz = lista.slice(nr * NA_STRONIE, (nr + 1) * NA_STRONIE);
  return ui.panel({
    title: 'Middlemani',
    blocks: [teraz.map((s) => ui.wpis(`<@${s.id}>`, [s.limitGr ? `Limit: ${zl(s.limitGr)}` : null, dlug[s.id] ? `Do oddania: ${zl(dlug[s.id])}` : null].filter(Boolean).join(' - '), e(team.IKONA[mmTeam.rangaMm(guild.members.cache.get(s.id))] || 'osoba'))).join('\n')],
    rows: [
      ui.select('ad:sel', 'Wybierz osobę...', teraz.map((s) => ({ label: s.nazwa, value: s.id }))),
      ui.buttons(ui.button('ad:add', 'Dodaj Middlemana', e('dodajOsobe')), nr > 0 ? ui.button(`ad:page:${nr - 1}`, 'Poprzednia', e('odswiez')) : null, nr < stron - 1 ? ui.button(`ad:page:${nr + 1}`, 'Następna', e('strzalki')) : null),
    ],
    ephemeral: true,
  });
}

// ───────────── MIDDLEMANI: KARTA JEDNEJ OSOBY ─────────────
// pewne: „Rozlicz” kliknięte raz → drugi przycisk z kwotą potwierdza (pomyłka nie skasuje komuś długu)
async function karta(guild, userId, pewne = false) {
  const [s, member, { gr }] = await Promise.all([middlemani.aktywny(guild.id, userId), guild.members.fetch(userId).catch(() => null), rozliczenia.doOddania(guild.id, userId)]);
  const b = (akcja, label, ikona, styl) => ui.button(`ad:m:${akcja}:${userId}`, label, e(ikona), styl);
  const klucz = member && mmTeam.rangaMm(member);
  return ui.panel({
    title: 'Middleman',
    blocks: [
      [ui.row('Osoba', `<@${userId}>`, e('osoba')), klucz ? ui.row('Ranga', ui.code(team.nazwa(klucz)), e('korona')) : null, ...(await require('./mmPanel.js').wiersze(guild, userId))].filter(Boolean).join('\n'),
    ],
    rows: [
      ui.buttons(s ? b('limit', 'Ranga I Limit', 'olowek') : null, gr ? (pewne ? b('settleOk', `Potwierdź ${ui.zl(gr)}`, 'tak', 'green') : b('settle', 'Rozlicz', 'paragon')) : null, s ? b('remove', 'Usuń', 'kosz', 'red') : null, ui.button('ad:page:0', 'Wróć', e('zwrot'))),
    ],
    ephemeral: true,
  });
}
async function dodaj(i, zListy) {
  const uid = ui.osoby(i, 'user')[0];
  const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
  return zapisz(i, member, zListy ? () => widokListy(i.guild) : null);
}
// okienko „Dodaj Middlemana” / „Ranga I Limit” → zapis; widok = co pokazać w miejscu menu (null = zwykła odpowiedź)
async function zapisz(i, member, widok) {
  const ranga = ui.wartosc(i, 'ranga');
  const zakaz = mmTeam.nieWolno(i.member, member) || (config.team.mm.includes(ranga) ? null : '**Wybierz** rangę z __listy__.');
  const { limitGr, blad } = zakaz ? {} : mmTeam.limitZ(ui.wartosc(i, 'limit'), ranga);
  if (zakaz || blad) return i.reply(ODP(zakaz || blad, 'err'));
  if (widok) await i.deferUpdate();
  else await i.deferReply({ flags: ui.EPH });
  const w = await mmTeam.dodaj(i.guild, member, { ranga, limitGr, byId: i.user.id });
  const odp = w.blad ? ODP(w.blad, 'err') : ODP(w.tekst);
  if (!widok) return i.editReply(ui.forEdit(odp));
  await i.editReply(ui.forEdit(await widok()));
  return i.followUp(odp);
}
async function osoba(i, akcja, userId) {
  if (ids.swojeKonto(i.member, userId)) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 'settle') return i.update(ui.forEdit(await karta(i.guild, userId, true)));
  if (akcja === 'settleOk') {
    await i.deferUpdate();
    const w = await rozliczenia.rozlicz(i.guild, userId, i.user.id);
    await i.editReply(ui.forEdit(await karta(i.guild, userId)));
    return i.followUp(w ? ODP(`<@${userId}> **oddaje** ${zl(w.gr)} - __rozliczone__.`) : ODP('Ta osoba **nie ma** nic do __oddania__.', 'info'));
  }
  const s = await middlemani.aktywny(i.guildId, userId);
  if (!s) return i.reply(ODP(`<@${userId}> **nie jest** już __middlemanem__.`, 'info'));
  const member = await i.guild.members.fetch(userId).catch(() => null);
  if (akcja === 'limit') return i.showModal(mmTeam.okienko(`ad:limitM:${userId}`, { userId, limitGr: s.limitGr, ranga: member && mmTeam.rangaMm(member) }));
  const n = await mmTeam.zeSrodkami(i.guildId, userId);
  if (n) return i.reply(ODP(mmTeam.zajety(n), 'err'));
  return akcja === 'remove' ? i.showModal(ui.modal(`ad:removeM:${userId}`, 'Koniec Współpracy', [{ id: 'reason', label: 'Powód (Opcjonalnie)', placeholder: 'np. brak aktywności', required: false, max: 150 }])) : null;
}
async function koniec(i, userId) {
  const n = await mmTeam.zeSrodkami(i.guildId, userId);
  if (n) return i.reply(ODP(mmTeam.zajety(n), 'err'));
  await i.deferUpdate();
  const tekst = await mmTeam.usun(i.guild, userId, { byId: i.user.id, powod: ui.clean(ui.wartosc(i, 'reason')) });
  await i.editReply(ui.forEdit(await widokListy(i.guild)));
  return i.followUp(tekst ? ODP(tekst) : ODP(`<@${userId}> **nie jest** już __middlemanem__.`, 'info'));
}

// ───────────── PROWIZJE ─────────────
const okienkoProwizji = (guildId) => {
  const { min, tiers } = prowizje.progi(guildId);
  return ui.modal('ad:feesM', 'Zmień Prowizje', [
    { id: 'min', label: `Najmniejsza Prowizja (${config.currency})`, placeholder: 'np. 5', value: String(min), max: 8 },
    { id: 'tiers', label: 'Progi (Jeden W Linijce)', style: 'paragraph', description: 'Do jakiej kwoty = ile. Ostatni próg to „reszta”.', placeholder: '100 = 5 PLN\n500 = 5%\nreszta = 3%', value: prowizje.doTekstu(tiers), max: 400 },
  ]);
};
async function zapiszProwizje(i) {
  const min = ui.grosze(ui.wartosc(i, 'min'));
  if (min === null) return i.reply(ODP(`**Najmniejszą prowizję** wpisz samą liczbą, np. ${ui.code('5')}.`, 'err'));
  const { tiers, blad } = prowizje.zTekstu(ui.wartosc(i, 'tiers'));
  if (blad) return i.reply(ODP(blad, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const bylo = prowizje.doTekstu(prowizje.progi(i.guildId).tiers);
  await ustawienia.ustaw(i.guildId, 'fees', { min: min / 100, tiers });
  await registry.refresh(i.guild, 'fees');
  await log(i.guild, 'finanse', 'Zmiana Prowizji', [ui.row('Najmniejsza', zl(min), e('procent')), ui.row('Przed', ui.code(bylo.replace(/\n/g, ' • ')), e('minus')), ui.row('Po', ui.code(prowizje.doTekstu(tiers).replace(/\n/g, ' • ')), e('plus')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return i.editReply(ui.forEdit(ODP(`**Nowe prowizje** są już na ${ids.channelMention(i.guildId, 'fees', '#prowizje')}. Otwarte transakcje zostają przy __starych__.`)));
}

// ───────────── METODY PŁATNOŚCI ─────────────
function widokMetod(guildId) {
  const lista = ustawienia.metody(guildId);
  return ui.panel({
    title: 'Metody Płatności',
    blocks: [[...lista.map((m) => ui.row(m.name, `${ui.code(m.on ? 'Włączona' : 'Wyłączona')}${m.fee ? ` - dopłata ${ui.code(`${m.fee}%`)}` : ''}`, e(m.emoji))), '', ui.cta('**Zaznacz** włączone metody albo wybierz tę, której chcesz zmienić __dopłatę__!')].join('\n')],
    rows: [
      ui.select('ad:payOn', 'Wybierz włączone metody...', lista.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji), default: m.on })), { min: 1, max: lista.length }),
      ui.select('ad:payFee', 'Zmień dopłatę za metodę...', lista.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) }))),
    ],
    ephemeral: true,
  });
}
async function zapiszMetody(i, zmien, wiersze) {
  const stare = Object.fromEntries(ustawienia.metody(i.guildId).map((m) => [m.id, { on: m.on, fee: m.fee }]));
  await ustawienia.ustaw(i.guildId, 'pay', Object.fromEntries(Object.entries(stare).map(([id, m]) => [id, { ...m, ...zmien(id, m) }])));
  await i.editReply(ui.forEdit(widokMetod(i.guildId)));
  await registry.refresh(i.guild, 'fees');
  return log(i.guild, 'finanse', 'Metody Płatności', [...wiersze(stare), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}

// ───────────── USTAWIENIA ─────────────
const POLA = {
  sharePct: { tytul: 'Udział Middlemana', pole: { label: 'Ile % Prowizji Zostaje U Middlemana?', placeholder: 'np. 80', max: 3 }, czytaj: (v) => (/^\d{1,3}$/.test(v) && Number(v) <= 100 ? Number(v) : null), blad: `**Udział** to liczba od ${ui.code(0)} do ${ui.code(100)}.`, opis: (v) => `${v}%` },
  settleInfo: { tytul: 'Dane Do Rozliczeń', pole: { label: 'Gdzie Middlemani Wpłacają?', placeholder: 'np. BLIK 123 456 789', required: false, max: 150 }, czytaj: (v) => ui.clean(v), opis: (v) => v || 'Brak' },
  lcStart: { tytul: 'Legit Checki Sprzed Bota', pole: { label: 'Ile Ich Doliczyć Do Licznika?', placeholder: 'np. 120', max: 6 }, czytaj: (v) => (/^\d{1,6}$/.test(v) ? Number(v) : null), blad: `**Wpisz** samą liczbę, np. ${ui.code(120)}.`, opis: (v) => String(v) },
};
function widokUstawien(guildId) {
  const w = (k) => ustawienia.wez(guildId, k);
  const marka = w('headerEmoji') === 'marka';
  return ui.panel({
    title: 'Ustawienia',
    blocks: [
      [
        ui.row('Emotka W Nagłówku', ui.code(marka ? 'Logo' : 'Pasująca'), e('obraz')),
        ui.row('Udział Middlemana', ui.code(`${w('sharePct')}%`), e('procent')),
        w('settleInfo') ? ui.row('Dane Do Rozliczeń', ui.code(w('settleInfo')), e('karta')) : null,
        w('lcStart') ? ui.row('Legit Checki Sprzed Bota', ui.code(w('lcStart')), e('legit')) : null,
      ].filter(Boolean).join('\n'),
    ],
    rows: [
      ui.select('ad:setS', 'Wybierz, co chcesz zmienić...', [
        { label: marka ? 'Emotka Pasująca Do Panelu' : 'Wszędzie Emotka Logo', value: 'headerEmoji', emoji: e('obraz') },
        { label: 'Udział Middlemana', value: 'sharePct', emoji: e('procent') },
        { label: 'Dane Do Rozliczeń', value: 'settleInfo', emoji: e('karta') },
        { label: 'Legit Checki Sprzed Bota', value: 'lcStart', emoji: e('legit') },
      ]),
    ],
    ephemeral: true,
  });
}
const wpisUstawien = (i, tytul, przed, po) => log(i.guild, 'team', 'Zmiana Ustawień', [ui.row(tytul, `${ui.code(przed)} ➜ ${ui.code(po)}`, e('ustawienia')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
async function ustawienie(i, klucz) {
  if (klucz === 'headerEmoji') {
    await i.deferUpdate();
    const nowy = ustawienia.wez(i.guildId, 'headerEmoji') === 'marka' ? 'panel' : 'marka';
    await ustawienia.ustaw(i.guildId, 'headerEmoji', nowy);
    ui.ustawNaglowki(nowy);
    await i.editReply(ui.forEdit(widokUstawien(i.guildId)));
    await registry.refreshAll(i.client);
    const N = { panel: 'Pasująca', marka: 'Logo' };
    return wpisUstawien(i, 'Emotka W Nagłówku', N[nowy === 'marka' ? 'panel' : 'marka'], N[nowy]);
  }
  const P = POLA[klucz];
  return P ? i.showModal(ui.modal(`ad:setM:${klucz}`, P.tytul, [{ id: 'v', ...P.pole, value: String(ustawienia.wez(i.guildId, klucz) || '') }])) : null;
}
async function zapiszUstawienie(i, klucz) {
  const P = POLA[klucz];
  if (!P) return null;
  const v = P.czytaj(String(ui.wartosc(i, 'v')).trim());
  if (v === null) return i.reply(ODP(P.blad, 'err'));
  await i.deferUpdate();
  const przed = ustawienia.wez(i.guildId, klucz);
  await ustawienia.ustaw(i.guildId, klucz, v);
  await i.editReply(ui.forEdit(widokUstawien(i.guildId)));
  if (klucz === 'lcStart') await liczniki.odswiez(i.guild, 'lc');
  return przed === v ? null : wpisUstawien(i, P.tytul, P.opis(przed), P.opis(v));
}

// ───────────── WSTRZYMAJ / WZNÓW ─────────────
async function przelacz(i) {
  const stop = !ustawienia.wez(i.guildId, 'paused');
  await ustawienia.ustaw(i.guildId, 'paused', stop);
  await log(i.guild, 'team', stop ? 'Transakcje Wstrzymane' : 'Transakcje Wznowione', [ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return ODP(stop ? '**Nowe transakcje** są __wstrzymane__. Otwarte toczą się **dalej**.' : '**Nowe transakcje** znowu są __dostępne__.');
}

// ───────────── OBSŁUGA ─────────────
const WIDOKI = { mms: (i) => widokListy(i.guild), pay: (i) => widokMetod(i.guildId), recruit: (i) => require('./recruit.js').widokAdmina(i.guildId), pause: przelacz, set: (i) => widokUstawien(i.guildId) };
const OKIENKA = { add: () => mmTeam.okienko('ad:addM'), fees: (i) => okienkoProwizji(i.guildId), news: () => require('./ogloszenia.js').okienko() };
const AKCJE = {
  page: async (i, a1) => (await i.deferUpdate(), i.editReply(ui.forEdit(await widokListy(i.guild, Number(a1) || 0)))),
  sel: async (i) => (await i.deferUpdate(), i.editReply(ui.forEdit(await karta(i.guild, i.values[0])))),
  add: (i) => i.showModal(mmTeam.okienko('ad:addM:lista')),
  addM: (i, a1) => dodaj(i, a1 === 'lista'),
  m: (i, a1, a2) => osoba(i, a1, a2),
  limitM: async (i, a1) => zapisz(i, await i.guild.members.fetch(a1).catch(() => null), () => karta(i.guild, a1)),
  removeM: (i, a1) => koniec(i, a1),
  feesM: (i) => zapiszProwizje(i),
  payOn: async (i) => {
    await i.deferUpdate();
    return zapiszMetody(i, (id) => ({ on: i.values.includes(id) }), () => [ui.row('Włączone', i.values.map((id) => ui.code(ustawienia.nazwaMetody(id))).join(' '), e('karta'))]);
  },
  payFee: (i) => {
    const m = ustawienia.metoda(i.guildId, i.values[0]);
    return m ? i.showModal(ui.modal(`ad:payFeeM:${m.id}`, `Dopłata - ${m.name}`, [{ id: 'v', label: 'Dopłata Do Wpłaty (%)', placeholder: '0 = bez dopłaty', value: String(m.fee), max: 4 }])) : null;
  },
  payFeeM: async (i, a1) => {
    const v = Number(String(ui.wartosc(i, 'v')).replace(',', '.').replace('%', '').trim());
    if (!(v >= 0 && v <= 50)) return i.reply(ODP(`**Dopłata** to liczba od ${ui.code(0)} do ${ui.code(50)}.`, 'err'));
    await i.deferUpdate();
    return zapiszMetody(i, (id) => (id === a1 ? { fee: v } : {}), (stare) => [ui.row(ustawienia.nazwaMetody(a1), `${ui.code(`${stare[a1]?.fee ?? 0}%`)} ➜ ${ui.code(`${v}%`)}`, e('karta'))]);
  },
  setS: (i) => ustawienie(i, i.values[0]),
  setM: (i, a1) => zapiszUstawienie(i, a1),
};

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja !== 'opt') return AKCJE[akcja]?.(i, a1, a2) ?? null;
  const v = i.values[0];
  if (OKIENKA[v]) await i.showModal(OKIENKA[v](i));
  else if (WIDOKI[v]) {
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forEdit(await WIDOKI[v](i)));
  }
  return registry.reset(i, 'admin');
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'admin');
}

module.exports = { name: 'panel admina', prefix: 'ad', handle, tick, widokListy };
