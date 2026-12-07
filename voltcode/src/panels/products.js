// ⚡ VoltCode ▸ PRODUKTY – panel z kategoriami → lista produktów (prywatnie) → karta produktu → „Kup teraz” otwiera ticket zakupu
// z wpisanym produktem. Produkty dodajesz i zmieniasz z Discorda (/produkt), zapis w data/products.json.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.products;
const zapisz = () => db.save('products');
function P() {
  const d = db.load('products');
  if (!Array.isArray(d.items)) {
    d.items = config.products.items.map((p) => ({ sold: 0, ...p }));
    zapisz();
  }
  return d;
}
const kategorie = () => config.products.categories;
const kat = (id) => kategorie().find((k) => k.id === id) || null;
const wszystkie = () => P().items;
const wKategorii = (id) => wszystkie().filter((p) => p.cat === id);
const produkt = (id) => wszystkie().find((p) => p.id === id) || null;
// po ID albo nazwie (wielkość liter bez znaczenia, wystarczy kawałek nazwy)
function znajdz(q) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return null;
  return wszystkie().find((p) => p.id === s || p.name.toLowerCase() === s) || wszystkie().find((p) => p.name.toLowerCase().includes(s) || s.includes(p.name.toLowerCase())) || null;
}
const cenaTxt = (p) => `${p.oldPrice > p.price ? `~~${ui.kwota(p.oldPrice)}~~ ` : ''}${ui.code(ui.kwota(p.price))}`;
const sprzedane = () => wszystkie().reduce((a, p) => a + (p.sold || 0), 0);

// ───────────── panel ─────────────
function buildProductsPanel() {
  const lista = wszystkie();
  const od = lista.length ? Math.min(...lista.map((p) => p.price)) : 0;
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [
      [ui.row(ui.e('box'), 'Produkty', ui.code(lista.length)), ui.row(ui.e('cart'), 'Sprzedane', ui.code(sprzedane())), ui.row(ui.e('money'), 'Ceny od', ui.code(ui.kwota(od)))].join('\n'),
      ui.cta(S.otwarty() ? T().cta : config.texts.tickets.shopClosed),
    ],
    rows: [ui.select('pr:cat', `${ui.raw('search')} ${T().placeholder}`, kategorie().map((k) => ({ label: `${k.name} (${wKategorii(k.id).length})`, value: k.id, emoji: ui.e(k.emoji) })))],
    banner: 'produkty',
    footer: 'Produkty',
  });
}
registry.register('products', () => buildProductsPanel());

function buildKategoria(id) {
  const k = kat(id);
  const lista = wKategorii(id);
  if (!lista.length) return ui.notice(T().empty, 'info');
  return ui.panel({
    title: k.name,
    section: 'Produkty',
    lead: `${ui.odm(lista.length, 'produkt', 'produkty', 'produktów')} – wybierz, co Cię interesuje.`,
    blocks: [lista.slice(0, 25).map((p, i) => ui.item(i + 1, p.name, cenaTxt(p))).join('\n')],
    rows: [ui.select('pr:item', `${ui.raw('box')} ${T().pick}`, lista.map((p) => ({ label: p.name, value: p.id, description: ui.kwota(p.price), emoji: ui.e(k.emoji) })))],
    footer: k.name,
    ephemeral: true,
  });
}

function buildKarta(p) {
  const k = kat(p.cat);
  const promo = p.oldPrice > p.price ? ` ${ui.code(`−${Math.round((1 - p.price / p.oldPrice) * 100)}%`)}` : '';
  const dane = [
    ui.row(ui.e('money'), 'Cena', `${cenaTxt(p)}${promo}`),
    p.tech ? ui.row(ui.e('code'), 'Technologia', ui.code(p.tech)) : null,
    ui.row(ui.e('rocket'), 'Dostawa', ui.code(p.delivery || config.products.delivery)),
    ui.row(ui.e('cart'), 'Sprzedano', ui.code(p.sold || 0)),
  ].filter(Boolean);
  const funkcje = (p.features || []).length ? [ui.sub(ui.e('list'), 'W zestawie'), ...p.features.slice(0, 10).map((f) => `${ui.e('ok')} ${f}`)].join('\n') : null;
  return ui.panel({
    title: p.name,
    section: k?.name || 'Produkt',
    lead: p.desc,
    thumb: p.image || undefined,
    blocks: [dane.join('\n'), funkcje ? 'sep' : null, funkcje],
    rows: [ui.buttons(ui.button(`pr:buy:${p.id}`, 'Kup teraz', ui.e('cart'), 'green', !S.otwarty()), ui.button(`pr:back:${p.cat}`, 'Wróć', ui.e('arrow')))],
    footer: k?.name || 'Produkty',
    ephemeral: true,
  });
}

// ───────────── zarządzanie (/produkt) ─────────────
const pole = (id, label, { styl = TextInputStyle.Short, max = 100, wartosc, placeholder, wymagane = true } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setMaxLength(max).setRequired(wymagane);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc) i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
function modalProduktu(p, catId) {
  return new ModalBuilder()
    .setCustomId(`pr:save:${p?.id || 'new'}:${p?.cat || catId}`)
    .setTitle(p ? `Edytuj: ${ui.tnij(p.name, 30)}` : `Nowy produkt: ${ui.tnij(kat(catId)?.name || '', 26)}`)
    .addLabelComponents(
      pole('nazwa', 'Nazwa', { max: 60, wartosc: p?.name, placeholder: 'np. Sklep Internetowy' }),
      pole('cena', 'Cena (promocja: nowa/stara)', { max: 20, wartosc: p ? (p.oldPrice ? `${p.price}/${p.oldPrice}` : p.price) : '', placeholder: 'np. 149.99 albo 149.99/199.99' }),
      pole('opis', 'Opis (1 zdanie)', { styl: TextInputStyle.Paragraph, max: 200, wartosc: p?.desc }),
      pole('funkcje', 'Co w zestawie? (każde w nowej linii)', { styl: TextInputStyle.Paragraph, max: 500, wartosc: p?.features?.join('\n'), wymagane: false }),
      pole('tech', 'Technologia', { max: 60, wartosc: p?.tech, wymagane: false, placeholder: 'np. Next.js · Tailwind' }),
    );
}
const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'produkt';

async function zapiszProdukt(interaction, id, catId) {
  const f = (k) => (interaction.fields.getTextInputValue(k) || '').trim();
  const [nowa, stara] = f('cena').split('/').map(S.kwotaZ);
  if (!nowa) return interaction.reply(ui.notice('Ups, cena to **liczba**, np. `149.99` albo `149.99/199.99`.', 'err'));
  const d = P();
  let p = id !== 'new' ? produkt(id) : null;
  if (!p) {
    let nid = slug(f('nazwa'));
    while (produkt(nid)) nid = `${nid}-2`;
    p = { id: nid, cat: catId, sold: 0 };
    d.items.push(p);
  }
  Object.assign(p, { name: f('nazwa'), price: nowa, oldPrice: stara && stara > nowa ? stara : undefined, desc: f('opis'), features: f('funkcje').split('\n').map((x) => x.trim()).filter(Boolean), tech: f('tech') || undefined });
  zapisz();
  registry.refreshSoon(interaction.client, 'products', 1000);
  await interaction.reply(buildKarta(p));
  return log(interaction.guild, id === 'new' ? 'Nowy Produkt' : 'Produkt Zmieniony', [ui.row(ui.e('box'), 'Produkt', ui.code(p.name)), ui.row(ui.e('money'), 'Cena', cenaTxt(p)), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
}

function usun(id) {
  const d = P();
  const p = produkt(id);
  if (!p) return null;
  d.items = d.items.filter((x) => x.id !== id);
  zapisz();
  return p;
}
function sprzedano(id) {
  const p = produkt(id);
  if (!p) return;
  p.sold = (p.sold || 0) + 1;
  zapisz();
}

// ───────────── interakcje pr:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
  if (akcja === 'cat') {
    await interaction.reply(buildKategoria(interaction.values[0]));
    return registry.reset(interaction, 'products');
  }
  if (akcja === 'item') {
    const p = produkt(interaction.values[0]);
    return p ? interaction.update(ui.forEdit(buildKarta(p))) : interaction.reply(ui.notice(T().empty, 'info'));
  }
  if (akcja === 'back') return interaction.update(ui.forEdit(buildKategoria(a1)));
  if (akcja === 'buy') {
    const p = produkt(a1);
    if (!p) return interaction.reply(ui.notice('Tego produktu **już nie ma** w sklepie 😕', 'err'));
    return require('./tickets.js').openTicketModal(interaction, 'zakup', { produkt: p.name });
  }
  if (akcja === 'save') {
    if (!require('../ids.js').isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return zapiszProdukt(interaction, a1, a2);
  }
  return null;
}

module.exports = { P, kategorie, kat, wszystkie, wKategorii, produkt, znajdz, cenaTxt, sprzedane, buildProductsPanel, buildKategoria, buildKarta, modalProduktu, usun, sprzedano, handle };
