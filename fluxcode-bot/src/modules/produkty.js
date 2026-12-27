// 🤖 FluxCode︲CENNIK i WYSZUKIWARKA: kategoria → oferta → produkty z przyciskiem „Zamów” przy każdym i zdjęciami (np. podgląd bota).
// Wszystko po kliknięciu jest prywatne i podmienia się w jednej wiadomości. Wolne miejsca liczą się na żywo:
// „Miejsca Zajęte” = wszystkie są teraz na ticketach, „Brak Miejsc” = na razie tego nie robimy. Klucze siedzą w przyciskach, więc działa też po restarcie bota.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');

const { e } = ui;
const TX = config.texts.products;
const K = config.katalog;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const opcje = (lista) => lista.map((x) => ({ label: x.name, value: x.key, emoji: e(x.icon) }));
// „od 20.00 PLN”, a gdy wszystko jest wyceniane – „Do Ustalenia”
const od = (lista, format = String) => {
  const gr = katalog.najtaniej(lista);
  return gr ? ui.fill(TX.from, { price: format(ui.zl(gr)) }) : format(TX.quote);
};

// ───────────── PANEL ─────────────
// w menu przy każdej kategorii widać, od ilu się zaczyna
async function menuKategorii(guildId) {
  const lista = await katalog.kategorie(guildId);
  const produkty = await katalog.produkty(guildId);
  return ui.select('np:kat', TX.placeholder, lista.map((k) => {
    const jej = produkty.filter((p) => p.kategoria.key === k.key && p.stock !== 0);
    return { label: k.name, description: jej.length ? od(jej) : TX.soon, value: k.key, emoji: e(k.icon) };
  }));
}
registry.register('products', async (guild) =>
  ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'koszyk')], rows: [await menuKategorii(guild.id), ui.buttons(ui.button('np:szukaj', TX.search, e('lupa')))], banner: 'products', footer: TX.title }),
);

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows, footer = TX.title) => ui.panel({ title, blocks, rows, ephemeral: true, footer });
async function widokKategorii(guildId) {
  if (!(await katalog.kategorie(guildId)).length) return ODP(TX.none, 'info');
  return karta(TX.title, [ui.zaczepka(TX, 'koszyk')], [await menuKategorii(guildId)]);
}
async function widokKategoria(guildId, key) {
  const k = await katalog.jeden(guildId, key, 'kategoria');
  if (!k) return ODP(TX.gone, 'err');
  const oferty = await katalog.dzieci(guildId, key);
  const powrot = ui.buttons(ui.button('np:start', TX.back, e('powrot')));
  if (!oferty.length) return karta(k.name, [ui.quote(TX.none, e('info'))], [powrot]);
  const linie = await Promise.all(oferty.map(async (o) => {
    const lista = (await katalog.dzieci(guildId, o.key)).filter((p) => p.stock !== 0);
    return ui.li(`**${o.name}**${lista.length ? ` - ${od(lista, ui.code)}` : ''}`, e(o.icon));
  }));
  return karta(k.name, [linie.join('\n')], [ui.select('np:of', TX.offersPlaceholder, opcje(oferty)), powrot]);
}
// jeden produkt: nazwa z przyciskiem obok, a pod spodem co zawiera, cena, wolne miejsca i zdjęcia
function wiersz(p, z) {
  const zostalo = katalog.wolne(p, z);
  const stan = p.stock === 0 ? ['sold', 'nie'] : zostalo === 0 ? ['reserved', 'klodka'] : ['buy', 'koszyk'];
  return [
    { text: `**[ ${e(p.oferta.icon)} ] × ${p.name}**`, button: ui.button(`np:kup:${p.key}`, TX[stan[0]], e(stan[1]), 'gray', stan[0] !== 'buy') },
    [
      p.info ? ui.row('Zawiera', ui.pigulki(p.info), e('info')) : null,
      ui.row('Cena', ui.code(katalog.cena(p.priceGr)), e('pieniadze')),
      p.stock && zostalo ? ui.row('Wolne Miejsca', ui.code(zostalo), e('ticket')) : null,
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
  // to, czego teraz nie robimy, na końcu
  const wszystkie = (await katalog.dzieci(guildId, key)).sort((a, b) => (a.stock === 0) - (b.stock === 0));
  const stron = Math.max(1, Math.ceil(wszystkie.length / K.naStrone));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const pelne = (await Promise.all(wszystkie.slice(nr * K.naStrone, (nr + 1) * K.naStrone).map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean);
  const bloki = pelne.length ? await lista(guildId, pelne) : [ui.quote(TX.none, e('info'))];
  const strony = stron > 1 ? [ui.button(`np:str:${key}:${nr - 1}`, 'Wstecz', e('zwrot'), 'gray', nr === 0), ui.button(`np:str:${key}:${nr + 1}`, `Dalej (${nr + 1}/${stron})`, e('dalej'), 'gray', nr === stron - 1)] : [];
  return karta(o.name, bloki, [ui.buttons(...strony, ui.button(`np:wroc:${o.parent}`, TX.back, e('powrot')))]);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = await katalog.szukaj(guildId, tekst);
  const jeszcze = ui.button('np:szukaj', 'Szukaj Jeszcze Raz', e('lupa'));
  if (!wyniki.length) {
    const url = ids.channelUrl(guildId, 'tickets');
    return karta('Wyniki Szukania', [ui.quote(ui.fill(TX.notFound, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(jeszcze, url ? ui.linkButton(url, config.texts.tickets.title, e('ticket')) : null)]);
  }
  return karta('Wyniki Szukania', await lista(guildId, wyniki.slice(0, K.wyniki)), [ui.buttons(jeszcze)]);
}
const okienkoSzukania = () => ui.modal('np:szukajM', TX.search, [{ id: 'q', label: 'Czego Szukasz?', placeholder: 'np. bot pod exchange', min: 2, max: 60 }]);
// zdjęcia produktu z bazy (jako świeże pliki)
async function widokZdjec(guildId, key) {
  const p = await katalog.produkt(guildId, key);
  const zdjecia = p ? await katalog.zdjecia(guildId, key) : [];
  if (!zdjecia.length) return ODP(TX.gone, 'err');
  const pliki = zdjecia.map((x) => ({ attachment: x.data.buffer ? Buffer.from(x.data.buffer) : x.data, name: x.name }));
  const w = karta(p.name, [p.info ? ui.row('Zawiera', ui.pigulki(p.info), e('info')) : null, { gallery: pliki.map((x) => `attachment://${x.name}`) }], []);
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

module.exports = { name: 'cennik', prefix: 'np', handle, widokKategorii, widokZdjec };
