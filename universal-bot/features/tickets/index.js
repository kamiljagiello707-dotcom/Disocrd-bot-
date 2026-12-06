// 🎫 Tickety z systemem Legit Check
//  • /ticket panel – wysyła panel otwierania ticketów
//  • przycisk kategorii → formularz (modal) → prywatny kanał ticketu
//  • ⚙️ Ustawienia (obsługa): przejmij, zrealizowane (LC), dodaj/usuń osobę, zamknij
//  • „Zrealizowane” → bot wysyła wzór LC → klient wystawia LC na kanale LC → ticket zamyka się sam

const {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits,
  Events,
  MessageFlags,
} = require('discord.js');
const { UserError } = require('../../utils/errors');
const { assertStaff, isStaff } = require('../../utils/permissions');
const { isSnowflake } = require('../../utils/helpers');
const database = require('../../database');
const service = require('./service');

const MEMBER_PERMS = {
  ViewChannel: true,
  SendMessages: true,
  ReadMessageHistory: true,
  AttachFiles: true,
  EmbedLinks: true,
};

// ── Panel ────────────────────────────────────────────────────
function renderPanel(ctx) {
  const categories = ctx.settings.categories ?? [];
  return {
    image: ctx.settings.panelImage || undefined,
    content: [
      ...(Array.isArray(ctx.settings.panelText) ? ctx.settings.panelText : [ctx.settings.panelText ?? '']),
      '',
      ...categories.map((c) => `> ${c.emoji} **${c.label}** — ${c.description ?? ''}`),
    ],
    buttons: categories.slice(0, 25).map((c) => ({
      customId: ctx.customId('create', c.id),
      label: c.label,
      emoji: c.emoji,
      style: c.sale ? 'Success' : 'Secondary',
    })),
  };
}

// ── Ustawienia ticketu (menu dla obsługi) ────────────────────
function renderSettings(ctx, ticket) {
  const category = service.getCategory(ticket.categoryId);
  const options = [
    { label: 'Przejmij ticket', value: 'claim', emoji: '🙋', description: 'Oznacz, że obsługujesz ten ticket' },
  ];
  if (category?.sale && ticket.status !== 'completed') {
    options.push({ label: 'Zrealizowane', value: 'done', emoji: '✅', description: 'Wyślij klientowi wzór Legit Checka' });
  }
  options.push(
    { label: 'Dodaj osobę', value: 'add', emoji: '➕', description: 'Daj komuś dostęp do ticketu' },
    { label: 'Usuń osobę', value: 'remove', emoji: '➖', description: 'Zabierz komuś dostęp do ticketu' },
    { label: 'Zamknij ticket', value: 'close', emoji: '🔒', description: 'Zamknij i usuń kanał' },
  );
  return {
    title: 'Ustawienia ticketu',
    emoji: '⚙️',
    ephemeral: true,
    content: [`### ⚙️ Ticket #${service.pad(ticket.number)}`, 'Wybierz akcję z menu poniżej.'],
    rows: [
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(ctx.customId('action'))
          .setPlaceholder('Wybierz akcję ticketu')
          .addOptions(options),
      ),
    ],
  };
}

function userSelect(ctx, action) {
  return {
    title: 'Ustawienia ticketu',
    emoji: '⚙️',
    content: action === 'addUser' ? '### ➕ Kogo dodać do ticketu?' : '### ➖ Kogo usunąć z ticketu?',
    rows: [
      new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId(ctx.customId(action)).setPlaceholder('Wybierz użytkownika').setMaxValues(5),
      ),
    ],
  };
}

function doneModal(ctx, ticket) {
  const modal = new ModalBuilder().setCustomId(ctx.customId('done')).setTitle('Zamówienie zrealizowane');
  const product = ticket.productId ? database.collection('products').get(`product:${ticket.productId}`, null) : null;
  const productInput = new TextInputBuilder()
    .setCustomId('product')
    .setLabel('Produkt')
    .setStyle(TextInputStyle.Short)
    .setMaxLength(100)
    .setRequired(true);
  const priceInput = new TextInputBuilder()
    .setCustomId('price')
    .setLabel('Kwota')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('np. 29,99 zł')
    .setMaxLength(50)
    .setRequired(true);
  const productName = product?.name ?? ticket.answers.produkt;
  if (productName) productInput.setValue(productName.slice(0, 100));
  if (product?.price) priceInput.setValue(String(product.price).slice(0, 50));
  return modal.addComponents(
    new ActionRowBuilder().addComponents(productInput),
    new ActionRowBuilder().addComponents(priceInput),
  );
}

async function claim(interaction, ctx, ticket) {
  if (ticket.claimedBy === interaction.user.id) throw new UserError('Ten ticket jest już przejęty przez Ciebie.');
  ticket.claimedBy = interaction.user.id;
  service.saveTicket(ticket);
  await service.refreshTicketMessage(interaction.channel, ticket);
  await ctx.ui.send(interaction.channel, {
    content: `🙋 ${interaction.user} przejął(a) ten ticket i zajmie się Twoją sprawą.`,
    allowedMentions: { parse: [] },
  });
}

async function setAccess(interaction, ctx, allow) {
  assertStaff(interaction.member);
  const ticket = service.assertTicket(interaction.channelId);
  await interaction.deferUpdate();
  const changed = [];
  for (const userId of interaction.values) {
    if (userId === ticket.ownerId && !allow) continue; // właściciela nie można usunąć
    if (allow) await interaction.channel.permissionOverwrites.edit(userId, MEMBER_PERMS);
    else await interaction.channel.permissionOverwrites.delete(userId);
    changed.push(`<@${userId}>`);
  }
  if (!changed.length) throw new UserError('Nie można usunąć właściciela ticketu.');
  await ctx.ui.editReply(interaction, {
    title: 'Ustawienia ticketu',
    emoji: '⚙️',
    content: `${allow ? '➕ Dodano' : '➖ Usunięto'}: ${changed.join(', ')}`,
  });
  await ctx.ui.send(interaction.channel, {
    content: `${allow ? '➕' : '➖'} ${interaction.user} ${allow ? 'dodał(a) do ticketu' : 'usunął(ęła) z ticketu'}: ${changed.join(', ')}`,
    allowedMentions: { parse: [] },
  });
}

// ── Komenda ──────────────────────────────────────────────────
const ticketCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('System ticketów')
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel otwierania ticketów na ten kanał'))
    .addSubcommand((s) =>
      s
        .setName('zamknij')
        .setDescription('Zamyka bieżący ticket')
        .addStringOption((o) => o.setName('powod').setDescription('Powód zamknięcia').setMaxLength(300)),
    )
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaje osobę do bieżącego ticketu')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuwa osobę z bieżącego ticketu')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Użytkownik').setRequired(true)),
    ),

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'panel') {
      if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
        throw new UserError('Do wysłania panelu potrzebujesz uprawnienia „Zarządzanie serwerem”.');
      }
      if (!(ctx.settings.categories ?? []).length) throw new UserError('Brak kategorii ticketów w config.js.');
      await ctx.ui.send(interaction.channel, renderPanel(ctx));
      return ctx.ui.reply(interaction, { content: '✅ Panel ticketów został wysłany.', ephemeral: true });
    }

    assertStaff(interaction.member);
    const ticket = service.assertTicket(interaction.channelId);

    if (sub === 'zamknij') {
      await ctx.ui.reply(interaction, { content: '🔒 Zamykanie ticketu...', ephemeral: true });
      return service.closeTicket(interaction.channel, {
        by: interaction.user.id,
        reason: interaction.options.getString('powod') ?? 'Brak',
      });
    }

    const user = interaction.options.getUser('uzytkownik');
    if (sub === 'usun' && user.id === ticket.ownerId) throw new UserError('Nie można usunąć właściciela ticketu.');
    if (sub === 'dodaj') await interaction.channel.permissionOverwrites.edit(user.id, MEMBER_PERMS);
    else await interaction.channel.permissionOverwrites.delete(user.id);
    return ctx.ui.reply(interaction, {
      content: `${sub === 'dodaj' ? '➕ Dodano' : '➖ Usunięto'} ${user} ${sub === 'dodaj' ? 'do' : 'z'} ticketu.`,
      allowedMentions: { parse: [] },
    });
  },
};

module.exports = {
  name: service.META.name,
  displayName: service.META.displayName,
  emoji: service.META.emoji,
  intents: ['GuildMessages', 'MessageContent'],
  commands: [ticketCommand],

  buttons: [
    // Przycisk kategorii na panelu
    { id: 'create', execute: (interaction, ctx, [categoryId]) => service.showOpenModal(interaction, categoryId) },

    {
      id: 'settings',
      async execute(interaction, ctx) {
        assertStaff(interaction.member);
        const ticket = service.assertTicket(interaction.channelId);
        await ctx.ui.reply(interaction, renderSettings(ctx, ticket));
      },
    },

    {
      id: 'close',
      async execute(interaction, ctx) {
        const ticket = service.assertTicket(interaction.channelId);
        if (ticket.ownerId !== interaction.user.id && !isStaff(interaction.member)) {
          throw new UserError('Ticket może zamknąć tylko jego właściciel lub obsługa.');
        }
        await ctx.ui.reply(interaction, {
          ephemeral: true,
          content: '### 🔒 Czy na pewno chcesz zamknąć ten ticket?',
          buttons: [
            { customId: ctx.customId('closeConfirm'), label: 'Tak, zamknij', emoji: '🔒', style: 'Danger' },
            { customId: ctx.customId('closeCancel'), label: 'Anuluj', emoji: '✖️', style: 'Secondary' },
          ],
        });
      },
    },

    {
      id: 'closeConfirm',
      async execute(interaction, ctx) {
        const ticket = service.assertTicket(interaction.channelId);
        if (ticket.ownerId !== interaction.user.id && !isStaff(interaction.member)) {
          throw new UserError('Ticket może zamknąć tylko jego właściciel lub obsługa.');
        }
        await ctx.ui.update(interaction, { content: '🔒 Zamykanie ticketu...' });
        await service.closeTicket(interaction.channel, { by: interaction.user.id, reason: 'Zamknięty ręcznie' });
      },
    },

    {
      id: 'closeCancel',
      execute: (interaction, ctx) => ctx.ui.update(interaction, { content: '✖️ Anulowano zamykanie ticketu.' }),
    },
  ],

  selectMenus: [
    {
      id: 'action',
      async execute(interaction, ctx) {
        assertStaff(interaction.member);
        const ticket = service.assertTicket(interaction.channelId);
        const [action] = interaction.values;

        if (action === 'done') {
          if (!service.getCategory(ticket.categoryId)?.sale) throw new UserError('To nie jest ticket sprzedaży.');
          if (ticket.status === 'completed') throw new UserError('Ten ticket jest już oznaczony jako zrealizowany.');
          return interaction.showModal(doneModal(ctx, ticket));
        }
        if (action === 'claim') {
          await interaction.deferUpdate();
          await claim(interaction, ctx, ticket);
          return ctx.ui.editReply(interaction, { title: 'Ustawienia ticketu', emoji: '⚙️', content: '🙋 Przejęto ticket.' });
        }
        if (action === 'add') return ctx.ui.update(interaction, userSelect(ctx, 'addUser'));
        if (action === 'remove') return ctx.ui.update(interaction, userSelect(ctx, 'removeUser'));
        if (action === 'close') {
          await ctx.ui.update(interaction, { title: 'Ustawienia ticketu', emoji: '⚙️', content: '🔒 Zamykanie ticketu...' });
          return service.closeTicket(interaction.channel, { by: interaction.user.id, reason: 'Zamknięty przez obsługę' });
        }
      },
    },
    { id: 'addUser', execute: (interaction, ctx) => setAccess(interaction, ctx, true) },
    { id: 'removeUser', execute: (interaction, ctx) => setAccess(interaction, ctx, false) },
  ],

  modals: [
    {
      id: 'open',
      execute: (interaction, ctx, [categoryId, productId]) => service.createTicket(interaction, categoryId, productId),
    },
    {
      id: 'done',
      async execute(interaction, ctx) {
        assertStaff(interaction.member);
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await service.markCompleted(interaction, {
          product: interaction.fields.getTextInputValue('product').trim(),
          price: interaction.fields.getTextInputValue('price').trim(),
        });
        await ctx.ui.reply(interaction, { content: '✅ Ticket oznaczony jako zrealizowany – wysłano wzór Legit Checka.' });
      },
    },
  ],

  events: [
    // Legit Check na kanale LC → automatyczne zamknięcie ticketu
    { name: Events.MessageCreate, execute: (ctx, message) => service.handleLegitCheck(message) },
    // Kanał ticketu usunięty ręcznie → usunięcie z bazy
    {
      name: Events.ChannelDelete,
      execute(ctx, channel) {
        if (service.getTicket(channel.id)) service.db.delete(`ticket:${channel.id}`);
      },
    },
  ],

  init(ctx) {
    if (!isSnowflake(ctx.settings.lc?.channelId)) ctx.logger.warn('Nie ustawiono kanału LC (tickets.lc.channelId).');
    if (!isSnowflake(ctx.settings.categoryId)) ctx.logger.warn('Nie ustawiono kategorii ticketów (tickets.categoryId).');
  },
};
