// 🎫 Tickety AroowCraft
//  • /ticket panel – panel z menu wyboru kategorii
//  • wybór kategorii → formularz (modal) → prywatny kanał ticketu
//  • menu „Zarządzaj ticketem”: przejmij / odprzejmij, powiadom administrację, transkrypt, dodaj / usuń osobę, zamknij
//  • nazwa kanału: 🚨︲zglos-gracza-kacper → 🔒︲drax-kacper (przejęcie)
//  • zamknięcie → transkrypt HTML na kanał transkryptów + w DM do gracza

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
      .setPlaceholder(f.placeholder('🎫', 'Wybierz kategorię ticketu...'))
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

// ── Formularze ───────────────────────────────────────────────
function usersModal(ctx, action) {
  const add = action === 'add';
  return new ModalBuilder()
    .setCustomId(ctx.customId(add ? 'addUsers' : 'removeUsers'))
    .setTitle(add ? 'Dodaj osobę do ticketu' : 'Usuń osobę z ticketu')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(add ? 'Kogo dodać?' : 'Kogo usunąć?')
        .setDescription('Możesz wybrać do 5 osób.')
        .setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('users').setMinValues(1).setMaxValues(5)),
    );
}

function closeModal(ctx) {
  return new ModalBuilder()
    .setCustomId(ctx.customId('close'))
    .setTitle('Zamknij ticket')
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('-# Kanał zostanie usunięty, a transkrypt trafi do logów i do gracza.'),
    )
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Powód zamknięcia')
        .setDescription('Opcjonalnie – trafi do logów i transkryptu.')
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
    throw new UserError('Ticket może zamknąć tylko jego właściciel albo obsługa.');
  }
};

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
  // Odświeżenie wiadomości ticketu – resetuje wybór w menu.
  await service.ui.editReply(interaction, { ...service.renderTicket(ticket), allowedMentions: { parse: [] } });
  if (!changed.length) {
    throw new UserError(
      !allow && users.has(ticket.ownerId) ? 'Właściciela ticketu nie można usunąć.' : 'Nie wybrano nikogo, kogo można dodać / usunąć.',
    );
  }

  await ctx.ui.followUp(interaction, {
    title: 'Ticket',
    ephemeral: true,
    content: f.line(allow ? 'plus' : 'zakaz', `${allow ? 'Dodano' : 'Usunięto'}: ${changed.join(', ')}`),
  });
  await ctx.ui.send(interaction.channel, {
    title: 'Ticket',
    allowedMentions: { parse: [] },
    content: f.line(
      allow ? 'plus' : 'zakaz',
      allow ? `Do ticketu dołącza ${changed.join(', ')} – witamy!` : `Z ticketu usunięto: ${changed.join(', ')}.`,
    ),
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
      await ctx.ui.reply(interaction, { ephemeral: true, content: f.line('klodka_zamknieta', 'Zamykam ticket...') });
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
  // Transkrypt czyta treść wiadomości graczy – wymaga Message Content Intent.
  intents: ['MessageContent'],
  commands: [ticketCommand],

  selectMenus: [
    // Wybór kategorii na panelu → formularz
    { id: 'create', execute: (interaction) => service.showOpenModal(interaction, interaction.values[0]) },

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
        if (action === 'notify') return service.notifyAdmins(interaction);
        if (action === 'transcript') return service.sendTranscript(interaction);

        assertStaff(interaction.member);
        if (action === 'add' || action === 'remove') return interaction.showModal(usersModal(ctx, action));
        if (action === 'claim') return service.claimTicket(interaction);
        if (action === 'unclaim') return service.unclaimTicket(interaction);
      },
    },
  ],

  modals: [
    // Formularz otwarcia ticketu. args: [kategoria]
    {
      id: 'open',
      async execute(interaction, ctx, [categoryId]) {
        if (interaction.isFromMessage()) {
          // Odświeżenie panelu – resetuje wybór w menu.
          await interaction.deferUpdate();
          await ctx.ui.editReply(interaction, renderPanel(ctx)).catch(() => {});
        } else {
          await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        }

        const channel = await service.createTicket(interaction, categoryId);
        await ctx.ui[interaction.isFromMessage() ? 'followUp' : 'editReply'](interaction, {
          title: service.getCategory(categoryId)?.label,
          ephemeral: true,
          content: [f.title('tak', 'Ticket gotowy!'), f.line('ticket', `Zapraszamy na ${channel} – obsługa zaraz się odezwie.`)],
        });
      },
    },

    { id: 'addUsers', execute: (interaction, ctx) => setAccess(interaction, ctx, true) },
    { id: 'removeUsers', execute: (interaction, ctx) => setAccess(interaction, ctx, false) },

    {
      id: 'close',
      async execute(interaction) {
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
    const s = ctx.settings;
    if (!isSnowflake(s.categoryId)) ctx.logger.warn('Nie ustawiono kategorii ticketów (tickets.categoryId).');
    if (!(s.notify?.roleIds ?? []).some(isSnowflake)) ctx.logger.warn('Nie ustawiono roli administracji (tickets.notify.roleIds).');
    if (!isSnowflake(s.transcript?.channelId) && !isSnowflake(s.logChannelId)) {
      ctx.logger.warn('Nie ustawiono kanału transkryptów (tickets.transcript.channelId) ani logów.');
    }
  },

  renderPanel,
};
