// 👤 Panel klienta: profil, historia, aktywne wymiany, ranking, zniżki (wszystko prywatnie)
const { Exchange, User } = require('../models');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, select } = require('../utils/discord');
const { money, num, ts, bar, percent } = require('../utils/format');
const { baseCurrency } = require('../config/bot');
const { rankFor, nextRank } = require('./ranks');
const discounts = require('./discounts');

const STATUS = theme.exchangeStatus;
const PAGE = 8;

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'PANEL KLIENTA',
        banner: true,
        description: '**Chcesz sprawdzić swoje statystyki?**\nZobacz historię wymian, wydane środki i swoje osiągnięcia.',
        lines: [quote('🔒', 'Wszystkie informacje widzisz **tylko Ty**')],
      }),
    ],
    components: [
      row(
        select('cp:menu', '📂 Wybierz, co chcesz zobaczyć', [
          { label: 'Mój profil', value: 'profile', emoji: '👤', description: 'Statystyki, ranga i postęp' },
          { label: 'Historia wymian', value: 'history', emoji: '📜', description: 'Wszystkie Twoje wymiany' },
          { label: 'Moje wymiany', value: 'active', emoji: '💱', description: 'Wymiany w trakcie realizacji' },
          { label: 'Ranking klientów', value: 'ranking', emoji: '🏆', description: 'Top klientów serwera' },
          { label: 'Moje zniżki', value: 'discounts', emoji: '🎁', description: 'Dostępne kody rabatowe' },
        ]),
      ),
    ],
  };
}

async function stats(guildId, userId) {
  return (await User.findOne({ guildId, userId }).lean()) || { exchangesCount: 0, volume: 0, reviewsCount: 0, legitChecksCount: 0, huntPoints: 0, level: 0, xp: 0 };
}

async function profile(guild, cfg, user) {
  const s = await stats(guild.id, user.id);
  const rank = rankFor(cfg, s);
  const { next, progress } = nextRank(cfg, s);
  const member = guild.members.cache.get(user.id);
  const nextLines = next
    ? [
        line('⏭️', 'Kolejna ranga', `${next.emoji} ${next.name}`),
        `> ${bar(progress, 1)} \`${percent(Math.round(progress * 100))}\``,
        next.minExchanges ? quote('🔁', `Wymiany: \`${s.exchangesCount}/${next.minExchanges}\``) : null,
        next.minVolume ? quote('💰', `Wartość: \`${money(s.volume, baseCurrency)} / ${money(next.minVolume, baseCurrency)}\``) : null,
      ]
    : [quote('👑', '**Masz najwyższą rangę!**')];
  return {
    embeds: [
      embed(cfg, {
        emoji: '👤',
        section: 'MÓJ PROFIL',
        thumbnail: user.displayAvatarURL({ size: 128 }),
        blocks: [
          [
            line('🏷️', 'Nick', member?.displayName || user.username),
            line('🆔', 'ID', user.id),
            line('💱', 'Wykonane wymiany', s.exchangesCount),
            line('💰', 'Łączna wartość', money(s.volume, baseCurrency)),
            line('⭐', 'Wystawione opinie', s.reviewsCount),
            line('✅', 'Legit checki', s.legitChecksCount),
            line('🎖️', 'Ranga', rank ? `${rank.emoji} ${rank.name}` : 'Brak'),
          ],
          nextLines,
        ],
      }),
    ],
    flags: EPHEMERAL,
  };
}

async function history(guild, cfg, user, page = 0) {
  const filter = { guildId: guild.id, userId: user.id };
  const total = await Exchange.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  page = Math.min(Math.max(0, page), pages - 1);
  const list = await Exchange.find(filter).sort({ createdAt: -1 }).skip(page * PAGE).limit(PAGE).lean();
  const fields = list.map((e) => ({
    name: `${STATUS[e.status].emoji} ${num(e.number)} ︲ ${e.platformName}`,
    value: [
      `> 📅 ${ts(e.createdAt, 'd')} ︲ 💸 \`${money(e.amount, e.currency)}\` → \`${money(e.receiveAmount, e.receiveCurrency)}\``,
      `> 📊 \`${STATUS[e.status].label}\` ︲ 🙋 ${e.assignedTo ? `<@${e.assignedTo}>` : '`—`'}`,
    ].join('\n'),
  }));
  return {
    embeds: [
      embed(cfg, {
        emoji: '📜',
        section: 'HISTORIA WYMIAN',
        description: total ? `Łącznie wymian: **${total}** ︲ strona **${page + 1}/${pages}**` : 'Nie masz jeszcze żadnych wymian. Czas to zmienić! ❄️',
        fields,
      }),
    ],
    components: total > PAGE ? [row(btn(`cp:hist:${page - 1}`, 'Poprzednia', '◀️', 'secondary', page === 0), btn(`cp:hist:${page + 1}`, 'Następna', '▶️', 'secondary', page >= pages - 1))] : [],
    flags: EPHEMERAL,
  };
}

async function active(guild, cfg, user) {
  const list = await Exchange.find({ guildId: guild.id, userId: user.id, status: { $in: ['pending', 'in_progress', 'awaiting_confirmation'] } })
    .sort({ createdAt: -1 })
    .lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '💱',
        section: 'MOJE WYMIANY',
        description: list.length ? 'Wymiany w trakcie realizacji:' : 'Nie masz otwartych wymian.',
        lines: list.map((e) => `> ${STATUS[e.status].emoji} **${num(e.number)}** ︲ ${e.platformName} ︲ \`${money(e.amount, e.currency)}\` ︲ ${e.channelId ? `<#${e.channelId}>` : '`kanał zamknięty`'}`),
      }),
    ],
    components: list.length ? [] : [row(btn('ex:start', 'Rozpocznij wymianę', '💱', 'success'))],
    flags: EPHEMERAL,
  };
}

async function ranking(guild, cfg, user) {
  const top = await User.find({ guildId: guild.id, exchangesCount: { $gt: 0 } }).sort({ volume: -1, exchangesCount: -1 }).limit(10).lean();
  const medals = ['🥇', '🥈', '🥉'];
  const me = await User.findOne({ guildId: guild.id, userId: user.id }).lean();
  const position = me?.exchangesCount ? (await User.countDocuments({ guildId: guild.id, volume: { $gt: me.volume } })) + 1 : null;
  return {
    embeds: [
      embed(cfg, {
        emoji: '🏆',
        section: 'RANKING KLIENTÓW',
        color: theme.colors.gold,
        description: top.length ? null : 'Ranking jest jeszcze pusty.',
        lines: top.map((u, i) => {
          const r = rankFor(cfg, u);
          return `> ${medals[i] || `\`${i + 1}.\``} <@${u.userId}> ︲ \`${money(u.volume, baseCurrency)}\` ︲ ${u.exchangesCount} wymian ${r ? `︲ ${r.emoji}` : ''}`;
        }),
        blocks: [position ? quote('📍', `Twoje miejsce: **${position}**`) : quote('📍', 'Zrealizuj wymianę, aby pojawić się w rankingu')],
      }),
    ],
    flags: EPHEMERAL,
    allowedMentions: { parse: [] },
  };
}

async function myDiscounts(guild, cfg, user) {
  const list = await discounts.availableFor(guild.id, user.id);
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎁',
        section: 'MOJE ZNIŻKI',
        color: theme.colors.gold,
        description: list.length ? 'Kody, które możesz teraz wykorzystać w formularzu wymiany:' : 'Nie masz obecnie dostępnych kodów rabatowych.',
        fields: list.slice(0, 20).map((d) => ({ name: `🎁 ${d.code}${d.allowedUsers?.length ? ' ︲ tylko dla Ciebie' : ''}`, value: discounts.describe(d, cfg.platforms).join('\n') })),
      }),
    ],
    flags: EPHEMERAL,
  };
}

const VIEWS = { profile, history, active, ranking, discounts: myDiscounts };

module.exports = { buildPanel, VIEWS, history, profile, ranking };
