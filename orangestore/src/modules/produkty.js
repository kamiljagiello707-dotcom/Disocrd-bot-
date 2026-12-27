// 🍊 OrangeStore︲NASZE PRODUKTY i WYSZUKAJ PRODUKT: kategoria → oferta → produkty z przyciskiem „Zakupić” przy każdym i zdjęciami.
// Wszystko po kliknięciu jest prywatne i podmienia się w jednej wiadomości. Sztuki liczą się na żywo: „Rezerwacja” = ostatnie są właśnie
// na czyimś tickecie, „Wyprzedane” = zero na stanie. Klucze siedzą w przyciskach, więc działa też po restarcie bota.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');

const { e } = ui;
const TX = config.texts.products;
const SZ = config.texts.search;
const K = config.katalog;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const opcje = (lista) => lista.map((x) => ({ label: x.name, value: x.key, emoji: e(x.icon) }));

// ───────────── PANELE ─────────────
// pod ramką „Nasze Produkty”: gdzie szukać, gdy czegoś nie widać, i gdzie lecą nowości
const dopisek = (guildId) =>
  [['lupa', TX.under.search, 'search', '#wyszukaj-produkt'], ['restock', TX.under.restock, 'restock', '#restock']]
    .map(([ikona, tekst, kanal, zapas]) => ui.linia(e(ikona), ui.fill(tekst, { channel: ids.channelMention(guildId, kanal, zapas) })))
    .join('\n');
registry.register('products', async (guild) =>
  ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'koszyk')], rows: [ui.select('np:kat', TX.placeholder, opcje(await katalog.kategorie(guild.id)))], banner: 'products', footer: TX.title, pod: dopisek(guild.id) }),
);
registry.register('search', async () => ui.panel({ title: SZ.title, blocks: [ui.zaczepka(SZ, 'lupa')], rows: [ui.buttons(ui.button('np:szukaj', SZ.button, e('lupa')))], banner: 'search', footer: SZ.title }));

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows, footer = title) => ui.panel({ title, blocks, rows, ephemeral: true, small: true, footer, strip: true });
async function widokKategorii(guildId) {
  const lista = await katalog.kategorie(guildId);
  if (!lista.length) return ODP(TX.none, 'info');
  return karta(TX.title, [ui.zaczepka(TX, 'koszyk')], [ui.select('np:kat', TX.placeholder, opcje(lista))]);
}
async function widokKategoria(guildId, key) {
  const k = await katalog.jeden(guildId, key, 'kategoria');
  if (!k) return ODP(TX.gone, 'err');
  const oferty = await katalog.dzieci(guildId, key);
  const ceny = (await Promise.all(oferty.map((o) => katalog.dzieci(guildId, o.key)))).map((lista) => (lista.length ? Math.min(...lista.map((p) => p.priceGr)) : 0)); // najniższa w ofercie
  const powrot = ui.buttons(ui.button('np:start', TX.back, e('powrot')));
  const tytul = ui.fill(TX.offer, { name: k.name });
  if (!oferty.length) return karta(tytul, [ui.quote(TX.none, e('info'))], [powrot], k.name);
  return karta(tytul, [oferty.map((o, n) => ui.punkt(`**${o.name}**${ceny[n] ? ` - od ${ui.code(ui.zl(ceny[n]))}` : ''}`, e(o.icon))).join('\n')], [ui.select('np:of', TX.placeholderOffer, opcje(oferty)), powrot], k.name);
}
// jeden produkt: nazwa z przyciskiem obok, a pod spodem cena, czas, co zawiera, sztuki i zdjęcia
function wiersz(p, z) {
  const zostalo = katalog.wolne(p, z);
  const { czas, zawiera } = katalog.opis(p.info, p.name);
  const [slowo, ikona] = p.stock === 0 ? [TX.sold, 'nie'] : zostalo === 0 ? [TX.reserved, 'klodka'] : [TX.buy, 'koszyk'];
  return [
    { text: `**[ ${e(p.oferta.icon)} ] × ${ui.doslownie(ui.clean(p.name))}**`, button: ui.button(`np:kup:${p.key}`, slowo, e(ikona), 'gray', !zostalo) },
    [
      ui.row('Cena', ui.code(ui.zl(p.priceGr)), e('pieniadze')),
      czas ? ui.row('Czas Trwania', ui.code(czas), e('kalendarz')) : null,
      zawiera ? ui.row('Zawiera', ui.pigulki(zawiera), e('info')) : null,
      p.stock && zostalo ? ui.row('Zostało', ui.code(ui.odm(zostalo, 'sztuka', 'sztuki', 'sztuk')), e('pudelko')) : null,
    ].filter(Boolean).join('\n'),
    p.photos ? { row: ui.buttons(ui.button(`np:foto:${p.key}`, TX.photos, e('obraz'))) } : null,
  ].filter(Boolean);
}
async function lista(guildId, produkty) {
  const z = await katalog.zajete(guildId);
  return produkty.flatMap((p, n) => (n ? ['sep', ...wiersz(p, z)] : wiersz(p, z)));
}
async function widokOferta(guildId, key, strona = 0) {
  const o = await katalog.jeden(guildId, key, 'oferta');
  if (!o) return ODP(TX.gone, 'err');
  // wyprzedane na końcu
  const wszystkie = (await katalog.dzieci(guildId, key)).sort((a, b) => (a.stock === 0) - (b.stock === 0));
  const stron = Math.max(1, Math.ceil(wszystkie.length / K.naStrone));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const pelne = (await Promise.all(wszystkie.slice(nr * K.naStrone, (nr + 1) * K.naStrone).map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean);
  const bloki = pelne.length ? await lista(guildId, pelne) : [ui.quote(TX.none, e('info'))];
  const strony = stron > 1 ? [ui.button(`np:str:${key}:${nr - 1}`, 'Wstecz', e('zwrot'), 'gray', nr === 0), ui.button(`np:str:${key}:${nr + 1}`, `Dalej (${nr + 1}/${stron})`, e('dalej'), 'gray', nr === stron - 1)] : [];
  return karta(o.name, bloki, [ui.buttons(...strony, ui.button(`np:wroc:${o.parent}`, TX.backOffer, e('powrot')))]);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = await katalog.szukaj(guildId, tekst);
  const jeszcze = ui.button('np:szukaj', 'Szukaj Jeszcze Raz', e('lupa'));
  if (!wyniki.length) {
    const url = ids.channelUrl(guildId, 'tickets');
    return karta('Wyniki Szukania', [ui.quote(ui.fill(SZ.none, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(jeszcze, url ? ui.linkButton(url, config.texts.tickets.title, e('ticket')) : null)]);
  }
  return karta('Wyniki Szukania', await lista(guildId, wyniki.slice(0, K.wyniki)), [ui.buttons(jeszcze)]);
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
// z panelu na kanale: nowa prywatna odpowiedź • w prywatnej wiadomości: podmiana w miejscu (razem z paskiem na górze)
const pokaz = (i, p) => (prywatna(i) ? i.update({ ...ui.forReply(p), attachments: [] }) : i.reply(p));
async function handle(i) {
  const [, akcja, key, nr] = i.customId.split(':');
  const gid = i.guildId;
  if (akcja === 'start') return pokaz(i, await widokKategorii(gid));
  if (akcja === 'kat') {
    await pokaz(i, await widokKategoria(gid, i.values[0]));
    return registry.reset(i, 'products');
  }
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

module.exports = { name: 'nasze produkty', prefix: 'np', handle, widokKategorii, widokZdjec };
