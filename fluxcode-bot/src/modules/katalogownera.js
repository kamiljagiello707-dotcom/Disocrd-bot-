// 🤖 FluxCode︲CENY I PRODUKTY (Panel Ownera → „Zmień ceny i produkty”): kategoria → oferta → produkt, wszystko w jednej prywatnej wiadomości.
// Dodawanie, zmiana i usuwanie na każdym poziomie, a „Zmień Ceny” poprawia wszystkie ceny z oferty naraz (0 = do ustalenia). Zdjęcia
// (np. podgląd bota) dodajesz w tym samym okienku co cenę – bot trzyma je w bazie. Panel #cennik odświeża się sam, nowe tickety liczą już
// po nowej cenie, a gdy wracają wolne miejsca, na #restock leci ogłoszenie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
const produkty = require('./produkty.js');
const restock = require('./restock.js');
const team = require('./team.js');
const { log } = require('../logs.js');

const { e } = ui;
const K = config.katalog;
const STOPKA = 'Ceny I Produkty';
const NAZWY = { kategoria: 'Kategoria', oferta: 'Oferta', produkt: 'Produkt' };
const KOGO = { kategoria: 'Kategorię', oferta: 'Ofertę', produkt: 'Produkt' };
const ILE = { kategoria: ['kategoria', 'kategorie', 'kategorii'], oferta: ['oferta', 'oferty', 'ofert'], produkt: ['produkt', 'produkty', 'produktów'] };
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const BRAK = () => ODP('Tego **już nie ma** w __cenniku__.', 'err');
const { cena } = katalog;
const cenaTxt = (gr) => (gr ? (gr / 100).toFixed(2) : '0');
const miejscaTxt = (n) => (n === null ? 'Bez Limitu' : n ? ui.odm(n, 'miejsce', 'miejsca', 'miejsc') : 'Brak Miejsc');
const kto = (i, slowo) => ui.row(slowo, `<@${i.user.id}>`, e('korona'));
const opcje = (lista) => lista.map((x) => ({ label: x.name, value: x.key, emoji: e(x.icon) }));

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows) => ui.panel({ title, blocks, rows, ephemeral: true, footer: STOPKA });
const pusto = (kind) => ui.quote(`**Nie ma** tu jeszcze żadnych __${ILE[kind][2]}__.`, e('info'));
async function start(guildId) {
  const lista = await katalog.kategorie(guildId);
  return karta(
    STOPKA,
    [lista.length ? ui.zaczepka({ body: '**Co** dziś __zmieniamy__?', cta: '**Wybierz** kategorię **__poniżej__** albo dodaj __nową__!' }, 'metka') : pusto('kategoria')],
    [lista.length ? ui.select('kt:kat', 'Wybierz kategorię z menu!', opcje(lista)) : null, ui.buttons(ui.button('kt:nowa:kategoria', 'Dodaj Kategorię', e('plus')))],
  );
}
const zarzadzaj = (x, wstecz) => ui.buttons(ui.button(`kt:zm:${x.key}`, `Zmień ${KOGO[x.kind]}`, e('olowek')), ui.button(`kt:us:${x.key}`, `Usuń ${KOGO[x.kind]}`, e('kosz')), ui.button(wstecz, 'Wróć', e('powrot')));
async function widokKategorii(guildId, k) {
  const oferty = await katalog.dzieci(guildId, k.key);
  const ile = await Promise.all(oferty.map(async (o) => (await katalog.dzieci(guildId, o.key)).length));
  return karta(
    k.name,
    [oferty.length ? oferty.map((o, n) => ui.li(`**${o.name}** - ${ui.code(ui.odm(ile[n], ...ILE.produkt))}`, e(o.icon))).join('\n') : pusto('oferta')],
    [oferty.length ? ui.select('kt:of', 'Wybierz ofertę z menu!', opcje(oferty)) : null, ui.buttons(ui.button(`kt:nowa:oferta:${k.key}`, 'Dodaj Ofertę', e('plus'))), zarzadzaj(k, 'kt:start')],
  );
}
async function widokOferty(guildId, o) {
  const lista = await katalog.dzieci(guildId, o.key);
  return karta(
    o.name,
    [lista.length ? lista.map((p) => ui.li(`**${p.name}** - ${ui.code(cena(p.priceGr))}${p.stock === null ? '' : ` ${ui.code(miejscaTxt(p.stock))}`}`, e(p.stock === 0 ? 'nie' : 'tak'))).join('\n') : pusto('produkt')],
    [
      lista.length ? ui.select('kt:pr', 'Wybierz produkt z menu!', lista.map((p) => ({ label: p.name, value: p.key, emoji: e(o.icon) }))) : null,
      ui.buttons(ui.button(`kt:nowa:produkt:${o.key}`, 'Dodaj Produkt', e('plus')), lista.length ? ui.button(`kt:ceny:${o.key}`, 'Zmień Ceny', e('metka')) : null),
      zarzadzaj(o, `kt:wroc:${o.parent}`),
    ],
  );
}
function widokProduktu(p) {
  return karta(
    p.name,
    [[
      p.info ? ui.row('Zawiera', ui.pigulki(p.info), e('info')) : null,
      ui.row('Cena', ui.code(cena(p.priceGr)), e('pieniadze')),
      ui.row('Wolne Miejsca', ui.code(miejscaTxt(p.stock)), e('ticket')),
      p.photos ? ui.row('Zdjęcia', ui.code(p.photos), e('obraz')) : null,
    ].filter(Boolean).join('\n')],
    [
      p.photos ? ui.buttons(ui.button(`kt:foto:${p.key}`, 'Zobacz Zdjęcia', e('obraz')), ui.button(`kt:fotoUs:${p.key}`, 'Usuń Zdjęcia', e('minus'))) : null,
      zarzadzaj(p, `kt:wroc:${p.parent}`),
    ],
  );
}
// widok miejsca o tym kluczu ('' = lista kategorii); już go nie ma → lista kategorii
async function widok(guildId, key) {
  const x = key && (await katalog.jeden(guildId, key));
  if (!x) return start(guildId);
  return x.kind === 'kategoria' ? widokKategorii(guildId, x) : x.kind === 'oferta' ? widokOferty(guildId, x) : widokProduktu(x);
}

// ───────────── OKIENKA ─────────────
// aktualna ikonka zawsze jest na liście (także spoza config.katalog.icons)
const ikonki = (teraz) => {
  const lista = K.icons.some(([k]) => k === teraz) || !teraz ? K.icons : [[teraz, 'Obecna'], ...K.icons];
  return lista.slice(0, 25).map(([value, label], n) => ({ label, value, emoji: e(value), default: teraz ? value === teraz : !n }));
};
const okienkoMiejsca = (id, tytul, x = {}) =>
  ui.modal(id, tytul, [
    { id: 'name', label: 'Nazwa', placeholder: 'np. Gotowe Pakiety', value: x.name, min: 2, max: 60 },
    { id: 'icon', label: 'Ikonka', type: 'select', options: ikonki(x.icon) },
  ]);
const okienkoProduktu = (id, tytul, p) =>
  ui.modal(id, tytul, [
    { id: 'name', label: 'Nazwa', placeholder: 'np. Bot Shop', value: p?.name, min: 2, max: 80 },
    { id: 'price', label: `Cena (${config.currency})`, description: `Puste albo 0 = ${config.texts.products.quote} na tickecie`, placeholder: 'np. 30.00', value: p?.priceGr ? cenaTxt(p.priceGr) : '', required: false, max: 12 },
    { id: 'info', label: 'Co Zawiera? (Opcjonalnie)', description: 'Oddziel przecinkami', placeholder: 'np. Tickety, Cennik, Legit Checki, Opinie', value: p?.info, required: false, max: 200 },
    { id: 'stock', label: 'Wolne Miejsca (Opcjonalnie)', description: 'Ile takich projektów naraz: puste = bez limitu, 0 = teraz nie robimy', placeholder: 'np. 3', value: p && p.stock !== null ? String(p.stock) : '', required: false, max: 5 },
    { id: 'photos', label: p?.photos ? 'Nowe Zdjęcia (Zamiast Starych)' : 'Zdjęcia (Opcjonalnie)', description: `Np. podgląd bota, do ${ui.odm(K.photos, 'zdjęcia', 'zdjęć', 'zdjęć')}`, type: 'file', required: false, maxValues: K.photos },
  ]);
const linieCen = (lista) => lista.map((p, n) => `${n + 1}. ${p.name.replace(/=/g, '-')} = ${cenaTxt(p.priceGr)}`).join('\n');

// nazwa bez znaków formatowania
const nazwaZ = (s) => ui.clean(s).replace(/[*~|]/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const zlaCena = (gr) => (gr === null ? '**Cenę** wpisz jako liczbę, np. __30.00__.' : gr > K.maxOrder * 100 ? `**Cena** może mieć najwyżej ${ui.code(ui.kwota(K.maxOrder))}.` : null);
// to, co wpisał właściciel → { dane } albo { blad }
function czytaj(i, kind) {
  const name = nazwaZ(ui.wartosc(i, 'name'));
  if (name.length < 2) return { blad: '**Nazwa** jest za __krótka__.' };
  if (kind !== 'produkt') return { dane: { name, icon: config.emojis[ui.wartosc(i, 'icon')] ? ui.wartosc(i, 'icon') : K.icons[0][0] } };
  const priceGr = ui.grosze(ui.wartosc(i, 'price') || '0');
  if (zlaCena(priceGr)) return { blad: zlaCena(priceGr) };
  const ile = ui.wartosc(i, 'stock');
  if (ile && !/^\d{1,5}$/.test(ile)) return { blad: '**Wolne miejsca** wpisz jako liczbę, np. __3__.' };
  return { dane: { name, priceGr, info: nazwaZ(ui.wartosc(i, 'info')), stock: ile ? Number(ile) : null } };
}
// zdjęcia z okienka → { zdjecia } (null = nikt nic nie dodał) albo { blad }
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;
async function czytajZdjecia(i) {
  const pliki = ui.pliki(i, 'photos').slice(0, K.photos);
  if (!pliki.length) return { zdjecia: null };
  if (pliki.some((x) => !OBRAZ.test(x.name || ''))) return { blad: '**Zdjęcia** dodaj jako __PNG, JPG, GIF albo WEBP__.' };
  if (pliki.some((x) => x.size > K.photoMb * 1024 * 1024)) return { blad: `**Jedno zdjęcie** może mieć najwyżej ${ui.code(`${K.photoMb} MB`)}.` };
  const zdjecia = await Promise.all(pliki.map(async (x, n) => {
    const res = await fetch(x.url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Zdjęcie produktu: HTTP ${res.status}`);
    return { name: `zdjecie-${n + 1}.${OBRAZ.exec(x.name)[1].toLowerCase()}`, data: Buffer.from(await res.arrayBuffer()) };
  }));
  return { zdjecia };
}
// zapisuje zdjęcia i mówi, gdy się nie uda (sam produkt i tak jest już zapisany)
async function zapiszZdjecia(i, key) {
  const { zdjecia, blad } = await czytajZdjecia(i).catch((err) => {
    console.error('⚠️ Zdjęcia produktu:', err.message);
    return { blad: '**Zdjęć** nie udało się __pobrać__ - spróbuj jeszcze raz.' };
  });
  if (blad) await i.followUp(ODP(blad, 'err')).catch(() => {});
  if (zdjecia) await katalog.ustawZdjecia(i.guildId, key, zdjecia);
  return zdjecia ? zdjecia.length : 0;
}

// ───────────── ZAPIS ─────────────
// panel z kategoriami, #zmiany i log – po każdej zmianie to samo
async function ogloszenie(i, tytul, wiersze) {
  registry.refreshSoon(i.guild, 'products', 1000);
  await team.karta(i.guild, 'changes', { tytul, wiersze });
  await log(i.guild, 'serwer', tytul, wiersze, { user: i.user });
}
const gdzie = async (guildId, x) => {
  const droga = [];
  for (let y = x.parent && (await katalog.jeden(guildId, x.parent)); y; y = y.parent && (await katalog.jeden(guildId, y.parent))) droga.unshift(y.name);
  return droga.length ? ui.row('Gdzie', droga.map((n) => ui.code(n)).join(' '), e('folder')) : null;
};
async function zapiszNowy(i, kind, parent = '') {
  const { dane, blad } = czytaj(i, kind);
  if (blad) return i.reply(ODP(blad, 'err'));
  if (parent && !(await katalog.jeden(i.guildId, parent))) return i.update(ui.forEdit(BRAK()));
  const obok = (parent ? await katalog.dzieci(i.guildId, parent) : await katalog.kategorie(i.guildId));
  if (obok.length >= katalog.LIMIT[kind]) return i.reply(ODP(`**Więcej** niż ${ui.code(ui.odm(katalog.LIMIT[kind], ...ILE[kind]))} się tu __nie zmieści__.`, 'err'));
  if (obok.some((x) => x.name.toLowerCase() === dane.name.toLowerCase())) return i.reply(ODP(`${ui.code(dane.name)} **już tu** __jest__.`, 'err'));
  await i.deferUpdate();
  const x = await katalog.dodaj(i.guildId, { ...dane, kind, parent });
  const fotki = kind === 'produkt' ? await zapiszZdjecia(i, x.key) : 0;
  await i.editReply(ui.forEdit(await widok(i.guildId, kind === 'produkt' ? parent : x.key))); // od razu widać, gdzie dodać następne
  return ogloszenie(i, `${kind === 'produkt' ? 'Nowy' : 'Nowa'} ${NAZWY[kind]}`, [ui.row(NAZWY[kind], ui.code(x.name), e(x.icon || 'pudelko')), await gdzie(i.guildId, x), ...(kind === 'produkt' ? [ui.row('Cena', ui.code(cena(x.priceGr)), e('pieniadze')), x.stock === null ? null : ui.row('Wolne Miejsca', ui.code(miejscaTxt(x.stock)), e('ticket')), fotki ? ui.row('Zdjęcia', ui.code(fotki), e('obraz')) : null] : []), kto(i, 'Dodaje')].filter(Boolean));
}
const strzalka = (a, b) => `${ui.code(a || 'Brak')} ➜ ${ui.code(b || 'Brak')}`;
async function zapiszZmiane(i, key) {
  const x = await katalog.jeden(i.guildId, key);
  if (!x) return i.update(ui.forEdit(BRAK()));
  const { dane, blad } = czytaj(i, x.kind);
  if (blad) return i.reply(ODP(blad, 'err'));
  await i.deferUpdate();
  const r = await katalog.zmien(i.guildId, key, dane);
  const fotki = r && x.kind === 'produkt' ? await zapiszZdjecia(i, key) : 0;
  await i.editReply(ui.forEdit(await widok(i.guildId, key)));
  if (!r) return null;
  const { stary, nowy } = r;
  if (x.kind === 'produkt') restock.sprawdz(i.guild).catch((err) => console.error('⚠️ Restock:', err.message));
  const wiersze = [
    stary.name === nowy.name ? null : ui.row('Nazwa', strzalka(stary.name, nowy.name), e('olowek')),
    stary.priceGr === nowy.priceGr ? null : ui.row('Cena', strzalka(cena(stary.priceGr), cena(nowy.priceGr)), e('pieniadze')),
    stary.info === nowy.info ? null : ui.row('Zawiera', strzalka(stary.info, nowy.info), e('info')),
    stary.stock === nowy.stock ? null : ui.row('Wolne Miejsca', strzalka(miejscaTxt(stary.stock), miejscaTxt(nowy.stock)), e('ticket')),
    fotki ? ui.row('Nowe Zdjęcia', ui.code(fotki), e('obraz')) : null,
  ].filter(Boolean);
  if (!wiersze.length && stary.icon === nowy.icon) return null; // nic się nie zmieniło
  if (!wiersze.length) return registry.refreshSoon(i.guild, 'products', 1000); // sama ikonka
  return ogloszenie(i, stary.priceGr === nowy.priceGr ? 'Zmiana' : 'Zmiana Ceny', [ui.row(NAZWY[x.kind], ui.code(nowy.name), e(x.icon || 'metka')), ...wiersze, kto(i, 'Zmienia')]);
}
// „1. Bot Shop = 30.00” – liczy się numer linii i kwota po „=” (0 = do ustalenia)
async function zapiszCeny(i, key) {
  const o = await katalog.jeden(i.guildId, key, 'oferta');
  if (!o) return i.update(ui.forEdit(BRAK()));
  const lista = await katalog.dzieci(i.guildId, key);
  const zmiany = [];
  for (const linia of String(ui.wartosc(i, 'ceny')).split('\n').filter((l) => l.trim())) {
    const m = /^\s*(\d{1,2})[.)].*=\s*([^=]+)$/.exec(linia);
    const p = m && lista[Number(m[1]) - 1];
    const gr = m && ui.grosze(m[2]);
    if (!p || zlaCena(gr)) return i.reply(ODP(`**Ta linijka** się __nie zgadza__: ${ui.code(ui.tnij(linia, 90))}`, 'err'));
    if (p.priceGr !== gr) zmiany.push({ p, gr });
  }
  await i.deferUpdate();
  for (const { p, gr } of zmiany) await katalog.zmien(i.guildId, p.key, { priceGr: gr });
  await i.editReply(ui.forEdit(await widok(i.guildId, key)));
  if (!zmiany.length) return null;
  return ogloszenie(i, 'Zmiana Ceny', [ui.row('Oferta', ui.code(o.name), e(o.icon)), ...zmiany.map(({ p, gr }) => ui.li(`**${p.name}** - ${strzalka(cena(p.priceGr), cena(gr))}`, e('metka'))), kto(i, 'Zmienia')]);
}
async function usun(i, x) {
  const droga = await gdzie(i.guildId, x);
  const ile = await katalog.usun(i.guildId, x.key);
  await i.editReply(ui.forEdit(await widok(i.guildId, x.parent)));
  if (ile === null) return null;
  return ogloszenie(i, `${x.kind === 'produkt' ? 'Usunięty' : 'Usunięta'} ${NAZWY[x.kind]}`, [ui.row(NAZWY[x.kind], ui.code(x.name), e('kosz')), droga, x.kind === 'produkt' ? null : ui.row('Produkty W Środku', ui.code(ile), e('pudelko')), kto(i, 'Usuwa')].filter(Boolean));
}

// ───────────── KLIKNIĘCIA ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  const gid = i.guildId;
  const pokaz = async (key) => i.update(ui.forEdit(await widok(gid, key)));
  if (akcja === 'start') return pokaz('');
  if (akcja === 'wroc') return pokaz(a1);
  if (['kat', 'of', 'pr'].includes(akcja)) return pokaz(i.values[0]);
  if (akcja === 'nowa') return i.showModal(a1 === 'produkt' ? okienkoProduktu(`kt:nowaM:produkt:${a2}`, 'Dodaj Produkt') : okienkoMiejsca(`kt:nowaM:${a1}${a2 ? `:${a2}` : ''}`, `Dodaj ${KOGO[a1]}`));
  if (akcja === 'nowaM') return zapiszNowy(i, a1, a2);
  if (akcja === 'zmM') return zapiszZmiane(i, a1);
  if (akcja === 'cenyM') return zapiszCeny(i, a1);
  const x = await katalog.jeden(gid, a1);
  if (!x) return i.update(ui.forEdit(BRAK()));
  if (akcja === 'foto') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await produkty.widokZdjec(gid, x.key)));
  }
  if (akcja === 'fotoUs') {
    await i.deferUpdate();
    await katalog.ustawZdjecia(gid, x.key, []);
    return i.editReply(ui.forEdit(await widok(gid, x.key)));
  }
  if (akcja === 'zm') return i.showModal(x.kind === 'produkt' ? okienkoProduktu(`kt:zmM:${x.key}`, 'Zmień Produkt', x) : okienkoMiejsca(`kt:zmM:${x.key}`, `Zmień ${KOGO[x.kind]}`, x));
  if (akcja === 'ceny') {
    const lista = await katalog.dzieci(gid, x.key);
    if (!lista.length) return pokaz(x.key);
    return i.showModal(ui.modal(`kt:cenyM:${x.key}`, 'Zmień Ceny', [{ id: 'ceny', label: 'Zmień Kwoty Po Znaku „=”', description: `0 = ${config.texts.products.quote}`, style: 'paragraph', value: linieCen(lista), max: 4000 }]));
  }
  // usuwanie kasuje też to, co w środku, więc bot pyta drugi raz
  if (akcja === 'us') {
    return i.update(ui.forEdit(ui.panel({
      title: 'Usuwanie',
      blocks: [ui.quote(x.kind === 'produkt' ? `${ui.code(x.name)} **zniknie** z __cennika__. Na pewno?` : `${ui.code(x.name)} zniknie **razem** z tym, co jest __w środku__. Na pewno?`, e('uwaga'))],
      rows: [ui.buttons(ui.button(`kt:usOk:${x.key}`, `Usuń ${KOGO[x.kind]}`, e('kosz'), 'red'), ui.button(`kt:wroc:${x.key}`, 'Wróć', e('powrot')))],
      ephemeral: true,
      color: ui.KOLORY.err,
      footer: STOPKA,
    })));
  }
  if (akcja === 'usOk') {
    await i.deferUpdate();
    return usun(i, x);
  }
  return null;
}

module.exports = { name: 'ceny i produkty', prefix: 'kt', handle, start };
