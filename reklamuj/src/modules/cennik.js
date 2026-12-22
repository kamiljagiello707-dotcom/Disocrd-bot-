// 📢 Reklamuj™︲CENNIK I ZAMÓWIENIA: panel „Cennik” → kategoria → pozycje z przyciskiem „Kliknij, aby zamówić!” → okienko → ticket z gotową ceną.
// Zamówienie = szkic reklamy w bazie; „Opublikuj Reklamę” na tickecie zamienia go w kanał klienta albo wpis na #reklamy.
// Przedłużenia i dodatki idą tą samą drogą. Ceny zmieniasz z Discorda (Panel Admina → Zmień Cennik).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const rk = require('../services/reklamy.js');
const { Ad, Package, Guild, Ticket } = require('../db/models');
const { log } = require('../logs.js');
const tickets = require('./tickets.js');
const { metoda, zProwizja } = require('./payments.js');

const { e } = ui;
const TX = config.texts.cennik;
const A = config.ads;
const MAX_POZYCJI = 8; // tyle pozycji mieści się w jednej wiadomości (limit Discorda: 40 komponentów)
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const rodzaj = (p) => rk.kategoria(p.category)?.kind;
const zCena = (p, nazwa = p.name) => `${nazwa} - ${ui.zl(p.priceGr)}`;

// ───────────── PANEL „CENNIK” ─────────────
registry.register('cennik', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'cena')],
    rows: [ui.select('cn:kat', TX.placeholder, config.cennik.map((k) => ({ label: k.name, value: k.id, emoji: e(k.emoji) })))],
    banner: 'cennik',
    footer: 'Cennik',
  }),
);

// pierwsze uruchomienie: pozycje z config.js trafiają do bazy (potem liczy się już tylko baza)
async function zapewnij(guildId) {
  const g = await Guild.findOneAndUpdate({ guildId }, { $set: { cennikSeeded: true } }, { upsert: true }).lean(); // stan sprzed zmiany
  if (g?.cennikSeeded || (await Package.exists({ guildId }))) return 0;
  const lista = config.cennik.flatMap((k) => k.items.map((p) => ({ guildId, key: p.key, category: k.id, name: p.name, priceGr: Math.round(p.price * 100), days: p.days || 0, ping: p.ping || 'none', pings: p.pings || 0, effect: p.effect || '' })));
  await Package.insertMany(lista.map((p, order) => ({ ...p, order })));
  return lista.length;
}

// kategoria cennika: pozycja → wiersze → przycisk (prywatnie, po wybraniu z menu)
// Czas i ping nie są pisane drugi raz, gdy mówi je już nazwa: „3 Dni”, „Tydzień”, „2 Tygodnie”, „Miesiąc”, „Bez Pingu”, „Z Pingiem Here”.
const dniZNazwy = (nazwa) => {
  const m = nazwa.toLowerCase().match(/(\d+)?\s*(dni|dzień|tydzień|tygodni|miesi)/);
  return m ? Number(m[1] || 1) * (m[2].startsWith('ty') ? 7 : m[2] === 'miesi' ? 30 : 1) : null;
};
const pingZNazwy = (p) => (p.ping === 'none' ? /bez pingu/i.test(p.name) : p.pings === 1 && p.name.toLowerCase().includes(p.ping));
const wierszePozycji = (p, wszystko = false) => [
  p.days && (wszystko || dniZNazwy(p.name) !== p.days) ? ui.row('Czas Trwania', ui.code(rk.dni(p.days)), e('kalendarz')) : null,
  rodzaj(p) === 'addon' || (!wszystko && pingZNazwy(p)) ? null : ui.row('Ping', ui.code(rk.pingTxt(p.ping, p.pings)), e('dzwonek')),
  ui.row('Cena', ui.code(ui.zl(p.priceGr)), e('pieniadze')),
];
async function widokKategorii(guildId, id) {
  const kat = rk.kategoria(id);
  const lista = kat ? (await rk.paczki(guildId, { category: id })).slice(0, MAX_POZYCJI) : [];
  if (!lista.length) return ODP('Tu **na razie** jest __pusto__.', 'info');
  return ui.panel({
    title: kat.name,
    blocks: lista.flatMap((p, n) => [...(n ? ['sep'] : []), [ui.sekcja(e(kat.emoji), p.name), ...wierszePozycji(p)].filter(Boolean).join('\n'), { row: ui.buttons(ui.button(`cn:buy:${p.key}`, TX.buy, e('koszyk'))) }]),
    ephemeral: true,
    footer: 'Cennik',
  });
}

// ───────────── ZAMÓWIENIE: okienko ─────────────
const metodyOpcje = (wybrana) => config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: p.fee ? `${p.fee}% Prowizji` : undefined, default: p.id === wybrana }));
const poleMetody = (wybrana) => ({ id: 'method', label: 'Metoda Płatności', type: 'select', placeholder: 'Wybierz metodę płatności...', options: metodyOpcje(wybrana) });
const dodatkiCennika = async (guildId) => (await rk.paczki(guildId)).filter((p) => rodzaj(p) === 'addon');

// co klient wpisał – gdyby link okazał się zły, „Popraw Formularz” otwiera okienko z tym samym tekstem
const wpisane = new Map(); // `${guildId}:${userId}` → { key, link, text, method, addons }
const kluczOsoby = (i) => `${i.guildId}:${i.user.id}`;

async function okienkoReklamy(guildId, p, pre = {}) {
  const dodatki = rodzaj(p) === 'channel' ? await dodatkiCennika(guildId) : [];
  return ui.modal(`cn:order:${p.key}`, rk.tytulPaczki(p), [
    { id: 'link', label: 'Link Do Twojego Serwera', placeholder: 'np. discord.gg/twojserwer', max: 120, value: pre.link },
    { id: 'text', label: 'Treść Reklamy', style: 'paragraph', placeholder: 'Co jest na Twoim serwerze i czemu warto wbić?', min: 10, max: A.maxText, value: pre.text },
    { id: 'banner', label: 'Baner (Opcjonalnie)', type: 'file', required: false, maxValues: 1 },
    poleMetody(pre.method),
    dodatki.length ? { id: 'addons', label: 'Dodatki (Opcjonalnie)', type: 'select', placeholder: 'Wybierz dodatki...', required: false, maxValues: dodatki.length, options: dodatki.map((d) => ({ label: zCena(d), value: d.key, default: pre.addons?.includes(d.key) })) } : null,
  ]);
}
const okienkoMetody = (kind, ad, p) => ui.modal(`cn:extra:${kind}:${ad._id}:${p.key}`, kind === 'extend' ? 'Przedłuż Reklamę' : p.name, [poleMetody()]);

// klik „Kliknij, aby zamówić!” (cennik, ticket „Zakup Reklamy”, „Moje Reklamy”)
async function zamow(i, key, pre) {
  const p = await rk.paczka(i.guildId, key);
  if (!p?.active) return i.reply(ODP('Tej pozycji **już nie ma** w __cenniku__.', 'err'));
  const b = await tickets.blokada(i, 'zakup');
  if (b) return i.reply(ODP(b, 'err'));
  if (rodzaj(p) !== 'addon') return i.showModal(await okienkoReklamy(i.guildId, p, pre));
  // dodatek: tylko do działającego własnego kanału
  const moje = await Ad.find({ guildId: i.guildId, userId: i.user.id, kind: 'channel', status: 'active' }).sort({ endAt: 1 }).lean();
  if (!moje.length) return i.reply(ODP('**Dodatki** są do __własnego kanału__ - najpierw weź **reklamę**!', 'err'));
  if (moje.length === 1) return dodatekDo(i, moje[0], p);
  return i.reply(
    ui.panel({
      title: p.name,
      blocks: [ui.zaczepka({ body: '**Do której** reklamy ma być ten __dodatek__?', cta: '**Wybierz** reklamę z menu __**poniżej**__!' }, 'rakieta')],
      rows: [ui.select(`cn:which:${p.key}`, 'Wybierz reklamę...', moje.map((ad) => ({ label: ad.serverName, value: String(ad._id), emoji: e('hashtag') })))],
      ephemeral: true,
      footer: 'Cennik',
    }),
  );
}
function dodatekDo(i, ad, p) {
  if (p.effect === 'top' && ad.top) return i.reply(ODP('**Ten kanał** jest już na __samej górze__!', 'info'));
  return i.showModal(okienkoMetody('addon', ad, p));
}

// ───────────── ZAMÓWIENIE: ticket ─────────────
async function nowySzkic(dane) {
  for (let n = 0; n < 5; n += 1) {
    const ad = await Ad.create({ ...dane, code: ui.losowyKod(8) }).catch((err) => {
      if (err.code === 11000) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
    if (ad) return ad;
  }
  throw new Error('Nie udało się wylosować kodu reklamy');
}
async function wyslanaReklama(i, key) {
  const guild = i.guild;
  const v = { link: ui.wartosc(i, 'link'), text: String(ui.wartosc(i, 'text')).trim(), method: ui.wartosc(i, 'method'), addons: [].concat(ui.wartosc(i, 'addons')).filter(Boolean) };
  const plik = ui.pliki(i, 'banner')[0];
  wpisane.set(kluczOsoby(i), { key, ...v });
  const POPRAW = (tresc) => ui.panel({ title: 'Uwaga', blocks: [ui.quote(tresc, e('nie'))], rows: [ui.buttons(ui.button(`cn:retry:${key}`, 'Popraw Formularz', e('olowek')))], ephemeral: true, color: ui.KOLORY.err, footer: 'Zakup Reklamy' });
  const wynik = await tickets.zalozZFormularza(i, 'zakup', async () => {
    const p = await rk.paczka(guild.id, key);
    if (!p?.active) return { stop: 'Tej pozycji **już nie ma** w __cenniku__.' };
    const m = metoda(v.method);
    if (!m) return { stop: POPRAW('Wybierz **metodę płatności** z __listy__.') };
    if (v.text.length < 10) return { stop: POPRAW('**Treść reklamy** jest za __krótka__.') };
    if (plik && !rk.czyObraz(plik)) return { stop: POPRAW('**Baner** musi być zdjęciem: `PNG`, `JPG` albo `GIF`.') };
    const l = await rk.sprawdzLink(guild, v.link, p.days);
    if (l.blad) return { stop: POPRAW(l.blad) };
    const dodatki = rodzaj(p) === 'channel' ? (await dodatkiCennika(guild.id)).filter((d) => v.addons.includes(d.key)) : [];
    const title = rk.tytulPaczki(p);
    const ad = await nowySzkic({
      guildId: guild.id, userId: i.user.id, kind: rodzaj(p), packageKey: p.key, title, text: v.text, days: p.days, ...rk.daneSerwera(l),
      banner: await rk.zapiszBaner(guild, plik, { user: i.user, serwer: l.name }),
      pings: [...rk.planPingow(p.ping, p.pings), ...dodatki.filter((d) => d.effect === 'ping').map(() => 'everyone')],
      top: dodatki.some((d) => d.effect === 'top'),
    });
    const baseGr = p.priceGr + dodatki.reduce((a, d) => a + d.priceGr, 0);
    return {
      cofnij: () => Ad.deleteOne({ _id: ad._id }),
      answers: [{ label: 'Reklama', value: title }, { label: 'Dodatki', value: dodatki.map((d) => d.name).join(', ') }, { label: 'Serwer', value: rk.linkSerwera(ad) }, { label: 'Metoda Płatności', value: m.name }],
      product: title, method: m.id, baseGr, priceGr: zProwizja(baseGr, m),
      order: { kind: 'new', adId: ad._id, packageKey: p.key, days: p.days, ping: p.ping, pings: p.pings, addons: dodatki.map((d) => ({ key: d.key, name: d.name, effect: d.effect, priceGr: d.priceGr })) },
    };
  });
  if (wynik) wpisane.delete(kluczOsoby(i));
  return wynik;
}
// przedłużenie albo dodatek do działającej reklamy
async function wyslanyDodatek(i, kind, adId, key) {
  const m = metoda(ui.wartosc(i, 'method'));
  return tickets.zalozZFormularza(i, 'zakup', async () => {
    const [ad, p] = [await Ad.findOne({ _id: adId, guildId: i.guildId, userId: i.user.id, status: 'active' }).lean().catch(() => null), await rk.paczka(i.guildId, key)];
    if (!ad) return { stop: 'Ta reklama **już się** __skończyła__.' };
    if (!p?.active) return { stop: 'Tej pozycji **już nie ma** w __cenniku__.' };
    if (!m) return { stop: 'Wybierz **metodę płatności** z __listy__.' };
    // jedno zamówienie tego samego naraz – inaczej klient mógłby zapłacić dwa razy
    const juz = await Ticket.findOne({ guildId: i.guildId, userId: i.user.id, status: 'open', realizedAt: null, 'order.kind': kind, 'order.adId': ad._id, 'order.packageKey': p.key }).lean();
    if (juz) return { stop: `**Masz już** takie zamówienie: <#${juz.channelId}>` };
    const title = kind === 'extend' ? rk.tytulPaczki(p) : p.name;
    return {
      answers: [{ label: kind === 'extend' ? 'Przedłużenie' : 'Dodatek', value: title }, { label: 'Serwer', value: rk.linkSerwera(ad) }, { label: 'Metoda Płatności', value: m.name }],
      product: title, method: m.id, baseGr: p.priceGr, priceGr: zProwizja(p.priceGr, m),
      order: { kind, adId: ad._id, packageKey: p.key, days: p.days, ping: p.ping, pings: p.pings, addons: kind === 'addon' ? [{ key: p.key, name: p.name, effect: p.effect, priceGr: p.priceGr }] : [] },
    };
  });
}

// ───────────── TICKET „ZAKUP REKLAMY” ─────────────
const blad = (tekst) => Object.assign(new Error(tekst), { tekst });
const AKCJE = { new: 'Opublikuj Reklamę', extend: 'Przedłuż Reklamę', addon: 'Dodaj Dodatek' };
tickets.rejestrujTyp('zakup', {
  // „Zakup Reklamy” z menu ticketów → lista pozycji z cenami → okienko
  async pokaz(i) {
    const lista = (await rk.paczki(i.guildId)).filter((p) => rodzaj(p) !== 'addon');
    return i.reply(
      ui.panel({
        title: 'Zakup Reklamy',
        blocks: [ui.zaczepka({ body: '**Jaką reklamę** dla Ciebie __ogarnąć__?', cta: '**Wybierz** reklamę z menu __**poniżej**__!' }, 'koszyk')],
        rows: [ui.select('cn:pick', 'Wybierz reklamę...', lista.map((p) => ({ label: zCena(p, rk.tytulPaczki(p)), value: p.key, emoji: e(rk.kategoria(p.category).emoji) })))],
        ephemeral: true,
        footer: 'Zakup Reklamy',
      }),
    );
  },
  poZalozeniu: (t) => (t.order?.kind === 'new' ? Ad.updateOne({ _id: t.order.adId }, { ticketCode: t.code }) : null),
  przyciski: (t) => (t.order?.kind === 'new' && !t.realizedAt ? [ui.button('cn:podglad', 'Podgląd Reklamy', e('oko'))] : []),
  akcja: (t) => AKCJE[t.order?.kind],
  async realizuj(guild, t, { sellerId }) {
    const ad = await Ad.findById(t.order?.adId);
    if (!ad) throw blad('Tej reklamy **nie ma** już w __bazie__.');
    if (t.order.kind === 'new') {
      const l = await rk.sprawdzLink(guild, ad.invite, ad.days);
      if (l.blad && !l.chwilowy) throw blad(`**Link klienta** ${l.powod}.`);
      await rk.publikuj(guild, ad, { byId: sellerId });
      return { zdanie: `**Twoja reklama** już __wisi__: ${rk.gdzie(ad)}`, naPv: '**Twoja reklama** już __wisi__!', url: rk.linkDo(ad) };
    }
    if (t.order.kind === 'extend') {
      await rk.przedluz(guild, ad, { days: t.order.days, ping: t.order.ping, pings: t.order.pings, byId: sellerId });
      return { zdanie: `**Twoja reklama** wisi teraz do ${ui.ts(ad.endAt, 'f')}.`, url: rk.linkDo(ad) };
    }
    if (ad.status !== 'active') throw blad('Ta reklama **już się** __skończyła__.');
    for (const d of t.order.addons) await (d.effect === 'top' ? rk.naGore(guild, ad) : rk.dodajPing(guild, ad, { byId: sellerId }));
    return { zdanie: `**${t.product}** jest już __dodany__!`, url: rk.linkDo(ad) };
  },
  // ticket zamknięty bez publikacji → szkic reklamy ląduje w koszu
  async poZamknieciu(t, guild) {
    if (t.realizedAt || t.order?.kind !== 'new') return;
    const ad = await Ad.findOne({ _id: t.order.adId, status: 'draft' });
    if (ad) await rk.zakoncz(guild, ad, 'Zamówienie anulowane');
  },
});
// partnerstwo: nazwę serwera i liczbę osób bot bierze sam z linku
tickets.rejestrujTyp('partnerstwo', {
  async przygotuj(i, v, { answers }) {
    const l = await rk.sprawdzLink(i.guild, v('link'));
    if (l.blad) return { stop: l.blad };
    return { answers: [{ label: 'Serwer', value: rk.linkSerwera(rk.daneSerwera(l)) }, { label: 'Osoby', value: rk.osoby(l.members) }, ...answers.filter((a) => a.label !== 'Link')] };
  },
});

// ───────────── PODGLĄD I POPRAWKI SZKICU (na tickecie) ─────────────
async function szkicZTicketu(i) {
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open' });
  const ad = t?.order?.kind === 'new' && !t.realizedAt ? await Ad.findOne({ _id: t.order.adId, status: 'draft' }) : null;
  return { t, ad, wolno: Boolean(t && (i.user.id === t.userId || tickets.obsluga(i.member, t))) };
}

// ───────────── CENNIK DLA ADMINISTRACJI („ZMIEŃ CENNIK”) ─────────────
const OPCJE_PINGU = [{ label: 'Bez Pingu', value: 'none:0' }, ...['everyone', 'here'].flatMap((p) => Array.from({ length: 10 }, (_, n) => ({ label: rk.pingTxt(p, n + 1), value: `${p}:${n + 1}` })))];
const pelnaNazwa = (p) => (rodzaj(p) === 'addon' ? p.name : rk.tytulPaczki(p));
async function widokAdmina(guildId) {
  const lista = await Package.find({ guildId }).sort({ order: 1, createdAt: 1 }).lean();
  return ui.panel({
    title: 'Zmień Cennik',
    blocks: [ui.zaczepka({ body: '**Co** zmieniamy w __cenniku__?', cta: '**Wybierz** pozycję z menu __**poniżej**__!' }, 'cena')],
    rows: [ui.select('cn:admP', 'Wybierz pozycję...', lista.map((p) => ({ label: `${zCena(p, pelnaNazwa(p))}${p.active ? '' : ' (Ukryta)'}`, value: p.key, emoji: e(rk.kategoria(p.category)?.emoji || 'cena') }))), ui.buttons(ui.button('cn:admNew', 'Dodaj Pozycję', e('plus')))],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}
const kartaPozycji = (p) =>
  ui.panel({
    title: 'Zmień Cennik',
    blocks: [[ui.sekcja(e(rk.kategoria(p.category)?.emoji || 'cena'), pelnaNazwa(p)), ...wierszePozycji(p, true), p.active ? null : ui.row('Status', ui.code('Ukryta'), e('oko'))].filter(Boolean).join('\n')],
    rows: [ui.buttons(ui.button(`cn:admE:${p.key}`, 'Zmień', e('olowek')), ui.button(`cn:admH:${p.key}`, p.active ? 'Ukryj' : 'Pokaż', e('oko')), ui.button(`cn:admD:${p.key}`, 'Usuń', e('kosz'), 'red')), ui.buttons(ui.button('cn:adm', 'Wróć', e('strzalki')))],
    ephemeral: true,
    footer: 'Panel Admina',
  });
const polaPozycji = (p = {}) => [
  { id: 'name', label: 'Nazwa', placeholder: 'np. Tydzień', max: 60, value: p.name },
  { id: 'price', label: `Cena (${config.currency})`, placeholder: 'np. 50.00', max: 12, value: p.priceGr ? (p.priceGr / 100).toFixed(2) : '' },
];
const polaReklamy = (p = {}) => [
  { id: 'days', label: 'Na Ile Dni?', placeholder: 'np. 7', max: 3, value: p.days || '' },
  { id: 'ping', label: 'Ping', type: 'select', options: OPCJE_PINGU.map((o) => ({ ...o, default: o.value === `${p.ping || 'none'}:${p.ping === 'none' ? 0 : p.pings || 0}` })) },
];
// okienko → { name, priceGr, days, ping, pings } albo { blad }
function zOkienka(i, addon) {
  const name = ui.clean(ui.wartosc(i, 'name')).replace(/[[\]*_]/g, '').slice(0, 60);
  const priceGr = ui.grosze(ui.wartosc(i, 'price'));
  if (!name) return { blad: 'Wpisz **nazwę** pozycji.' };
  if (!priceGr) return { blad: 'Wpisz **cenę** jako liczbę, np. __50.00__.' };
  if (addon) return { name, priceGr };
  const days = Number(ui.wartosc(i, 'days'));
  if (!Number.isInteger(days) || days < 1 || days > 365) return { blad: 'Wpisz **liczbę dni** od __1 do 365__.' };
  const [ping, ile] = String(ui.wartosc(i, 'ping') || 'none:0').split(':');
  return { name, priceGr, days, ping, pings: Number(ile) || 0 };
}
const opisPozycji = (p) => `${ui.code(pelnaNazwa(p))} ${ui.code(ui.zl(p.priceGr))}${p.days ? ` ${ui.code(rk.dni(p.days))} ${ui.code(rk.pingTxt(p.ping, p.pings))}` : ''}`;
const logCennika = (i, tytul, wiersze) => log(i.guild, 'ogolne', tytul, [...wiersze, ui.row('Zmienia', `<@${i.user.id}>`, e('tarcza'))], { user: i.user });

async function handleAdmin(i, akcja, key) {
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const pokaz = async (p) => (i.isFromMessage?.() || i.isMessageComponent?.() ? i.update(ui.forEdit(p)) : i.reply(p));
  if (akcja === 'adm') return pokaz(await widokAdmina(i.guildId));
  if (akcja === 'admNew')
    return i.showModal(ui.modal('cn:admNewM', 'Dodaj Pozycję', [{ id: 'kat', label: 'Kategoria', type: 'select', options: config.cennik.filter((k) => k.kind !== 'addon').map((k) => ({ label: k.name, value: k.id, emoji: e(k.emoji) })) }, ...polaPozycji(), ...polaReklamy()]));
  if (akcja === 'admNewM') {
    const category = ui.wartosc(i, 'kat');
    const d = zOkienka(i, false);
    if (!rk.kategoria(category)) return i.reply(ODP('Wybierz **kategorię** z __listy__.', 'err'));
    if (d.blad) return i.reply(ODP(d.blad, 'err'));
    if ((await Package.countDocuments({ guildId: i.guildId, category, active: true })) >= MAX_POZYCJI) return i.reply(ODP(`W jednej kategorii mieści się **${ui.odm(MAX_POZYCJI, 'pozycja', 'pozycje', 'pozycji')}** - najpierw coś __ukryj__.`, 'err'));
    const ost = await Package.findOne({ guildId: i.guildId }).sort({ order: -1 }).lean();
    const p = await Package.create({ guildId: i.guildId, key: `p${ui.losowyKod(7)}`, category, ...d, order: (ost?.order || 0) + 1 });
    await pokaz(kartaPozycji(p));
    return logCennika(i, 'Nowa Pozycja W Cenniku', [ui.row('Pozycja', opisPozycji(p), e('cena'))]);
  }
  const p = await Package.findOne({ guildId: i.guildId, key: akcja === 'admP' ? i.values[0] : key });
  if (!p) return i.reply(ODP('Tej pozycji **już nie ma** w __cenniku__.', 'err'));
  if (akcja === 'admP') return pokaz(kartaPozycji(p));
  if (akcja === 'admE') return i.showModal(ui.modal(`cn:admEM:${p.key}`, 'Zmień Pozycję', [...polaPozycji(p), ...(rodzaj(p) === 'addon' ? [] : polaReklamy(p))]));
  if (akcja === 'admEM') {
    const d = zOkienka(i, rodzaj(p) === 'addon');
    if (d.blad) return i.reply(ODP(d.blad, 'err'));
    const przed = opisPozycji(p);
    p.set(d);
    await p.save();
    await pokaz(kartaPozycji(p));
    return logCennika(i, 'Zmiana W Cenniku', [ui.row('Było', przed, e('cena')), ui.row('Jest', opisPozycji(p), e('cena'))]);
  }
  if (akcja === 'admH') {
    if (!p.active && (await Package.countDocuments({ guildId: i.guildId, category: p.category, active: true })) >= MAX_POZYCJI) return i.reply(ODP('Ta kategoria jest **pełna** - najpierw coś __ukryj__.', 'err'));
    p.active = !p.active;
    await p.save();
    await pokaz(kartaPozycji(p));
    return logCennika(i, p.active ? 'Pozycja Pokazana' : 'Pozycja Ukryta', [ui.row('Pozycja', opisPozycji(p), e('cena'))]);
  }
  if (akcja === 'admD') {
    await p.deleteOne();
    await i.update(ui.forEdit(await widokAdmina(i.guildId)));
    return logCennika(i, 'Pozycja Usunięta', [ui.row('Pozycja', opisPozycji(p), e('kosz'))]);
  }
  return null;
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
async function handle(i) {
  const [, akcja, a1, a2, a3] = i.customId.split(':');
  if (akcja.startsWith('adm')) return handleAdmin(i, akcja, a1);
  if (akcja === 'kat') {
    await i.reply(await widokKategorii(i.guildId, i.values[0]));
    return registry.reset(i, 'cennik');
  }
  if (akcja === 'buy') return zamow(i, a1);
  if (akcja === 'pick') return zamow(i, i.values[0]);
  if (akcja === 'retry') {
    const w = wpisane.get(kluczOsoby(i));
    return zamow(i, a1, w?.key === a1 ? w : undefined);
  }
  if (akcja === 'which') {
    const [ad, p] = [await Ad.findOne({ _id: i.values[0], userId: i.user.id, status: 'active' }).lean(), await rk.paczka(i.guildId, a1)];
    return ad && p?.active ? dodatekDo(i, ad, p) : i.reply(ODP('Ta reklama **już się** __skończyła__.', 'err'));
  }
  // „Przedłuż” / „Dokup Dodatek” z „Moje Reklamy”
  if (akcja === 'more') {
    const [ad, p] = [await Ad.findOne({ _id: a1, userId: i.user.id, status: 'active' }).lean(), await rk.paczka(i.guildId, i.values[0])];
    if (!ad || !p?.active) return i.reply(ODP('Ta reklama **już się** __skończyła__.', 'err'));
    const b = await tickets.blokada(i, 'zakup');
    if (b) return i.reply(ODP(b, 'err'));
    return rodzaj(p) === 'addon' ? dodatekDo(i, ad, p) : i.showModal(okienkoMetody('extend', ad, p));
  }
  if (akcja === 'order') return wyslanaReklama(i, a1);
  if (akcja === 'extra') return wyslanyDodatek(i, a1 === 'extend' ? 'extend' : 'addon', a2, a3);

  if (['podglad', 'edit', 'editM'].includes(akcja)) {
    const { t, ad, wolno } = await szkicZTicketu(i);
    if (!wolno) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    if (!ad) return i.reply(ODP('Ta reklama jest już **opublikowana** - zmienisz ją w **Panelu Klienta**.', 'info'));
    if (akcja === 'podglad') {
      await i.deferReply({ flags: ui.EPH }); // baner klienta trzeba najpierw pobrać
      const p = await rk.podglad(i.guild, ad, [ui.buttons(ui.button('cn:edit', 'Edytuj Reklamę', e('olowek')))]);
      return i.editReply({ ...ui.forEdit(p), files: p.files });
    }
    const zmiany = require('./reklamy.js');
    if (akcja === 'edit') return i.showModal(zmiany.okienkoEdycji('cn:editM', ad));
    await i.deferReply({ flags: ui.EPH });
    const z = await zmiany.zmianyZOkienka(i, ad);
    if (z.blad) return i.editReply(ui.forEdit(ODP(z.blad, 'err')));
    ad.set(z.pola);
    await ad.save();
    if (z.pola.invite) {
      t.answers = t.answers.map((a) => (a.label === 'Serwer' ? { label: a.label, value: rk.linkSerwera(ad) } : { label: a.label, value: a.value }));
      await t.save();
      await tickets.odswiezPodsumowanie(i.guild, t);
    }
    await i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **zmienia** treść __reklamy__.`, e('olowek'))], { title: 'Zmiana Reklamy', footer: 'Ticket' }));
    return i.editReply(ui.forEdit(ODP('**Reklama** __zmieniona__.')));
  }
  return null;
}

module.exports = { name: 'cennik', prefix: 'cn', handle, zapewnij, widokAdmina, widokKategorii, nowySzkic, zCena, rodzaj };
