// 💎 Nagrody za boosty – podziękowanie na kanale + kod rabatowy w wiadomości prywatnej.

const { SlashCommandBuilder, Events } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { assertStaff } = require('../../utils/permissions');
const { fetchChannel, timestamp } = require('../../utils/helpers');
const service = require('./service');

function describeCode(entry) {
  return [
    `**Kod:** \`${entry.code}\``,
    `**Zniżka:** ${entry.discount}%`,
    `**Ważny do:** ${entry.expiresAt ? timestamp(entry.expiresAt, 'D') : 'bezterminowo'}`,
  ];
}

async function rewardBooster(ctx, member) {
  const { guild } = member;
  const since = member.premiumSinceTimestamp;
  if (service.getBoostRecord(guild.id, member.id) === since) return; // już nagrodzony
  service.setBoostRecord(guild.id, member.id, since);

  const entry = service.createCode(guild.id, member.id);
  let dmSent = true;
  try {
    await ctx.ui.dm(
      member.user,
      {
        image: ctx.settings.image || undefined,
        content: [
          `### 💎 Dziękujemy za boosta ${guild.name}!`,
          'W ramach podziękowania otrzymujesz kod rabatowy do naszego sklepu:',
          '',
          ...describeCode(entry),
          '',
          '> Podaj kod przy składaniu zamówienia w tickecie.',
        ],
      },
      guild,
    );
  } catch {
    dmSent = false;
    ctx.logger.warn(`Nie udało się wysłać DM do ${member.user.tag} – kod: ${entry.code}`);
  }

  const channel = await fetchChannel(ctx.client, ctx.settings.channelId);
  if (channel) {
    await ctx.ui.send(channel, {
      image: ctx.settings.image || undefined,
      allowedMentions: { users: [member.id] },
      content: [
        `### 💎 Dziękujemy za boosta!`,
        `${member} właśnie ulepszył(a) nasz serwer! 🍃`,
        '',
        `> Serwer ma teraz **${guild.premiumSubscriptionCount ?? 0}** boostów.`,
        dmSent
          ? `> Kod rabatowy **-${entry.discount}%** został wysłany w wiadomości prywatnej.`
          : '> Nie mogliśmy wysłać DM – użyj komendy `/kod moje`, aby zobaczyć swój kod rabatowy.',
      ],
    });
  }
}

const command = {
  data: new SlashCommandBuilder()
    .setName('kod')
    .setDescription('Kody rabatowe za boosty')
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('moje').setDescription('Pokazuje Twoje kody rabatowe'))
    .addSubcommand((s) =>
      s
        .setName('sprawdz')
        .setDescription('Sprawdza kod rabatowy (obsługa)')
        .addStringOption((o) => o.setName('kod').setDescription('Kod rabatowy').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('wykorzystaj')
        .setDescription('Oznacza kod jako wykorzystany (obsługa)')
        .addStringOption((o) => o.setName('kod').setDescription('Kod rabatowy').setRequired(true)),
    ),

  async execute(interaction, ctx) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'moje') {
      const codes = service.codesOf(interaction.guildId, interaction.user.id);
      if (!codes.length) throw new UserError('Nie masz jeszcze żadnych kodów. Zboostuj serwer, aby otrzymać kod rabatowy!');
      const lines = codes.map((c) => {
        const { status } = service.checkCode(interaction.guildId, c.code);
        return `> \`${c.code}\` — **-${c.discount}%** — ${service.STATUS_TEXT[status]}`;
      });
      return ctx.ui.reply(interaction, { ephemeral: true, content: ['### 💎 Twoje kody rabatowe', '', ...lines] });
    }

    assertStaff(interaction.member);
    const code = interaction.options.getString('kod');
    const { status, entry } = service.checkCode(interaction.guildId, code);

    if (sub === 'sprawdz') {
      return ctx.ui.reply(interaction, {
        ephemeral: true,
        content: entry
          ? [
              `### 💎 Kod ${service.STATUS_TEXT[status]}`,
              ...describeCode(entry),
              `**Właściciel:** <@${entry.userId}>`,
              entry.usedAt ? `**Wykorzystany:** ${timestamp(entry.usedAt)} przez <@${entry.usedBy}>` : null,
            ]
          : `### ❌ Kod \`${service.normalize(code)}\` nie istnieje`,
      });
    }

    if (status !== 'valid') throw new UserError(`Kod \`${service.normalize(code)}\` jest ${service.STATUS_TEXT[status].slice(2)}.`);
    service.useCode(code, interaction.user.id);
    return ctx.ui.reply(interaction, {
      ephemeral: true,
      content: [`### ✅ Kod wykorzystany`, ...describeCode(entry), `**Właściciel:** <@${entry.userId}>`],
    });
  },
};

module.exports = {
  name: 'boosts',
  displayName: 'Nagrody za boosty',
  emoji: '💎',
  intents: ['GuildMembers'],
  commands: [command],
  events: [
    {
      name: Events.GuildMemberUpdate,
      async execute(ctx, oldMember, newMember) {
        if (newMember.premiumSinceTimestamp && !oldMember.premiumSinceTimestamp) {
          await rewardBooster(ctx, newMember);
        } else if (!newMember.premiumSinceTimestamp && oldMember.premiumSinceTimestamp) {
          service.clearBoostRecord(newMember.guild.id, newMember.id);
        }
      },
    },
  ],
  // Wczytanie członków do pamięci, żeby event wykrywał zmianę statusu boosta.
  async init(ctx) {
    for (const guild of ctx.client.guilds.cache.values()) {
      await guild.members.fetch().catch((e) => ctx.logger.warn(`Nie wczytano członków ${guild.name}: ${e.message}`));
    }
  },
};
