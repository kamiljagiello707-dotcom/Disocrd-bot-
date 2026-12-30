// 🍂 LeafCode︲CENNIK USŁUG i WYSZUKIWARKA: kategoria → pakiet → usługi z przyciskiem „Zamów” (albo „Poproś o wycenę”) i zdjęciami.
// Wszystko po kliknięciu jest prywatne i podmienia się w jednej wiadomości. Wolne terminy liczą się na żywo z otwartych ticketów,
// a gdy wszystkie są zajęte, zamiast „Zamów” jest „Powiadom o terminie”. Klucze siedzą w przyciskach, więc działa też po restarcie bota.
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
function wSrodku(lista) {
  const nazwy = lista.map((x) => x.name);
  let ile = nazwy.length;
  while (ile > 1 && nazwy.slice(0, ile).join(', ').length > (ile < nazwy.length ? 38 : 46)) ile -= 1;
  return nazwy.slice(0, ile).join(', ') + (ile < nazwy.length ? ' i inne' : '');
}
const opcje = (guildId, lista) => Promise.all(lista.map(async (x) => ({ label: x.name, description: wSrodku(await katalog.dzieci(guildId, x.key)), value: x.key, emoji: e(x.icon) })));

// ───────────── PANELE ─────────────
// pod ramką cennika: wyszukiwarka i kanał z wolnymi terminami
const dopisek = (guildId) =>
  [['lupa', TX.under.search, 'search', '#wyszukaj-usługę'], ['restock', TX.under.restock, 'restock', '#wolne-terminy']]
    .map(([ikona, tekst, kanal, zapas]) => ui.linia(e(ikona), ui.fill(tekst, { channel: ids.channelMention(guildId, kanal, zapas) })))
    .join('\n');
registry.register('products', async (guild) => {
  const [kategorie, trwa, best] = await Promise.all([katalog.kategorie(guild.id), promocje.aktywne(guild.id), liczby.bestsellery(guild.id)]);
  const kanalPromocji = trwa.length && ids.channelUrl(guild.id, 'deals');
  const przyciski = [best.length ? ui.button('np:top', TX.best, e('ogien')) : null, kanalPromocji ? ui.linkButton(kanalPromocji, TX.deals, e('procent')) : null].filter(Boolean);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'koszyk')],
    rows: [ui.select('np:kat', TX.placeholder, await opcje(guild.id, kategorie)), przyciski.length ? ui.buttons(...przyciski) : null],
    banner: 'products',
    footer: TX.title,
    pod: dopisek(guild.id),
  });
});
registry.register('search', async () => ui.panel({ title: SZ.title, blocks: [ui.zaczepka(SZ, 'lupa')], rows: [ui.buttons(ui.button('np:szukaj', SZ.button, e('lupa')))], banner: 'search', footer: SZ.title }));

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows, icon) => ui.panel({ title, icon, blocks, rows, ephemeral: true });
async function widokKategorii(guildId, cta = TX.cta) {
  const lista = await katalog.kategorie(guildId);
  if (!lista.length) return ODP(TX.none, 'info');
  return karta(TX.title, [ui.cta(cta)], [ui.select('np:kat', TX.placeholder, await opcje(guildId, lista))]);
}
const doKategorii = () => ui.button('np:start', TX.back, e('powrot'));
async function widokKategoria(guildId, key) {
  const k = await katalog.jeden(guildId, key, 'kategoria');
  if (!k) return ODP(TX.gone, 'err');
  const oferty = await katalog.dzieci(guildId, key);
  const trwa = await promocje.aktywne(guildId);
  const ceny = (await Promise.all(oferty.map((o) => katalog.dzieci(guildId, o.key)))).map((lista) => (lista.length ? katalog.najtaniej(lista.map((p) => ({ priceGr: promocje.cena(p, promocje.dla(trwa, p, key)) }))) : 0)); // najniższa w ofercie
  const powrot = ui.buttons(doKategorii());
  const tytul = ui.fill(TX.offer, { name: k.name });
  if (!oferty.length) return karta(tytul, [ui.quote(TX.none, e('info'))], [powrot], k.icon);
  const lista = oferty.map((o, n) => ui.linia(e(o.icon), `**${o.name}**${ceny[n] ? ` od ${ui.code(ui.zl(ceny[n]))}` : ` ${ui.code(TX.custom)}`}`));
  return karta(tytul, [[...lista, '', ui.cta(TX.ctaOffer)].join('\n')], [ui.select('np:of', TX.placeholderOffer, await opcje(guildId, oferty)), 'sep', powrot], k.icon);
}
// jedna usługa: nazwa z przyciskiem „Zamów” obok, a pod spodem cena, czas realizacji, zakres, wolne terminy i zdjęcia
function wiersz(p, z, trwa) {
  const zostalo = katalog.wolne(p, z);
  const promo = promocje.dla(trwa, p);
  const { czas, zawiera } = katalog.opis(p.info, p.name);
  const przycisk = zostalo ? ui.button(`np:kup:${p.key}`, p.priceGr ? TX.buy : TX.quote, e(p.priceGr ? 'koszyk' : 'kalkulator')) : ui.button(`pw:${p.key}`, TX.notify, e('dzwonek'));
  const dane = [
    ui.row('Cena', promo && p.priceGr ? `${ui.code(ui.zl(promocje.cena(p, promo)))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ui.code(katalog.cena(p.priceGr)), e('pieniadze')),
    promo && p.priceGr ? ui.row('Promocja', `${ui.code(`-${promo.pct}%`)} (koniec ${ui.ts(promo.endAt)})`, e('procent')) : null,
    czas ? ui.row(/^do\s/i.test(czas) ? 'Czas realizacji' : 'Okres', ui.code(czas), e('kalendarz')) : null,
    zawiera ? ui.row('Zakres', ui.pigulki(zawiera), e('info')) : null,
    p.stock === null ? null : ui.row('Wolne terminy', ui.code(zostalo || TX.sold), e(zostalo ? 'zegar' : 'nie')),
  ];
  return [
    { text: ui.sekcja(e(p.oferta.icon), ui.doslownie(ui.clean(p.name))), button: przycisk },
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
  // usługi bez wolnych terminów na końcu
  const z = await katalog.zajete(guildId);
  const wszystkie = (await katalog.dzieci(guildId, key)).sort((a, b) => !katalog.wolne(a, z) - !katalog.wolne(b, z));
  const naStrone = zmiesci(wszystkie, K.naStrone, 4, 3);
  const stron = Math.max(1, Math.ceil(wszystkie.length / naStrone));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const pelne = (await Promise.all(wszystkie.slice(nr * naStrone, (nr + 1) * naStrone).map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean);
  const gora = ui.cta(TX.ctaBuy);
  const bloki = pelne.length ? [gora, 'sep', ...(await lista(guildId, pelne))] : [ui.quote(TX.none, e('info'))];
  const strony = ui.buttons(
    ui.button(`np:str:${key}:${nr - 1}`, 'Wstecz', e('powrot'), 'gray', nr === 0),
    ui.button('np:nr', '', null, 'gray', true).setLabel(`${nr + 1}/${stron}`),
    ui.button(`np:str:${key}:${nr + 1}`, 'Dalej', e('dalej'), 'gray', nr === stron - 1),
  );
  const inne = (await katalog.dzieci(guildId, o.parent)).filter((x) => x.key !== key); // inna oferta z tej kategorii bez cofania się
  return karta(o.name, bloki, [
    ...(stron > 1 ? [strony, 'sep'] : []),
    ...(inne.length ? [ui.select('np:of', TX.placeholderOther, await opcje(guildId, inne)), 'sep'] : []),
    ui.buttons(ui.button(`np:wroc:${o.parent}`, TX.backOffer, e('powrot')), doKategorii()),
  ], o.icon);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = await katalog.szukaj(guildId, tekst);
  const jeszcze = ui.button('np:szukaj', 'Wyszukaj ponownie', e('lupa'));
  if (!wyniki.length) {
    return karta('Wyniki wyszukiwania', [ui.quote(ui.fill(SZ.none, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(jeszcze, ui.button('np:wycena', TX.quote, e('kalkulator')))]);
  }
  return karta('Wyniki wyszukiwania', await lista(guildId, wyniki.slice(0, zmiesci(wyniki.slice(0, K.wyniki), K.wyniki, 6, 4))), [ui.buttons(jeszcze)]);
}
// najczęściej zamawiane w ostatnich 30 dniach, od razu z przyciskiem „Zamów”
async function widokBestsellerow(guildId) {
  const best = (await liczby.bestsellery(guildId)).map((x) => x.p);
  const swieze = (await Promise.all(best.map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean); // cena i terminy z tej chwili
  if (!swieze.length) return ODP(TX.none, 'info');
  return karta(TX.best, [ui.quote(TX.bestBody, e('ogien')), 'sep', ...(await lista(guildId, swieze.slice(0, zmiesci(swieze, K.wyniki, 5, 4))))], [ui.buttons(doKategorii())], 'topka');
}
const okienkoSzukania = () => ui.modal('np:szukajM', SZ.title, [{ id: 'q', label: 'Nazwa lub słowo kluczowe', placeholder: 'np. bot do sklepu', min: 2, max: 60 }]);
// zdjęcia usługi z bazy (jako świeże pliki)
async function widokZdjec(guildId, key) {
  const p = await katalog.produkt(guildId, key);
  const zdjecia = p ? await katalog.zdjecia(guildId, key) : [];
  if (!zdjecia.length) return ODP(TX.gone, 'err');
  const pliki = zdjecia.map((x) => ({ attachment: x.data.buffer ? Buffer.from(x.data.buffer) : x.data, name: x.name }));
  const w = ui.panel({ title: p.name, blocks: [p.info ? ui.row('Zakres', ui.pigulki(p.info), e('info')) : null, { gallery: pliki.map((x) => `attachment://${x.name}`) }], ephemeral: true });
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
  if (akcja === 'wycena') return require('./tickets.js').pokazFormularz(i, 'wycena');
  if (akcja === 'foto') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widokZdjec(gid, key)));
  }
  if (akcja === 'szukaj') return i.showModal(okienkoSzukania());
  if (akcja === 'szukajM') return pokaz(i, await widokWynikow(gid, ui.wartosc(i, 'q')));
  return null;
}

module.exports = { name: 'cennik usług', prefix: 'np', handle, widokZdjec, widokKategorii };
