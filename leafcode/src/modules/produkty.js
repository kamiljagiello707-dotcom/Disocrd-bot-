// 🍂 LeafCode︲CENNIK USŁUG i WYSZUKIWARKA: kategoria → lista cen z menu → karta usługi z jednym przyciskiem „Zamów” (albo „Poproś o wycenę”).
// Każdy widok ma jedno menu, a powrót jest ostatnią opcją na liście, więc nie ma rzędów przycisków. Wszystko po kliknięciu jest prywatne
// i podmienia się w jednej wiadomości. Wolne terminy liczą się na żywo z otwartych ticketów, a gdy wszystkie są zajęte, zamiast „Zamów”
// jest „Powiadom mnie”. Klucze siedzą w menu i przyciskach, więc działa też po restarcie bota.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
const promocje = require('../services/promocje.js');
const liczby = require('../services/liczby.js');

const { e } = ui;
const TX = config.texts.products;
const SZ = config.texts.search;
const K = config.katalog;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
// opis pod nazwą w menu: co jest w środku („Bot Community, Bot Shop i inne”)
function wSrodku(nazwy) {
  let ile = nazwy.length;
  while (ile > 1 && nazwy.slice(0, ile).join(', ').length > (ile < nazwy.length ? 38 : 46)) ile -= 1;
  return nazwy.slice(0, ile).join(', ') + (ile < nazwy.length ? ' i inne' : '');
}
const opcje = (guildId, lista) => Promise.all(lista.map(async (x) => ({ label: x.name, description: wSrodku((await katalog.dzieci(guildId, x.key)).map((y) => y.name)), value: x.key, emoji: e(x.icon) })));
const zWielkiej = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// usługi do wyboru; ikonka = pakiet, w którym są, a opis = czas i zakres
const opcjeUslug = (lista) => lista.map(({ p, icon }) => ({ label: p.name, description: zWielkiej(wSrodku(String(p.info || '').split(',').map((x) => x.trim()).filter(Boolean))), value: p.key, emoji: e(icon) }));
const powrot = (label, value) => ({ label, value, emoji: e('powrot') });
const START = 'start'; // wartość opcji „Inna kategoria”
const BEST = 'top'; // wartość opcji „Najczęściej wybierane”
const MENU = 25; // tyle opcji mieści menu Discorda

// ───────────── LISTA CEN ─────────────
const nazwa = (s) => `**${ui.doslownie(ui.duze(ui.clean(s)))}:**`;
// najniższa cena z listy usług (już z promocją); wszystko do wyceny = „Wycena indywidualna”
function odIlu(lista, trwa, kategoria) {
  const gr = katalog.najtaniej(lista.filter((p) => p.priceGr).map((p) => ({ priceGr: promocje.cena(p, promocje.dla(trwa, p, kategoria)) })));
  return gr ? `od ${ui.code(ui.zl(gr))}` : ui.code(TX.custom);
}
// cały cennik w skrócie: „[ikonka] Boty Discord: od 20.00 PLN”
async function przeglad(guildId, kategorie, trwa) {
  const wiersze = await Promise.all(kategorie.map(async (k) => {
    const oferty = await katalog.dzieci(guildId, k.key);
    const uslugi = (await Promise.all(oferty.map((o) => katalog.dzieci(guildId, o.key)))).flat();
    return uslugi.length ? ui.linia(e(k.icon), `${nazwa(k.name)} ${odIlu(uslugi, trwa, k.key)}`) : null;
  }));
  return wiersze.filter(Boolean).join('\n');
}
// „[✔] Bot Shop: 30.00 PLN” – ✔ są wolne terminy, ✖ zajęte
function wierszCeny(p, z, trwa, kategoria) {
  const promo = p.priceGr && promocje.dla(trwa, p, kategoria);
  const cena = promo ? `${ui.code(ui.zl(promocje.cena(p, promo)))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ui.code(katalog.cena(p.priceGr));
  return ui.linia(e(katalog.wolne(p, z) ? 'tak' : 'nie'), `${nazwa(p.name)} ${cena}`);
}
const naglowek = (o) => ui.sekcja(e(o.icon), ui.doslownie(ui.duze(ui.clean(o.name))));

// ───────────── PANELE ─────────────
// pod ramką cennika: wyszukiwarka i kanał z wolnymi terminami
const dopisek = (guildId) =>
  [['lupa', TX.under.search, 'search', '#wyszukaj-usługę'], ['restock', TX.under.restock, 'restock', '#wolne-terminy']]
    .map(([ikona, tekst, kanal, zapas]) => ui.linia(e(ikona), ui.fill(tekst, { channel: ids.channelMention(guildId, kanal, zapas) })))
    .join('\n');
registry.register('products', async (guild) => {
  const [kategorie, trwa, best] = await Promise.all([katalog.kategorie(guild.id), promocje.aktywne(guild.id), liczby.bestsellery(guild.id)]);
  const menu = await opcje(guild.id, kategorie);
  if (best.length && menu.length < MENU) menu.push({ label: TX.best, description: wSrodku(best.map((x) => x.p.name)), value: BEST, emoji: e('ogien') });
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'koszyk', await przeglad(guild.id, kategorie, trwa))],
    rows: [ui.select('np:kat', TX.placeholder, menu)],
    banner: 'products',
    footer: TX.title,
    pod: dopisek(guild.id),
    cennik: true,
  });
});
registry.register('search', async () => ui.panel({ title: SZ.title, blocks: [ui.zaczepka(SZ, 'lupa')], rows: [ui.buttons(ui.button('np:szukaj', SZ.button, e('lupa')))], banner: 'search', footer: SZ.title }));

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows) => ui.panel({ title, blocks, rows, ephemeral: true, cennik: true });
async function widokKategorii(guildId, cta = TX.cta) {
  const lista = await katalog.kategorie(guildId);
  if (!lista.length) return ODP(TX.none, 'info');
  const ceny = await przeglad(guildId, lista, await promocje.aktywne(guildId));
  return karta(TX.title, [[ceny, ui.cta(cta)].filter(Boolean).join('\n\n')], [ui.select('np:kat', TX.placeholder, await opcje(guildId, lista))]);
}
// cała kategoria na jednej liście i jedno menu z usługami
async function widokKategoria(guildId, k) {
  const oferty = await katalog.dzieci(guildId, k.key);
  const tytul = ui.fill(TX.offer, { name: k.name });
  const [trwa, z, uslugi] = await Promise.all([promocje.aktywne(guildId), katalog.zajete(guildId), Promise.all(oferty.map((o) => katalog.dzieci(guildId, o.key)))]);
  const pelne = oferty.map((o, n) => ({ o, lista: uslugi[n] })).filter((x) => x.lista.length);
  if (!pelne.length) return karta(tytul, [ui.quote(TX.none, e('info'))], [ui.select('np:kat', TX.placeholder, await opcje(guildId, await katalog.kategorie(guildId)))]);
  const inna = powrot(TX.otherCategory, START);
  const bloki = pelne.map(({ o, lista }) => [naglowek(o), ...lista.map((p) => wierszCeny(p, z, trwa, k.key))].join('\n'));
  const wszystkie = pelne.flatMap(({ o, lista }) => lista.map((p) => ({ p, icon: o.icon })));
  if (wszystkie.length < MENU && bloki.length <= 8 && bloki.join('').length <= 3000)
    return karta(tytul, [...bloki.flatMap((x) => [x, 'sep']), ui.cta(TX.ctaService)], [ui.select('np:us', TX.placeholderService, [...opcjeUslug(wszystkie), inna])]);
  // za duża kategoria (menu ma 25 opcji, a wiadomość limit znaków): najpierw pakiet z najniższą ceną, potem usługa
  const krotka = pelne.map(({ o, lista }) => ui.linia(e(o.icon), `${nazwa(o.name)} ${odIlu(lista, trwa, k.key)}`)).join('\n');
  return karta(tytul, [krotka, 'sep', ui.cta(TX.ctaOffer)], [ui.select('np:of', TX.placeholderOffer, [...(await opcje(guildId, pelne.map((x) => x.o))).slice(0, MENU - 1), inna])]);
}
async function widokOferta(guildId, o) {
  const [trwa, z, lista] = await Promise.all([promocje.aktywne(guildId), katalog.zajete(guildId), katalog.dzieci(guildId, o.key)]);
  const inne = powrot(TX.otherOffer, o.parent);
  if (!lista.length) return karta(o.name, [ui.quote(TX.none, e('info'))], [ui.select('np:us', TX.placeholderService, [inne])]);
  // usługi bez wolnych terminów na końcu
  const kolejno = [...lista].sort((a, b) => !katalog.wolne(a, z) - !katalog.wolne(b, z));
  return karta(o.name, [kolejno.map((p) => wierszCeny(p, z, trwa, o.parent)).join('\n'), 'sep', ui.cta(TX.ctaService)], [ui.select('np:us', TX.placeholderService, [...opcjeUslug(kolejno.map((p) => ({ p, icon: o.icon }))), inne])]);
}
// karta usługi: cena, czas realizacji, zakres, wolne terminy, zdjęcia i jeden przycisk „Zamów” (obok „Wróć”)
async function widokUsluga(guildId, key) {
  const p = await katalog.produkt(guildId, key);
  if (!p) return ODP(TX.gone, 'err');
  const [z, trwa, zdjecia] = await Promise.all([katalog.zajete(guildId), promocje.aktywne(guildId), p.photos ? pliki(guildId, key) : []]);
  const zostalo = katalog.wolne(p, z);
  const promo = p.priceGr && promocje.dla(trwa, p);
  const { czas, zawiera } = katalog.opis(p.info, p.name);
  const dane = [
    ui.row('Cena', promo ? `${ui.code(ui.zl(promocje.cena(p, promo)))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ui.code(katalog.cena(p.priceGr)), e('pieniadze')),
    promo ? ui.row('Promocja', `${ui.code(`-${promo.pct}%`)} (koniec ${ui.ts(promo.endAt)})`, e('procent')) : null,
    czas ? ui.row(/^do\s/i.test(czas) ? 'Czas realizacji' : 'Okres', ui.code(czas), e('kalendarz')) : null,
    zawiera ? ui.row('Zakres', ui.pigulki(zawiera), e('info')) : null,
    p.stock === null ? null : ui.row('Wolne terminy', ui.code(zostalo || TX.sold), e(zostalo ? 'zegar' : 'nie')),
  ].filter(Boolean);
  const [cta, przycisk] = !zostalo
    ? [TX.ctaNotify, ui.button(`pw:${p.key}`, TX.notify, e('dzwonek'))]
    : [p.priceGr ? TX.ctaBuy : TX.ctaQuote, ui.button(`np:kup:${p.key}`, p.priceGr ? TX.buy : TX.quote, e(p.priceGr ? 'koszyk' : 'kalkulator'))];
  const w = karta(p.name, [[...dane, '', ui.cta(cta)].join('\n'), zdjecia.length ? { gallery: zdjecia.map((x) => `attachment://${x.name}`) } : null], [ui.buttons(przycisk, ui.button(`np:wroc:${p.kategoria.key}`, TX.back, e('powrot')))]);
  return { ...w, files: zdjecia };
}
// jeden wybór z menu: kategoria, pakiet, usługa, „Najczęściej wybierane” albo powrót na start
async function widok(guildId, key) {
  if (key === START) return widokKategorii(guildId);
  if (key === BEST) return widokBestsellerow(guildId);
  const x = await katalog.jeden(guildId, key);
  if (!x) return ODP(TX.gone, 'err');
  return x.kind === 'kategoria' ? widokKategoria(guildId, x) : x.kind === 'oferta' ? widokOferta(guildId, x) : widokUsluga(guildId, key);
}
// krótka lista usług (wyniki wyszukiwania, najczęściej wybierane) z menu pod spodem
async function widokListy(guildId, tytul, produkty, gora = [], opcja = [], rows = []) {
  const [z, trwa] = await Promise.all([katalog.zajete(guildId), promocje.aktywne(guildId)]);
  return karta(tytul, [...gora, produkty.map((p) => wierszCeny(p, z, trwa)).join('\n'), 'sep', ui.cta(TX.ctaService)], [ui.select('np:us', TX.placeholderService, [...opcjeUslug(produkty.map((p) => ({ p, icon: p.oferta.icon }))), ...opcja]), ...rows]);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = (await katalog.szukaj(guildId, tekst)).slice(0, Math.min(K.wyniki, MENU));
  const jeszcze = ui.button('np:szukaj', SZ.again, e('lupa'));
  if (!wyniki.length) return karta(SZ.results, [ui.quote(ui.fill(SZ.none, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(ui.button('np:wycena', TX.quote, e('kalkulator')), jeszcze)]);
  return widokListy(guildId, SZ.results, wyniki, [], [], [ui.buttons(jeszcze)]);
}
// najczęściej zamawiane w ostatnich 30 dniach
async function widokBestsellerow(guildId) {
  const best = (await liczby.bestsellery(guildId)).map((x) => x.p);
  const swieze = (await Promise.all(best.map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean).slice(0, MENU - 1); // cena i terminy z tej chwili
  if (!swieze.length) return ODP(TX.none, 'info');
  return widokListy(guildId, TX.best, swieze, [ui.quote(TX.bestBody, e('ogien')), 'sep'], [powrot(TX.otherCategory, START)]);
}
const okienkoSzukania = () => ui.modal('np:szukajM', SZ.title, [{ id: 'q', label: 'Nazwa lub słowo kluczowe', placeholder: 'np. bot do sklepu', min: 2, max: 60 }]);
// zdjęcia usługi z bazy (jako świeże pliki)
const pliki = async (guildId, key) => (await katalog.zdjecia(guildId, key)).map((x) => ({ attachment: x.data.buffer ? Buffer.from(x.data.buffer) : x.data, name: x.name }));
// „Zobacz zdjęcia” w Panelu ownera
async function widokZdjec(guildId, key) {
  const p = await katalog.produkt(guildId, key);
  const lista = p ? await pliki(guildId, key) : [];
  if (!lista.length) return ODP(TX.gone, 'err');
  const w = karta(p.name, [p.info ? ui.row('Zakres', ui.pigulki(p.info), e('info')) : null, { gallery: lista.map((x) => `attachment://${x.name}`) }], []);
  return { ...w, files: lista };
}

// ───────────── KLIKNIĘCIA ─────────────
const prywatna = (i) => Boolean(i.message?.flags?.has?.(64));
// z panelu na kanale: nowa prywatna odpowiedź • w prywatnej wiadomości: podmiana w miejscu (poprzednie zdjęcia znikają razem ze starą kartą)
const doPodmiany = (p) => ({ ...ui.forEdit(p), files: p.files || [], attachments: [] });
const pokaz = (i, p) => (prywatna(i) ? i.update(doPodmiany(p)) : i.reply(p));
async function pokazWybrane(i, key) {
  if (!(await katalog.jeden(i.guildId, key))?.photos) return pokaz(i, await widok(i.guildId, key));
  // zdjęcia chwilę się wysyłają, więc najpierw „myślę…”
  await (prywatna(i) ? i.deferUpdate() : i.deferReply({ flags: ui.EPH }));
  return i.editReply(doPodmiany(await widok(i.guildId, key)));
}
async function handle(i) {
  const [, akcja, key] = i.customId.split(':');
  if (['kat', 'of', 'us'].includes(akcja)) {
    await pokazWybrane(i, i.values[0]);
    return akcja === 'kat' && !prywatna(i) ? registry.reset(i, 'products') : null;
  }
  if (akcja === START) return pokazWybrane(i, START);
  if (akcja === 'wroc' || akcja === 'str') return pokazWybrane(i, key); // „str” = przycisk na ogłoszeniach promocji
  if (akcja === 'kup') return require('./tickets.js').pokazFormularz(i, 'zamowienie', { key });
  if (akcja === 'wycena') return require('./tickets.js').pokazFormularz(i, 'wycena');
  if (akcja === 'szukaj') return i.showModal(okienkoSzukania());
  if (akcja === 'szukajM') return pokaz(i, await widokWynikow(i.guildId, ui.wartosc(i, 'q')));
  return null;
}

module.exports = { name: 'cennik usług', prefix: 'np', handle, widokZdjec, widokKategorii };
