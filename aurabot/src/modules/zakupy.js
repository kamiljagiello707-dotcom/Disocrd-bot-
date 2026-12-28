// 🔮 Aurabot︲🛒 zakupy: produkty, płatności, opinie, legit checki, panel klienta, losowanie i kadra
const { Zakup, Opinia, Osoba, Ticket } = require('../db/modele.js');
const S = require('../ai/schemat.js');
const M = require('../ai/motywy.js');
const kanaly = require('../kanaly.js');
const serwery = require('../serwery.js');
const { poKolei } = require('../kolejka.js');
const liczniki = require('../services/liczniki.js');
const silnik = require('../moduly.js');

const stare = (ui) => ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info');
const linkKanalu = (c, k) => `https://discord.com/channels/${c.guild.id}/${k}`;

// ───────────── 🛒 NASZE PRODUKTY ─────────────
const kupTeraz = (ui, p, k, n) => ui.modal(`m:produkty:zamow:${k}:${n}`, `Kup: ${p.nazwa}`, [{ id: 'ile', label: 'Ile Sztuk?', placeholder: 'np. 1', value: '1', max: 3 }, { id: 'metoda', label: 'Jak Płacisz?', placeholder: 'np. BLIK', max: 40 }, { id: 'uwagi', label: 'Coś Jeszcze? (Opcjonalnie)', placeholder: 'np. na kiedy', required: false, dlugie: true, max: 500 }]);
const cenaTxt = (ui, p) => (p.cena ? ui.code(ui.kwota(p.cena)) : 'cena na __tickecie__');
const produkty = {
  key: 'produkty', podglad: 'kategoria', nazwa: 'Nasze Produkty', ikona: 'koszyk', opis: 'Oferta z przyciskiem Kup Teraz', dzial: 'zakupy', tytul: 'Nasze Produkty', menu: true,
  gora: ['**Szukasz** czegoś __konkretnego__? A może **chcesz** tylko zerknąć na **__naszą ofertę__**?'], dol: ['**Wybierz** kategorię **__poniżej__** i zobacz, co mamy dla __Ciebie__!'],
  pytanie: 'np. nitro basic 15 zł, nitro boost 35 zł, netflix 20 zł, spotify 12 zł',
  schemat: { kategorie: S.lista(S.obj({ nazwa: S.txt('1–3 słowa'), ikona: S.ikona(), opis: S.txt('3–6 słów'), produkty: S.lista(S.obj({ nazwa: S.txt('nazwa produktu'), cena: S.liczba('cena w PLN podana przez właściciela, 0 = nie podał'), opis: S.txt('do 8 słów albo puste') })) })) },
  wskazowki: 'Pogrupuj produkty w 1–6 kategorii. Ceny TYLKO te, które podał właściciel; nie zgaduj – wpisz 0. Gdy nie podał produktów, zaproponuj typowe dla tematu z ceną 0.',
  wzor(c, ziarno, opis) {
    // „nitro 15 zł, netflix 20 zł” działa też bez AI
    const zOpisu = [...String(opis || '').matchAll(/([\p{L}\d][\p{L}\d +'-]{1,40}?)\s*[-–:]?\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:zł|zl|pln)/giu)].map((m) => ({ nazwa: m[1].trim().replace(/^\p{L}/u, (x) => x.toUpperCase()), cena: m[2].replace(',', '.'), opis: '' }));
    if (zOpisu.length) return { kategorie: [{ nazwa: 'Oferta', ikona: 'koszyk', opis: 'Wszystko, co mamy', produkty: zOpisu }] };
    return { kategorie: (M.motyw(c.g.typ).produkty || M.TYPY.spolecznosc.produkty).map(([nazwa, ikona, l]) => ({ nazwa, ikona, opis: `${l.slice(0, 2).join(', ')}${l.length > 2 ? ' i więcej' : ''}`, produkty: l.map((p) => ({ nazwa: p, cena: 0, opis: '' })) })) };
  },
  oczysc: (raw, c, z) => {
    const l = S.porzadek(raw.kategorie, 15, (k) => ({ nazwa: S.linia(k?.nazwa, 50), ikona: S.ikonka(k?.ikona, 'koszyk'), opis: S.linia(k?.opis, 80), produkty: S.porzadek(k?.produkty, 25, (p) => ({ nazwa: S.linia(p?.nazwa, 60), cena: p?.gr ?? S.cena(p?.cena), opis: S.linia(p?.opis, 100), brak: Boolean(p?.brak) })).map((p) => ({ ...p, gr: p.cena })) })).filter((k) => k.produkty.length);
    return { kategorie: l.length ? l : z.kategorie && produkty.oczysc({ kategorie: z.kategorie }, c, {}).kategorie };
  },
  doAI: (d) => ({ ...d, kategorie: d.kategorie.map((k) => ({ ...k, produkty: k.produkty.map((p) => ({ nazwa: p.nazwa, cena: p.cena / 100, opis: p.opis })) })) }),
  pola: (d) => [{ id: 'lista', label: 'Kategorie I Produkty', description: '# Kategoria | opis, a pod spodem: Produkt | cena | opis (cena „brak” = wyprzedane)', dlugie: true, max: 4000, value: silnik.doTekstu(d.kategorie.map((k) => ({ nazwa: k.nazwa, opis: k.opis, linie: k.produkty.map((p) => [p.nazwa, p.brak ? 'brak' : (p.cena / 100).toFixed(2), p.opis].filter((x, n) => x || n < 2).join(' | ')) }))) }],
  zPol: (get, d) => ({ kategorie: silnik.zTekstu(get('lista')).map((x) => ({ nazwa: x.nazwa || 'Oferta', opis: x.opis, ikona: d.kategorie.find((k) => k.nazwa === x.nazwa)?.ikona, produkty: x.linie.map(([nazwa, cena, opis]) => ({ nazwa, cena: /brak/i.test(cena || '') ? 0 : cena, brak: /brak/i.test(cena || ''), opis })) })) }),
  rows: ({ ui }, d) => [ui.select('m:produkty:kategoria', 'Wybierz Kategorię Produktu!', d.kategorie.map((k, i) => ({ label: k.nazwa, value: i, description: k.opis || ui.odm(k.produkty.length, 'produkt', 'produkty', 'produktów'), emoji: ui.e(k.ikona) })))],
  async handle(i, c, { akcja, args, dane }) {
    const { ui, guild } = c;
    if (akcja === 'kategoria' || akcja === 'strona') {
      const [k, str] = akcja === 'strona' ? args.map(Number) : [Number(i.values[0]), 0];
      const kat = dane.kategorie[k];
      if (!kat) return i.reply(stare(ui));
      const NA = 6;
      const ile = Math.ceil(kat.produkty.length / NA);
      const p = ui.panel({
        title: kat.nazwa, ephemeral: true, footer: 'Nasze Produkty',
        blocks: kat.produkty.slice(str * NA, str * NA + NA).flatMap((x, n) => [n ? 'sep' : null, { text: `${ui.row(x.nazwa, x.brak ? 'wyprzedane' : cenaTxt(ui, x), ui.e(kat.ikona))}${x.opis ? `\n> -# ${x.opis}` : ''}`, button: ui.button(`m:produkty:kup:${k}:${str * NA + n}`, x.brak ? 'Wyprzedane' : 'Kup Teraz', ui.e('koszyk'), 'gray', x.brak) }]).filter(Boolean),
        rows: ile > 1 ? [ui.buttons(ui.button(`m:produkty:strona:${k}:${str - 1}`, 'Wstecz', ui.e('powrot'), 'gray', str === 0), ui.button(`m:produkty:strona:${k}:${str + 1}`, 'Dalej', ui.e('dalej'), 'gray', str >= ile - 1))] : [],
      });
      return akcja === 'strona' ? ui.aktualizuj(i, p) : i.reply(p);
    }
    const [k, n] = args.map(Number);
    const p = dane.kategorie[k]?.produkty[n];
    if (!p) return i.reply(stare(ui));
    if (akcja === 'kup') return p.brak ? i.reply(ui.notice('**Wyprzedane!** Zajrzyj do nas __za jakiś czas__.', 'err')) : i.showModal(kupTeraz(ui, p, k, n));
    if (akcja === 'zamow') {
      const ile = Number(ui.wartosc(i, 'ile'));
      if (!Number.isInteger(ile) || ile < 1 || ile > 100) return i.reply(ui.notice('**Ilość** wpisz jako liczbę __od 1 do 100__.', 'err'));
      await i.deferReply({ flags: 64 });
      const metoda = S.linia(ui.wartosc(i, 'metoda'), 40);
      const r = await poKolei(`ticket:${guild.id}:${i.user.id}`, () => silnik.wg.tickety.otworz(c, i.user, { typ: 'zakup', nazwaTypu: 'Zamówienie', produkt: `${ile > 1 ? `${ile}x ` : ''}${p.nazwa}`, cena: p.cena * ile, metoda, odpowiedzi: [{ p: 'Produkt', v: p.nazwa }, { p: 'Ilość', v: String(ile) }, { p: 'Metoda Płatności', v: metoda }, { p: 'Uwagi', v: ui.wartosc(i, 'uwagi') }] }));
      return i.editReply(ui.forReply(r.mam ? silnik.wg.tickety.mamJuz(ui, r.mam) : ui.notice(`**Utworzono** ticket <#${r.k.id}>.`, 'ok', { title: 'Sukces' })));
    }
    return null;
  },
};

// ───────────── 💳 METODY PŁATNOŚCI ─────────────
const platnosci = {
  key: 'platnosci', nazwa: 'Metody Płatności', ikona: 'karta', opis: 'Czym można zapłacić i prowizje', dzial: 'zakupy', tytul: 'Metody Płatności',
  gora: ['**BLIK, karta** czy __PayPal__? Płacisz tak, jak Ci **__wygodnie__**!'], dol: ['**Wybierz** coś dla siebie i __leć__ na **ticket**!'],
  pytanie: 'np. blik 0%, paypal 5%, psc 15%, ltc 0%',
  schemat: { metody: S.lista(S.obj({ nazwa: S.txt('np. BLIK'), ikona: S.ikona(), prowizja: S.liczba('prowizja w %, 0 = bez prowizji') })) },
  wskazowki: 'Tylko metody i prowizje podane przez właściciela. Gdy nie podał żadnych: BLIK, PayPal, przelew – wszystko 0%. Panel nie ma menu, więc „dol” zaprasza na ticket.',
  wzor: (c, z, opis) => {
    const m = [...String(opis || '').matchAll(/([\p{L}][\p{L}\d ]{1,20}?)\s*[-–:]?\s*(\d{1,2}(?:[.,]\d)?)\s*%/giu)].map((x) => ({ nazwa: x[1].trim().toUpperCase(), prowizja: Number(x[2].replace(',', '.')), ikona: 'karta' }));
    return { metody: m.length ? m : [{ nazwa: 'BLIK', ikona: 'telefon', prowizja: 0 }, { nazwa: 'PayPal', ikona: 'karta', prowizja: 0 }, { nazwa: 'Przelew', ikona: 'kasa', prowizja: 0 }] };
  },
  oczysc: (raw, c, z) => { const metody = S.porzadek(raw.metody, 12, (m) => ({ nazwa: S.linia(m?.nazwa, 40), ikona: S.ikonka(m?.ikona, 'karta'), prowizja: Math.max(0, Math.min(90, Number(String(m?.prowizja).replace(',', '.')) || 0)) })); return { metody: metody.length ? metody : z.metody }; },
  pola: (d) => [{ id: 'lista', label: 'Metody', description: 'Jedna w linii: Nazwa | prowizja w %', dlugie: true, max: 800, value: d.metody.map((m) => `${m.nazwa} | ${m.prowizja}`).join('\n') }],
  zPol: (get, d) => ({ metody: (silnik.zTekstu(get('lista'))[0]?.linie || []).map(([nazwa, p]) => ({ nazwa, prowizja: String(p || 0).replace('%', ''), ikona: d.metody.find((m) => m.nazwa === nazwa)?.ikona })) }),
  srodek: ({ ui }, d) => d.metody.map((m) => ui.row(m.nazwa, ui.code(`${m.prowizja}%`), ui.e(m.ikona))),
  rows: (c) => (kanaly.kanal(c.guild, c.g, 'tickety') ? [c.ui.buttons(c.ui.linkButton(linkKanalu(c, c.g.kanaly.tickety), 'Stwórz Ticketa', c.ui.e('ticket')))] : []),
};

// ───────────── ⭐ OPINIE ─────────────
const OCENY = [['jakosc', 'Jakość'], ['czas', 'Szybkość'], ['kontakt', 'Kontakt']];
const opinie = {
  key: 'opinie', nazwa: 'Opinie', ikona: 'gwiazda', opis: 'Oceny w gwiazdkach i licznik', dzial: 'zakupy', tytul: 'Wystaw Opinię',
  gora: ['**Podobało** Ci się __u nas__? **Napisz** innym, czy **__warto__** wpaść!'], dol: ['**Kliknij** przycisk **__poniżej__** i powiedz, jak __poszło__!'],
  pytanie: 'np. opinie o botach, które robimy',
  wzor: () => ({}), oczysc: () => ({}),
  rows: ({ ui }) => [ui.buttons(ui.button('m:opinie:pisz', 'Kliknij, aby wystawić opinię!', ui.e('olowek')))],
  async licznik(c) { liczniki.ustaw(kanaly.kanal(c.guild, c.g, 'opinie'), await Opinia.countDocuments({ guildId: c.guild.id })); },
  async handle(i, c, { akcja }) {
    const { ui, guild } = c;
    if (akcja === 'pisz') {
      const ost = await Opinia.findOne({ guildId: guild.id, userId: i.user.id, data: { $gt: new Date(Date.now() - 3600e3) } }).lean();
      if (ost) return i.reply(ui.notice(`**Wolniej!** Kolejną opinię dodasz ${ui.ts(+ost.data + 3600e3)}.`, 'err'));
      const gw = [5, 4, 3, 2, 1].map((n) => ({ label: `${ui.gwiazdki(n)}`, value: n }));
      return i.showModal(ui.modal('m:opinie:wyslij', 'Wystaw Opinię', [{ id: 'tresc', label: 'Jak Było?', placeholder: 'np. szybko i bez problemów', dlugie: true, max: 600, min: 3 }, ...OCENY.map(([id, label]) => ({ id, label, opcje: gw, placeholder: 'Wybierz ocenę...' }))]));
    }
    if (akcja === 'wyslij') {
      await i.deferReply({ flags: 64 });
      const oceny = Object.fromEntries(OCENY.map(([k]) => [k, Number(ui.wartosc(i, k)) || 5]));
      const tresc = S.tekst(ui.wartosc(i, 'tresc'), 600).replace(/[*_`]/g, '') || '—';
      const srednia = Object.values(oceny).reduce((a, x) => a + x, 0) / OCENY.length;
      const o = await Opinia.create({ guildId: guild.id, userId: i.user.id, tresc, oceny, srednia });
      const msg = await i.channel.send(ui.panel({ title: 'Opinia', small: true, blocks: [{ text: [ui.row('Twórca Opinii', `<@${i.user.id}>`, ui.e('osoba')), ui.row('Treść', ui.code(tresc), ui.e('czat'))].join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }, 'sep', OCENY.map(([k, n]) => ui.row(n, ui.code(ui.gwiazdki(oceny[k])), ui.e('gwiazda'))).join('\n')] }));
      await Opinia.updateOne({ _id: o._id }, { wiadomosc: msg.id });
      await msg.react('💜').catch(() => {});
      await silnik.naDol(guild, 'opinie');
      await opinie.licznik(c);
      return i.editReply(ui.forReply(ui.notice('**Dzięki** za __opinię__!', 'ok')));
    }
    return null;
  },
};

// ───────────── 🧾 LEGIT CHECK ─────────────
const legit = {
  key: 'legit', nazwa: 'Legit Check', ikona: 'weryfikacja', opis: 'Potwierdzenia po każdym zakupie', dzial: 'zakupy', tytul: 'Czy Legit',
  gora: ['**Pierwszy raz** u nas i __nie wiesz__, czy warto **zaufać**? Zerknij, co mówią __inni__!'], dol: ['**Kliknij** przycisk **__poniżej__** i sprawdź __dowody__!'],
  pytanie: 'np. sklep z kontami, klienci boją się oszustów', wzor: () => ({}), oczysc: () => ({}),
  rows: ({ ui }) => [ui.buttons(ui.button('m:legit:sprawdz', 'Kliknij, aby sprawdzić dowody!', ui.e('lupa')))],
  // karta po „Zrealizowane” na tickecie
  async nowy(c, z) {
    const { ui, guild } = c;
    const k = serwery.dziala(c.g, 'legit') && kanaly.kanal(guild, c.g, 'legit');
    if (!k) return;
    const msg = await k.send(ui.panel({ title: 'Legit Check', small: true, blocks: [[ui.row('Produkt', ui.code(z.produkt)), z.cena ? ui.row('Cena', ui.code(ui.kwota(z.cena))) : null, z.metoda ? ui.row('Metoda Płatności', ui.code(z.metoda)) : null].filter(Boolean).join('\n'), 'sep', [ui.row('Kupuje', `<@${z.userId}>`), ui.row('Realizuje', `<@${z.sprzedawca}>`)].join('\n')], rows: [ui.buttons(ui.button('x:lc', 'Zakup zrealizowany.', ui.e('tak'), 'gray', true))] }));
    await Zakup.updateOne({ _id: z._id }, { wiadomosc: msg.id });
    await silnik.naDol(guild, 'legit');
    liczniki.ustaw(k, await Zakup.countDocuments({ guildId: guild.id }));
  },
  async handle(i, c) {
    const { ui, guild, g } = c;
    const [ile, ost, op] = await Promise.all([Zakup.countDocuments({ guildId: guild.id }), Zakup.find({ guildId: guild.id }).sort({ data: -1 }).limit(5).lean(), Opinia.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: null, s: { $avg: '$srednia' }, n: { $sum: 1 } } }])]);
    if (!ile && !op[0]) return i.reply(ui.notice('**Dopiero** startujemy, więc pierwszy dowód może być __Twój__!', 'info'));
    return i.reply(ui.panel({ title: 'Czy Legit', ephemeral: true, blocks: [[ile ? ui.row('Zrealizowane Zakupy', ui.code(ile)) : null, op[0] ? ui.row('Średnia Ocena', ui.code(`${op[0].s.toFixed(1)} / 5`)) : null].filter(Boolean).join('\n'), ...(ost.length ? ['sep', ui.numery('Ostatnie Zakupy', ost.map((z) => `${ui.code(z.produkt)} ${ui.ts(z.data)}`))] : [])], rows: op[0] && kanaly.kanal(guild, g, 'opinie') ? [ui.buttons(ui.linkButton(linkKanalu(c, g.kanaly.opinie), 'Zobacz Opinie', ui.e('gwiazda')))] : [] }));
  },
};

// ───────────── 👛 PANEL KLIENTA ─────────────
const klient = {
  key: 'klient', nazwa: 'Panel Klienta', ikona: 'portfel', opis: 'Wydatki, historia i topka', dzial: 'zakupy', tytul: 'Panel Klienta', menu: true,
  gora: ['**Ciekawi Cię**, ile __kaski__ poszło już **u nas**? A może kto siedzi w __topce__?'], dol: ['**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!'],
  pytanie: 'np. sklep z itemkami', wzor: () => ({}), oczysc: () => ({}),
  rows: ({ ui }) => [ui.select('m:klient:co', 'Wybierz, Co Chcesz Sprawdzić!', [{ value: 'staty', label: 'Moje Statystyki', emoji: ui.e('statystyki'), description: 'Wydatki i miejsce w topce' }, { value: 'historia', label: 'Historia Zakupów', emoji: ui.e('regulamin'), description: 'Twoje ostatnie zakupy' }, { value: 'topka', label: 'Topka Klientów', emoji: ui.e('topka'), description: 'Kto wydaje najwięcej?' }])],
  async handle(i, c) {
    const { ui, guild } = c;
    const v = i.values[0];
    if (v === 'topka') {
      const l = await Osoba.find({ guildId: guild.id, wydane: { $gt: 0 } }).sort({ wydane: -1 }).limit(10).lean();
      return i.reply(l.length ? ui.panel({ title: 'Topka Klientów', ephemeral: true, blocks: [ui.numery('Najwięcej Wydane', l.map((o) => `<@${o.userId}> ${ui.code(ui.kwota(o.wydane))}`))] }) : ui.notice('**Topka** jest jeszcze __pusta__. Możesz być **pierwszą** osobą!', 'info'));
    }
    const l = await Zakup.find({ guildId: guild.id, userId: i.user.id }).sort({ data: -1 }).limit(v === 'historia' ? 15 : 5).lean();
    if (!l.length) return i.reply(ui.notice('**Nie masz** jeszcze żadnych __zakupów__.', 'info'));
    const lista = l.map((z) => `${ui.code(z.produkt)}${z.cena ? ` ${ui.code(ui.kwota(z.cena))}` : ''} ${ui.ts(z.data, 'd')}`);
    if (v === 'historia') return i.reply(ui.panel({ title: 'Historia Zakupów', ephemeral: true, blocks: [ui.numery('Ostatnie Zakupy', lista)] }));
    const o = await Osoba.findOne({ guildId: guild.id, userId: i.user.id }).lean();
    const [miejsce, ile] = await Promise.all([Osoba.countDocuments({ guildId: guild.id, wydane: { $gt: o?.wydane || 0 } }), Zakup.countDocuments({ guildId: guild.id, userId: i.user.id })]);
    return i.reply(ui.panel({ title: 'Twoje Statystyki', ephemeral: true, blocks: [{ text: [ui.row('Wydane U Nas', ui.code(ui.kwota(o?.wydane))), ui.row('Zakupy', ui.code(ile)), ui.row('Miejsce W Topce', ui.code(`#${miejsce + 1}`))].join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }, 'sep', ui.numery('Ostatnie Zakupy', lista)] }));
  },
};

// ───────────── 🎲 WYLOSUJ NAGRODĘ ─────────────
const losowanie = {
  key: 'losowanie', nazwa: 'Losowanie', ikona: 'kostka', opis: 'Raz dziennie szansa na nagrodę', dzial: 'zakupy', tytul: 'Wylosuj Nagrodę',
  gora: ['**Czujesz** dziś __szczęście__? Raz na **`24 h`** możesz **zgarnąć** coś __ekstra__!'], dol: ['**Kliknij** przycisk **__poniżej__** i sprawdź, co dziś __wpadnie__!'],
  pytanie: 'np. 5% zniżki często, 20% zniżki rzadko, darmowe nitro bardzo rzadko',
  schemat: { nagrody: S.lista(S.obj({ nazwa: S.txt('np. Zniżka 5%'), szansa: S.liczba('szansa w %, wszystkie razem najwyżej 60') })) },
  wskazowki: 'Nagrody TYLKO takie, jakie podał właściciel; gdy nie podał żadnych – trzy małe zniżki: 5%, 10%, 15%. Im lepsza nagroda, tym mniejsza szansa. Reszta do 100% to pusty los.',
  wzor: () => ({ nagrody: [{ nazwa: 'Zniżka 5%', szansa: 15 }, { nazwa: 'Zniżka 10%', szansa: 6 }, { nazwa: 'Zniżka 15%', szansa: 2 }] }),
  oczysc: (raw, c, z) => { const n = S.porzadek(raw.nagrody, 15, (x) => ({ nazwa: S.linia(x?.nazwa, 60), szansa: Math.max(0.01, Math.min(100, Number(String(x?.szansa).replace(',', '.').replace('%', '')) || 1)) })); return { nagrody: n.length ? n : z.nagrody }; },
  pola: (d) => [{ id: 'lista', label: 'Nagrody', description: 'Jedna w linii: Nazwa | szansa w %', dlugie: true, max: 1000, value: d.nagrody.map((n) => `${n.nazwa} | ${n.szansa}`).join('\n') }],
  zPol: (get) => ({ nagrody: (silnik.zTekstu(get('lista'))[0]?.linie || []).map(([nazwa, szansa]) => ({ nazwa, szansa })) }),
  rows: ({ ui }) => [ui.buttons(ui.button('m:losowanie:losuj', 'Kliknij, aby wylosować nagrodę!', ui.e('kostka')))],
  async handle(i, c, { dane }) {
    const { ui, guild, g } = c;
    const teraz = new Date();
    await Osoba.updateOne({ guildId: guild.id, userId: i.user.id }, { $setOnInsert: { xp: 0 } }, { upsert: true });
    // los zajmujemy w bazie, więc dwa szybkie kliknięcia to dalej jeden los
    const r = await Osoba.findOneAndUpdate({ guildId: guild.id, userId: i.user.id, $or: [{ los: null }, { los: { $lte: new Date(teraz - 864e5) } }] }, { los: teraz }, { returnDocument: 'after' });
    if (!r) { const o = await Osoba.findOne({ guildId: guild.id, userId: i.user.id }).lean(); return i.reply(ui.notice(`**Następny** los masz ${ui.ts(+o.los + 864e5)}.`, 'info')); }
    let x = Math.random() * 100;
    const nagroda = dane.nagrody.find((n) => (x -= n.szansa) < 0);
    if (!nagroda) return i.reply(ui.notice(`**Tym razem** __pusto__. Następny los masz ${ui.ts(+teraz + 864e5)}!`, 'info', { title: 'Wynik Losowania' }));
    const kod = ui.losowyKod(8);
    await require('../log.js').log(guild, 'Wygrana W Losowaniu', [ui.row('Osoba', `<@${i.user.id}>`), ui.row('Nagroda', ui.code(nagroda.nazwa)), ui.row('Kod', ui.code(kod))], { user: i.user, ikona: 'kostka' });
    return i.reply(ui.panel({ title: 'Wynik Losowania', ephemeral: true, color: ui.KOLORY.ok, blocks: [[ui.quote(`**Trafione!** Wpada Ci **__${nagroda.nazwa}__**!`, ui.e('konfetti')), ui.row('Twój Kod', ui.code(kod))].join('\n'), ui.cta('**Pokaż** go na __tickecie__, żeby **odebrać** nagrodę!')], rows: kanaly.kanal(guild, g, 'tickety') ? [ui.buttons(ui.linkButton(linkKanalu(c, g.kanaly.tickety), 'Odbierz Nagrodę', ui.e('prezent')))] : [] }));
  },
};

// ───────────── 👥 NASZA KADRA ─────────────
const kadra = {
  key: 'kadra', nazwa: 'Nasza Kadra', ikona: 'osoby', opis: 'Kto jest w ekipie i co robi', dzial: 'zakupy', tytul: 'Nasza Kadra',
  gora: ['**Ciekawi Cię**, kto tu __trzyma__ wszystko **w ryzach**? Poznaj __naszą ekipę__!'], dol: ['**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!'],
  pytanie: 'np. ekipa sklepu z kontami', wzor: () => ({}), oczysc: () => ({}),
  rows: ({ ui }) => [ui.buttons(ui.button('m:kadra:lista', 'Kliknij, aby poznać naszą kadrę!', ui.e('osoby')))],
  async handle(i, c, { akcja }) {
    const { ui, guild, g } = c;
    if (akcja === 'lista') {
      const osoby = new Map();
      for (const id of kanaly.roleEkipy(guild, g)) for (const m of guild.roles.cache.get(id).members.values()) if (!m.user.bot && !osoby.has(m.id)) osoby.set(m.id, [m, guild.roles.cache.get(id)]);
      const l = [...osoby.values()].sort((a, b) => b[1].position - a[1].position).slice(0, 25);
      if (!l.length) return i.reply(ui.notice('**Ekipa** dopiero się __zbiera__!', 'info'));
      return i.reply(ui.panel({ title: 'Nasza Kadra', ephemeral: true, blocks: [ui.cta('**Wybierz** osobę **__poniżej__** i zobacz, czym się __zajmuje__!')], rows: [ui.select('m:kadra:osoba', 'Wybierz Osobę Z Listy!', l.map(([m, r]) => ({ label: m.displayName, value: m.id, description: r.name })))] }));
    }
    const m = await guild.members.fetch(i.values[0]).catch(() => null);
    if (!m) return i.reply(ui.notice('Tej osoby **już z nami** __nie ma__.', 'info'));
    const rola = kanaly.roleEkipy(guild, g).map((id) => guild.roles.cache.get(id)).filter((r) => m.roles.cache.has(r.id)).sort((a, b) => b.position - a.position)[0];
    const [tickety, suma, ost] = await Promise.all([Ticket.countDocuments({ guildId: guild.id, przejal: m.id }), Zakup.aggregate([{ $match: { guildId: guild.id, sprzedawca: m.id } }, { $group: { _id: null, n: { $sum: 1 }, s: { $sum: '$cena' } } }]), Zakup.find({ guildId: guild.id, sprzedawca: m.id }).sort({ data: -1 }).limit(5).lean()]);
    return i.reply(ui.panel({ title: 'Nasza Kadra', ephemeral: true, blocks: [{ text: [ui.row('Osoba', `<@${m.id}>`), rola ? ui.row('Ranga', `<@&${rola.id}>`) : null, ui.row('Z Nami', ui.ts(m.joinedAt)), tickety ? ui.row('Tickety', ui.code(tickety)) : null, suma[0] ? ui.row('Zrealizowane', ui.code(ui.odm(suma[0].n, 'zamówienie', 'zamówienia', 'zamówień'))) : null].filter(Boolean).join('\n'), thumbnail: m.displayAvatarURL({ size: 256 }) }, ...(ost.length ? ['sep', ui.numery('Ostatnie Zamówienia', ost.map((z) => `${ui.code(z.produkt)} ${ui.ts(z.data)}`))] : [])] }));
  },
};
module.exports = [produkty, platnosci, opinie, legit, klient, losowanie, kadra];
