// 💧 Anatrade™︲PANEL ADMINA: żywe liczby (dzisiaj, tickety, problemy z zakupem, ile do oddania, wpłaty do sprawdzenia, propozycje) + jedno menu:
// sprzedawcy i rozliczenia, ogłoszenia, promocje, kody, restock, konkursy, szybki drop, nagrody, zadania, rekrutacja, propozycje,
// wstrzymanie zamówień i statystyki.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const uslugi = require('../services/sellers.js');
const sprzedawcy = require('./sellers.js');
const rozliczenia = require('./settlements.js');
const team = require('./team.js');
const { ZAKUPY } = require('./tickets.js');
const { Seller, Sale, Ticket, LegitCheck, Guild, SettleRequest, Review, Idea } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const NA_STRONIE = 15; // sprzedawców na jednej stronie listy
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── PANEL ─────────────
const obrot = async (guildId, od) => (await Ticket.aggregate([{ $match: { guildId, type: { $in: ZAKUPY }, realizedAt: od ? { $gte: od } : { $ne: null }, refundedAt: null } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]))[0] || { gr: 0, n: 0 };
const obrotTxt = (x) => `${ui.code(ui.zl(x.gr))} (${ui.odm(x.n, 'zamówienie', 'zamówienia', 'zamówień')})`;

registry.register('admin', async (guild) => {
  const tx = config.texts.admin;
  const guildId = guild.id;
  const [dzis, tickety, problemy, wplaty, pomysly, dlugi, g] = await Promise.all([
    obrot(guildId, ui.poczatekDnia()),
    Ticket.countDocuments({ guildId, status: 'open' }),
    LegitCheck.countDocuments({ guildId, status: 'problem' }),
    SettleRequest.countDocuments({ guildId, status: 'pending' }),
    Idea.countDocuments({ guildId, status: 'open' }),
    rozliczenia.salda(guildId),
    Guild.findOne({ guildId }, { ordersClosed: 1 }).lean(),
  ]);
  const stop = Boolean(g?.ordersClosed);
  const doOddania = rozliczenia.suma(dlugi);
  return ui.staly({
    title: tx.title,
    blocks: [
      ui.zaczepka(
        tx,
        'ustawienia',
        dzis.n ? ui.row('Dzisiaj', obrotTxt(dzis), e('pieniadze')) : null,
        tickety ? ui.row('Otwarte Tickety', ui.code(tickety), e('ticket')) : null,
        problemy ? ui.row('Zgłoszone Problemy', ui.code(problemy), e('uwaga')) : null,
        doOddania ? ui.row('Do Oddania', ui.code(ui.zl(doOddania)), e('portfel')) : null,
        wplaty ? ui.row('Wpłaty Do Sprawdzenia', `${ui.code(wplaty)} ${ids.channelMention(guildId, 'settleAcc')}`, e('paragon')) : null,
        pomysly ? ui.row('Nowe Propozycje', ui.code(pomysly), e('pomysl')) : null,
        stop ? ui.row('Zamówienia', ui.code('Wstrzymane'), e('klodka')) : null,
      ),
    ],
    rows: [
      ui.select('ad:opt', tx.placeholder, [
        { label: 'Dodaj Sprzedawcę', value: 'add', emoji: e('plus') },
        { label: 'Sprzedawcy I Rozliczenia', value: 'sellers', emoji: e('kadra') },
        { label: 'Dodaj Ogłoszenie', value: 'news', emoji: e('megafon') },
        { label: 'Promocje', value: 'promos', emoji: e('cena') },
        { label: 'Kody Rabatowe', value: 'codes', emoji: e('procent') },
        { label: 'Restock', value: 'restock', emoji: e('paczka') },
        { label: 'Konkursy', value: 'giveaways', emoji: e('konfetti') },
        { label: 'Szybki Drop', value: 'drop', emoji: e('worek') },
        { label: 'Daj Nagrodę', value: 'reward', emoji: e('prezent') },
        { label: 'Zadania', value: 'tasks', emoji: e('zadanie') },
        { label: 'Rekrutacja', value: 'recruit', emoji: e('partner') },
        { label: 'Propozycje', value: 'ideas', emoji: e('pomysl') },
        { label: stop ? 'Wznów Zamówienia' : 'Wstrzymaj Zamówienia', value: 'pause', emoji: e(stop ? 'otwarta' : 'klodka') },
        { label: 'Statystyki', value: 'stats', emoji: e('statystyki') },
      ]),
    ],
    banner: 'admin',
    footer: 'Panel Admina',
  });
});

// ───────────── SPRZEDAWCY: LISTA ─────────────
async function widokSprzedawcow(guild, strona = 0) {
  const dlugi = await rozliczenia.salda(guild.id);
  const aktywni = await Seller.find({ guildId: guild.id, active: true }).lean();
  const reszta = [...dlugi.keys()].filter((id) => !aktywni.some((s) => s.userId === id)); // administracja i osoby, które już nie sprzedają, a mają coś do oddania
  const nazwa = async (id) => (await guild.members.fetch(id).catch(() => null))?.displayName || (await guild.client.users.fetch(id).catch(() => null))?.username || id;
  const lista = [...aktywni.map((s) => ({ id: s.userId, nazwa: uslugi.nickDla(s) }))];
  for (const id of reszta) lista.push({ id, nazwa: await nazwa(id) });
  for (const s of lista) s.gr = dlugi.get(s.id) || 0;
  lista.sort((a, b) => b.gr - a.gr || a.nazwa.localeCompare(b.nazwa, 'pl')); // najpierw osoby, które mają coś do oddania
  const stron = Math.max(1, Math.ceil(lista.length / NA_STRONIE));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const teraz = lista.slice(nr * NA_STRONIE, (nr + 1) * NA_STRONIE);
  return ui.panel({
    title: 'Sprzedawcy',
    blocks: [teraz.length ? teraz.map((s) => ui.li(`<@${s.id}> - ${s.gr ? ui.code(ui.zl(s.gr)) : 'rozliczone'}`, e(s.gr ? 'portfel' : 'tak'))).join('\n') : ui.quote('**Nie masz** jeszcze żadnych __sprzedawców__.', e('info'))],
    rows: [
      teraz.length ? ui.select('ad:sel', 'Wybierz osobę...', teraz.map((s) => ({ label: s.nazwa, value: s.id, plain: true }))) : null,
      ui.buttons(ui.button('ad:add', 'Dodaj Sprzedawcę', e('plus')), nr > 0 ? ui.button(`ad:page:${nr - 1}`, 'Poprzednia', e('odswiez')) : null, nr < stron - 1 ? ui.button(`ad:page:${nr + 1}`, 'Następna', e('strzalki')) : null),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── SPRZEDAWCY: KARTA JEDNEJ OSOBY ─────────────
// pewne: „Rozlicz” kliknięte raz → drugi przycisk z kwotą potwierdza (pomyłka nie skasuje komuś długu)
async function karta(guild, userId, pewne = false) {
  const s = await Seller.findOne({ guildId: guild.id, userId, active: true }).lean();
  const user = await guild.client.users.fetch(userId).catch(() => null);
  const { shopGr } = await uslugi.saldo(guild.id, userId);
  const b = (akcja, label, ikona, styl) => ui.button(`ad:s:${akcja}:${userId}`, label, e(ikona), styl);
  return ui.panel({
    title: 'Sprzedawca',
    blocks: [
      {
        text: [
          ui.row('Osoba', `<@${userId}>`, e('osoba')),
          s && Number.isFinite(s.share) ? ui.row('Własny Procent', ui.code(`${s.share}%`), e('procent')) : null,
          ...(await require('./seller.js').wierszeStatow(guild.id, userId)),
        ].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: [
      s ? ui.buttons(b('limit', 'Limit', 'portfel'), b('share', 'Procent', 'procent'), b('nick', 'Nick', 'olowek'), b('remove', 'Usuń', 'kosz')) : null,
      ui.buttons(shopGr ? (pewne ? b('settleOk', `Potwierdź ${ui.zl(shopGr)}`, 'tak', 'green') : b('settle', 'Rozlicz', 'paragon')) : null, ui.button('ad:page:0', 'Wróć', e('lista'))),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

const PCT = (txt) => Math.round(Number(String(txt).replace(',', '.').replace('%', '').trim()) * 10) / 10;
const NIE_SPRZEDAJE = (userId) => ODP(`<@${userId}> **nie jest** __sprzedawcą__.`, 'err');
// okienka karty: tytuł + pole (wartość z bazy)
async function okienko(i, akcja, userId) {
  const s = await uslugi.aktywny(i.guildId, userId);
  if (!s) return i.reply(NIE_SPRZEDAJE(userId));
  const OKNA = {
    limit: ['Zmień Limit', { label: `Nowy Limit (${config.currency})`, placeholder: `np. ${config.sellers.defaultLimit}`, value: sprzedawcy.kwotaPole(s.limitGr), max: 10 }],
    share: ['Własny Procent', { label: 'Ile % Zostaje U Tej Osoby?', description: 'Puste = tyle, co w Ustawieniach', placeholder: `np. ${config.sellers.sharePct}`, value: s.share ?? '', required: false, max: 5 }],
    nick: ['Zmień Nick', { label: 'Nowy Nick (Bez Limitu)', placeholder: 'np. Colaq', value: s.baseNick, max: 24 }],
    remove: ['Usuń Sprzedawcę', { label: 'Powód', placeholder: 'np. brak aktywności', max: 200 }],
  };
  if (!OKNA[akcja]) return null;
  const [tytul, pole] = OKNA[akcja];
  return i.showModal(ui.modal(`ad:sM:${akcja}:${userId}`, tytul, [{ id: 'v', ...pole }]));
}

async function zmianaSprzedawcy(i, akcja, userId) {
  const wpis = ui.wartosc(i, 'v');
  const member = await i.guild.members.fetch(userId).catch(() => null);
  // sprawdzenie tego, co wpisano – zanim cokolwiek ruszymy
  const limitGr = akcja === 'limit' ? ui.grosze(wpis) : null;
  const pct = akcja === 'share' && wpis !== '' ? PCT(wpis) : null;
  const nick = akcja === 'nick' ? uslugi.czysty(wpis.replace(/[[\]`]/g, '')).slice(0, 24) : '';
  if (akcja === 'limit' && !(limitGr >= 100)) return i.reply(ODP(`**Limit** wpisz jako liczbę, np. ${ui.code(config.sellers.defaultLimit)}.`, 'err'));
  if (akcja === 'share' && pct !== null && !(pct >= 0 && pct <= 100)) return i.reply(ODP(`**Procent** wpisz jako liczbę od ${ui.code(0)} do ${ui.code(100)}.`, 'err'));
  const odmowa = akcja === 'remove' && member ? team.mozna(i.member, member) : member || akcja === 'remove' ? null : 'Tej osoby **nie ma** na __serwerze__.';
  if (odmowa) return i.reply(ODP(odmowa, 'err'));

  await i.deferUpdate();
  const RUCHY = {
    limit: () => sprzedawcy.zmienLimit(i.guild, member, limitGr, i.user.id),
    share: async () => {
      const stary = await Seller.findOneAndUpdate({ guildId: i.guildId, userId, active: true }, { share: pct }).lean();
      const ogolny = await uslugi.udzial(i.guildId);
      const opis = (x) => `${x ?? ogolny}%`;
      if (stary && (stary.share ?? null) !== pct) {
        registry.refreshSoon(i.guild, 'percents');
        await log(i.guild, 'finanse', 'Zmiana Procentu', [ui.row('Sprzedawca', `<@${userId}>`, e('osoba')), ui.row('Procent', `${ui.code(opis(stary.share))} ➜ ${ui.code(opis(pct))}`, e('procent')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: member.user });
      }
      return stary && `U <@${userId}> zostaje ${ui.code(opis(pct))} z każdego __zamówienia__.`;
    },
    nick: async () => {
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId, active: true }, { baseNick: nick }, { new: true, runValidators: true }).lean();
      if (!s) return null;
      const ok = await uslugi.wymus(member, s);
      return `<@${userId}> ma teraz nick ${ui.code(uslugi.nickDla(s))}.${sprzedawcy.uwagaNick(member, ok)}`;
    },
    remove: () => sprzedawcy.usun(i.guild, userId, { byId: i.user.id, powod: ui.clean(wpis) }),
  };
  const wynik = await RUCHY[akcja]?.();
  await i.editReply(ui.forEdit(akcja === 'remove' ? await widokSprzedawcow(i.guild) : await karta(i.guild, userId)));
  return i.followUp(wynik ? ODP(wynik) : NIE_SPRZEDAJE(userId));
}

// ───────────── STATYSTYKI ─────────────
async function widokStatystyk(guild) {
  const guildId = guild.id;
  const od = (dni) => new Date(Date.now() - dni * DZIEN);
  const [tydzien, miesiac, razem, [skup], lc, [oceny], top] = await Promise.all([
    obrot(guildId, od(7)),
    obrot(guildId, od(30)),
    obrot(guildId),
    Ticket.aggregate([{ $match: { guildId, type: 'skup', realizedAt: { $ne: null } } }, { $group: { _id: null, gr: { $sum: '$offerGr' }, n: { $sum: 1 } } }]),
    LegitCheck.countDocuments({ guildId, ...LegitCheck.LICZY }),
    Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, a: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } }, n: { $sum: 1 } } }]),
    Sale.aggregate([{ $match: { guildId } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 3 }]),
  ]);
  return ui.panel({
    title: 'Statystyki',
    blocks: [
      [
        ui.row('Ostatnie 7 Dni', obrotTxt(tydzien), e('kalendarz')),
        ui.row('Ostatnie 30 Dni', obrotTxt(miesiac), e('kalendarz')),
        ui.row('Łącznie', obrotTxt(razem), e('wykres')),
        skup ? ui.row('Skup Itemów', `${ui.code(skup.n)} za ${ui.code(ui.zl(skup.gr))}`, e('worek')) : null,
        lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
        oceny ? ui.row('Opinie', `${ui.code(oceny.n)} średnia ${ui.code(`${oceny.a.toFixed(1)}/5`)}`, e('opinie')) : null,
      ].filter(Boolean).join('\n'),
      ...(top.length ? ['sep', [ui.sekcja(e('korona'), 'Najlepsi Sprzedawcy:'), ...top.map((t, n) => ui.li(`<@${t._id}> - ${ui.code(ui.zl(t.gr))}`, e(`nr${n + 1}`)))].join('\n')] : []),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── WSTRZYMAJ / WZNÓW ZAMÓWIENIA ─────────────
async function przelaczZamowienia(i) {
  const g = await Guild.findOne({ guildId: i.guildId }, { ordersClosed: 1 }).lean();
  const stop = !g?.ordersClosed;
  await Guild.updateOne({ guildId: i.guildId }, { ordersClosed: stop }, { upsert: true });
  await log(i.guild, 'team', stop ? 'Zamówienia Wstrzymane' : 'Zamówienia Wznowione', [ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return ODP(stop ? '**Nowe zamówienia** są __wstrzymane__.' : '**Zamówienia** znowu __działają__.', 'ok');
}

// ───────────── OBSŁUGA ─────────────
const WIDOKI = {
  sellers: (i) => widokSprzedawcow(i.guild),
  promos: (i) => require('./promos.js').widok(i.guild),
  codes: (i) => require('./rabaty.js').widok(i.guildId),
  giveaways: (i) => require('./konkursy.js').widok(i.guild),
  tasks: (i) => require('./zadania.js').widok(i.guild),
  recruit: (i) => require('./recruit.js').widokAdmina(i.guildId),
  ideas: (i) => require('./ideas.js').widokAdmina(i.guildId),
  pause: (i) => przelaczZamowienia(i),
  stats: (i) => widokStatystyk(i.guild),
};
const OKIENKA = {
  add: (i) => i.showModal(sprzedawcy.okienko('ad:addM')),
  news: (i) => i.showModal(require('./ogloszenia.js').okienko()),
  restock: (i) => require('./restock.js').okienko(i),
  drop: (i) => i.showModal(require('./drop.js').okienko()),
  reward: (i) => require('./nagrody.js').okienko(i),
};

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (OKIENKA[v]) await OKIENKA[v](i);
    else if (WIDOKI[v]) {
      await i.deferReply({ flags: ui.EPH });
      await i.editReply(ui.forEdit(await WIDOKI[v](i)));
    }
    return registry.reset(i, 'admin');
  }

  // sprzedawcy
  if (akcja === 'page' || akcja === 'sel') {
    await i.deferUpdate();
    return i.editReply(ui.forEdit(akcja === 'sel' ? await karta(i.guild, i.values[0]) : await widokSprzedawcow(i.guild, Number(a1) || 0)));
  }
  if (akcja === 'add') return i.showModal(sprzedawcy.okienko('ad:addM:lista'));
  if (akcja === 'addM') {
    const limitGr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!(limitGr >= 100)) return i.reply(ODP(`**Limit** wpisz jako liczbę, np. ${ui.code(config.sellers.defaultLimit)}.`, 'err'));
    const uid = ui.osoby(i, 'user')[0];
    const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
    const zakaz = sprzedawcy.nieWolno(i.member, member);
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    if (a1 !== 'lista') {
      await i.deferReply({ flags: ui.EPH });
      return i.editReply(ui.forEdit(ODP(await sprzedawcy.dodaj(i.guild, member, limitGr, i.user.id))));
    }
    await i.deferUpdate();
    const wynik = await sprzedawcy.dodaj(i.guild, member, limitGr, i.user.id);
    await i.editReply(ui.forEdit(await widokSprzedawcow(i.guild)));
    return i.followUp(ODP(wynik));
  }
  if (akcja.startsWith('s') && ids.swojeKonto(i.member, a2)) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 's' && a1 === 'settle') return i.update(ui.forEdit(await karta(i.guild, a2, true)));
  if (akcja === 's' && a1 === 'settleOk') {
    await i.deferUpdate();
    const st = await uslugi.rozlicz(i.guild, a2, { byId: i.user.id });
    await i.editReply(ui.forEdit(await karta(i.guild, a2)));
    return i.followUp(st ? ODP(`<@${a2}> **rozliczone:** ${ui.code(ui.zl(st.shopGr))}`) : ODP('Ta osoba **nie ma** nic do __oddania__.', 'info'));
  }
  if (akcja === 's') return okienko(i, a1, a2);
  if (akcja === 'sM') return zmianaSprzedawcy(i, a1, a2);
  return null;
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'admin');
}

module.exports = { name: 'panel admina', prefix: 'ad', handle, tick };
