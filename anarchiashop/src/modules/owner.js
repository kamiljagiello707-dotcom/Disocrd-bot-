// ⚔️ AnarchiaShop︲PANEL OWNERA (właściciel i współwłaściciel). Menu: zmień cenę, dodaj i usuń cennik, metody płatności, dodaj i usuń osobę
// z ekipy (sprzedawcy, realizatorzy), rekrutacja (modules/recruit.js), limit i zawieszenie sprzedawcy, wstrzymaj zamówienia. Cennik na kanale przemalowuje się sam, a nowe tickety liczą już po nowym kursie.
// Ceny, cenniki, skład i wstrzymane zamówienia trafiają też na #zmiany, żeby cała ekipa wiedziała od razu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const cennik = require('./cennik.js');
const team = require('./team.js');
const zawieszenia = require('./suspensions.js');
const { Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.cennik;
const TX = config.texts.owner;
const MAX_PROWIZJA = 50; // %
const BRAK = '**Tego cennika** już __nie ma__.';
const BRAK_METODY = '**Tej metody** już __nie ma__.';
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const kto = (i, slowo) => ui.row(slowo, `<@${i.user.id}>`, e('korona'));
const wstrzymane = async (guildId) => Boolean(await Guild.exists({ guildId, ordersClosed: true }));

registry.register('owner', async (guild) => {
  const stop = await wstrzymane(guild.id);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'korona')],
    rows: [
      ui.select('ow:opt', TX.placeholder, [
        { label: 'Zmień cenę', value: 'cena', emoji: e('metka') },
        { label: 'Dodaj cennik', value: 'dodaj', emoji: e('plus') },
        { label: 'Usuń cennik', value: 'usun', emoji: e('kosz') },
        { label: 'Zmień metody płatności', value: 'metody', emoji: e('portfel') },
        { label: 'Zmień rekrutację', value: 'rekrutacja', emoji: e('kadra') },
        { label: 'Dodaj osobę do ekipy', value: 'przyjmij', emoji: e('partner') },
        { label: 'Usuń osobę z ekipy', value: 'zwolnij', emoji: e('usun_osobe') },
        { label: 'Zmień limit sprzedawcy', value: 'limit', emoji: e('statystyki') },
        { label: 'Zawieś albo odwieś sprzedawcę', value: 'zawies', emoji: e('zakaz') },
        { label: stop ? 'Wznów zamówienia' : 'Wstrzymaj zamówienia', value: 'zamowienia', emoji: e(stop ? 'otwarta' : 'klodka') },
      ], { emoji: config.brandEmoji }),
    ],
    banner: 'owner',
    footer: TX.title,
  });
});
const karteczka = (title, blocks, rows = [], dane = {}) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title, ...dane });

// ───────────── CENNIKI ─────────────
const plnTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : '');
const nazwaKanalu = (p) => (p.channelId ? `<#${p.channelId}>` : ui.code(p.name));
// ceny w jednej linii: „10 500$ / od 100 PLN: 11 000$”
const opisCen = (p) => kasa.progi(p).map((x) => `${x.odGr ? `od ${kasa.pln(x.odGr)}: ` : ''}${kasa.pelna(x.kurs)}`).join(' / ');

function okienkoZmiany(p) {
  const [zwykly, wiekszy] = kasa.progi(p);
  return ui.modal(`ow:save:${p.key}`, p.name, [
    { id: 'rate', label: 'Ile $ Za 1 PLN', placeholder: 'np. 10500', value: zwykly?.kurs, max: 16 },
    { id: 'big', label: 'Ile $ Za 1 PLN Przy Większej Kwocie', placeholder: 'np. 11000 (puste = jeden kurs)', value: wiekszy?.kurs, required: false, max: 16 },
    { id: 'from', label: 'Od Ilu PLN Jest Większa Kwota', placeholder: 'np. 100', value: plnTxt(wiekszy?.odGr), required: false, max: 12 },
    { id: 'min', label: 'Minimalne Zamówienie (PLN)', placeholder: 'np. 10', value: plnTxt(p.minGr), required: false, max: 12 },
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Kaska Dostępna', value: 'jest', emoji: e('tak'), default: !p.soldOut }, { label: 'Brak Kaski', value: 'brak', emoji: e('nie'), default: p.soldOut }] },
  ]);
}
const okienkoNowego = () =>
  ui.modal('ow:create', 'Dodaj Cennik', [
    { id: 'name', label: 'Nazwa', placeholder: 'np. Anarchia BoxPvP', min: 2, max: 40 },
    { id: 'icon', label: 'Ikonka', type: 'select', options: C.icons.map((x, n) => ({ label: x.name, value: x.icon, emoji: e(x.icon), default: !n })) },
    { id: 'rate', label: 'Ile $ Za 1 PLN', placeholder: 'np. 10500', max: 16 },
    { id: 'big', label: 'Ile $ Za 1 PLN Od 100 PLN (Opcjonalnie)', placeholder: 'np. 11000', required: false, max: 16 },
    { id: 'min', label: 'Minimalne Zamówienie (PLN)', placeholder: 'np. 10', required: false, max: 12 },
  ]);

// to, co wpisał właściciel → { dane } albo { blad }
function czytajKurs(i) {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const kurs = kasa.liczba(v('rate'));
  if (!kurs) return { blad: '**Kurs** wpisz jako liczbę, np. __10500__.' };
  const duzy = v('big') ? kasa.liczba(v('big')) : null;
  if (v('big') && !duzy) return { blad: '**Większy kurs** wpisz jako liczbę, np. __11000__.' };
  if (duzy && duzy <= kurs) return { blad: '**Kurs** przy większej kwocie musi być __wyższy__ niż zwykły.' };
  const minGr = v('min') ? ui.grosze(v('min')) : 0;
  if (minGr === null) return { blad: '**Minimalne zamówienie** wpisz jako liczbę, np. __10__.' };
  if (minGr > C.maxOrder * 100) return { blad: `**Minimalne zamówienie** może mieć najwyżej ${ui.code(ui.kwota(C.maxOrder))}.` };
  const odGr = duzy ? ui.grosze(v('from') || '100') : 0;
  if (duzy && !odGr) return { blad: '**Większą kwotę** wpisz jako liczbę, np. __100__.' };
  if (duzy && odGr <= minGr) return { blad: '**Większa kwota** musi być wyższa niż __minimalne zamówienie__.' };
  return { dane: { tiers: cennik.progi(kurs, duzy, odGr), minGr } };
}
// nazwa bez znaków formatowania („Anarchia_BoxPvP” → „Anarchia BoxPvP”)
const nazwaZ = (s) => ui.clean(s).replace(/[*~|]/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

async function zapiszCene(i, key) {
  const p = await cennik.jeden(i.guildId, key);
  if (!p) return i.reply(ODP(BRAK, 'err'));
  const { dane, blad } = czytajKurs(i);
  if (blad) return i.reply(ODP(blad, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const nowy = await cennik.zmien(i.guild, p, { ...dane, soldOut: ui.wartosc(i, 'status') === 'brak' }, i.user.id);
  if (!nowy) return i.editReply(ui.forReply(ODP(BRAK, 'err')));
  const wiersze = [
    opisCen(p) === opisCen(nowy) ? null : ui.row('Było', ui.code(opisCen(p)), e('minus')),
    opisCen(p) === opisCen(nowy) ? null : ui.row('Jest', ui.code(opisCen(nowy)), e('plus')),
    p.minGr === nowy.minGr ? null : ui.row('Minimalne Zamówienie', ui.code(nowy.minGr ? ui.zl(nowy.minGr) : 'Bez Minimum'), e('koszyk')),
    p.soldOut === nowy.soldOut ? null : ui.row('Status', ui.code(nowy.soldOut ? 'Brak Kaski' : 'Kaska Dostępna'), e(nowy.soldOut ? 'nie' : 'tak')),
  ].filter(Boolean);
  if (!wiersze.length) return i.editReply(ui.forReply(ODP('**Nic** się nie __zmieniło__.', 'info')));
  await i.editReply(ui.forReply(ODP(`**Cennik** ${nazwaKanalu(nowy)} jest już __zmieniony__!`)));
  await team.karta(i.guild, 'changes', { tytul: 'Zmiana Ceny', wiersze: [ui.row('Cennik', nazwaKanalu(nowy), e(p.icon)), ...wiersze, kto(i, 'Zmienia')] });
  return log(i.guild, 'serwer', 'Zmiana Ceny', [ui.row('Cennik', ui.code(p.name), e(p.icon)), ...wiersze, kto(i, 'Zmienia')], { user: i.user });
}
async function zapiszNowy(i) {
  const name = nazwaZ(ui.wartosc(i, 'name'));
  const cenniki = await cennik.lista(i.guildId);
  const { dane, blad } = czytajKurs(i);
  const zle = name.length < 2 ? '**Nazwa** jest za __krótka__.'
    : cenniki.length >= C.max ? `**Masz już** ${ui.code(ui.odm(C.max, 'cennik', 'cenniki', 'cenników'))} - usuń któryś, żeby dodać __nowy__.`
    : cenniki.some((p) => p.name.toLowerCase() === name.toLowerCase()) ? `**Cennik** ${ui.code(name)} już __istnieje__.`
    : blad;
  if (zle) return i.reply(ODP(zle, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const ikona = C.icons.find((x) => x.icon === ui.wartosc(i, 'icon')) || C.icons[0];
  const { p, ch } = await cennik.dodaj(i.guild, { name, icon: ikona.icon, emoji: ikona.emoji, ...dane }, i.user.id);
  await i.editReply(ui.forReply(ODP(`**Cennik** <#${ch.id}> jest już __gotowy__!`)));
  const wiersze = [ui.row('Ceny', ui.code(opisCen(p)), e('pieniadze')), p.minGr ? ui.row('Minimalne Zamówienie', ui.code(ui.zl(p.minGr)), e('koszyk')) : null, kto(i, 'Dodaje')];
  await team.karta(i.guild, 'changes', { tytul: 'Nowy Cennik', wiersze: [ui.row('Cennik', `<#${ch.id}>`, e(ikona.icon)), ...wiersze] });
  return log(i.guild, 'serwer', 'Nowy Cennik', [ui.row('Cennik', `${ui.code(name)} <#${ch.id}>`, e(ikona.icon)), ...wiersze], { user: i.user });
}
async function usunCennik(i, key) {
  const p = await cennik.jeden(i.guildId, key);
  await i.update(ui.forEdit(p ? ODP(`**Cennik** ${ui.code(p.name)} jest __usunięty__.`) : ODP(BRAK, 'err')));
  if (!p) return null;
  await cennik.usun(i.guild, p);
  const wiersze = [ui.row('Cennik', ui.code(p.name), e(p.icon)), ui.row('Ceny', ui.code(opisCen(p)), e('pieniadze')), kto(i, 'Usuwa')];
  await team.karta(i.guild, 'changes', { tytul: 'Usunięty Cennik', wiersze });
  return log(i.guild, 'serwer', 'Usunięty Cennik', wiersze, { user: i.user });
}
// menu z cennikami (kilka cenników → który?)
const wybor = (tytul, tresc, ikona, id, cenniki) =>
  karteczka(tytul, [ui.zaczepka({ body: tresc, cta: '**Wybierz** cennik z listy **__poniżej__**!' }, ikona)], [ui.select(id, 'Wybierz cennik z listy!', cenniki.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) })))]);

// ───────────── METODY PŁATNOŚCI ─────────────
const PCT = (txt) => Math.round(Number(String(txt).replace(',', '.').replace('%', '').trim()) * 10) / 10;
const pct = (n) => ui.code(`${String(n).replace('.', ',')}%`);
function widokMetod(guildId) {
  const metody = ustawienia.metody(guildId);
  return karteczka('Metody Płatności', [metody.map((m) => ui.li(`**${m.name}** - ${m.on ? `prowizja ${pct(m.fee)}${m.minGr ? `, min. ${ui.code(ui.zl(m.minGr))}` : ''}` : 'wyłączona'}`, e(m.on ? 'tak' : 'nie'))).join('\n')], [ui.select('ow:metoda', 'Wybierz metodę, którą chcesz zmienić!', metody.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })))]);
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
  if (minGr === null || minGr > C.maxOrder * 100) return i.reply(ODP(`**Minimalną kwotę** wpisz jako liczbę do ${ui.code(ui.kwota(C.maxOrder))}.`, 'err'));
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

// ───────────── EKIPA (sprzedawcy i realizatorzy) ─────────────
const IKONY = { seller: 'koszyk', realizator: 'partner' };
const LIMIT = (gr) => ({ id: 'limit', label: `Limit Sprzedawcy (${config.currency})`, description: 'Największe zamówienie, jakie może wziąć', placeholder: 'np. 100 (puste = bez limitu)', value: plnTxt(gr), required: false, max: 12 });
const okienkoOsoby = () =>
  ui.modal('ow:przyjmijM', 'Dodaj Osobę Do Ekipy', [
    { id: 'osoba', label: 'Osoba', type: 'user', placeholder: 'Wybierz osobę...' },
    { id: 'rola', label: 'Co Będzie Robić?', type: 'select', options: team.ROLE.map((r, n) => ({ label: team.nazwa(r), value: r, emoji: e(IKONY[r]), default: !n })) },
    LIMIT(),
  ]);
async function przyjmij(i) {
  const limitGr = team.czytajLimit(ui.wartosc(i, 'limit'));
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const [id] = ui.osoby(i, 'osoba');
  const member = id && (await i.guild.members.fetch(id).catch(() => null));
  if (!member) return i.editReply(ui.forReply(ODP('Tej osoby **nie ma** na __serwerze__.', 'err')));
  const rola = team.ROLE.includes(ui.wartosc(i, 'rola')) ? ui.wartosc(i, 'rola') : team.ROLE[0];
  const r = await team.dodaj(i.guild, member, rola, i.user.id, rola === 'seller' ? limitGr : 0);
  return i.editReply(ui.forReply(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}
// nick do menu; kto wyszedł z serwera – sam nick konta
const nick = async (guild, id) => {
  const m = await guild.members.fetch(id).catch(() => null);
  return ui.tnij(m ? sellers.czysty(m.displayName) : (await guild.client.users.fetch(id).catch(() => null))?.username || id, 60);
};
async function widokZwolnij(i) {
  const rola = ids.roleId(i.guildId, 'realizator');
  const realizatorzy = rola ? [...i.guild.members.cache.filter((m) => m.roles.cache.has(rola)).values()] : [];
  const sprzedawcy = await sellers.aktywni(i.guildId);
  const opcje = [
    ...(await Promise.all(sprzedawcy.map(async (s) => ({ label: `${await nick(i.guild, s.userId)} (${team.nazwa('seller')})`, value: `seller:${s.userId}` })))),
    ...realizatorzy.map((m) => ({ label: `${ui.tnij(sellers.czysty(m.displayName), 60)} (${team.nazwa('realizator')})`, value: `realizator:${m.id}` })),
  ].slice(0, 25);
  if (!opcje.length) return ODP('**W ekipie** nie ma jeszcze żadnego __sprzedawcy__ ani __realizatora__.', 'info');
  return karteczka('Usuń Osobę Z Ekipy', [ui.zaczepka({ body: '**Kto** kończy z nami __współpracę__?', cta: '**Wybierz** osobę z listy **__poniżej__**!' }, 'usun_osobe')], [ui.select('ow:zwolnij', 'Wybierz osobę z listy!', opcje)]);
}
async function zwolnij(i, rola, id) {
  await i.deferUpdate();
  const r = await team.usun(i.guild, id, rola, i.user.id, ui.clean(ui.wartosc(i, 'powod')));
  return i.editReply(ui.forEdit(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}

// ───────────── LIMIT I ZAWIESZENIE SPRZEDAWCY ─────────────
const SPRZEDAWCA = {
  limit: { tytul: 'Limit Sprzedawcy', body: '**Komu** zmieniamy __limit__?', ikona: 'statystyki', dopisek: (s) => (s.limitGr ? ui.zl(s.limitGr) : 'Bez Limitu') },
  zawies: { tytul: 'Zawieś Sprzedawcę', body: '**Kto** nie bierze na razie __ticketów__?', ikona: 'zakaz', dopisek: (s) => (s.suspendedAt ? 'Zawieszenie' : '') },
};
async function widokSprzedawcow(i, co) {
  const W = SPRZEDAWCA[co];
  const lista = (await sellers.aktywni(i.guildId)).filter((s) => !ids.swojeKonto(i.member, s.userId)).slice(0, 25);
  if (!lista.length) return ODP(config.texts.settlements.empty, 'info');
  const opcje = await Promise.all(lista.map(async (s) => ({ label: `${await nick(i.guild, s.userId)}${W.dopisek(s) ? ` (${W.dopisek(s)})` : ''}`, value: s.userId })));
  return karteczka(W.tytul, [ui.zaczepka({ body: W.body, cta: '**Wybierz** osobę z listy **__poniżej__**!' }, W.ikona)], [ui.select(`ow:${co}`, 'Wybierz osobę z listy!', opcje)]);
}
// wybrana osoba: limit → okienko • zawieszenie → okienko z powodem albo (gdy już je ma) zdejmujemy
async function wybranySprzedawca(i, co) {
  const [id] = i.values;
  const s = await sellers.aktywny(i.guildId, id);
  if (!s || ids.swojeKonto(i.member, id)) return i.update(ui.forEdit(ODP(s ? config.texts.errors.self : 'Ta osoba **już** u nas __nie sprzedaje__.', 'err')));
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
  if (v === 'dodaj') return i.showModal(okienkoNowego());
  if (v === 'przyjmij') return i.showModal(okienkoOsoby());
  if (v === 'metody') return i.reply(widokMetod(i.guildId));
  if (v === 'rekrutacja') return i.reply(require('./recruit.js').widokOwnera(i.guildId));
  if (v === 'cena' || v === 'usun') {
    const cenniki = await cennik.lista(i.guildId);
    if (!cenniki.length) return i.reply(ODP('**Nie ma** jeszcze żadnego __cennika__.', 'info'));
    if (v === 'cena' && cenniki.length === 1) return i.showModal(okienkoZmiany(cenniki[0]));
    return i.reply(v === 'cena' ? wybor('Zmiana Ceny', '**Gdzie** zmieniamy __cenę__?', 'metka', 'ow:cena', cenniki) : wybor('Usuń Cennik', '**Który** cennik ma __zniknąć__?', 'kosz', 'ow:usun', cenniki));
  }
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await (v === 'zwolnij' ? widokZwolnij(i) : SPRZEDAWCA[v] ? widokSprzedawcow(i, v) : przelacz(i))));
}
async function handle(i) {
  const [, akcja, arg, id] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    await opcja(i, i.values[0]);
    return registry.reset(i, 'owner');
  }
  if (akcja === 'cena') {
    const p = await cennik.jeden(i.guildId, i.values[0]);
    return p ? i.showModal(okienkoZmiany(p)) : i.reply(ODP(BRAK, 'err'));
  }
  if (akcja === 'save') return zapiszCene(i, arg);
  if (akcja === 'create') return zapiszNowy(i);
  // kanał cennika znika na stałe, więc bot pyta drugi raz
  if (akcja === 'usun') {
    const p = await cennik.jeden(i.guildId, i.values[0]);
    if (!p) return i.update(ui.forEdit(ODP(BRAK, 'err')));
    return i.update(ui.forEdit(karteczka('Usuń Cennik', [ui.quote(`${ui.code(p.name)} zniknie **razem** z __kanałem__. Na pewno?`, e('uwaga'))], [ui.buttons(ui.button(`ow:usunOk:${p.key}`, 'Usuń Cennik', e('kosz'), 'red'))], { color: ui.KOLORY.err })));
  }
  if (akcja === 'usunOk') return usunCennik(i, arg);
  if (akcja === 'metoda') {
    const m = ustawienia.metoda(i.guildId, i.values[0]);
    return m ? i.showModal(okienkoMetody(m)) : i.reply(ODP(BRAK_METODY, 'err'));
  }
  if (akcja === 'metodaM') return zapiszMetode(i, arg);
  if (akcja === 'przyjmijM') return przyjmij(i);
  if (akcja === 'zwolnij') return i.showModal(ui.modal(`ow:zwolnijM:${i.values[0]}`, 'Usuń Osobę Z Ekipy', [{ id: 'powod', label: 'Powód (Opcjonalnie)', placeholder: 'np. brak czasu', required: false, max: 200 }]));
  if (akcja === 'zwolnijM') return zwolnij(i, arg, id);
  if (SPRZEDAWCA[akcja]) return wybranySprzedawca(i, akcja);
  if (akcja === 'limitM' || akcja === 'zawiesM') return zapiszSprzedawce(i, akcja, arg);
  return null;
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
