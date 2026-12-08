// 🎄 ChristasShop ˈ NASZE PRODUKTY – panel z menu kategorii → podkategorie → karty produktów (Czas Trwania / Cena / Ilość)
// z przyciskiem „Kliknij, aby zakupić!” (otwiera ticket zakupu z ceną policzoną przez bota). Magazyn: stan spada sam po realizacji,
// 0 = przycisk wyłączony, powrót na stan = ogłoszenie „Restock” z pingiem roli Restocki. Wszystko zmieniasz w #panel-zarządzania.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.products;
const NA_STRONE = 8; // produktów na jednej stronie (limit 40 elementów w wiadomości Discorda)

// ───────────── dane (data/products.json – startowy asortyment z config.products) ─────────────
function P() {
  const p = db.load('products');
  if (!p.seeded) {
    let n = p.next || 1;
    const id = (lit) => `${lit}${n++}`;
    p.cats = (config.products || []).map((c) => ({
      id: id('c'),
      name: c.name,
      emoji: c.emoji || 'package',
      opis: c.opis || '',
      subs: (c.subs || []).map((s) => ({
        id: id('s'),
        name: s.name,
        emoji: s.emoji || c.emoji || 'package',
        opis: s.opis || '',
        items: (s.items || []).map((x) => ({ id: id('p'), name: x.name, czas: x.czas || '—', cena: Number(x.cena) || 0, stan: x.stan === undefined ? null : x.stan, emoji: x.emoji || null })),
      })),
    }));
    p.next = n;
    p.seeded = true;
    db.save('products');
  }
  return p;
}
const zapisz = () => db.save('products');
const noweId = (lit) => {
  const p = P();
  const id = `${lit}${p.next || 1}`;
  p.next = (p.next || 1) + 1;
  return id;
};
const kat = (id) => P().cats.find((c) => c.id === id) || null;
function podkat(id) {
  for (const c of P().cats) for (const s of c.subs) if (s.id === id) return { cat: c, sub: s };
  return null;
}
function produkt(id) {
  for (const c of P().cats) for (const s of c.subs) for (const x of s.items) if (x.id === id) return { cat: c, sub: s, item: x };
  return null;
}
const wszystkie = () => P().cats.flatMap((c) => c.subs.flatMap((s) => s.items.map((item) => ({ cat: c, sub: s, item }))));
const wszystkiePodkat = () => P().cats.flatMap((c) => c.subs.map((sub) => ({ cat: c, sub })));
// emotka: klucz z config.emojis („rocket”), własna „<:x:id>” – inaczej paczka
const ikona = (v) => (v && config.emojis[v]) || (/^<a?:\w+:\d+>$/.test(v || '') ? v : ui.e('package'));
const stanTxt = (x) => (x.stan === null || x.stan === undefined ? 'bez limitu' : x.stan > 0 ? `${x.stan} szt.` : 'brak');
const dostepny = (x) => x.stan === null || x.stan === undefined || x.stan > 0;

// cena w tickecie: cena × ilość + prowizja metody płatności
function cenaZamowienia(item, ilosc, metodaId) {
  const m = config.shop.methods.find((x) => x.id === metodaId);
  return Math.round(item.cena * ilosc * (1 + (m?.fee || 0) / 100) * 100) / 100;
}

// ───────────── panel główny ─────────────
const opcjeKategorii = () => P().cats.map((c) => ({ label: c.name, value: c.id, emoji: ikona(c.emoji), description: c.opis }));
function buildProducts() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('basket'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('pr:cat', T().placeholder, opcjeKategorii())],
    banner: 'produkty',
  });
}
registry.register('products', () => buildProducts());

// menu kategorii w wiadomości prywatnej (po „Powrót do kategorii”)
function buildMenu() {
  return ui.panel({ title: T().title, blocks: [ui.cta(T().cta)], rows: [ui.select('pr:cat', T().placeholder, opcjeKategorii())], ephemeral: true });
}

// kategoria: lista podkategorii + menu + powrót
function buildKategoria(catId) {
  const c = kat(catId);
  if (!c) return buildMenu();
  const lista = c.subs.length ? c.subs.map((s) => `> - ${ikona(s.emoji)} ${ui.sep()} **${s.name}**`).join('\n') : ui.quote(ui.e('info'), T().empty);
  return ui.panel({
    title: c.name,
    blocks: [`${lista}\n\n${ui.cta(T().catCta)}`],
    rows: [
      ui.select(
        'pr:sub',
        T().catPlaceholder,
        c.subs.map((s) => ({ label: s.name, value: s.id, emoji: ikona(s.emoji), description: s.opis || `${s.items.length} produktów` })),
      ),
      ui.buttons(ui.button('pr:back', T().back, ui.e('arrow'))),
    ],
    ephemeral: true,
  });
}

// podkategoria: karta każdego produktu + przycisk zakupu pod spodem (strony po 8)
function buildPodkategoria(subId, strona = 0) {
  const ps = podkat(subId);
  if (!ps) return buildMenu();
  const { cat, sub } = ps;
  const stron = Math.max(1, Math.ceil(sub.items.length / NA_STRONE));
  const s = Math.max(0, Math.min(stron - 1, strona));
  const bloki = [];
  if (!sub.items.length) bloki.push(ui.quote(ui.e('info'), T().empty));
  for (const x of sub.items.slice(s * NA_STRONE, s * NA_STRONE + NA_STRONE)) {
    bloki.push(
      [
        `**[ ${ikona(x.emoji || sub.emoji)} ] ${ui.sep()} ${x.name}**`,
        ui.row(ui.e('calendar'), 'Czas Trwania', ui.code(x.czas)),
        ui.row(ui.e('wallet'), 'Cena', ui.code(ui.kwota(x.cena))),
        ui.row(ui.e('package'), 'Ilość', ui.code(stanTxt(x))),
      ].join('\n'),
    );
    bloki.push({ row: ui.buttons(ui.button(`pr:buy:${x.id}`, dostepny(x) ? T().buy : T().soldOut, ui.e(dostepny(x) ? 'cart' : 'no'), 'gray', !dostepny(x) || !S.otwarty())) });
  }
  const nawigacja = [ui.button(`pr:cat:${cat.id}`, T().back, ui.e('arrow'))];
  if (stron > 1) {
    nawigacja.push(ui.button(`pr:page:${sub.id}:${s - 1}`, 'Poprzednia', ui.e('arrow'), 'gray', s === 0));
    nawigacja.push(ui.button(`pr:page:${sub.id}:${s + 1}`, `Dalej (${s + 1}/${stron})`, ui.e('arrow'), 'gray', s >= stron - 1));
  }
  return ui.panel({ title: sub.name, blocks: bloki, rows: [ui.buttons(...nawigacja)], ephemeral: true });
}

// ───────────── zarządzanie (panel zarządzania) ─────────────
function dodajKategorie({ name, emoji, opis }) {
  const c = { id: noweId('c'), name, emoji: emoji || 'package', opis: opis || '', subs: [] };
  P().cats.push(c);
  zapisz();
  return c;
}
function dodajPodkategorie(catId, { name, emoji, opis }) {
  const c = kat(catId);
  if (!c) return null;
  const s = { id: noweId('s'), name, emoji: emoji || c.emoji, opis: opis || '', items: [] };
  c.subs.push(s);
  zapisz();
  return s;
}
function dodajProdukt(subId, { name, czas, cena, stan, emoji }) {
  const ps = podkat(subId);
  if (!ps) return null;
  const x = { id: noweId('p'), name, czas: czas || '—', cena, stan, emoji: emoji || null };
  ps.sub.items.push(x);
  zapisz();
  return x;
}
// edycja – zwraca { item, restock } (restock = produkt wrócił na stan z zera)
function edytujProdukt(id, zmiany) {
  const f = produkt(id);
  if (!f) return null;
  const byl = dostepny(f.item);
  Object.assign(f.item, zmiany);
  zapisz();
  return { ...f, restock: !byl && dostepny(f.item) };
}
function usun(typ, id) {
  const p = P();
  if (typ === 'cat') p.cats = p.cats.filter((c) => c.id !== id);
  if (typ === 'sub') for (const c of p.cats) c.subs = c.subs.filter((s) => s.id !== id);
  if (typ === 'item') for (const c of p.cats) for (const s of c.subs) s.items = s.items.filter((x) => x.id !== id);
  zapisz();
}
// po realizacji: stan spada sam (bez limitu = bez zmian)
function zdejmijZeStanu(id, ile) {
  const f = produkt(id);
  if (!f || f.item.stan === null || f.item.stan === undefined) return null;
  f.item.stan = Math.max(0, f.item.stan - (ile || 1));
  zapisz();
  return f.item;
}

// ogłoszenie „Restock” na #ogłoszenia z pingiem roli Restocki
async function ogloszRestock(guild, f) {
  if (!S.notify('restock')) return false;
  const ch = ids.channelId('news') && (await guild.channels.fetch(ids.channelId('news')).catch(() => null));
  if (!ch) return false;
  const rola = ids.roleId('rr_restock');
  const url = ids.channelUrl(guild.id, 'products');
  const p = ui.panel({
    title: 'Restock',
    blocks: [
      ui.quote(ui.e('package'), ui.fill(T().restock, { produkt: `**${f.item.name}**` })),
      [ui.row(ui.e('tag'), 'Kategoria', ui.code(`${f.cat.name} . ${f.sub.name}`)), ui.row(ui.e('wallet'), 'Cena', ui.code(ui.kwota(f.item.cena))), ui.row(ui.e('package'), 'Ilość', ui.code(stanTxt(f.item)))].join('\n'),
      rola ? `-# <@&${rola}>` : null,
    ],
    rows: url ? [ui.buttons(ui.linkButton(url, 'Kliknij, aby przejść do sklepu!', ui.e('cart')))] : [],
    banner: 'produkty',
    mentions: { roles: rola ? [rola] : [] },
  });
  return Boolean(await ch.send(p).catch((e) => console.error('⚠️ Restock:', e.message)));
}

// ───────────── interakcje pr:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
  const prywatna = interaction.message?.flags?.has?.(64); // 64 = Ephemeral
  const pokaz = (p) => (prywatna ? interaction.update(ui.forEdit({ ...p, flags: ui.EPH })) : interaction.reply(p));

  if (akcja === 'cat') {
    const id = a1 || interaction.values?.[0];
    if (a1) return interaction.update(ui.forEdit(buildKategoria(id)));
    await pokaz(buildKategoria(id));
    if (!prywatna) return registry.reset(interaction, 'products');
    return null;
  }
  if (akcja === 'sub') return interaction.update(ui.forEdit(buildPodkategoria(interaction.values[0])));
  if (akcja === 'page') return interaction.update(ui.forEdit(buildPodkategoria(a1, Number(a2) || 0)));
  if (akcja === 'back') return interaction.update(ui.forEdit(buildMenu()));
  if (akcja === 'buy') {
    const tickets = require('./tickets.js');
    return tickets.openProductModal(interaction, a1);
  }
  return null;
}

module.exports = {
  P, kat, podkat, produkt, wszystkie, wszystkiePodkat, ikona, stanTxt, dostepny, cenaZamowienia,
  buildProducts, buildMenu, buildKategoria, buildPodkategoria,
  dodajKategorie, dodajPodkategorie, dodajProdukt, edytujProdukt, usun, zdejmijZeStanu, ogloszRestock, handle,
};
