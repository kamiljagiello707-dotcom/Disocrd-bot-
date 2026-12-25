// 🔮 WizardShop︲CENY I PRODUKTY (Panel Ownera → „Zmień ceny i produkty”): kategoria → oferta → produkt, wszystko w jednej prywatnej wiadomości.
// Dodawanie, zmiana i usuwanie na każdym poziomie, a „Zmień Ceny” poprawia wszystkie ceny z oferty naraz.
// Panel #nasze-produkty odświeża się sam, nowe tickety liczą już po nowej cenie, a „Brak” → „Dostępny” wrzuca ogłoszenie na #restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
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
const BRAK = () => ODP('Tego **już nie ma** w __ofercie__.', 'err');
const cenaTxt = (gr) => (gr / 100).toFixed(2);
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
    [lista.length ? lista.map((p) => ui.li(`**${p.name}** - ${ui.code(ui.zl(p.priceGr))}${p.soldOut ? ` ${ui.code('Brak')}` : ''}`, e(p.soldOut ? 'nie' : 'tak'))).join('\n') : pusto('produkt')],
    [
      lista.length ? ui.select('kt:pr', 'Wybierz produkt z menu!', lista.map((p) => ({ label: p.name, value: p.key, emoji: e(o.icon) }))) : null,
      ui.buttons(ui.button(`kt:nowa:produkt:${o.key}`, 'Dodaj Produkt', e('plus')), lista.length ? ui.button(`kt:ceny:${o.key}`, 'Zmień Ceny', e('metka')) : null),
      zarzadzaj(o, `kt:wroc:${o.parent}`),
    ],
  );
}
// widok miejsca o tym kluczu ('' = lista kategorii); już go nie ma → lista kategorii
async function widok(guildId, key) {
  const x = key && (await katalog.jeden(guildId, key));
  if (!x) return start(guildId);
  return x.kind === 'kategoria' ? widokKategorii(guildId, x) : widokOferty(guildId, x);
}

// ───────────── OKIENKA ─────────────
// aktualna ikonka zawsze jest na liście (także spoza config.katalog.icons)
const ikonki = (teraz) => {
  const lista = K.icons.some(([k]) => k === teraz) || !teraz ? K.icons : [[teraz, 'Obecna'], ...K.icons];
  return lista.slice(0, 25).map(([value, label], n) => ({ label, value, emoji: e(value), default: teraz ? value === teraz : !n }));
};
const okienkoMiejsca = (id, tytul, x = {}) =>
  ui.modal(id, tytul, [
    { id: 'name', label: 'Nazwa', placeholder: 'np. Nitro Gift', value: x.name, min: 2, max: 60 },
    { id: 'icon', label: 'Ikonka', type: 'select', options: ikonki(x.icon) },
  ]);
const STATUS = [['jest', 'Dostępny', 'tak'], ['brak', 'Chwilowo Brak', 'nie'], ['usun', 'Usuń Ten Produkt', 'kosz']];
const okienkoProduktu = (id, tytul, p) =>
  ui.modal(id, tytul, [
    { id: 'name', label: 'Nazwa', placeholder: 'np. Nitro Boost 1M', value: p?.name, min: 2, max: 80 },
    { id: 'price', label: `Cena (${config.currency})`, placeholder: 'np. 18.00', value: p ? cenaTxt(p.priceGr) : '', max: 12 },
    { id: 'period', label: 'Czas Trwania (Opcjonalnie)', placeholder: 'np. 1 Miesiąc', value: p?.period, required: false, max: 40 },
    { id: 'amount', label: 'Ilość (Opcjonalnie)', placeholder: 'np. 1 albo 1000', value: p ? p.amount : '1', required: false, max: 20 },
    p ? { id: 'status', label: 'Status', type: 'select', options: STATUS.map(([value, label, ikona]) => ({ value, label, emoji: e(ikona), default: value === (p.soldOut ? 'brak' : 'jest') })) } : null,
  ]);
const linieCen = (lista) => lista.map((p, n) => `${n + 1}. ${p.name.replace(/=/g, '-')} = ${cenaTxt(p.priceGr)}`).join('\n');

// nazwa bez znaków formatowania
const nazwaZ = (s) => ui.clean(s).replace(/[*~|]/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const zlaCena = (gr) => (!gr ? '**Cenę** wpisz jako liczbę, np. __18.00__.' : gr > K.maxOrder * 100 ? `**Cena** może mieć najwyżej ${ui.code(ui.kwota(K.maxOrder))}.` : null);
// to, co wpisał właściciel → { dane } albo { blad }
function czytaj(i, kind) {
  const name = nazwaZ(ui.wartosc(i, 'name'));
  if (name.length < 2) return { blad: '**Nazwa** jest za __krótka__.' };
  if (kind !== 'produkt') return { dane: { name, icon: config.emojis[ui.wartosc(i, 'icon')] ? ui.wartosc(i, 'icon') : K.icons[0][0] } };
  const priceGr = ui.grosze(ui.wartosc(i, 'price'));
  return zlaCena(priceGr) ? { blad: zlaCena(priceGr) } : { dane: { name, priceGr, period: nazwaZ(ui.wartosc(i, 'period')), amount: nazwaZ(ui.wartosc(i, 'amount')) } };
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
  await i.editReply(ui.forEdit(await widok(i.guildId, kind === 'produkt' ? parent : x.key))); // od razu widać, gdzie dodać następne
  return ogloszenie(i, `${kind === 'produkt' ? 'Nowy' : 'Nowa'} ${NAZWY[kind]}`, [ui.row(NAZWY[kind], ui.code(x.name), e(x.icon || 'pudelko')), await gdzie(i.guildId, x), kind === 'produkt' ? ui.row('Cena', ui.code(ui.zl(x.priceGr)), e('pieniadze')) : null, kto(i, 'Dodaje')].filter(Boolean));
}
const strzalka = (a, b) => `${ui.code(a || 'Brak')} ➜ ${ui.code(b || 'Brak')}`;
async function zapiszZmiane(i, key) {
  const x = await katalog.jeden(i.guildId, key);
  if (!x) return i.update(ui.forEdit(BRAK()));
  if (x.kind === 'produkt' && ui.wartosc(i, 'status') === 'usun') {
    await i.deferUpdate();
    return usun(i, x);
  }
  const { dane, blad } = czytaj(i, x.kind);
  if (blad) return i.reply(ODP(blad, 'err'));
  if (x.kind === 'produkt') dane.soldOut = ui.wartosc(i, 'status') === 'brak';
  await i.deferUpdate();
  const r = await katalog.zmien(i.guildId, key, dane);
  await i.editReply(ui.forEdit(await widok(i.guildId, x.kind === 'produkt' ? x.parent : key)));
  if (!r) return null;
  const { stary, nowy } = r;
  const wiersze = [
    stary.name === nowy.name ? null : ui.row('Nazwa', strzalka(stary.name, nowy.name), e('olowek')),
    stary.priceGr === nowy.priceGr ? null : ui.row('Cena', strzalka(ui.zl(stary.priceGr), ui.zl(nowy.priceGr)), e('pieniadze')),
    stary.period === nowy.period ? null : ui.row('Czas Trwania', strzalka(stary.period, nowy.period), e('kalendarz')),
    stary.amount === nowy.amount ? null : ui.row('Ilość', strzalka(stary.amount, nowy.amount), e('pudelko')),
    stary.soldOut === nowy.soldOut ? null : ui.row('Status', ui.code(nowy.soldOut ? 'Chwilowo Brak' : 'Dostępny'), e(nowy.soldOut ? 'nie' : 'tak')),
  ].filter(Boolean);
  if (!wiersze.length && stary.icon === nowy.icon) return null; // nic się nie zmieniło
  if (!wiersze.length) return registry.refreshSoon(i.guild, 'products', 1000); // sama ikonka
  await ogloszenie(i, stary.priceGr === nowy.priceGr ? 'Zmiana' : 'Zmiana Ceny', [ui.row(NAZWY[x.kind], ui.code(nowy.name), e(x.icon || 'metka')), ...wiersze, kto(i, 'Zmienia')]);
  return stary.soldOut && !nowy.soldOut ? restock.ogloszenie(i.guild, { key, byId: i.user.id }) : null;
}
// „1. Nitro Boost 1M = 18.00” – liczy się numer linii i kwota po „=”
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
  return ogloszenie(i, 'Zmiana Ceny', [ui.row('Oferta', ui.code(o.name), e(o.icon)), ...zmiany.map(({ p, gr }) => ui.li(`**${p.name}** - ${strzalka(ui.zl(p.priceGr), ui.zl(gr))}`, e('metka'))), kto(i, 'Zmienia')]);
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
  if (akcja === 'kat' || akcja === 'of') return pokaz(i.values[0]);
  if (akcja === 'nowa') return i.showModal(a1 === 'produkt' ? okienkoProduktu(`kt:nowaM:produkt:${a2}`, 'Dodaj Produkt') : okienkoMiejsca(`kt:nowaM:${a1}${a2 ? `:${a2}` : ''}`, `Dodaj ${KOGO[a1]}`));
  if (akcja === 'nowaM') return zapiszNowy(i, a1, a2);
  if (akcja === 'zmM') return zapiszZmiane(i, a1);
  if (akcja === 'cenyM') return zapiszCeny(i, a1);
  const x = await katalog.jeden(gid, akcja === 'pr' ? i.values[0] : a1);
  if (!x) return i.update(ui.forEdit(BRAK()));
  if (akcja === 'pr') return i.showModal(okienkoProduktu(`kt:zmM:${x.key}`, 'Zmień Produkt', x));
  if (akcja === 'zm') return i.showModal(okienkoMiejsca(`kt:zmM:${x.key}`, `Zmień ${KOGO[x.kind]}`, x));
  if (akcja === 'ceny') {
    const lista = await katalog.dzieci(gid, x.key);
    if (!lista.length) return pokaz(x.key);
    return i.showModal(ui.modal(`kt:cenyM:${x.key}`, 'Zmień Ceny', [{ id: 'ceny', label: 'Zmień Kwoty Po Znaku „=”', style: 'paragraph', value: linieCen(lista), max: 4000 }]));
  }
  // usuwanie kategorii i oferty kasuje też to, co w środku, więc bot pyta drugi raz
  if (akcja === 'us') {
    return i.update(ui.forEdit(ui.panel({
      title: 'Usuwanie',
      blocks: [ui.quote(`${ui.code(x.name)} zniknie **razem** z tym, co jest __w środku__. Na pewno?`, e('uwaga'))],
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
