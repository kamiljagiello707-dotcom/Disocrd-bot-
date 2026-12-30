// 🐒 JungleExchange︲PANEL OWNERA (właściciel i współwłaściciel). Menu: prowizje, najmniejsza prowizja, włączone waluty, dodaj i usuń osobę z ekipy
// (exchangerzy, middlemani), limit i zawieszenie exchangera, rekrutacja (modules/recruit.js), zniżka za opinię, auto ping, serwer zapasowy, ochrona serwera, wstrzymaj wymiany.
// Każda taka zmiana trafia też na #zmiany, żeby cała ekipa wiedziała od razu, a prowizje, kalkulator i nowe tickety liczą już po nowemu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const prowizje = require('./prowizje.js');
const team = require('./team.js');
const zawieszenia = require('./suspensions.js');
const { Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.owner;
const MAX_MIN = 100; // PLN – tyle najwyżej może wynosić najmniejsza prowizja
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
        { label: 'Zmień Prowizje', description: 'Osobno dla każdej wymiany', value: 'prowizje', emoji: e('procent') },
        { label: 'Zmień Najmniejszą Prowizję', description: 'Kwota, poniżej której nie schodzimy', value: 'min', emoji: e('pieniadze') },
        { label: 'Włącz Albo Wyłącz Waluty', description: 'Co teraz wymieniamy?', value: 'waluty', emoji: e('wymiana') },
        { label: 'Dodaj Osobę Do Ekipy', description: 'Exchanger albo middleman', value: 'przyjmij', emoji: e('plus') },
        { label: 'Usuń Osobę Z Ekipy', description: 'Koniec współpracy', value: 'zwolnij', emoji: e('usun_osobe') },
        { label: 'Zmień Limit Exchangera', description: 'Największa wymiana, jaką weźmie', value: 'limit', emoji: e('statystyki') },
        { label: 'Zawieś Albo Odwieś Exchangera', description: 'Przerwa od nowych ticketów', value: 'zawies', emoji: e('zakaz') },
        { label: 'Rekrutacja', description: 'Kogo szukamy i jakie są wymagania', value: 'rekrutacja', emoji: e('kadra') },
        { label: 'Zniżka Za Opinię', description: 'Kod dla klienta, który oceni wymianę', value: 'nagroda', emoji: e('prezent') },
        { label: 'Auto Ping', description: 'Gdzie pingować klienta po wymianie', value: 'autoping', emoji: e('dzwonek') },
        { label: 'Serwer Zapasowy', description: 'Zaproszenie na drugi serwer', value: 'backup', emoji: e('link') },
        { label: 'Ochrona Serwera', description: 'Ataki, scam, kopia serwera i czat', value: 'ochrona', emoji: e('tarcza') },
        { label: stop ? 'Wznów Wymiany' : 'Wstrzymaj Wymiany', description: stop ? 'Klienci znowu otworzą tickety' : 'Nowe tickety z wymianą stop', value: 'wstrzymaj', emoji: e(stop ? 'otwarta' : 'klodka') },
      ]),
    ],
    banner: 'owner',
    footer: TX.title,
  });
});
const karteczka = (title, blocks, rows = [], dane = {}) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title, ...dane });

const plnTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : ''); // 1250 → „12.50”, 0 → „”

// zmiana widoczna dla całej ekipy (#zmiany) i w logach
async function oglos(i, tytul, wiersze) {
  await team.karta(i.guild, 'changes', { tytul, wiersze: [...wiersze, kto(i, 'Zmienia')] });
  await log(i.guild, 'finanse', tytul, [...wiersze, kto(i, 'Zmienia')], { user: i.user });
}

// ───────────── PROWIZJE ─────────────
// najpierw „z czego”, potem jedna albo kilka walut „na co” i jedna liczba dla wszystkich
const opis = (n) => (n === null ? 'nie robimy' : n ? ustawienia.pctTxt(n) : '1:1');
const wybierzZ = (guildId) => ui.select('ow:z', 'Wybierz, z czego wymienia klient!', prowizje.wybor(ustawienia.wlaczone(guildId)));
const widokProwizji = (guildId) => karteczka('Zmień Prowizje', [ui.zaczepka({ body: '**Która** wymiana ma mieć inną __prowizję__?', cta: '**Wybierz** walutę, którą wysyła klient, **__poniżej__**!' }, 'procent')], [wybierzZ(guildId)]);
function widokWaluty(guildId, z) {
  const inne = ustawienia.wlaczone(guildId).filter((w) => w.id !== z.id);
  if (!inne.length) return ODP('**Włącz** najpierw jeszcze jedną __walutę__.', 'info');
  return karteczka(`Prowizje ${z.name}`, [
    [ui.sekcja(e(z.emoji), `Klient Wysyła ${z.name}:`), ...inne.map((w) => ui.li(`**${w.name}** - ${ui.code(opis(ustawienia.prowizja(guildId, z.id, w.id)))}`, e(w.emoji)))].join('\n'),
    ui.cta('**Wybierz** jedną albo kilka walut **__poniżej__**!'),
  ], [ui.select(`ow:na:${z.id}`, 'Wybierz, na co wymieniamy!', inne.map((w) => ({ label: w.name, description: `Teraz: ${opis(ustawienia.prowizja(guildId, z.id, w.id))}`, value: w.id, emoji: e(w.emoji) })), { min: 1, max: inne.length }), wybierzZ(guildId)]);
}
// waluty jadą w customId jako miejsca na liście (limit Discorda to 100 znaków)
const nrWaluty = (id) => config.waluty.findIndex((w) => w.id === id);
const okienkoProwizji = (guildId, z, na) => {
  const teraz = [...new Set(na.map((id) => ustawienia.prowizja(guildId, z, id)))];
  return ui.modal(`ow:pctM:${z}:${na.map(nrWaluty).join('.')}`, `Prowizja Z ${ustawienia.nazwaWaluty(z)}`, [{ id: 'pct', label: 'Prowizja (%)', description: '0 = wymiana 1:1, puste = takiej wymiany nie robimy', placeholder: 'np. 6 albo 4,5', value: teraz.length === 1 && teraz[0] !== null ? String(teraz[0]).replace('.', ',') : '', required: false, max: 5 }]);
};
async function zapiszProwizje(i, zId, numery) {
  const z = ustawienia.waluta(zId);
  const na = String(numery).split('.').map((n) => config.waluty[Number(n)]).filter((w) => w && w.id !== zId);
  if (!z || !na.length) return i.reply(ODP(config.texts.errors.old, 'info'));
  const wpis = String(ui.wartosc(i, 'pct') || '').trim();
  const pct = wpis ? ustawienia.procent(wpis) : null;
  if (wpis && pct === null) return i.reply(ODP(`**Prowizję** wpisz jako liczbę od ${ui.code(0)} do ${ui.code(100)}.`, 'err'));
  const zmiany = na.map((w) => ({ w, bylo: ustawienia.prowizja(i.guildId, z.id, w.id) })).filter((x) => x.bylo !== pct);
  await i.deferUpdate();
  if (zmiany.length) await ustawienia.zmienProwizje(i.guildId, z.id, Object.fromEntries(zmiany.map((x) => [x.w.id, pct])));
  await i.editReply(ui.forEdit(widokWaluty(i.guildId, z)));
  if (!zmiany.length) return null;
  prowizje.odswiez(i.guild);
  return oglos(i, 'Nowe Prowizje', zmiany.map((x) => ui.row(`${z.name} → ${x.w.name}`, `${ui.code(opis(x.bylo))} ➜ ${ui.code(opis(pct))}`, e(x.w.emoji))));
}

// ───────────── NAJMNIEJSZA PROWIZJA ─────────────
const okienkoMin = (guildId) => ui.modal('ow:minM', 'Najmniejsza Prowizja', [{ id: 'kwota', label: `Najmniejsza Prowizja (${config.currency})`, description: 'Wymiany 1:1 dalej są bez prowizji', placeholder: 'np. 1.50 (puste = bez minimum)', value: plnTxt(ustawienia.wez(guildId, 'minFeeGr')), required: false, max: 8 }]);
async function zapiszMin(i) {
  const wpis = String(ui.wartosc(i, 'kwota') || '').trim();
  const gr = /^0*(?:[.,]0*)?$/.test(wpis) ? 0 : ui.grosze(wpis);
  if (gr === null || gr > MAX_MIN * 100) return i.reply(ODP(`**Kwotę** wpisz jako liczbę do ${ui.code(ui.kwota(MAX_MIN))}.`, 'err'));
  const bylo = ustawienia.wez(i.guildId, 'minFeeGr');
  if (gr === bylo) return i.reply(ODP('**Nic** się nie __zmieniło__.', 'info'));
  await i.deferReply({ flags: ui.EPH });
  await ustawienia.ustaw(i.guildId, 'minFeeGr', gr);
  await oglos(i, 'Nowa Najmniejsza Prowizja', [ui.row('Najmniejsza Prowizja', `${ui.code(ui.zl(bylo))} ➜ ${ui.code(ui.zl(gr))}`, e('procent'))]);
  return i.editReply(ui.forReply(ODP(`**Najmniejsza prowizja** to teraz ${ui.code(ui.zl(gr))}.`)));
}

// ───────────── WALUTY ─────────────
const widokWalut = (guildId) => {
  const lista = ustawienia.waluty(guildId);
  return karteczka('Waluty', [ui.zaczepka({ body: '**Zaznacz** waluty, które teraz __wymieniamy__!', cta: '**Odznacz** coś w menu **__poniżej__**, a klient tego **nie wybierze**!' }, 'wymiana')], [ui.select('ow:waluty', 'Wybierz waluty, które wymieniamy!', lista.map((w) => ({ label: w.name, value: w.id, emoji: e(w.emoji), default: w.on })), { min: 2, max: lista.length })]);
};
async function zapiszWaluty(i) {
  const zmiany = ustawienia.waluty(i.guildId).filter((w) => w.on !== i.values.includes(w.id));
  if (!zmiany.length) return i.update(ui.forEdit(ODP('**Nic** się nie __zmieniło__.', 'info')));
  await i.deferUpdate();
  for (const w of zmiany) await ustawienia.przelaczWalute(i.guildId, w.id, !w.on);
  prowizje.odswiez(i.guild);
  await i.editReply(ui.forEdit(ODP(`**Wymieniamy** teraz: ${ustawienia.wlaczone(i.guildId).map((w) => ui.code(w.name)).join(' ')}`)));
  const lista = (on) => zmiany.filter((w) => w.on !== on).map((w) => ui.code(w.name)).join(' ');
  return oglos(i, 'Zmiana Walut', [lista(true) ? ui.row('Włączone', lista(true), e('tak')) : null, lista(false) ? ui.row('Wyłączone', lista(false), e('nie')) : null].filter(Boolean));
}

// ───────────── EKIPA (exchangerzy i middlemani) ─────────────
const IKONY = { seller: 'wymiana', middleman: 'partner' };
const LIMIT = (gr) => ({ id: 'limit', label: `Limit Exchangera (${config.currency})`, description: 'Największa wymiana, jaką może wziąć', placeholder: 'np. 100 (puste = bez limitu)', value: plnTxt(gr), required: false, max: 12 });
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
  const rola = ids.roleId(i.guildId, 'middleman');
  const middlemani = rola ? [...i.guild.members.cache.filter((m) => m.roles.cache.has(rola)).values()] : [];
  const exchangerzy = await sellers.aktywni(i.guildId);
  const opcje = [
    ...(await Promise.all(exchangerzy.map(async (s) => ({ label: `${await nick(i.guild, s.userId)} (${team.nazwa('seller')})`, value: `seller:${s.userId}` })))),
    ...middlemani.map((m) => ({ label: `${ui.tnij(sellers.czysty(m.displayName), 60)} (${team.nazwa('middleman')})`, value: `middleman:${m.id}` })),
  ].slice(0, 25);
  if (!opcje.length) return ODP('**W ekipie** nie ma jeszcze żadnego __exchangera__ ani __middlemana__.', 'info');
  return karteczka('Usuń Osobę Z Ekipy', [ui.zaczepka({ body: '**Kto** kończy z nami __współpracę__?', cta: '**Wybierz** osobę z listy **__poniżej__**!' }, 'usun_osobe')], [ui.select('ow:zwolnij', 'Wybierz osobę z listy!', opcje)]);
}
async function zwolnij(i, rola, id) {
  await i.deferUpdate();
  const r = await team.usun(i.guild, id, rola, i.user.id, ui.clean(ui.wartosc(i, 'powod')));
  return i.editReply(ui.forEdit(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}

// ───────────── LIMIT I ZAWIESZENIE EXCHANGERA ─────────────
const EXCHANGER = {
  limit: { tytul: 'Limit Exchangera', body: '**Komu** zmieniamy __limit__?', ikona: 'statystyki', dopisek: (s) => (s.limitGr ? ui.zl(s.limitGr) : 'Bez Limitu') },
  zawies: { tytul: 'Zawieś Exchangera', body: '**Kto** nie bierze na razie __ticketów__?', ikona: 'zakaz', dopisek: (s) => (s.suspendedAt ? 'Zawieszenie' : '') },
};
async function widokExchangerow(i, co) {
  const W = EXCHANGER[co];
  const lista = (await sellers.aktywni(i.guildId)).filter((s) => !ids.swojeKonto(i.member, s.userId)).slice(0, 25);
  if (!lista.length) return ODP(config.texts.settlements.empty, 'info');
  const opcje = await Promise.all(lista.map(async (s) => ({ label: `${await nick(i.guild, s.userId)}${W.dopisek(s) ? ` (${W.dopisek(s)})` : ''}`, value: s.userId })));
  return karteczka(W.tytul, [ui.zaczepka({ body: W.body, cta: '**Wybierz** osobę z listy **__poniżej__**!' }, W.ikona)], [ui.select(`ow:${co}`, 'Wybierz osobę z listy!', opcje)]);
}
// wybrana osoba: limit → okienko • zawieszenie → okienko z powodem albo (gdy już je ma) zdejmujemy
async function wybranyExchanger(i, co) {
  const [id] = i.values;
  const s = await sellers.aktywny(i.guildId, id);
  if (!s || ids.swojeKonto(i.member, id)) return i.update(ui.forEdit(ODP(s ? config.texts.errors.self : 'Ta osoba **już** u nas __nie wymienia__.', 'err')));
  if (co === 'limit') return i.showModal(ui.modal(`ow:limitM:${id}`, 'Limit Exchangera', [LIMIT(s.limitGr)]));
  if (!s.suspendedAt) return i.showModal(ui.modal(`ow:zawiesM:${id}`, 'Zawieś Exchangera', [{ id: 'powod', label: 'Powód', placeholder: 'np. brak odpowiedzi na ticketach', max: 200 }]));
  await i.deferUpdate();
  const w = await zawieszenia.zdejmij(i.guild, id, { byId: i.user.id });
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}
async function zapiszExchangera(i, co, id) {
  const limitGr = co === 'limitM' ? team.czytajLimit(ui.wartosc(i, 'limit')) : 0;
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferUpdate();
  const member = await i.guild.members.fetch(id).catch(() => null);
  const w = co === 'zawiesM' ? await zawieszenia.ustaw(i.guild, id, { byId: i.user.id, powod: ui.clean(ui.wartosc(i, 'powod')) }) : member ? await team.zmienLimit(i.guild, member, limitGr, i.user.id) : { blad: 'Tej osoby **nie ma** na __serwerze__.' };
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}

// ───────────── WSTRZYMANE WYMIANY ─────────────
// (atomowo – dwa kliknięcia naraz zmienią to tylko raz)
async function przelacz(i) {
  const stop = !(await wstrzymane(i.guildId));
  const r = await Guild.updateOne({ guildId: i.guildId, ordersClosed: { $ne: stop } }, { ordersClosed: stop });
  if (r.modifiedCount) await oglos(i, stop ? 'Wymiany Wstrzymane' : 'Wymiany Wznowione', [ui.row('Nowe Wymiany', ui.code(stop ? 'Wstrzymane' : 'Przyjmujemy'), e(stop ? 'klodka' : 'otwarta'))]);
  await registry.refresh(i.guild, 'owner');
  return ODP(stop ? '**Nowe wymiany** są teraz __wstrzymane__.' : '**Wymiany** są znowu __włączone__!');
}

// ───────────── OBSŁUGA ─────────────
async function opcja(i, v) {
  if (v === 'prowizje') return i.reply(widokProwizji(i.guildId));
  if (v === 'min') return i.showModal(okienkoMin(i.guildId));
  if (v === 'waluty') return i.reply(widokWalut(i.guildId));
  if (v === 'przyjmij') return i.showModal(okienkoOsoby());
  if (v === 'rekrutacja') return i.reply(require('./recruit.js').widokOwnera(i.guildId));
  if (v === 'nagroda') return i.showModal(require('./reviews.js').okienkoNagrody(i.guildId));
  if (v === 'autoping') return i.reply(require('./autoping.js').widok(i.guildId));
  if (v === 'backup') return i.showModal(require('./backup.js').okienko(i.guildId));
  if (v === 'ochrona') return i.reply(await require('./ochrona.js').widok(i.guild));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await (v === 'zwolnij' ? widokZwolnij(i) : EXCHANGER[v] ? widokExchangerow(i, v) : przelacz(i))));
}
async function handle(i) {
  const [, akcja, arg, id] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    await opcja(i, i.values[0]);
    return registry.reset(i, 'owner');
  }
  if (akcja === 'z') {
    const z = ustawienia.waluta(i.values[0]);
    return i.update(ui.forEdit(z ? widokWaluty(i.guildId, z) : ODP(config.texts.errors.old, 'info')));
  }
  if (akcja === 'na') return i.showModal(okienkoProwizji(i.guildId, arg, i.values));
  if (akcja === 'pctM') return zapiszProwizje(i, arg, id);
  if (akcja === 'minM') return zapiszMin(i);
  if (akcja === 'waluty') return zapiszWaluty(i);
  if (akcja === 'przyjmijM') return przyjmij(i);
  if (akcja === 'zwolnij') return i.showModal(ui.modal(`ow:zwolnijM:${i.values[0]}`, 'Usuń Osobę Z Ekipy', [{ id: 'powod', label: 'Powód (Opcjonalnie)', placeholder: 'np. brak czasu', required: false, max: 200 }]));
  if (akcja === 'zwolnijM') return zwolnij(i, arg, id);
  if (EXCHANGER[akcja]) return wybranyExchanger(i, akcja);
  if (akcja === 'limitM' || akcja === 'zawiesM') return zapiszExchangera(i, akcja, arg);
  return null;
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
