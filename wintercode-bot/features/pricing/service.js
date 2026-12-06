// Dane i widoki cennika – używane przez funkcję pricing i przez tickety (zamówienia z cennika).

const crypto = require('node:crypto');
const { StringSelectMenuBuilder } = require('discord.js');
const config = require('../../config');
const database = require('../../database');
const { createUI } = require('../../utils/ui');
const { icon, has, fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');

const META = { name: 'pricing', displayName: 'Cennik' };
const db = database.collection(META.name);
const ui = createUI({ title: META.displayName });
const settings = () => config.features?.pricing ?? {};

const newId = () => crypto.randomBytes(3).toString('hex');

// ── Dane ─────────────────────────────────────────────────────
// categories: [{ id, name, icon, description, items: [{ id, name, price, description }] }]
const getCategories = () => db.get('categories', []);
const saveCategories = (list) => db.set('categories', list);
const getCategory = (id) => getCategories().find((c) => c.id === id) ?? null;

function findCategory(query) {
  const q = String(query ?? '').toLowerCase();
  return getCategories().find((c) => c.id === query || c.name.toLowerCase() === q) ?? null;
}

function findItem(category, query) {
  const q = String(query ?? '').toLowerCase();
  return category?.items.find((i) => i.id === query || i.name.toLowerCase() === q) ?? null;
}

// ref pozycji = "<idKategorii>.<idPozycji>"
function getItemByRef(ref) {
  const [categoryId, itemId] = String(ref ?? '').split('.');
  const category = getCategory(categoryId);
  const item = category?.items.find((i) => i.id === itemId) ?? null;
  return item ? { category, item } : null;
}

const iconOf = (value, fallback = 'cena') => {
  if (!value) return icon(fallback);
  return has(value) ? icon(value) : value; // nazwa ikonki albo własna emotka
};

// Odpowiedź do formularza ticketu dla usługi wybranej z cennika.
function orderPreset(ref) {
  const found = getItemByRef(ref);
  const field = settings().orderField || 'usluga';
  if (!found) return {};
  return { [field]: `${found.item.name} (${found.category.name}) – ${found.item.price}` };
}

// ── Widoki ───────────────────────────────────────────────────
function renderPanel() {
  const categories = getCategories().slice(0, 25);
  const view = {
    banner: settings().banner || undefined,
    content: fillIcons(settings().panelText ?? ''),
  };
  if (!categories.length) {
    view.blocks = [f.line('info', 'Cennik jest jeszcze **pusty** – wkrótce pojawią się tu nasze usługi!')];
    return view;
  }
  view.select = new StringSelectMenuBuilder()
    .setCustomId('pricing:category')
    .setPlaceholder(f.placeholder('💡', 'Wybierz interesującą Cię kategorię cennika...'))
    .addOptions(
      categories.map((c) => ({
        value: c.id,
        label: f.label(c.name),
        emoji: iconOf(c.icon),
        description: (c.description || `${c.items.length} pozycji w cenniku`).slice(0, 100),
      })),
    );
  return view;
}

function renderCategory(categoryId) {
  const category = getCategory(categoryId);
  if (!category) return null;

  const items = category.items.map((item) =>
    [f.field('strzalka', item.name, item.price), item.description ? `> -# ${item.description}` : null]
      .filter(Boolean)
      .join('\n'),
  );

  const view = {
    title: category.name,
    banner: settings().banner || undefined,
    blocks: [
      [
        `### ${iconOf(category.icon)} ${f.DIVIDER} ${category.name}`,
        category.description ? f.line('info', category.description) : null,
      ],
      items.length ? items : f.line('info', 'W tej kategorii nie ma jeszcze pozycji.'),
    ],
  };

  const orderCategory = settings().orderCategory;
  const ticketsOn = config.features?.tickets?.enabled !== false;
  if (orderCategory && ticketsOn && category.items.length) {
    view.select = new StringSelectMenuBuilder()
      .setCustomId(`pricing:order:${category.id}`)
      .setPlaceholder(f.placeholder('🛒', 'Wybierz usługę, aby ją zamówić...'))
      .addOptions(
        category.items.slice(0, 25).map((item) => ({
          value: item.id,
          label: f.label(item.name),
          emoji: icon('koszyk'),
          description: `Cena: ${item.price}`.slice(0, 100),
        })),
      );
  }
  return view;
}

// ── Panele na kanałach (odświeżane po każdej zmianie cennika) ─
const getPanels = () => db.get('panels', []);

function addPanel(message) {
  const panels = getPanels().filter((p) => p.messageId !== message.id);
  panels.push({ channelId: message.channelId, messageId: message.id });
  db.set('panels', panels.slice(-10));
}

async function refreshPanels(client) {
  const kept = [];
  for (const panel of getPanels()) {
    const channel = await client.channels.fetch(panel.channelId).catch(() => null);
    const message = await channel?.messages?.fetch(panel.messageId).catch(() => null);
    if (!message) continue;
    await ui.edit(message, renderPanel()).catch(() => {});
    kept.push(panel);
  }
  db.set('panels', kept);
}

module.exports = {
  META,
  db,
  ui,
  settings,
  newId,
  getCategories,
  saveCategories,
  getCategory,
  findCategory,
  findItem,
  getItemByRef,
  orderPreset,
  renderPanel,
  renderCategory,
  addPanel,
  refreshPanels,
};
