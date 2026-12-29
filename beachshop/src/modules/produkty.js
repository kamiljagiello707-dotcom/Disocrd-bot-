// 🌴 BeachShop︲NASZE PRODUKTY i WYSZUKAJ PRODUKT: kategoria → oferta → produkty z przyciskiem „Kup Teraz” przy każdym i zdjęciami.
// Wszystko po kliknięciu jest prywatne i podmienia się w jednej wiadomości. Sztuki liczą się na żywo: „Rezerwacja” = ostatnie są właśnie
// na czyimś tickecie, „Wyprzedane” = zero na stanie. Klucze siedzą w przyciskach, więc działa też po restarcie bota.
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
// opis pod nazwą w menu: co jest w środku („Nitro Gift, Nitro Basic i inne”)
function wSrodku(lista) {
  const nazwy = lista.map((x) => x.name);
  let ile = nazwy.length;
  while (ile > 1 && nazwy.slice(0, ile).join(', ').length > (ile < nazwy.length ? 38 : 46)) ile -= 1;
  return nazwy.slice(0, ile).join(', ') + (ile < nazwy.length ? ' i inne' : '');
}
const opcje = (guildId, lista) => Promise.all(lista.map(async (x) => ({ label: x.name, description: wSrodku(await katalog.dzieci(guildId, x.key)), value: x.key, emoji: e(x.icon) })));

// ───────────── PANELE ─────────────
// pod ramką „Nasze Produkty”: gdzie szukać, gdy czegoś nie widać, i gdzie lecą nowości
const dopisek = (guildId) =>
  [['lupa', TX.under.search, 'search', '#wyszukaj-produkt'], ['restock', TX.under.restock, 'restock', '#restock']]
    .map(([ikona, tekst, kanal, zapas]) => ui.linia(e(ikona), ui.fill(tekst, { channel: ids.channelMention(guildId, kanal, zapas) })))
    .join('\n');
const ileProduktow = (n) => ui.code(ui.odm(n, 'produkt', 'produkty', 'produktów'));
registry.register('products', async (guild) => {
  const [kategorie, wszystkie, trwa, best] = await Promise.all([katalog.kategorie(guild.id), katalog.produkty(guild.id), promocje.aktywne(guild.id), liczby.bestsellery(guild.id)]);
  const ceny = wszystkie.filter((p) => p.stock !== 0).map((p) => promocje.cena(p, promocje.dla(trwa, p)));
  const kanalPromocji = ids.channelUrl(guild.id, 'deals');
  const wiersze = [
    wszystkie.length ? ui.row('W Ofercie', ileProduktow(wszystkie.length), e('pudelko')) : null,
    ceny.length ? ui.row('Ceny Już Od', ui.code(ui.zl(Math.min(...ceny))), e('pieniadze')) : null,
    best[0] ? ui.row('Najczęściej Brane', ui.code(best[0].p.name), e('ogien')) : null,
    ...trwa.slice(0, 3).map((x) => ui.row('Promocja', `${ui.code(`-${x.pct}%`)} na ${x.itemName ? ui.code(x.itemName) : '**wszystko**'}, koniec ${ui.ts(x.endAt)}`, e('procent'))),
  ];
  const przyciski = [best.length ? ui.button('np:top', TX.best, e('ogien')) : null, trwa.length && kanalPromocji ? ui.linkButton(kanalPromocji, 'Promocje', e('procent')) : null].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'koszyk', { tytul: TX.info, znak: 'metka', wiersze }),
    rows: [ui.select('np:kat', TX.placeholder, await opcje(guild.id, kategorie)), przyciski.length ? ui.buttons(...przyciski) : null],
    banner: 'products',
    footer: TX.title,
    pod: dopisek(guild.id),
  });
});
registry.register('search', async (guild) => {
  const [kategorie, wszystkie] = await Promise.all([katalog.kategorie(guild.id), katalog.produkty(guild.id)]);
  // trzy przykłady z różnych kategorii – od razu widać, co da się wpisać
  const naPrzyklad = kategorie.map((k) => wszystkie.find((p) => p.kategoria.key === k.key && p.stock !== 0)).filter(Boolean).slice(0, 3);
  const wiersze = wszystkie.length ? [ui.row('W Ofercie', ileProduktow(wszystkie.length), e('pudelko')), ui.row('Na Przykład', naPrzyklad.map((p) => ui.code(p.name)).join(' '), e('gwiazda'))] : [];
  return ui.panel({ title: SZ.title, blocks: ui.uklad(SZ, 'lupa', { tytul: SZ.info, wiersze }), rows: [ui.buttons(ui.button('np:szukaj', SZ.button, e('lupa')))], banner: 'search', footer: SZ.title });
});

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows, footer = title) => ui.panel({ title, blocks, rows, ephemeral: true, footer });
async function widokKategorii(guildId) {
  const lista = await katalog.kategorie(guildId);
  if (!lista.length) return ODP(TX.none, 'info');
  return karta(TX.title, [ui.zaczepka(TX, 'koszyk')], [ui.select('np:kat', TX.placeholder, await opcje(guildId, lista))]);
}
const doKategorii = () => ui.button('np:start', TX.back, e('powrot'));
async function widokKategoria(guildId, key) {
  const k = await katalog.jeden(guildId, key, 'kategoria');
  if (!k) return ODP(TX.gone, 'err');
  const oferty = await katalog.dzieci(guildId, key);
  const trwa = await promocje.aktywne(guildId);
  const ceny = (await Promise.all(oferty.map((o) => katalog.dzieci(guildId, o.key)))).map((lista) => (lista.length ? Math.min(...lista.map((p) => promocje.cena(p, promocje.dla(trwa, p, key)))) : 0)); // najniższa w ofercie
  const powrot = ui.buttons(doKategorii());
  const tytul = ui.fill(TX.offer, { name: k.name });
  if (!oferty.length) return karta(tytul, [ui.quote(TX.none, e('info'))], [powrot], k.name);
  const lista = oferty.map((o, n) => ui.linia(e(o.icon), `**${o.name}**${ceny[n] ? ` od ${ui.code(ui.zl(ceny[n]))}` : ''}`));
  return karta(tytul, [[...lista, '', ui.cta(TX.ctaOffer)].join('\n')], [ui.select('np:of', TX.placeholderOffer, await opcje(guildId, oferty)), 'sep', powrot], k.name);
}
// jeden produkt: nazwa z przyciskiem zakupu obok (wyprzedany: „Powiadom Mnie”), a pod spodem cena, czas, co zawiera, sztuki i zdjęcia
function wiersz(p, z, trwa) {
  const zostalo = katalog.wolne(p, z);
  const promo = promocje.dla(trwa, p);
  const { czas, zawiera } = katalog.opis(p.info, p.name);
  const przycisk = p.stock === 0 ? ui.button(`pw:${p.key}`, TX.notify, e('dzwonek')) : zostalo ? ui.button(`np:kup:${p.key}`, TX.buy, e('koszyk')) : ui.button(`np:kup:${p.key}`, TX.reserved, e('klodka'), 'gray', true);
  const dane = [
    ui.row('Cena', promo ? `${ui.code(ui.zl(promocje.cena(p, promo)))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ui.code(ui.zl(p.priceGr)), e('pieniadze')),
    promo ? ui.row('Promocja', `${ui.code(`-${promo.pct}%`)} koniec ${ui.ts(promo.endAt)}`, e('procent')) : null,
    czas ? ui.row('Trwanie', ui.code(czas), e('kalendarz')) : null,
    zawiera ? ui.row('Zawiera', ui.pigulki(zawiera), e('info')) : null,
    p.stock === 0 ? ui.row('Sztuki', ui.code(TX.sold), e('nie')) : p.stock && zostalo ? ui.row('Zostało', ui.code(ui.odm(zostalo, 'sztuka', 'sztuki', 'sztuk')), e('pudelko')) : null,
  ];
  return [
    { text: `**[ ${e(p.oferta.icon)} ] ${ui.doslownie(ui.clean(p.name))}**`, button: przycisk },
    dane.filter(Boolean).join('\n'),
    p.photos ? { row: ui.buttons(ui.button(`np:foto:${p.key}`, TX.photos, e('obraz'))) } : null,
  ].filter(Boolean);
}
// ile produktów wejdzie do jednej wiadomości: Discord pozwala na 40 klocków, a przycisk ze zdjęciami to dwa więcej
const zmiesci = (produkty, ustawione, bezZdjec, zeZdjeciami) => Math.min(ustawione, produkty.some((p) => p.photos) ? zeZdjeciami : bezZdjec);
async function lista(guildId, produkty) {
  const [z, trwa] = await Promise.all([katalog.zajete(guildId), promocje.aktywne(guildId)]);
  return produkty.flatMap((p, n) => (n ? ['sep', ...wiersz(p, z, trwa)] : wiersz(p, z, trwa)));
}
async function widokOferta(guildId, key, strona = 0) {
  const o = await katalog.jeden(guildId, key, 'oferta');
  if (!o) return ODP(TX.gone, 'err');
  // wyprzedane na końcu
  const wszystkie = (await katalog.dzieci(guildId, key)).sort((a, b) => (a.stock === 0) - (b.stock === 0));
  const naStrone = zmiesci(wszystkie, K.naStrone, 4, 3);
  const stron = Math.max(1, Math.ceil(wszystkie.length / naStrone));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const pelne = (await Promise.all(wszystkie.slice(nr * naStrone, (nr + 1) * naStrone).map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean);
  const k = await katalog.jeden(guildId, o.parent, 'kategoria');
  const gora = [
    ui.row('Ścieżka', ui.code(`${k?.name || TX.title} › ${o.name}`), e('folder')),
    ui.row('Oferta', ui.code(ui.odm(wszystkie.length, 'produkt', 'produkty', 'produktów')), e('koszyk')),
    '',
    ui.cta(TX.ctaBuy),
  ].join('\n');
  const bloki = pelne.length ? [gora, 'sep', ...(await lista(guildId, pelne))] : [ui.quote(TX.none, e('info'))];
  const strony = ui.buttons(
    ui.button(`np:str:${key}:${nr - 1}`, 'Wstecz', e('zwrot'), 'gray', nr === 0),
    ui.button('np:nr', '', null, 'gray', true).setLabel(`${nr + 1}/${stron}`),
    ui.button(`np:str:${key}:${nr + 1}`, 'Dalej', e('dalej'), 'gray', nr === stron - 1),
  );
  const inne = (await katalog.dzieci(guildId, o.parent)).filter((x) => x.key !== key); // inna oferta z tej kategorii bez cofania się
  return karta(o.name, bloki, [
    ...(stron > 1 ? [strony, 'sep'] : []),
    ...(inne.length ? [ui.select('np:of', TX.placeholderOther, await opcje(guildId, inne)), 'sep'] : []),
    ui.buttons(ui.button(`np:wroc:${o.parent}`, TX.backOffer, e('powrot')), doKategorii()),
  ]);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = await katalog.szukaj(guildId, tekst);
  const jeszcze = ui.button('np:szukaj', 'Szukaj Jeszcze Raz', e('lupa'));
  if (!wyniki.length) {
    const url = ids.channelUrl(guildId, 'tickets');
    return karta('Wyniki Szukania', [ui.quote(ui.fill(SZ.none, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(jeszcze, url ? ui.linkButton(url, config.texts.tickets.title, e('ticket')) : null)]);
  }
  return karta('Wyniki Szukania', await lista(guildId, wyniki.slice(0, zmiesci(wyniki.slice(0, K.wyniki), K.wyniki, 6, 4))), [ui.buttons(jeszcze)]);
}
// najczęściej kupowane z ostatnich 30 dni, od razu z „Kup Teraz”
async function widokBestsellerow(guildId) {
  const best = (await liczby.bestsellery(guildId)).map((x) => x.p);
  const swieze = (await Promise.all(best.map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean); // cena i sztuki z tej chwili
  if (!swieze.length) return ODP(TX.none, 'info');
  return karta(TX.best, [ui.quote(TX.bestBody, e('ogien')), 'sep', ...(await lista(guildId, swieze.slice(0, zmiesci(swieze, K.wyniki, 5, 4))))], [ui.buttons(doKategorii())]);
}
const okienkoSzukania = () => ui.modal('np:szukajM', SZ.title, [{ id: 'q', label: 'Czego Szukasz?', placeholder: 'np. nitro na miesiąc', min: 2, max: 60 }]);
// zdjęcia produktu z bazy (jako świeże pliki)
async function widokZdjec(guildId, key) {
  const p = await katalog.produkt(guildId, key);
  const zdjecia = p ? await katalog.zdjecia(guildId, key) : [];
  if (!zdjecia.length) return ODP(TX.gone, 'err');
  const pliki = zdjecia.map((x) => ({ attachment: x.data.buffer ? Buffer.from(x.data.buffer) : x.data, name: x.name }));
  const w = ui.panel({ title: p.name, blocks: [p.info ? ui.row('Zawiera', ui.pigulki(p.info), e('info')) : null, { gallery: pliki.map((x) => `attachment://${x.name}`) }], ephemeral: true });
  return { ...w, files: pliki };
}

// ───────────── KLIKNIĘCIA ─────────────
const prywatna = (i) => Boolean(i.message?.flags?.has?.(64));
// z panelu na kanale: nowa prywatna odpowiedź • w prywatnej wiadomości: podmiana w miejscu
const pokaz = (i, p) => (prywatna(i) ? i.update(ui.forEdit(p)) : i.reply(p));
async function handle(i) {
  const [, akcja, key, nr] = i.customId.split(':');
  const gid = i.guildId;
  if (akcja === 'start') return pokaz(i, await widokKategorii(gid));
  if (akcja === 'kat') {
    await pokaz(i, await widokKategoria(gid, i.values[0]));
    return registry.reset(i, 'products');
  }
  if (akcja === 'top') return pokaz(i, await widokBestsellerow(gid));
  if (akcja === 'wroc') return pokaz(i, await widokKategoria(gid, key));
  if (akcja === 'of') return pokaz(i, await widokOferta(gid, i.values[0]));
  if (akcja === 'str') return pokaz(i, await widokOferta(gid, key, Number(nr) || 0));
  if (akcja === 'kup') return require('./tickets.js').pokazFormularz(i, 'zamowienie', { key });
  if (akcja === 'foto') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widokZdjec(gid, key)));
  }
  if (akcja === 'szukaj') return i.showModal(okienkoSzukania());
  if (akcja === 'szukajM') return pokaz(i, await widokWynikow(gid, ui.wartosc(i, 'q')));
  return null;
}

module.exports = { name: 'nasze produkty', prefix: 'np', handle, widokZdjec };
