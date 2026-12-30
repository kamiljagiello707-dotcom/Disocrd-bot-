// 🍂 LeafCode︲PANEL OWNERA (właściciel i współwłaściciel). Menu: cennik (modules/katalogownera.js), promocje, metody płatności, limit projektów
// (modules/kolejka.js), developerzy (dodaj, usuń, limit, zawieszenie, zarobki), rekrutacja, auto ping, FAQ, serwer zapasowy, ochrona serwera i wstrzymanie zamówień.
// Ceny, usługi, skład i wstrzymane zamówienia trafiają też na #zmiany, żeby zespół wiedział o nich od razu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const katalog = require('./katalogownera.js');
const team = require('./team.js');
const zawieszenia = require('./suspensions.js');
const { Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.owner;
const MAX_PROWIZJA = 50; // %
const BRAK_METODY = '**Tej metody** płatności już __nie ma__.';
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
        { label: 'Cennik', description: 'Usługi, ceny i wolne terminy', value: 'produkty', emoji: e('metka') },
        { label: 'Promocje', description: 'Rabat na całą ofertę, kategorię lub pakiet', value: 'promocje', emoji: e('ogien') },
        { label: 'Rabat za opinię', description: 'Kod dla klienta po wystawieniu opinii', value: 'nagroda', emoji: e('procent') },
        { label: 'Metody płatności', description: 'Dostępność, prowizje i kwoty minimalne', value: 'metody', emoji: e('portfel') },
        { label: 'Hosting', description: 'Hostingi klientów i ich terminy', value: 'hosting', emoji: e('p_hosting') },
        { label: 'Kolejka projektów', description: 'Liczba projektów prowadzonych jednocześnie', value: 'kolejka', emoji: e('zegar') },
        { label: 'Dodaj osobę do zespołu', description: 'Developer lub middleman', value: 'przyjmij', emoji: e('plus') },
        { label: 'Usuń osobę z zespołu', description: 'Zakończenie współpracy', value: 'zwolnij', emoji: e('usun_osobe') },
        { label: 'Zmień limit developera', description: 'Maksymalna kwota jednego zamówienia', value: 'limit', emoji: e('statystyki') },
        { label: 'Zawieś developera', description: 'Nadanie lub zdjęcie zawieszenia', value: 'zawies', emoji: e('zakaz') },
        { label: 'Zarobki developerów', description: 'Podsumowanie zarobków i zamówień', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Rekrutacja', description: 'Otwarte stanowiska i wymagania', value: 'rekrutacja', emoji: e('kadra') },
        { label: 'Auto ping', description: 'Powiadomienia klienta po realizacji', value: 'autoping', emoji: e('dzwonek') },
        { label: 'FAQ', description: 'Pytania i odpowiedzi dla klientów', value: 'faq', emoji: e('pytajnik') },
        { label: 'Serwer zapasowy', description: 'Zaproszenie na drugi serwer', value: 'backup', emoji: e('link') },
        { label: 'Ochrona serwera', description: 'Zabezpieczenia, kopia serwera i czat', value: 'ochrona', emoji: e('tarcza') },
        { label: stop ? 'Wznów zamówienia' : 'Wstrzymaj zamówienia', description: stop ? 'Ponowne przyjmowanie zamówień' : 'Tymczasowy brak nowych zamówień', value: 'zamowienia', emoji: e(stop ? 'otwarta' : 'klodka') },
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
  return karteczka('Metody płatności', [metody.map((m) => ui.li(`**${m.name}** - ${m.on ? `prowizja ${pct(m.fee)}${m.minGr ? `, min. ${ui.code(ui.zl(m.minGr))}` : ''}` : 'wyłączona'}`, e(m.on ? 'tak' : 'nie'))).join('\n')], [ui.select('ow:metoda', 'Wybierz metodę płatności', metody.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })))]);
}
const okienkoMetody = (m) =>
  ui.modal(`ow:metodaM:${m.id}`, m.name, [
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Włączona', value: 'on', emoji: e('tak'), default: m.on }, { label: 'Wyłączona', value: 'off', emoji: e('nie'), default: !m.on }] },
    { id: 'fee', label: 'Prowizja (%)', description: 'Doliczana automatycznie do kwoty zamówienia', placeholder: 'np. 0 lub 5', value: String(m.fee), required: false, max: 5 },
    { id: 'min', label: 'Minimalna kwota (PLN)', placeholder: 'np. 30 (puste = bez minimum)', value: plnTxt(m.minGr), required: false, max: 10 },
  ]);
async function zapiszMetode(i, id) {
  const m = ustawienia.metoda(i.guildId, id);
  if (!m) return i.reply(ODP(BRAK_METODY, 'err'));
  const on = ui.wartosc(i, 'status') !== 'off';
  const fee = PCT(ui.wartosc(i, 'fee') || 0);
  if (!(fee >= 0 && fee <= MAX_PROWIZJA)) return i.reply(ODP(`**Prowizję** podaj jako liczbę od ${ui.code(0)} do ${ui.code(MAX_PROWIZJA)}.`, 'err'));
  const minGr = ui.wartosc(i, 'min') ? ui.grosze(ui.wartosc(i, 'min')) : 0;
  if (minGr === null || minGr > config.katalog.maxOrder * 100) return i.reply(ODP(`**Minimalną kwotę** podaj jako liczbę do ${ui.code(ui.kwota(config.katalog.maxOrder))}.`, 'err'));
  if (!on && !ustawienia.wlaczone(i.guildId).some((x) => x.id !== m.id)) return i.reply(ODP('**Zostaw** włączoną co najmniej __jedną metodę__.', 'err'));
  await i.deferUpdate();
  await ustawienia.ustaw(i.guildId, 'pay', { ...ustawienia.wez(i.guildId, 'pay'), [m.id]: { on, fee, minGr } });
  await i.editReply(ui.forEdit(widokMetod(i.guildId)));
  if (m.on === on && m.fee === fee && m.minGr === minGr) return null;
  registry.refreshSoon(i.guild, 'payments', 1000);
  return log(i.guild, 'finanse', 'Zmiana metody płatności', [
    ui.row('Metoda', ui.code(m.name), e(m.emoji)),
    m.on === on ? null : ui.row('Status', ui.code(on ? 'Włączona' : 'Wyłączona'), e(on ? 'tak' : 'nie')),
    m.fee === fee ? null : ui.row('Prowizja', `${pct(m.fee)} ➜ ${pct(fee)}`, e('procent')),
    m.minGr === minGr ? null : ui.row('Minimalna kwota', `${ui.code(ui.zl(m.minGr))} ➜ ${ui.code(ui.zl(minGr))}`, e('koszyk')),
    kto(i, 'Zmienia'),
  ], { user: i.user });
}

// ───────────── DEVELOPERZY I MIDDLEMANI ─────────────
const LIMIT = (gr) => ({ id: 'limit', label: `Limit zamówienia (${config.currency})`, description: 'Maksymalna kwota jednego zamówienia', placeholder: 'np. 500 (puste = bez limitu)', value: plnTxt(gr), required: false, max: 12 });
const okienkoOsoby = () =>
  ui.modal('ow:przyjmijM', 'Dodaj osobę do zespołu', [
    { id: 'osoba', label: 'Osoba', type: 'user', placeholder: 'Wybierz osobę...' },
    { id: 'rola', label: 'Stanowisko', type: 'select', options: [{ label: team.nazwa('seller'), value: 'seller', emoji: e('kod'), default: true }, { label: team.nazwa(team.MM), value: team.MM, emoji: e('tarcza') }] },
    { ...LIMIT(), label: `Limit developera (${config.currency})` },
  ]);
async function przyjmij(i) {
  const limitGr = team.czytajLimit(ui.wartosc(i, 'limit'));
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const [id] = ui.osoby(i, 'osoba');
  const member = id && (await i.guild.members.fetch(id).catch(() => null));
  if (!member) return i.editReply(ui.forReply(ODP('**Tej osoby** nie ma na __serwerze__.', 'err')));
  const r = ui.wartosc(i, 'rola') === team.MM ? await team.dodajMiddlemana(i.guild, member, i.user.id) : await team.dodaj(i.guild, member, i.user.id, limitGr);
  return i.editReply(ui.forReply(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}
// nick do menu; kto wyszedł z serwera – sam nick konta
const nick = async (guild, id) => {
  const m = await guild.members.fetch(id).catch(() => null);
  return ui.tnij(m ? sellers.czysty(m.displayName) : (await guild.client.users.fetch(id).catch(() => null))?.username || id, 60);
};
async function zwolnij(i, id, rola) {
  await i.deferUpdate();
  const r = await (rola === team.MM ? team.usunMiddlemana : team.usun)(i.guild, id, i.user.id, ui.clean(ui.wartosc(i, 'powod')));
  return i.editReply(ui.forEdit(ODP(r.blad || r.tekst, r.blad ? 'err' : 'ok')));
}

const SPRZEDAWCA = {
  zwolnij: { tytul: 'Usuń osobę z zespołu', body: '**Z kim** kończysz __współpracę__?', ikona: 'usun_osobe', dopisek: () => '' },
  limit: { tytul: 'Limit developera', body: '**Jaką** największą kwotę może mieć jedno __zamówienie__?', ikona: 'statystyki', dopisek: (s) => (s.limitGr ? ui.zl(s.limitGr) : 'Bez limitu') },
  zawies: { tytul: 'Zawieś developera', body: '**Zawieszona** osoba nie przejmie __nowych ticketów__.', ikona: 'zakaz', dopisek: (s) => (s.suspendedAt ? 'Zawieszenie' : '') },
};
async function widokSprzedawcow(i, co) {
  const W = SPRZEDAWCA[co];
  const lista = (await sellers.aktywni(i.guildId)).filter((s) => !ids.swojeKonto(i.member, s.userId));
  const mm = co === 'zwolnij' ? team.middlemani(i.guild) : []; // middleman nie ma limitu ani zawieszeń, więc jest tylko przy usuwaniu
  if (!lista.length && !mm.length) return ODP(config.texts.settlements.empty, 'info');
  const opcje = [
    ...(await Promise.all(lista.map(async (s) => ({ label: `${await nick(i.guild, s.userId)}${W.dopisek(s) ? ` (${W.dopisek(s)})` : ''}`, value: s.userId })))),
    ...mm.map((m) => ({ label: `${ui.tnij(sellers.czysty(m.displayName), 60)} (${team.nazwa(team.MM)})`, value: `${team.MM}:${m.id}` })),
  ].slice(0, 25);
  return karteczka(W.tytul, [ui.zaczepka({ body: W.body, cta: '**Wybierz** osobę z listy **__poniżej__**!' }, W.ikona)], [ui.select(`ow:${co}`, 'Wybierz osobę', opcje)]);
}
// wybrana osoba: limit i usuwanie → okienko • zawieszenie → okienko z powodem albo (gdy już je ma) zdejmujemy
async function wybranySprzedawca(i, co) {
  const [id] = i.values;
  const powod = (cel) => i.showModal(ui.modal(`ow:zwolnijM:${cel}`, 'Usuń osobę z zespołu', [{ id: 'powod', label: 'Powód (opcjonalnie)', placeholder: 'np. rezygnacja', required: false, max: 200 }]));
  if (co === 'zwolnij' && id.startsWith(`${team.MM}:`)) return powod(id.split(':').reverse().join(':')); // „ID:middleman”
  const s = await sellers.aktywny(i.guildId, id);
  if (!s || ids.swojeKonto(i.member, id)) return i.update(ui.forEdit(ODP(s ? config.texts.errors.self : '**Ta osoba** nie jest już __developerem__.', 'err')));
  if (co === 'zwolnij') return powod(id);
  if (co === 'limit') return i.showModal(ui.modal(`ow:limitM:${id}`, 'Limit developera', [LIMIT(s.limitGr)]));
  if (!s.suspendedAt) return i.showModal(ui.modal(`ow:zawiesM:${id}`, 'Zawieś developera', [{ id: 'powod', label: 'Powód', placeholder: 'np. brak odpowiedzi w ticketach', max: 200 }]));
  await i.deferUpdate();
  const w = await zawieszenia.zdejmij(i.guild, id, { byId: i.user.id });
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}
async function zapiszSprzedawce(i, co, id) {
  const limitGr = co === 'limitM' ? team.czytajLimit(ui.wartosc(i, 'limit')) : 0;
  if (limitGr === null) return i.reply(ODP(team.ZLY_LIMIT, 'err'));
  await i.deferUpdate();
  const member = await i.guild.members.fetch(id).catch(() => null);
  const w = co === 'zawiesM' ? await zawieszenia.ustaw(i.guild, id, { byId: i.user.id, powod: ui.clean(ui.wartosc(i, 'powod')) }) : member ? await team.zmienLimit(i.guild, member, limitGr, i.user.id) : { blad: '**Tej osoby** nie ma na __serwerze__.' };
  return i.editReply(ui.forEdit(ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
}

// ───────────── WSTRZYMANE ZAMÓWIENIA ─────────────
// (atomowo – dwa kliknięcia naraz zmienią to tylko raz)
async function przelacz(i) {
  const stop = !(await wstrzymane(i.guildId));
  const r = await Guild.updateOne({ guildId: i.guildId, ordersClosed: { $ne: stop } }, { ordersClosed: stop });
  if (r.modifiedCount) {
    const wiersze = [ui.row('Nowe zamówienia', ui.code(stop ? 'Wstrzymane' : 'Przyjmowane'), e(stop ? 'klodka' : 'otwarta')), kto(i, 'Zmienia')];
    const tytul = stop ? 'Zamówienia wstrzymane' : 'Zamówienia wznowione';
    await team.karta(i.guild, 'changes', { tytul, wiersze });
    await log(i.guild, 'serwer', tytul, wiersze, { user: i.user });
  }
  registry.refreshSoon(i.guild, 'queue', 1000);
  await registry.refresh(i.guild, 'owner');
  return ODP(stop ? '**Gotowe!** Nowe zamówienia są __wstrzymane__.' : '**Gotowe!** Znowu __przyjmujemy__ zamówienia.');
}

// ───────────── OBSŁUGA ─────────────
async function opcja(i, v) {
  if (v === 'produkty') return i.reply(await katalog.start(i.guildId));
  if (v === 'przyjmij') return i.showModal(okienkoOsoby());
  if (v === 'backup') return i.showModal(require('./backup.js').okienko(i.guildId));
  if (v === 'metody') return i.reply(widokMetod(i.guildId));
  if (v === 'rekrutacja') return i.reply(require('./recruit.js').widokOwnera(i.guildId));
  if (v === 'ochrona') return i.reply(await require('./ochrona.js').widok(i.guild));
  if (v === 'hosting') return i.reply(await require('./hosting.js').zarzadzanie(i.guildId));
  if (v === 'kolejka') return i.showModal(require('./kolejka.js').okienko(i.guildId));
  if (v === 'promocje') return i.reply(await require('./promocje.js').widok(i.guildId));
  if (v === 'nagroda') return i.showModal(require('./reviews.js').okienkoNagrody(i.guildId));
  if (v === 'autoping') return i.reply(require('./autoping.js').widok(i.guildId));
  if (v === 'faq') return i.reply(require('./faq.js').widokOwnera(i.guildId));
  if (v === 'zarobki') return i.reply(await require('./zarobki.js').widok(i.guildId));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await (SPRZEDAWCA[v] ? widokSprzedawcow(i, v) : przelacz(i))));
}
async function handle(i) {
  const [, akcja, arg, rola] = i.customId.split(':');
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
  if (akcja === 'zwolnijM') return zwolnij(i, arg, rola);
  if (SPRZEDAWCA[akcja]) return wybranySprzedawca(i, akcja);
  if (akcja === 'limitM' || akcja === 'zawiesM') return zapiszSprzedawce(i, akcja, arg);
  return null;
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
