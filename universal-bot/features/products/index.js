// 🛍️ Nasze produkty
//  • /produkt dodaj | edytuj | usun – zarządzanie produktami (zapis w bazie)
//  • /produkt panel – wysyła listę produktów, która odświeża się sama po każdej zmianie
//  • wybór produktu z menu otwiera ticket zamówienia z uzupełnionym produktem

const crypto = require('node:crypto');
const {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
  parseEmoji,
} = require('discord.js');
const { UserError } = require('../../utils/errors');
const { getContext } = require('../../handlers/context');
const ticketService = require('../tickets/service');

const MAX_PRODUCTS = 25; // limit opcji w menu wyboru

const allProducts = (ctx) =>
  ctx.db
    .filter((_, key) => key.startsWith('product:'))
    .map(([, p]) => p)
    .sort((a, b) => a.createdAt - b.createdAt);

const getProduct = (ctx, id) => ctx.db.get(`product:${id}`, null);

function validateEmoji(emoji) {
  if (!emoji) return null;
  const custom = /^<a?:\w{2,32}:\d{17,20}>$/.test(emoji);
  const unicode = /^\p{Extended_Pictographic}/u.test(emoji) && [...emoji].length <= 8;
  if (!custom && !unicode) throw new UserError('Nieprawidłowa emotka – użyj emotki Unicode lub serwerowej.');
  return emoji;
}

function validateImage(url) {
  if (!url || url === '-') return null;
  if (!/^https?:\/\/\S+$/i.test(url)) throw new UserError('Zdjęcie musi być linkiem zaczynającym się od https://');
  return url;
}

function renderPanel(ctx) {
  const products = allProducts(ctx);
  const content = [ctx.settings.description ?? '', ''];
  if (!products.length) content.push('> Brak produktów – zajrzyj później! 🍃');
  for (const p of products) {
    content.push(`> ${p.emoji ?? '🍃'} **${p.name}** — \`${p.price}\``, `> ${p.description.replace(/\n/g, '\n> ')}`, '');
  }

  const rows = products.length
    ? [
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(ctx.customId('order'))
            .setPlaceholder('🛒 Wybierz produkt, aby zamówić')
            .addOptions(
              products.slice(0, MAX_PRODUCTS).map((p) => ({
                label: p.name.slice(0, 100),
                value: p.id,
                description: String(p.price).slice(0, 100),
                emoji: parseEmoji(p.emoji ?? '🍃') ?? undefined,
              })),
            ),
        ),
      ]
    : [];

  return { content, image: ctx.settings.image || undefined, rows };
}

async function refreshPanels(ctx) {
  const panels = ctx.db.get('panels', []);
  const alive = [];
  for (const panel of panels) {
    const channel = await ctx.client.channels.fetch(panel.channelId).catch(() => null);
    const message = await channel?.messages.fetch(panel.messageId).catch(() => null);
    if (!message) continue;
    await ctx.ui.edit(message, renderPanel(ctx)).catch((e) => ctx.logger.warn('Odświeżanie panelu:', e.message));
    alive.push(panel);
  }
  ctx.db.set('panels', alive);
}

function describe(p) {
  return [
    `**Nazwa:** ${p.emoji ?? '🍃'} ${p.name}`,
    `**Cena:** \`${p.price}\``,
    `**Opis:** ${p.description}`,
    p.image ? `**Zdjęcie:** ${p.image}` : null,
  ];
}

const productOption = (o) =>
  o.setName('produkt').setDescription('Produkt').setRequired(true).setAutocomplete(true);

const command = {
  data: new SlashCommandBuilder()
    .setName('produkt')
    .setDescription('Zarządzanie produktami sklepu')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaje nowy produkt')
        .addStringOption((o) => o.setName('nazwa').setDescription('Nazwa produktu').setRequired(true).setMaxLength(80))
        .addStringOption((o) => o.setName('cena').setDescription('Cena, np. 29,99 zł').setRequired(true).setMaxLength(50))
        .addStringOption((o) => o.setName('opis').setDescription('Opis produktu').setRequired(true).setMaxLength(300))
        .addStringOption((o) => o.setName('emoji').setDescription('Emotka produktu'))
        .addStringOption((o) => o.setName('zdjecie').setDescription('Link do zdjęcia (https://...)')),
    )
    .addSubcommand((s) =>
      s
        .setName('edytuj')
        .setDescription('Edytuje produkt')
        .addStringOption(productOption)
        .addStringOption((o) => o.setName('nazwa').setDescription('Nowa nazwa').setMaxLength(80))
        .addStringOption((o) => o.setName('cena').setDescription('Nowa cena').setMaxLength(50))
        .addStringOption((o) => o.setName('opis').setDescription('Nowy opis').setMaxLength(300))
        .addStringOption((o) => o.setName('emoji').setDescription('Nowa emotka'))
        .addStringOption((o) => o.setName('zdjecie').setDescription('Nowy link do zdjęcia („-” usuwa zdjęcie)')),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa produkt').addStringOption(productOption))
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła listę produktów na ten kanał')),

  async autocomplete(interaction, ctx) {
    const query = interaction.options.getFocused().toLowerCase();
    await interaction.respond(
      allProducts(ctx)
        .filter((p) => p.name.toLowerCase().includes(query))
        .slice(0, 25)
        .map((p) => ({ name: `${p.name} — ${p.price}`.slice(0, 100), value: p.id })),
    );
  },

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();
    const opt = (name) => interaction.options.getString(name)?.trim() || null;

    if (sub === 'panel') {
      const message = await ctx.ui.send(interaction.channel, renderPanel(ctx));
      ctx.db.update('panels', (list) => [...list, { channelId: message.channelId, messageId: message.id }], []);
      return ctx.ui.reply(interaction, { content: '✅ Lista produktów została wysłana. Będzie odświeżana automatycznie.', ephemeral: true });
    }

    if (sub === 'dodaj') {
      if (allProducts(ctx).length >= MAX_PRODUCTS) throw new UserError(`Osiągnięto limit ${MAX_PRODUCTS} produktów.`);
      const product = {
        id: crypto.randomBytes(4).toString('hex'),
        name: opt('nazwa'),
        price: opt('cena'),
        description: opt('opis'),
        emoji: validateEmoji(opt('emoji')),
        image: validateImage(opt('zdjecie')),
        createdAt: Date.now(),
      };
      ctx.db.set(`product:${product.id}`, product);
      await ctx.ui.reply(interaction, { ephemeral: true, image: product.image ?? undefined, content: ['### ✅ Dodano produkt', ...describe(product)] });
      return refreshPanels(ctx);
    }

    const product = getProduct(ctx, opt('produkt'));
    if (!product) throw new UserError('Nie znaleziono produktu – wybierz go z listy podpowiedzi.');

    if (sub === 'usun') {
      ctx.db.delete(`product:${product.id}`);
      await ctx.ui.reply(interaction, { ephemeral: true, content: `### 🗑️ Usunięto produkt\n**${product.name}**` });
      return refreshPanels(ctx);
    }

    // edytuj
    const updated = { ...product };
    if (opt('nazwa')) updated.name = opt('nazwa');
    if (opt('cena')) updated.price = opt('cena');
    if (opt('opis')) updated.description = opt('opis');
    if (opt('emoji')) updated.emoji = validateEmoji(opt('emoji'));
    if (opt('zdjecie')) updated.image = validateImage(opt('zdjecie'));
    ctx.db.set(`product:${product.id}`, updated);
    await ctx.ui.reply(interaction, { ephemeral: true, image: updated.image ?? undefined, content: ['### ✏️ Zaktualizowano produkt', ...describe(updated)] });
    return refreshPanels(ctx);
  },
};

module.exports = {
  name: 'products',
  displayName: 'Nasze produkty',
  emoji: '🛍️',
  commands: [command],
  selectMenus: [
    {
      id: 'order',
      async execute(interaction, ctx) {
        if (!getContext('tickets')) throw new UserError('Zamówienia są chwilowo niedostępne (system ticketów jest wyłączony).');
        const product = getProduct(ctx, interaction.values[0]);
        if (!product) throw new UserError('Ten produkt nie jest już dostępny.');
        await ticketService.showOpenModal(interaction, ctx.settings.orderCategory ?? 'zakup', { productId: product.id });
      },
    },
  ],
};
