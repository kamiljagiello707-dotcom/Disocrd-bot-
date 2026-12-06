// ⭐ Opinie
//  • /opinie panel – panel „Wystaw opinię” z menu wyboru oceny
//  • wybór oceny → formularz (treść, co poprawić, dodatkowe oceny)
//  • opinia trafia na kanał opinii, a panel przesuwa się pod nią (stickyPanel)

const {
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  TextDisplayBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require('discord.js');
const { UserError } = require('../../utils/errors');
const { fetchChannel, isSnowflake, timestamp } = require('../../utils/helpers');
const { icon, fillIcons } = require('../../utils/emojis');
const { resendSticky, rememberSticky } = require('../../utils/sticky');
const f = require('../../utils/format');

const META = { name: 'reviews', displayName: 'Opinie' };
const RATING_NAMES = { 5: 'Rewelacja', 4: 'Bardzo dobrze', 3: 'Dobrze', 2: 'Słabo', 1: 'Bardzo słabo' };
const ratingsOf = (ctx) => (ctx.settings.ratings ?? []).slice(0, 2);

// ── Statystyki ───────────────────────────────────────────────
function stats(ctx, guildId) {
  return ctx.db.get(`stats:${guildId}`, { count: 0, sum: 0 });
}

// ── Panel ────────────────────────────────────────────────────
function renderPanel(ctx, guildId) {
  const { count, sum } = stats(ctx, guildId);
  return {
    title: 'Wystaw opinię',
    banner: ctx.settings.banner || undefined,
    blocks: [
      fillIcons(ctx.settings.panelText ?? ''),
      count
        ? [
            f.field('statystyki', 'Średnia ocen', `${(sum / count).toFixed(2)} / 5`),
            f.field('opinie', 'Wystawione opinie', String(count)),
          ]
        : null,
    ],
    select: new StringSelectMenuBuilder()
      .setCustomId(ctx.customId('rate'))
      .setPlaceholder(f.placeholder('⭐', 'Wybierz ocenę, aby wystawić opinię...'))
      .addOptions(
        [5, 4, 3, 2, 1].map((n) => ({
          value: String(n),
          label: f.label(`${RATING_NAMES[n]} (${n}/5)`),
          description: '⭐'.repeat(n),
          emoji: icon('gwiazda'),
        })),
      ),
  };
}

// ── Formularz ────────────────────────────────────────────────
function ratingSelect(id) {
  return new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder('Wybierz ocenę...')
    .setRequired(true)
    .addOptions(
      [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${'⭐'.repeat(n)} ${n}/5`, description: RATING_NAMES[n] })),
    );
}

function reviewModal(ctx, rating) {
  const modal = new ModalBuilder()
    .setCustomId(ctx.customId('submit', rating))
    .setTitle('Wystaw opinię')
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Ocena ogólna: ${'⭐'.repeat(rating)} (${rating}/5)`),
    )
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Treść opinii')
        .setDescription('Jak przebiegła współpraca? Co Ci się spodobało?')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId('text')
            .setStyle(TextInputStyle.Paragraph)
            .setMinLength(5)
            .setMaxLength(500)
            .setPlaceholder('np. Bot zrobiony szybko i dokładnie tak, jak chciałem!'),
        ),
      new LabelBuilder()
        .setLabel('Co możemy poprawić?')
        .setDescription('Opcjonalnie.')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('improve').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200),
        ),
    );
  for (const r of ratingsOf(ctx)) {
    modal.addLabelComponents(new LabelBuilder().setLabel(r.label.slice(0, 45)).setStringSelectMenuComponent(ratingSelect(r.id)));
  }
  return modal;
}

// ── Opinia ───────────────────────────────────────────────────
function renderReview(ctx, review) {
  return {
    title: 'Opinie klientów',
    banner: ctx.settings.banner || undefined,
    allowedMentions: { parse: [] },
    blocks: [
      {
        thumbnail: review.avatar,
        text: [
          f.title('opinie', `Opinia #${review.number}`),
          f.field('osoba', 'Autor opinii', `<@${review.userId}>`, { raw: true }),
          f.field('olowek', 'Treść', review.text),
          review.improve ? f.field('pomysl', 'Co możemy poprawić', review.improve) : null,
        ],
      },
      [
        f.field('gwiazda', 'Ocena ogólna', f.stars(review.rating)),
        ...ratingsOf(ctx)
          .filter((r) => review.ratings[r.id])
          .map((r) => f.field(r.icon ?? 'gwiazda', r.label, f.stars(review.ratings[r.id]))),
        f.field('kalendarz', 'Data', timestamp(review.createdAt, 'f'), { raw: true }),
      ],
    ],
  };
}

function cooldownLeft(ctx, guildId, userId) {
  const hours = Number(ctx.settings.cooldownHours) || 0;
  if (!hours) return 0;
  const last = ctx.db.get(`last:${guildId}:${userId}`, 0);
  return Math.max(0, last + hours * 3600_000 - Date.now());
}

const command = {
  data: new SlashCommandBuilder()
    .setName('opinie')
    .setDescription('Opinie klientów')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel „Wystaw opinię” na ten kanał')),

  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const message = await ctx.ui.send(interaction.channel, renderPanel(ctx, interaction.guildId));
    rememberSticky(ctx.db, message);
    await ctx.ui.reply(interaction, { content: f.line('tak', 'Panel opinii został wysłany.') });
  },
};

module.exports = {
  name: META.name,
  displayName: META.displayName,
  commands: [command],

  selectMenus: [
    {
      id: 'rate',
      async execute(interaction, ctx) {
        const left = cooldownLeft(ctx, interaction.guildId, interaction.user.id);
        if (left) throw new UserError(`Kolejną opinię możesz wystawić ${timestamp(Date.now() + left, 'R')}.`);
        const rating = Math.min(5, Math.max(1, Number(interaction.values[0]) || 5));
        await interaction.showModal(reviewModal(ctx, rating));
      },
    },
  ],

  modals: [
    {
      id: 'submit',
      async execute(interaction, ctx, [ratingArg]) {
        const { guild, user } = interaction;
        const left = cooldownLeft(ctx, guild.id, user.id);
        if (left) throw new UserError(`Kolejną opinię możesz wystawić ${timestamp(Date.now() + left, 'R')}.`);

        const channel =
          (isSnowflake(ctx.settings.channelId) && (await fetchChannel(interaction.client, ctx.settings.channelId))) ||
          interaction.channel;
        const sticky = ctx.settings.stickyPanel !== false && channel.id === interaction.channelId;

        // Panel: reset wyboru (albo zaraz zostanie wysłany ponownie pod opinią).
        if (interaction.isFromMessage()) {
          await interaction.deferUpdate();
          if (!sticky) await ctx.ui.editReply(interaction, renderPanel(ctx, guild.id)).catch(() => {});
        } else {
          await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        }

        const ratings = {};
        for (const r of ratingsOf(ctx)) {
          const [value] = interaction.fields.getStringSelectValues(r.id) ?? [];
          if (value) ratings[r.id] = Number(value);
        }
        const rating = Math.min(5, Math.max(1, Number(ratingArg) || 5));
        const number = ctx.db.update(`counter:${guild.id}`, (n) => n + 1, 0);
        const review = {
          number,
          userId: user.id,
          avatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
          rating,
          ratings,
          text: interaction.fields.getTextInputValue('text').trim(),
          improve: interaction.fields.getTextInputValue('improve')?.trim() ?? '',
          createdAt: Date.now(),
        };
        ctx.db.set(`review:${guild.id}:${number}`, review);
        ctx.db.set(`last:${guild.id}:${user.id}`, review.createdAt);
        ctx.db.update(`stats:${guild.id}`, (s) => ({ count: s.count + 1, sum: s.sum + rating }), { count: 0, sum: 0 });

        const message = await ctx.ui.send(channel, renderReview(ctx, review));
        if (sticky) await resendSticky(channel, ctx.db, (ch) => ctx.ui.send(ch, renderPanel(ctx, guild.id)));

        await ctx.ui[interaction.isFromMessage() ? 'followUp' : 'editReply'](interaction, {
          title: 'Opinie',
          ephemeral: true,
          content: [
            f.title('serce', `Dzięki za opinię, ${user}!`),
            f.line('opinie', `Twoja opinia **#${number}** jest już [na kanale](${message.url}). Każda gwiazdka nas motywuje!`),
          ],
        });
      },
    },
  ],

  init(ctx) {
    if (!isSnowflake(ctx.settings.channelId)) ctx.logger.warn('Nie ustawiono kanału opinii (reviews.channelId).');
  },

  renderPanel,
  renderReview,
};
