// 🔮 WizardShop︲NASZE PRODUKTY i WYSZUKAJ PRODUKT: kategoria → oferta → produkty z przyciskiem „zakupić” przy każdym.
// Wszystko po kliknięciu jest prywatne i podmienia się w jednej wiadomości. Ceny liczą się na żywo (z promocją, gdy trwa),
// a klucze siedzą w przyciskach, więc działa też po restarcie bota.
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
registry.register('products', async (guild) =>
  ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'koszyk')], rows: [ui.select('np:kat', TX.placeholder, opcje(await katalog.kategorie(guild.id)))], banner: 'products', footer: TX.title }),
);
registry.register('search', async () => ui.panel({ title: SZ.title, blocks: [ui.zaczepka(SZ, 'pinezka')], rows: [ui.buttons(ui.button('np:szukaj', SZ.button, e('lupa')))], banner: 'search', footer: SZ.title }));

// ───────────── WIDOKI ─────────────
const karta = (title, blocks, rows, footer = title) => ui.panel({ title, blocks, rows, ephemeral: true, footer, strip: true });
// zTicketu: „Zamówienie” wybrane na #stwórz-ticketa → zdanie o tym, co dalej
async function widokKategorii(guildId, zTicketu = false) {
  const lista = await katalog.kategorie(guildId);
  if (!lista.length) return ODP(TX.none, 'info');
  return karta(TX.title, [ui.zaczepka(zTicketu ? { body: TX.order, cta: TX.orderCta } : TX, 'koszyk')], [ui.select('np:kat', TX.placeholder, opcje(lista))]);
}
async function widokKategoria(guildId, key) {
  const k = await katalog.jeden(guildId, key, 'kategoria');
  if (!k) return ODP(TX.gone, 'err');
  const oferty = await katalog.dzieci(guildId, key);
  const powrot = ui.buttons(ui.button('np:start', TX.back, e('powrot')));
  if (!oferty.length) return karta(`Oferta ${k.name}`, [ui.quote(TX.none, e('info'))], [powrot], k.name);
  return karta(
    `Oferta ${k.name}`,
    [[...oferty.map((o) => ui.li(`**${o.name}**`, e(o.icon))), '', ui.cta(TX.offersCta)].join('\n')],
    [ui.select('np:of', TX.offersPlaceholder, opcje(oferty)), powrot],
    k.name,
  );
}
// jeden produkt: nazwa z przyciskiem obok, a pod spodem czas trwania, cena i ilość
async function wiersz(guildId, p) {
  const { gr, staraGr, promo } = await katalog.cena(guildId, p);
  return [
    { text: `**[ ${e(p.oferta.icon)} ] × ${p.name}**`, button: ui.button(`np:kup:${p.key}`, p.soldOut ? TX.soldOut : TX.buy, e(p.soldOut ? 'nie' : 'koszyk'), 'gray', p.soldOut) },
    [
      p.period ? ui.row('Czas Trwania', ui.code(p.period), e('kalendarz')) : null,
      ui.row('Cena', promo ? `${ui.code(ui.zl(gr))} ~~${ui.zl(staraGr)}~~` : ui.code(ui.zl(gr)), e('pieniadze')),
      p.amount ? ui.row('Ilość', ui.code(p.amount), e('pudelko')) : null,
    ].filter(Boolean).join('\n'),
  ];
}
const lista = async (guildId, produkty) => (await Promise.all(produkty.map((p) => wiersz(guildId, p)))).flatMap((w, n) => (n ? [{ odstep: true }, ...w] : w));
async function widokOferta(guildId, key, strona = 0) {
  const o = await katalog.jeden(guildId, key, 'oferta');
  if (!o) return ODP(TX.gone, 'err');
  const wszystkie = await katalog.dzieci(guildId, key);
  const stron = Math.max(1, Math.ceil(wszystkie.length / K.naStrone));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const pelne = (await Promise.all(wszystkie.slice(nr * K.naStrone, (nr + 1) * K.naStrone).map((p) => katalog.produkt(guildId, p.key)))).filter(Boolean);
  const promo = pelne.length && (await katalog.cena(guildId, pelne[0])).promo;
  const bloki = pelne.length ? [...(await lista(guildId, pelne)), 'sep', ui.cta(TX.buyCta)] : [ui.quote(TX.none, e('info'))];
  const strony = stron > 1 ? [ui.button(`np:str:${key}:${nr - 1}`, 'Wstecz', e('zwrot'), 'gray', nr === 0), ui.button(`np:str:${key}:${nr + 1}`, `Dalej (${nr + 1}/${stron})`, e('strzalka'), 'gray', nr === stron - 1)] : [];
  return karta(o.name, [...(promo ? [ui.quote(ui.fill(TX.promo, { pct: promo.pct, when: ui.ts(promo.endAt) }), e('ogien')), 'sep'] : []), ...bloki], [ui.buttons(...strony, ui.button(`np:wroc:${o.parent}`, TX.backOffer, e('powrot')))]);
}
async function widokWynikow(guildId, tekst) {
  const wyniki = await katalog.szukaj(guildId, tekst);
  const jeszcze = ui.button('np:szukaj', 'Szukaj Jeszcze Raz', e('lupa'));
  if (!wyniki.length) {
    const url = ids.channelUrl(guildId, 'tickets');
    return karta('Wyniki Wyszukiwania', [ui.quote(ui.fill(SZ.none, { q: ui.code(ui.tnij(ui.clean(tekst), 60)) }), e('info'))], [ui.buttons(jeszcze, url ? ui.linkButton(url, config.texts.tickets.title, e('ticket')) : null)]);
  }
  return karta('Wyniki Wyszukiwania', await lista(guildId, wyniki.slice(0, K.wyniki)), [ui.buttons(jeszcze)]);
}
const okienkoSzukania = () => ui.modal('np:szukajM', SZ.title, [{ id: 'q', label: 'Czego Szukasz?', placeholder: 'np. nitro 1 miesiąc', min: 2, max: 60 }]);

// ───────────── KLIKNIĘCIA ─────────────
const prywatna = (i) => Boolean(i.message?.flags?.has?.(64));
// z panelu na kanale: nowa prywatna odpowiedź • w prywatnej wiadomości: podmiana w miejscu (razem z paskiem „WIZARD”)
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
  if (akcja === 'szukaj') return i.showModal(okienkoSzukania());
  if (akcja === 'szukajM') return pokaz(i, await widokWynikow(gid, ui.wartosc(i, 'q')));
  return null;
}

module.exports = { name: 'nasze produkty', prefix: 'np', handle, widokKategorii, wiersz };
