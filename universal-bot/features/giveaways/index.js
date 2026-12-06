// 🎉 Konkursy
//  • /konkurs start – tworzy konkurs z przyciskiem udziału
//  • /konkurs zakoncz – kończy konkurs przed czasem
//  • /konkurs reroll – losuje nowych zwycięzców
//  • /konkurs lista – aktywne konkursy
// Konkursy kończą się automatycznie (także po restarcie bota).

const crypto = require('node:crypto');
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { parseDuration } = require('../../utils/duration');
const { fetchChannel, isSnowflake, timestamp } = require('../../utils/helpers');
const blacklist = require('../blacklist/service');

const MAX_DURATION = 30 * 86_400_000;
const CHECK_INTERVAL = 10_000;
const key = (messageId) => `giveaway:${messageId}`;
const ending = new Set();

const allGiveaways = (ctx) => ctx.db.filter((_, k) => k.startsWith('giveaway:')).map(([, g]) => g);

function render(ctx, g) {
  const header = [`### 🎁 ${g.prize}`, g.description || null, ''];
  if (!g.ended) {
    return {
      image: g.image || undefined,
      content: [
        ...header,
        `> **Zwycięzców:** ${g.winners}`,
        `> **Koniec:** ${timestamp(g.endsAt, 'R')} (${timestamp(g.endsAt, 'f')})`,
        `> **Organizator:** <@${g.hostId}>`,
        `> **Uczestników:** ${g.participants.length}`,
        isSnowflake(g.pingRoleId) ? `-# <@&${g.pingRoleId}>` : null,
      ],
      buttons: [
        { customId: ctx.customId('join'), label: `Weź udział (${g.participants.length})`, emoji: '🎉', style: 'Success' },
      ],
    };
  }
  return {
    image: g.image || undefined,
    content: [
      ...header,
      `> **Zakończony:** ${timestamp(g.endedAt, 'f')}`,
      `> **Zwycięzcy:** ${g.winnerIds.length ? g.winnerIds.map((id) => `<@${id}>`).join(', ') : 'brak – nikt nie wziął udziału'}`,
      `> **Organizator:** <@${g.hostId}>`,
      `> **Uczestników:** ${g.participants.length}`,
    ],
  };
}

function pickWinners(participants, count, exclude = []) {
  const pool = participants.filter((id) => !exclude.includes(id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

async function fetchMessage(ctx, g) {
  const channel = await fetchChannel(ctx.client, g.channelId);
  const message = await channel?.messages.fetch(g.messageId).catch(() => null);
  return { channel, message };
}

async function announce(ctx, channel, g, winnerIds, reroll = false) {
  const link = `https://discord.com/channels/${g.guildId}/${g.channelId}/${g.messageId}`;
  await ctx.ui.send(channel, {
    allowedMentions: { users: winnerIds },
    content: winnerIds.length
      ? [
          `### 🎉 ${reroll ? 'Nowe losowanie!' : 'Konkurs zakończony!'}`,
          `Gratulacje ${winnerIds.map((id) => `<@${id}>`).join(', ')}! ${winnerIds.length === 1 ? 'Wygrywasz' : 'Wygrywacie'} **${g.prize}** 🍃`,
          '> Zgłoś się po odbiór nagrody, otwierając ticket.',
          `-# [Przejdź do konkursu](${link})`,
        ]
      : [`### 🎉 Konkurs zakończony`, `Nikt nie wziął udziału w konkursie **${g.prize}**.`, `-# [Przejdź do konkursu](${link})`],
  });
}

async function endGiveaway(ctx, messageId) {
  if (ending.has(messageId)) return null;
  ending.add(messageId);
  try {
    const g = ctx.db.get(key(messageId), null);
    if (!g || g.ended) return null;
    g.ended = true;
    g.endedAt = Date.now();
    g.winnerIds = pickWinners(g.participants, g.winners);
    ctx.db.set(key(messageId), g);

    const { channel, message } = await fetchMessage(ctx, g);
    if (message) await ctx.ui.edit(message, render(ctx, g));
    if (channel) await announce(ctx, channel, g, g.winnerIds);
    return g;
  } finally {
    ending.delete(messageId);
  }
}

function findGiveaway(ctx, id) {
  const g = ctx.db.get(key(String(id).trim()), null);
  if (!g) throw new UserError('Nie znaleziono konkursu – wybierz go z listy podpowiedzi.');
  return g;
}

const command = {
  data: new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Konkursy')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Tworzy nowy konkurs')
        .addStringOption((o) => o.setName('nagroda').setDescription('Nagroda').setRequired(true).setMaxLength(150))
        .addStringOption((o) => o.setName('czas').setDescription('Czas trwania, np. 30m, 2h, 1d 12h').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('zwyciezcy').setDescription('Liczba zwycięzców').setRequired(true).setMinValue(1).setMaxValue(20),
        )
        .addStringOption((o) => o.setName('opis').setDescription('Opis / warunki konkursu').setMaxLength(1000))
        .addStringOption((o) => o.setName('zdjecie').setDescription('Link do zdjęcia (https://...)'))
        .addChannelOption((o) =>
          o
            .setName('kanal')
            .setDescription('Kanał konkursu (domyślnie bieżący)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('zakoncz')
        .setDescription('Kończy konkurs przed czasem')
        .addStringOption((o) => o.setName('konkurs').setDescription('Konkurs').setRequired(true).setAutocomplete(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('reroll')
        .setDescription('Losuje nowych zwycięzców zakończonego konkursu')
        .addStringOption((o) => o.setName('konkurs').setDescription('Konkurs').setRequired(true).setAutocomplete(true))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ilu nowych zwycięzców').setMinValue(1).setMaxValue(20)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Pokazuje aktywne konkursy')),

  async autocomplete(interaction, ctx) {
    const sub = interaction.options.getSubcommand();
    const query = interaction.options.getFocused().toLowerCase();
    await interaction.respond(
      allGiveaways(ctx)
        .filter((g) => g.guildId === interaction.guildId && (sub === 'reroll' ? g.ended : !g.ended))
        .filter((g) => g.prize.toLowerCase().includes(query))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 25)
        .map((g) => ({ name: `${g.prize} (${g.participants.length} uczestników)`.slice(0, 100), value: g.messageId })),
    );
  },

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'start') {
      const duration = parseDuration(interaction.options.getString('czas'));
      if (!duration) throw new UserError('Nieprawidłowy czas. Przykłady: `30m`, `2h`, `1d 12h`, `1w`.');
      if (duration > MAX_DURATION) throw new UserError('Konkurs może trwać maksymalnie 30 dni.');
      const image = interaction.options.getString('zdjecie');
      if (image && !/^https?:\/\/\S+$/i.test(image)) throw new UserError('Zdjęcie musi być linkiem https://');
      const channel = interaction.options.getChannel('kanal') ?? interaction.channel;

      const g = {
        messageId: null,
        channelId: channel.id,
        guildId: interaction.guildId,
        prize: interaction.options.getString('nagroda'),
        description: interaction.options.getString('opis'),
        image,
        winners: interaction.options.getInteger('zwyciezcy'),
        hostId: interaction.user.id,
        pingRoleId: ctx.settings.pingRoleId,
        participants: [],
        winnerIds: [],
        createdAt: Date.now(),
        endsAt: Date.now() + duration,
        ended: false,
        endedAt: null,
      };
      const message = await ctx.ui.send(channel, {
        ...render(ctx, g),
        allowedMentions: { roles: isSnowflake(g.pingRoleId) ? [g.pingRoleId] : [] },
      });
      g.messageId = message.id;
      ctx.db.set(key(message.id), g);
      return ctx.ui.reply(interaction, { content: `✅ Konkurs utworzony: ${message.url}`, ephemeral: true });
    }

    if (sub === 'lista') {
      const active = allGiveaways(ctx).filter((g) => g.guildId === interaction.guildId && !g.ended);
      return ctx.ui.reply(interaction, {
        ephemeral: true,
        content: active.length
          ? [
              `### 🎉 Aktywne konkursy (${active.length})`,
              '',
              ...active.map(
                (g) =>
                  `> **${g.prize}** — koniec ${timestamp(g.endsAt, 'R')} — ${g.participants.length} uczestników — <#${g.channelId}>`,
              ),
            ]
          : 'Brak aktywnych konkursów.',
      });
    }

    const g = findGiveaway(ctx, interaction.options.getString('konkurs'));
    if (g.guildId !== interaction.guildId) throw new UserError('Nie znaleziono konkursu.');

    if (sub === 'zakoncz') {
      if (g.ended) throw new UserError('Ten konkurs jest już zakończony.');
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await endGiveaway(ctx, g.messageId);
      return ctx.ui.reply(interaction, { content: `✅ Zakończono konkurs **${g.prize}**.` });
    }

    // reroll
    if (!g.ended) throw new UserError('Konkurs jeszcze trwa – najpierw go zakończ.');
    const count = interaction.options.getInteger('ilosc') ?? g.winners;
    const newWinners = pickWinners(g.participants, count, g.winnerIds);
    if (!newWinners.length) throw new UserError('Brak uczestników, którzy mogliby zostać nowymi zwycięzcami.');
    g.winnerIds = [...g.winnerIds, ...newWinners];
    ctx.db.set(key(g.messageId), g);

    const { channel, message } = await fetchMessage(ctx, g);
    if (message) await ctx.ui.edit(message, render(ctx, g));
    if (channel) await announce(ctx, channel, g, newWinners, true);
    return ctx.ui.reply(interaction, {
      content: `✅ Wylosowano: ${newWinners.map((id) => `<@${id}>`).join(', ')}`,
      ephemeral: true,
      allowedMentions: { parse: [] },
    });
  },
};

module.exports = {
  name: 'giveaways',
  displayName: 'Konkursy',
  emoji: '🎉',
  commands: [command],
  buttons: [
    {
      id: 'join',
      async execute(interaction, ctx) {
        const g = ctx.db.get(key(interaction.message.id), null);
        if (!g || g.ended || g.endsAt <= Date.now()) throw new UserError('Ten konkurs jest już zakończony.');
        const entry = blacklist.getEntry(interaction.guildId, interaction.user.id);
        if (entry) throw new UserError(`Jesteś na blackliście i nie możesz brać udziału w konkursach.\n**Powód:** ${entry.reason}`);

        const joined = g.participants.includes(interaction.user.id);
        g.participants = joined
          ? g.participants.filter((id) => id !== interaction.user.id)
          : [...g.participants, interaction.user.id];
        ctx.db.set(key(g.messageId), g);

        await ctx.ui.update(interaction, render(ctx, g));
        await ctx.ui.followUp(interaction, {
          ephemeral: true,
          content: joined
            ? '👋 Wypisano Cię z konkursu. Kliknij ponownie, aby wrócić.'
            : `🎉 Bierzesz udział w konkursie **${g.prize}**! Kliknij ponownie, aby się wypisać.`,
        });
      },
    },
  ],
  init(ctx) {
    const tick = async () => {
      for (const g of allGiveaways(ctx)) {
        if (!g.ended && g.endsAt <= Date.now()) {
          await endGiveaway(ctx, g.messageId).catch((e) => ctx.logger.error('Kończenie konkursu:', e));
        }
      }
    };
    tick();
    setInterval(tick, CHECK_INTERVAL).unref();
  },
};
