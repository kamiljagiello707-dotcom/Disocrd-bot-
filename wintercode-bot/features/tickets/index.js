// 🎫 Tickety z systemem Legit Check
//  • /ticket panel – panel z menu wyboru kategorii
//  • wybór kategorii → formularz (modal) → prywatny kanał ticketu
//  • menu „Zarządzaj ticketem”: przejmij, zrealizowane (LC), dodaj / usuń osobę, zamknij
//  • „Zrealizowane” → bot wysyła wzór LC → klient wystawia LC → ticket zamyka się sam

const {
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  TextDisplayBuilder,
  PermissionFlagsBits,
  Events,
  MessageFlags,
} = require('discord.js');
const { UserError } = require('../../utils/errors');
const { assertStaff, isStaff } = require('../../utils/permissions');
const { isSnowflake } = require('../../utils/helpers');
const { icon } = require('../../utils/emojis');
const f = require('../../utils/format');
const service = require('./service');

const MEMBER_PERMS = { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true };

// ── Panel ────────────────────────────────────────────────────
function renderPanel(ctx) {
  const categories = (ctx.settings.categories ?? []).slice(0, 25);
  return {
    banner: service.banner(),
    content: service.panelText(),
    select: new StringSelectMenuBuilder()
      .setCustomId(ctx.customId('create'))
      .setPlaceholder(f.placeholder('💡', 'Wybierz interesującą Cię kategorię...'))
      .addOptions(
        categories.map((c) => ({
          value: c.id,
          label: f.label(c.label),
          emoji: icon(c.icon ?? 'ticket'),
          ...(c.description ? { description: c.description.slice(0, 100) } : {}),
        })),
      ),
  };
}

// ── Formularze obsługi ───────────────────────────────────────
function doneModal(ctx, ticket) {
  const product = new TextInputBuilder().setCustomId('product').setStyle(TextInputStyle.Short).setMaxLength(100);
  const price = new TextInputBuilder()
    .setCustomId('price')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('np. 150 zł')
    .setMaxLength(50);
  const done = ticket.item?.name ?? ticket.answers?.usluga;
  if (done) product.setValue(String(done).slice(0, 100));
  if (ticket.answers?.budzet) price.setValue(String(ticket.answers.budzet).slice(0, 50));

  return new ModalBuilder()
    .setCustomId(ctx.customId('done'))
    .setTitle('Zamówienie zrealizowane')
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('-# Klient dostanie wzór Legit Checka z tymi danymi.'),
    )
    .addLabelComponents(
      new LabelBuilder().setLabel('Usługa').setDescription('Co zostało wykonane?').setTextInputComponent(product),
      new LabelBuilder().setLabel('Kwota').setDescription('Ile zapłacił klient?').setTextInputComponent(price),
    );
}

function usersModal(ctx, action) {
  const add = action === 'add';
  return new ModalBuilder()
    .setCustomId(ctx.customId(add ? 'addUsers' : 'removeUsers'))
    .setTitle(add ? 'Dodaj osobę do ticketu' : 'Usuń osobę z ticketu')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(add ? 'Kogo dodać?' : 'Kogo usunąć?')
        .setDescription('Możesz wybrać do 5 osób.')
        .setUserSelectMenuComponent(
          new UserSelectMenuBuilder().setCustomId('users').setMinValues(1).setMaxValues(5),
        ),
    );
}

function closeModal(ctx) {
  return new ModalBuilder()
    .setCustomId(ctx.customId('close'))
    .setTitle('Zamknij ticket')
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('-# Po zatwierdzeniu kanał ticketu zostanie usunięty.'),
    )
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Powód zamknięcia')
        .setDescription('Opcjonalnie – trafi do logów.')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId('reason')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(300)
            .setPlaceholder('np. Sprawa rozwiązana'),
        ),
    );
}

const assertCanClose = (interaction, ticket) => {
  if (ticket.ownerId !== interaction.user.id && !isStaff(interaction.member)) {
    throw new UserError('Ticket może zamknąć tylko jego właściciel lub obsługa.');
  }
};

// Odświeża wiadomość ticketu (resetuje też wybór w menu) po akcji z modala.
const rerenderTicket = (interaction, ticket) =>
  service.ui.editReply(interaction, { ...service.renderTicket(ticket), allowedMentions: { parse: [] } });

const confirm = (interaction, ctx, lines) =>
  ctx.ui.followUp(interaction, { title: 'Ticket', ephemeral: true, blocks: [lines] });

async function setAccess(interaction, ctx, allow) {
  assertStaff(interaction.member);
  const ticket = service.assertTicket(interaction.channelId);
  const users = interaction.fields.getSelectedUsers('users') ?? new Map();
  await interaction.deferUpdate();

  const changed = [];
  for (const user of users.values()) {
    if (user.bot) continue;
    if (!allow && user.id === ticket.ownerId) continue; // właściciela nie można usunąć
    if (allow) await interaction.channel.permissionOverwrites.edit(user.id, MEMBER_PERMS);
    else await interaction.channel.permissionOverwrites.delete(user.id);
    changed.push(`<@${user.id}>`);
  }
  await rerenderTicket(interaction, ticket);
  if (!changed.length) {
    throw new UserError(
      !allow && users.has(ticket.ownerId)
        ? 'Właściciela ticketu nie można usunąć.'
        : 'Nie wybrano nikogo, kogo można dodać / usunąć.',
    );
  }

  await confirm(interaction, ctx, [f.line(allow ? 'plus' : 'zakaz', `${allow ? 'Dodano' : 'Usunięto'}: ${changed.join(', ')}`)]);
  await ctx.ui.send(interaction.channel, {
    title: 'Ticket',
    allowedMentions: { parse: [] },
    content: [
      f.title(allow ? 'plus' : 'zakaz', allow ? 'Dodano do ticketu' : 'Usunięto z ticketu'),
      f.field('osoby', allow ? 'Dodane osoby' : 'Usunięte osoby', changed.join(', '), { raw: true }),
      f.field('korona', 'Przez', `${interaction.user}`, { raw: true }),
    ],
  });
}

// ── Komenda ──────────────────────────────────────────────────
const ticketCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('System ticketów')
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel ticketów na ten kanał'))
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
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await ctx.ui.send(interaction.channel, renderPanel(ctx));
      return ctx.ui.reply(interaction, { content: f.line('tak', 'Panel ticketów został wysłany.') });
    }

    assertStaff(interaction.member);
    const ticket = service.assertTicket(interaction.channelId);

    if (sub === 'zamknij') {
      await ctx.ui.reply(interaction, { ephemeral: true, content: f.line('klodka_zamknieta', 'Zamykanie ticketu...') });
      return service.closeTicket(interaction.channel, {
        by: interaction.user.id,
        reason: interaction.options.getString('powod') ?? 'Brak',
      });
    }

    const user = interaction.options.getUser('uzytkownik');
    const add = sub === 'dodaj';
    if (!add && user.id === ticket.ownerId) throw new UserError('Nie można usunąć właściciela ticketu.');
    if (add) await interaction.channel.permissionOverwrites.edit(user.id, MEMBER_PERMS);
    else await interaction.channel.permissionOverwrites.delete(user.id);
    return ctx.ui.reply(interaction, {
      allowedMentions: { parse: [] },
      content: f.line(add ? 'plus' : 'zakaz', `${add ? 'Dodano' : 'Usunięto'} ${user} ${add ? 'do' : 'z'} ticketu.`),
    });
  },
};

module.exports = {
  name: service.META.name,
  displayName: service.META.displayName,
  commands: [ticketCommand],

  selectMenus: [
    // Wybór kategorii na panelu → formularz
    {
      id: 'create',
      execute: (interaction, ctx) => service.showOpenModal(interaction, interaction.values[0], { args: ['panel'] }),
    },

    // Menu „Zarządzaj ticketem” w wiadomości ticketu
    {
      id: 'manage',
      async execute(interaction, ctx) {
        const ticket = service.assertTicket(interaction.channelId);
        const [action] = interaction.values;

        if (action === 'close') {
          assertCanClose(interaction, ticket);
          return interaction.showModal(closeModal(ctx));
        }

        assertStaff(interaction.member);
        if (action === 'done') {
          if (!service.getCategory(ticket.categoryId)?.sale) throw new UserError('To nie jest ticket zamówienia.');
          if (ticket.status === 'completed') throw new UserError('Ten ticket jest już oznaczony jako zrealizowany.');
          return interaction.showModal(doneModal(ctx, ticket));
        }
        if (action === 'add' || action === 'remove') return interaction.showModal(usersModal(ctx, action));

        if (action === 'claim') {
          if (ticket.claimedBy === interaction.user.id) throw new UserError('Ten ticket jest już przejęty przez Ciebie.');
          ticket.claimedBy = interaction.user.id;
          service.saveTicket(ticket);
          await ctx.ui.update(interaction, { ...service.renderTicket(ticket), allowedMentions: { parse: [] } });
          await ctx.ui.send(interaction.channel, {
            title: 'Ticket',
            allowedMentions: { users: [ticket.ownerId] },
            content: [
              f.title('korona', 'Ticket przejęty'),
              f.line('osoba', `<@${ticket.ownerId}>, ${interaction.user} zajmie się Twoją sprawą.`),
            ],
          });
        }
      },
    },
  ],

  modals: [
    // Formularz otwarcia ticketu. args: [kategoria, skąd ('panel' | 'cennik'), pozycja cennika]
    {
      id: 'open',
      async execute(interaction, ctx, [categoryId, origin, ref]) {
        const pricing = origin === 'cennik' ? require('../pricing/service') : null;
        const preset = pricing ? pricing.orderPreset(ref) : {};
        const found = pricing?.getItemByRef(ref);
        const item = found ? { name: found.item.name, price: found.item.price, category: found.category.name } : null;

        if (interaction.isFromMessage()) {
          // Odświeżenie wiadomości, z której otwarto formularz – resetuje wybór w menu.
          await interaction.deferUpdate();
          const view = pricing ? pricing.renderCategory(ref?.split('.')[0]) : renderPanel(ctx);
          if (view) await ctx.ui.editReply(interaction, view).catch(() => {});
        } else {
          await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        }

        const channel = await service.createTicket(interaction, categoryId, { preset, item });
        await ctx.ui[interaction.isFromMessage() ? 'followUp' : 'editReply'](interaction, {
          title: service.getCategory(categoryId)?.label,
          ephemeral: true,
          content: [f.title('tak', 'Ticket utworzony'), f.field('ticket', 'Twój ticket', `${channel}`, { raw: true })],
        });
      },
    },

    {
      id: 'done',
      async execute(interaction, ctx) {
        assertStaff(interaction.member);
        await interaction.deferUpdate();
        await service.markCompleted(interaction, {
          product: interaction.fields.getTextInputValue('product').trim(),
          price: interaction.fields.getTextInputValue('price').trim(),
        });
        await confirm(interaction, ctx, [f.line('tak', 'Ticket oznaczony jako zrealizowany – klient dostał wzór Legit Checka.')]);
      },
    },

    { id: 'addUsers', execute: (interaction, ctx) => setAccess(interaction, ctx, true) },
    { id: 'removeUsers', execute: (interaction, ctx) => setAccess(interaction, ctx, false) },

    {
      id: 'close',
      async execute(interaction, ctx) {
        const ticket = service.assertTicket(interaction.channelId);
        assertCanClose(interaction, ticket);
        await interaction.deferUpdate();
        await service.closeTicket(interaction.channel, {
          by: interaction.user.id,
          reason: interaction.fields.getTextInputValue('reason')?.trim() || 'Brak',
        });
      },
    },
  ],

  events: [
    // Kanał ticketu usunięty ręcznie → usunięcie z bazy
    {
      name: Events.ChannelDelete,
      execute(ctx, channel) {
        if (service.getTicket(channel.id)) service.db.delete(`ticket:${channel.id}`);
      },
    },
  ],

  init(ctx) {
    if (!isSnowflake(ctx.settings.categoryId)) ctx.logger.warn('Nie ustawiono kategorii ticketów (tickets.categoryId).');
  },

  renderPanel,
};
