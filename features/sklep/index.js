// Funkcja: Nasze produkty – kategorie → podkategorie → produkty, „Kup” otwiera ticket zakupu.
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const shop = require('../../database/shop');
const { ensurePanel } = require('../../utils/panels');
const { replies, resetMessage, page } = require('../../utils/feature');

const TITLE = 'Nasze produkty';
const { err } = replies(TITLE);
const cfg = () => config.shop;
const category = (id) => cfg().categories.find((c) => c.id === id) ?? null;
const subcategory = (id) => cfg().categories.flatMap((c) => c.subcategories.map((s) => ({ ...s, categoryId: c.id }))).find((s) => s.id === id) ?? null;
const productsOf = (subId) => shop.allProducts().filter((p) => p.subcategoryId === subId);
const plural = (n) => f.plural(n, 'produkt', 'produkty', 'produktów');

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':koszyk:', 'Szukasz **prezentu** na święta? A może czegoś **dla siebie**?'),
      f.line(':strzalka_prawo:', '__Wybierz__ kategorię z listy poniżej.'),
    ].join('\n')],
    image: cfg().banner,
    rows: [ui.selectRow({ id: 'sklep:cat', options: cfg().categories.map((c) => ({ value: c.id, text: c.label, description: c.description, icon: c.icon })) })],
  });
}

function categoryView(guild, cat, ephemeral = true) {
  const lines = [f.title(`:${cat.icon}:`, cat.label)];
  for (const s of cat.subcategories) {
    const n = productsOf(s.id).length;
    lines.push(f.line(`:${s.icon}:`, `**${s.label}** · __${n} ${plural(n)}__`));
  }
  lines.push(f.hint(':strzalka_prawo:', 'Wybierz podkategorię z listy poniżej.'));
  return builder.build({
    guild, title: TITLE, ephemeral,
    blocks: [lines.join('\n')],
    rows: [ui.selectRow({ id: `sklep:sub:${cat.id}`, options: cat.subcategories.map((s) => ({ value: s.id, text: s.label, description: s.description, icon: s.icon })) })],
  });
}

function productBlock(p) {
  const inStock = typeof p.stock !== 'number' || p.stock > 0;
  const text = [
    f.title(`:${p.icon}:`, f.esc(p.name)),
    f.field(':kalendarz:', 'Czas trwania', p.duration),
    f.field(':cena:', 'Cena', f.money(p.price)),
    f.field(':paczka:', 'Dostępność', typeof p.stock === 'number' ? (p.stock > 0 ? `${p.stock} szt.` : 'brak na stanie') : 'dostępny'),
  ].join('\n');
  const button = inStock
    ? ui.button({ id: `sklep:buy:${p.id}`, text: 'Kup teraz', icon: 'koszyk' })
    : ui.button({ id: `sklep:buy:${p.id}`, text: 'Brak na stanie', icon: 'zakaz', disabled: true });
  return { text, rows: ui.buttonRows(button) };
}

function productsView(guild, sub, pageIndex = 0, ephemeral = false) {
  const { items, page: p, pages } = page(productsOf(sub.id), pageIndex, cfg().productsPerPage);
  const nav = [ui.button({ id: `sklep:back:${sub.categoryId}`, text: 'Wróć', icon: 'strzalka_lewo' })];
  if (pages > 1) {
    nav.push(
      ui.button({ id: `sklep:page:${sub.id}:${p - 1}`, text: 'Poprzednia', icon: 'strzalka_lewo', disabled: p === 0 }),
      ui.button({ id: `sklep:page:${sub.id}:${p + 1}`, text: 'Następna', icon: 'strzalka_prawo', disabled: p >= pages - 1 }),
    );
  }
  const head = [f.line(`:${sub.icon}:`, `**${sub.label}** · __strona ${p + 1} z ${pages}__`), f.hint(':info:', 'Po kliknięciu „Kup teraz” otworzy się ticket z gotowym formularzem.')].join('\n');
  return builder.build({
    guild, title: TITLE, ephemeral,
    blocks: [head, ...(items.length ? items.map(productBlock) : [f.line(':info:', 'W tej podkategorii nie ma jeszcze produktów.')])],
    rows: ui.buttonRows(nav),
  });
}

async function onCategory(interaction) {
  const cat = category(interaction.values[0]);
  if (!cat) await err(interaction, 'Ta kategoria już nie istnieje. Wybierz inną.');
  else await interaction.reply(categoryView(interaction.guild, cat));
  return resetMessage(interaction, panel(interaction.guild));
}

async function onSubcategory(interaction) {
  const sub = subcategory(interaction.values[0]);
  if (!sub) return err(interaction, 'Ta podkategoria już nie istnieje.');
  return interaction.update(productsView(interaction.guild, sub, 0));
}

async function onPage(interaction, [subId, p]) {
  const sub = subcategory(subId);
  if (!sub) return err(interaction, 'Ta podkategoria już nie istnieje.');
  return interaction.update(productsView(interaction.guild, sub, Number(p) || 0));
}

async function onBack(interaction, [catId]) {
  const cat = category(catId);
  if (!cat) return err(interaction, 'Ta kategoria już nie istnieje.');
  return interaction.update(categoryView(interaction.guild, cat, false));
}

async function onBuy(interaction, [productId]) {
  const p = shop.product(productId);
  if (!p) return err(interaction, 'Ten produkt nie jest już dostępny.');
  if (typeof p.stock === 'number' && p.stock <= 0) return err(interaction, `**${f.esc(p.name)}** jest chwilowo niedostępny. Zaznacz rolę **Dostawy**, a damy znać, gdy wróci.`);
  return require('../tickety').startTicket(interaction, 'zakup', { produkt: p.name, ilosc: '1' });
}

module.exports = {
  name: 'sklep',
  title: TITLE,
  views: { panel, categoryView, productsView },
  commands: [],
  interactions: {
    cat: onCategory,
    sub: onSubcategory,
    page: onPage,
    back: onBack,
    buy: onBuy,
  },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'sklep', channelId: cfg().panelChannelId, payload: panel }),
  },
};
