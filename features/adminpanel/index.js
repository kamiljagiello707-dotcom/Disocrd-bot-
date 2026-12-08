// Funkcja: Panel zarządzania – zamówienia ręczne, blacklista, ceny i stany, rozliczenia, dzienne statystyki.
const { LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../../config');
const shop = require('../../database/shop');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { parseAmount } = require('../tickety/service');
const { paymentOptions } = require('../tickety/views');
const { replies, staff, admin, sendTo, resetMessage, page } = require('../../utils/feature');

const TITLE = 'Panel zarządzania';
const { err, ok } = replies(TITLE);
const cfg = () => config.adminPanel;

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':ustawienia:', 'Panel **zarządzania** sklepem.'),
      f.line(':strzalka_prawo:', '__Wybierz__ akcję z listy poniżej.'),
      f.hint(':klodka_zamknieta:', 'Akcje działają tylko dla obsługi i administracji.'),
    ].join('\n')],
    rows: [ui.selectRow({
      id: 'adminpanel:menu',
      options: [
        { value: 'order', text: 'Dodaj zamówienie', description: 'Obsługa: zapisz zakup bez ticketu.', icon: 'paragon' },
        { value: 'product', text: 'Zmień cenę lub stan', description: 'Obsługa: edytuj produkt z cennika.', icon: 'cena' },
        { value: 'today', text: 'Statystyki dnia', description: 'Obsługa: dzisiejsze zamówienia i legit checki.', icon: 'statystyki' },
        { value: 'settle', text: 'Rozliczenia', description: 'Obsługa: salda realizatorów i sprzedawców.', icon: 'portfel' },
        { value: 'daily', text: 'Wyślij dzienne LC teraz', description: 'Obsługa: opublikuj podsumowanie dnia.', icon: 'legit_check' },
        { value: 'blacklist', text: 'Dodaj do blacklisty', description: 'Obsługa: zablokuj zakupy wybranej osoby.', icon: 'zakaz' },
      ],
    })],
  });
}

const orderModal = () => new ModalBuilder().setCustomId('adminpanel:order').setTitle(ui.label('Dodaj zamówienie')).addLabelComponents(
  new LabelBuilder().setLabel('Klient').setDescription('Kto kupił?').setUserSelectMenuComponent(ui.modalUserSelect({ id: 'klient' })),
  new LabelBuilder().setLabel('Produkt').setDescription('Nazwa produktu z cennika.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('produkt').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(2).setMaxLength(100)),
  new LabelBuilder().setLabel('Ilość').setDescription('Liczba sztuk.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('ilosc').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(3).setValue('1')),
  new LabelBuilder().setLabel('Kwota (zł)').setDescription('Łączna kwota, np. 19,99.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10)),
  new LabelBuilder().setLabel('Metoda płatności').setDescription('Jak zapłacił klient?')
    .setStringSelectMenuComponent(ui.modalSelect({ id: 'metoda', options: paymentOptions(config.paymentMethods[0]?.id) })),
);

function productPicker(guild, pageIndex, ephemeral) {
  const { items, page: p, pages } = page(shop.allProducts(), pageIndex, 25);
  const rows = [ui.selectRow({
    id: `adminpanel:prod:${p}`,
    options: items.map((x) => ({ value: x.id, text: x.name.slice(0, 90), icon: x.icon, description: `${f.money(x.price)} · stan: ${typeof x.stock === 'number' ? x.stock : 'bez limitu'}` })),
  })];
  if (pages > 1) {
    rows.push(...ui.buttonRows(
      ui.button({ id: `adminpanel:prodpage:${p - 1}`, text: 'Poprzednia', icon: 'strzalka_lewo', disabled: p === 0 }),
      ui.button({ id: `adminpanel:prodpage:${p + 1}`, text: 'Następna', icon: 'strzalka_prawo', disabled: p >= pages - 1 }),
    ));
  }
  return builder.build({ guild, title: TITLE, ephemeral, blocks: [f.line(':cena:', '__Wybierz__ produkt do edycji.')], rows });
}

const productModal = (p) => new ModalBuilder().setCustomId(`adminpanel:setprod:${p.id}`).setTitle(ui.label(p.name).slice(0, 45)).addLabelComponents(
  new LabelBuilder().setLabel('Cena (zł)').setDescription('Nowa cena, np. 19,99.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('cena').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10).setValue(f.number(p.price, 2).replace(/ /g, ''))),
  new LabelBuilder().setLabel('Stan magazynu').setDescription('Liczba sztuk. Puste pole = bez limitu.')
    .setTextInputComponent((() => { const i = new TextInputBuilder().setCustomId('stan').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(5); if (typeof p.stock === 'number') i.setValue(String(p.stock)); return i; })()),
);

function todayView(guild) {
  const from = new Date(); from.setHours(0, 0, 0, 0);
  const orders = shop.orders().filter((o) => o.createdAt >= from.getTime());
  const lcs = shop.legitChecksBetween(from.getTime(), from.getTime() + 86400000);
  return builder.build({
    guild, title: TITLE, ephemeral: true,
    blocks: [[
      f.title(':statystyki:', 'Dzisiaj'),
      f.field(':paragon:', 'Zamówienia', f.number(orders.length)),
      f.field(':pieniadze:', 'Obrót', f.money(orders.reduce((s, o) => s + o.amount, 0))),
      f.field(':legit_check:', 'Legit checki', f.number(lcs.length)),
      f.field(':serce:', 'Nowi klienci', f.number(new Set(orders.filter((o) => shop.ordersOf(o.clientId).length === 1).map((o) => o.clientId)).size)),
    ].join('\n')],
  });
}

function settleView(guild) {
  const list = shop.balances().filter((b) => b.earned > 0).sort((a, b) => b.available - a.available).slice(0, 15);
  const lines = [f.title(':portfel:', 'Salda')];
  if (!list.length) lines.push(f.line(':info:', 'Nikt nie ma jeszcze salda.'));
  for (const b of list) lines.push(f.line(':osoba:', `<@${b.userId}> · do wypłaty __${f.money(b.available)}__ · wypłacono __${f.money(b.paid)}__`));
  return builder.build({ guild, title: TITLE, ephemeral: true, blocks: [lines.join('\n')] });
}

async function menu(interaction) {
  const action = interaction.values[0];
  const done = () => resetMessage(interaction, panel(interaction.guild));
  if (!staff(interaction.member)) { await err(interaction, 'Panel zarządzania jest tylko dla obsługi.'); return done(); }

  if (action === 'order') await interaction.showModal(orderModal());
  else if (action === 'product') await interaction.reply(productPicker(interaction.guild, 0, true));
  else if (action === 'today') await interaction.reply(todayView(interaction.guild));
  else if (action === 'settle') await interaction.reply(settleView(interaction.guild));
  else if (action === 'daily') {
    const msg = await require('../legitcheck').postDaily(interaction.client);
    if (msg) await ok(interaction, 'Wysłano dzienne podsumowanie legit checków.');
    else await err(interaction, 'Brak kanału opinii albo dziennego LC w config.');
  } else if (action === 'blacklist') {
    if (!admin(interaction.member)) await err(interaction, 'Blacklistą zarządza tylko administracja.');
    else await interaction.showModal(require('../blacklista').addModal());
  } else await err(interaction, 'Nieznana opcja. Wybierz inną z listy.');
  return done();
}

async function order(interaction) {
  if (!staff(interaction.member)) return err(interaction, 'Panel zarządzania jest tylko dla obsługi.');
  const client = interaction.fields.getSelectedUsers('klient')?.first();
  const product = interaction.fields.getTextInputValue('produkt').trim();
  const qty = interaction.fields.getTextInputValue('ilosc').trim();
  const amount = parseAmount(interaction.fields.getTextInputValue('kwota'));
  const method = interaction.fields.getStringSelectValues('metoda')?.[0];
  if (!client || client.bot) return err(interaction, 'Wybierz klienta (nie bota).');
  if (!/^\d{1,3}$/.test(qty) || Number(qty) < 1) return err(interaction, 'Ilość musi być liczbą od 1 do 999.');
  if (amount === null || amount <= 0) return err(interaction, 'Wpisz poprawną kwotę, np. `19,99`.');
  if (!shop.method(method)) return err(interaction, 'Wybierz metodę płatności z listy.');

  const o = shop.addOrder({ clientId: client.id, sellerId: interaction.user.id, product, productId: shop.productByName(product)?.id ?? null, qty: Number(qty), amount, method, manual: true });
  await require('../panelklienta/service').applyClientRank(interaction.guild, client.id);
  await sendTo(interaction.client, config.logs.adminChannelId, builder.build({
    guild: interaction.guild, title: TITLE,
    blocks: [[
      f.title(':paragon:', 'Zamówienie dodane ręcznie'),
      f.fieldRaw(':osoba:', 'Klient', `<@${o.clientId}>`),
      f.field(':paczka:', 'Produkt', `${o.qty}x ${f.esc(o.product)}`),
      f.field(':cena:', 'Kwota', f.money(o.amount)),
      f.fieldRaw(':support:', 'Dodał(a)', `<@${o.sellerId}>`),
    ].join('\n')],
  }));
  return ok(interaction, `Dodano zamówienie dla <@${client.id}>: **${f.esc(product)}** za __${f.money(amount)}__.`);
}

async function pickProduct(interaction) {
  if (!staff(interaction.member)) return err(interaction, 'Panel zarządzania jest tylko dla obsługi.');
  const p = shop.product(interaction.values[0]);
  if (!p) return err(interaction, 'Ten produkt już nie istnieje.');
  return interaction.showModal(productModal(p));
}

async function setProduct(interaction, [id]) {
  if (!staff(interaction.member)) return err(interaction, 'Panel zarządzania jest tylko dla obsługi.');
  const p = shop.product(id);
  if (!p) return err(interaction, 'Ten produkt już nie istnieje.');
  const price = parseAmount(interaction.fields.getTextInputValue('cena'));
  const stockText = (interaction.fields.getTextInputValue('stan') || '').trim();
  if (price === null || price <= 0) return err(interaction, 'Wpisz poprawną cenę, np. `19,99`.');
  if (stockText && !/^\d{1,5}$/.test(stockText)) return err(interaction, 'Stan musi być liczbą całkowitą (albo zostaw puste pole).');
  shop.setProduct(id, { price, stock: stockText ? Number(stockText) : null });
  return ok(interaction, `Zapisano **${f.esc(p.name)}**: __${f.money(price)}__, stan __${stockText || 'bez limitu'}__.`);
}

module.exports = {
  name: 'adminpanel',
  title: TITLE,
  views: { panel, todayView, settleView, productPicker },
  commands: [],
  interactions: {
    menu, order,
    prod: pickProduct,
    prodpage: (i, [p]) => i.update(productPicker(i.guild, Number(p) || 0, false)),
    setprod: setProduct,
  },
  events: { botReady: (client) => ensurePanel(client, { key: 'adminpanel', channelId: cfg().panelChannelId, payload: panel }) },
};
