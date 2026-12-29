// 🌴 BeachShop︲PANEL OWNERA (właściciel i współwłaściciel). Menu: ceny i produkty (modules/katalogownera.js), metody płatności, dodaj i usuń
// sprzedawcę, jego limit i zawieszenie, zarobki sprzedawców (modules/zarobki.js), ekipa Media (modules/media.js), wpłaty na projekt (modules/wplaty.js), FAQ (modules/faq.js), serwer zapasowy (modules/backup.js), rekrutacja (modules/recruit.js), ochrona serwera (modules/ochrona.js), wstrzymaj zamówienia.
// Ceny, produkty, skład i wstrzymane zamówienia trafiają też na #zmiany, żeby cała ekipa wiedziała od razu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const katalog = require('./katalogownera.js');
const team = require('./team.js');
const zawieszenia = require('./suspensions.js');
const liczby = require('../services/liczby.js');
const promocje = require('../services/promocje.js');
const { Guild, Ticket, InviteJoin, Item } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.owner;
const MAX_PROWIZJA = 50; // %
const BRAK_METODY = '**Tej metody** już __nie ma__.';
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const kto = (i, slowo) => ui.row(slowo, `<@${i.user.id}>`, e('korona'));
const wstrzymane = async (guildId) => Boolean(await Guild.exists({ guildId, ordersClosed: true }));

registry.register('owner', async (guild) => {
  const guildId = guild.id;
  const [stop, dzis, otwarte, nowi, brak, trwa] = await Promise.all([
    wstrzymane(guildId), liczby.sprzedaz(guildId, ui.poczatekDnia()), Ticket.countDocuments({ guildId, status: 'open' }),
    InviteJoin.countDocuments({ guildId, joinedAt: { $gte: ui.poczatekDnia() } }), Item.countDocuments({ guildId, kind: 'produkt', stock: 0 }), promocje.aktywne(guildId),
  ]);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'korona', {
      tytul: TX.info, znak: 'statystyki', wiersze: [
        stop ? ui.row('Nowe Zamówienia', ui.code('Wstrzymane'), e('klodka')) : null,
        ui.row('Sprzedaż', ui.code(ui.zl(dzis.gr)), e('pieniadze')),
        dzis.n ? ui.row('Zamówienia', ui.code(dzis.n), e('koszyk')) : null,
        otwarte ? ui.row('Otwarte Tickety', ui.code(otwarte), e('ticket')) : null,
        nowi ? ui.row('Nowe Osoby', ui.code(nowi), e('osoby')) : null,
        brak ? ui.row('Wyprzedane', ui.code(ui.odm(brak, 'produkt', 'produkty', 'produktów')), e('pudelko')) : null,
        trwa.length ? ui.row('Promocje', ui.code(trwa.length), e('ogien')) : null,
      ],
    }),
    rows: [
      ui.select('ow:opt', TX.placeholder, [
        { label: 'Ceny I Produkty', description: 'Dodaj produkt, zmień cenę albo sztuki', value: 'produkty', emoji: e('metka') },
        { label: 'Promocje', description: 'Zniżka na wszystko, kategorię albo ofertę', value: 'promocje', emoji: e('ogien') },
        { label: 'Metody Płatności', description: 'Włącz, wyłącz albo zmień prowizję', value: 'metody', emoji: e('portfel') },
        { label: 'Dodaj Sprzedawcę', description: 'Nowa osoba i jej limit', value: 'przyjmij', emoji: e('plus') },
        { label: 'Usuń Sprzedawcę', description: 'Koniec współpracy', value: 'zwolnij', emoji: e('usun_osobe') },
        { label: 'Zmień Limit Sprzedawcy', description: 'Największe zamówienie, jakie weźmie', value: 'limit', emoji: e('statystyki') },
        { label: 'Zawieś Sprzedawcę', description: 'Albo zdejmij zawieszenie', value: 'zawies', emoji: e('zakaz') },
        { label: 'Zarobki Sprzedawców', description: 'Kto, ile zarabia i na ilu zamówieniach', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Ekipa Media', description: 'Kto nagrywa filmy i ile ich jest', value: 'media', emoji: e('film') },
        { label: 'Rekrutacja', description: 'Kogo szukamy i jakie są wymagania', value: 'rekrutacja', emoji: e('kadra') },
        { label: 'Wpłaty Na Projekt', description: 'Cel zbiórki i dane do wpłat', value: 'wplaty', emoji: e('serce') },
        { label: 'FAQ', description: 'Pytania i odpowiedzi dla klientów', value: 'faq', emoji: e('pytajnik') },
        { label: 'Serwer Zapasowy', description: 'Zaproszenie na drugi serwer', value: 'backup', emoji: e('link') },
        { label: 'Auto Ping', description: 'Gdzie pingować klienta po zakupie', value: 'autoping', emoji: e('dzwonek') },
        { label: 'Ochrona Serwera', description: 'Ataki, scam, kopia serwera i czat', value: 'ochrona', emoji: e('tarcza') },
        { label: stop ? 'Wznów Zamówienia' : 'Wstrzymaj Zamówienia', description: stop ? 'Klienci znowu mogą kupować' : 'Na chwilę bez nowych zakupów', value: 'zamowienia', emoji: e(stop ? 'otwarta' : 'klodka') },
      ]),
    ],
    banner: 'owner',
    footer: TX.title,
  });
});
const karteczka = (title, blocks, rows = [], dane = {}) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title, ...dane });

const plnTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : ''); // 1250 → „12.50”, 0 → „”

// ───────────── METODY PŁATNOŚCI ─────────────
const PCT = (txt) => Math.round(Number(String(txt).replace(',', '.').replace('%', '').trim()) * 10) / 10;
const pct = (n) => ui.code(`${String(n).replace('.', ',')}%`);
function widokMetod(guildId) {
  const metody = ustawienia.metody(guildId);
  return karteczka('Metody Płatności', [metody.map((m) => ui.li(`**${m.name}** - ${m.on ? `prowizja ${pct(m.fee)}${m.minGr ? `, min. ${ui.code(ui.zl(m.minGr))}` : ''}` : 'wyłączona'}`, e(m.on ? 'tak' : 'nie'))).join('\n')], [ui.select('ow:metoda', 'Wybierz Metodę Do Zmiany!', metody.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })))]);
}
const okienkoMetody = (m) =>
  ui.modal(`ow:metodaM:${m.id}`, m.name, [
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Włączona', value: 'on', emoji: e('tak'), default: m.on }, { label: 'Wyłączona', value: 'off', emoji: e('nie'), default: !m.on }] },
    { id: 'fee', label: 'Prowizja (%)', description: 'Dolicza się sama do kwoty, którą płaci klient', placeholder: 'np. 0 albo 5', value: String(m.fee), required: false, max: 5 },
    { id: 'min', label: 'Minimalna Kwota (PLN)', placeholder: 'np. 30 (puste = bez minimum)', value: plnTxt(m.minGr), required: false, max: 10 },
  ]);
async function zapiszMetode(i, id) {
  const m = ustawienia.metoda(i.guildId, id);
  if (!m) return i.reply(ODP(BRAK_METODY, 'err'));
  const on = ui.wartosc(i, 'status') !== 'off';
  const fee = PCT(ui.wartosc(i, 'fee') || 0);
  if (!(fee >= 0 && fee <= MAX_PROWIZJA)) return i.reply(ODP(`**Prowizję** wpisz jako liczbę od ${ui.code(0)} do ${ui.code(MAX_PROWIZJA)}.`, 'err'));
  const minGr = ui.wartosc(i, 'min') ? ui.grosze(ui.wartosc(i, 'min')) : 0;
  if (minGr === null || minGr > config.katalog.maxOrder * 100) return i.reply(ODP(`**Minimalną kwotę** wpisz jako liczbę do ${ui.code(ui.kwota(config.katalog.maxOrder))}.`, 'err'));
  if (!on && !ustawienia.wlaczone(i.guildId).some((x) => x.id !== m.id)) return i.reply(ODP('**Chociaż jedna** metoda musi zostać __włączona__.', 'err'));
  await i.deferUpdate();
  await ustawienia.ustaw(i.guildId, 'pay', { ...ustawienia.wez(i.guildId, 'pay'), [m.id]: { on, fee, minGr } });
  await i.editReply(ui.forEdit(widokMetod(i.guildId)));
  if (m.on === on && m.fee === fee && m.minGr === minGr) return null;
  registry.refreshSoon(i.guild, 'payments', 1000);
  return log(i.guild, 'finanse', 'Zmiana Metody Płatności', [
    ui.row('Metoda', ui.code(m.name), e(m.emoji)),
    m.on === on ? null : ui.row('Status', ui.code(on ? 'Włączona' : 'Wyłączona'), e(on ? 'tak' : 'nie')),
    m.fee === fee ? null : ui.row('Prowizja', `${pct(m.fee)} ➜ ${pct(fee)}`, e('procent')),
    m.minGr === minGr ? null : ui.row('Minimalna Kwota', `${ui.code(ui.zl(m.minGr))} ➜ ${ui.code(ui.zl(minGr))}`, e('koszyk')),
    kto(i, 'Zmienia'),
  ], { user: i.user });
}

// ───────────── SPRZEDAWCY ─────────────
const LIMIT = (gr) => ({ id: 'limit', label: `Limit Sprzedawcy (${config.currency})`, description: 'Największe zamówienie, jakie może wziąć', placeholder: 'np. 100 (puste = bez limitu)', value: plnTxt(gr), required: false, max: 12 });
const okienkoOsoby = () =>
  ui.modal('ow:przyjmijM', 'Dodaj Sprzedawcę', [{ id: 'osoba', label: 'Osoba', type: 'user', placeholder: 'Wybierz osobę...' }, LIMIT()]);
async function przyjmij(i) {
  const limitGr = team.czytajLimit(ui.wartosc(i, 'limit'));
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const [id] = ui.osoby(i, 'osoba');
  const member = id && (await i.guild.members.fetch(id).catch(() => null));
  if (!member) return i.editReply(ui.forReply(ODP('Tej osoby **nie ma** na __serwerze__.', 'err')));
  const r = await team.dodaj(i.guild, member, i.user.id, limitGr);
  return i.editReply(ui.forReply(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}
// nick do menu; kto wyszedł z serwera – sam nick konta
const nick = async (guild, id) => {
  const m = await guild.members.fetch(id).catch(() => null);
  return ui.tnij(m ? sellers.czysty(m.displayName) : (await guild.client.users.fetch(id).catch(() => null))?.username || id, 60);
};
async function zwolnij(i, id) {
  await i.deferUpdate();
  const r = await team.usun(i.guild, id, i.user.id, ui.clean(ui.wartosc(i, 'powod')));
  return i.editReply(ui.forEdit(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}

const SPRZEDAWCA = {
  zwolnij: { tytul: 'Usuń Sprzedawcę', body: '**Kto** kończy z nami __współpracę__?', ikona: 'usun_osobe', dopisek: () => '' },
  limit: { tytul: 'Limit Sprzedawcy', body: '**Komu** zmieniamy __limit__?', ikona: 'statystyki', dopisek: (s) => (s.limitGr ? ui.zl(s.limitGr) : 'Bez Limitu') },
  zawies: { tytul: 'Zawieś Sprzedawcę', body: '**Kto** nie bierze na razie __ticketów__?', ikona: 'zakaz', dopisek: (s) => (s.suspendedAt ? 'Zawieszenie' : '') },
};
async function widokSprzedawcow(i, co) {
  const W = SPRZEDAWCA[co];
  const lista = (await sellers.aktywni(i.guildId)).filter((s) => !ids.swojeKonto(i.member, s.userId)).slice(0, 25);
  if (!lista.length) return ODP(config.texts.settlements.empty, 'info');
  const opcje = await Promise.all(lista.map(async (s) => ({ label: `${await nick(i.guild, s.userId)}${W.dopisek(s) ? ` (${W.dopisek(s)})` : ''}`, value: s.userId })));
  return karteczka(W.tytul, [ui.zaczepka({ body: W.body, cta: '**Wybierz** osobę z listy **__poniżej__**!' }, W.ikona)], [ui.select(`ow:${co}`, 'Wybierz Osobę Z Listy!', opcje)]);
}
// wybrana osoba: limit i usuwanie → okienko • zawieszenie → okienko z powodem albo (gdy już je ma) zdejmujemy
async function wybranySprzedawca(i, co) {
  const [id] = i.values;
  const s = await sellers.aktywny(i.guildId, id);
  if (!s || ids.swojeKonto(i.member, id)) return i.update(ui.forEdit(ODP(s ? config.texts.errors.self : 'Ta osoba **już** u nas __nie sprzedaje__.', 'err')));
  if (co === 'zwolnij') return i.showModal(ui.modal(`ow:zwolnijM:${id}`, 'Usuń Sprzedawcę', [{ id: 'powod', label: 'Powód (Opcjonalnie)', placeholder: 'np. brak czasu', required: false, max: 200 }]));
  if (co === 'limit') return i.showModal(ui.modal(`ow:limitM:${id}`, 'Limit Sprzedawcy', [LIMIT(s.limitGr)]));
  if (!s.suspendedAt) return i.showModal(ui.modal(`ow:zawiesM:${id}`, 'Zawieś Sprzedawcę', [{ id: 'powod', label: 'Powód', placeholder: 'np. brak odpowiedzi na ticketach', max: 200 }]));
  await i.deferUpdate();
  const w = await zawieszenia.zdejmij(i.guild, id, { byId: i.user.id });
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}
async function zapiszSprzedawce(i, co, id) {
  const limitGr = co === 'limitM' ? team.czytajLimit(ui.wartosc(i, 'limit')) : 0;
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferUpdate();
  const member = await i.guild.members.fetch(id).catch(() => null);
  const w = co === 'zawiesM' ? await zawieszenia.ustaw(i.guild, id, { byId: i.user.id, powod: ui.clean(ui.wartosc(i, 'powod')) }) : member ? await team.zmienLimit(i.guild, member, limitGr, i.user.id) : { blad: 'Tej osoby **nie ma** na __serwerze__.' };
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}

// ───────────── WSTRZYMANE ZAMÓWIENIA ─────────────
// (atomowo – dwa kliknięcia naraz zmienią to tylko raz)
async function przelacz(i) {
  const stop = !(await wstrzymane(i.guildId));
  const r = await Guild.updateOne({ guildId: i.guildId, ordersClosed: { $ne: stop } }, { ordersClosed: stop });
  if (r.modifiedCount) {
    const wiersze = [ui.row('Nowe Zamówienia', ui.code(stop ? 'Wstrzymane' : 'Przyjmujemy'), e(stop ? 'klodka' : 'otwarta')), kto(i, 'Zmienia')];
    const tytul = stop ? 'Zamówienia Wstrzymane' : 'Zamówienia Wznowione';
    await team.karta(i.guild, 'changes', { tytul, wiersze });
    await log(i.guild, 'serwer', tytul, wiersze, { user: i.user });
  }
  await registry.refresh(i.guild, 'owner');
  return ODP(stop ? '**Nowe zamówienia** są teraz __wstrzymane__.' : '**Zamówienia** są znowu __włączone__!');
}

// ───────────── OBSŁUGA ─────────────
async function opcja(i, v) {
  if (v === 'produkty') return i.reply(await katalog.start(i.guildId));
  if (v === 'przyjmij') return i.showModal(okienkoOsoby());
  if (v === 'backup') return i.showModal(require('./backup.js').okienko(i.guildId));
  if (v === 'promocje') return i.reply(await require('./promocje.js').widok(i.guildId));
  if (v === 'autoping') return i.reply(require('./autoping.js').widok(i.guildId));
  if (v === 'metody') return i.reply(widokMetod(i.guildId));
  if (v === 'rekrutacja') return i.reply(require('./recruit.js').widokOwnera(i.guildId));
  if (v === 'ochrona') return i.reply(await require('./ochrona.js').widok(i.guild));
  if (v === 'media') return i.reply(await require('./media.js').widokOwnera(i.guild));
  if (v === 'wplaty') return i.reply(await require('./wplaty.js').widokOwnera(i.guildId));
  if (v === 'faq') return i.reply(require('./faq.js').widokOwnera(i.guildId));
  if (v === 'zarobki') return i.reply(await require('./zarobki.js').widok(i.guildId));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await (SPRZEDAWCA[v] ? widokSprzedawcow(i, v) : przelacz(i))));
}
async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    await opcja(i, i.values[0]);
    return registry.reset(i, 'owner');
  }
  if (akcja === 'metoda') {
    const m = ustawienia.metoda(i.guildId, i.values[0]);
    return m ? i.showModal(okienkoMetody(m)) : i.reply(ODP(BRAK_METODY, 'err'));
  }
  if (akcja === 'metodaM') return zapiszMetode(i, arg);
  if (akcja === 'przyjmijM') return przyjmij(i);
  if (akcja === 'zwolnijM') return zwolnij(i, arg);
  if (SPRZEDAWCA[akcja]) return wybranySprzedawca(i, akcja);
  if (akcja === 'limitM' || akcja === 'zawiesM') return zapiszSprzedawce(i, akcja, arg);
  return null;
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
