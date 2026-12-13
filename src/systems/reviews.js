// ⭐ Opinie klientów
const { Review, User } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, modal, sendTo, getChannel } = require('../utils/discord');
const { num, stars, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { assertNotBlacklisted } = require('./blacklist');

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '⭐',
        section: 'WYSTAW OPINIĘ',
        color: theme.colors.gold,
        banner: true,
        description:
          'Wystawiając nam opinię, pomagasz innym klientom poznać jakość naszej obsługi.\n**Będziemy wdzięczni za każdą szczerą opinię!**',
      }),
    ],
    components: [row(btn('rv:open', 'Wystaw opinię', '📝', 'primary'))],
  };
}

function reviewModal() {
  return modal('rv:form', '⭐ Wystaw opinię', [
    {
      id: 'rating',
      type: 'select',
      label: 'Ocena',
      options: [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: String(n) })),
    },
    { id: 'content', label: 'Twoja opinia', style: 'paragraph', min: 10, max: 800, placeholder: 'Jak oceniasz naszą obsługę?' },
    { id: 'suggestion', label: 'Sugestia dla nas (opcjonalnie)', style: 'paragraph', required: false, max: 400, placeholder: 'Co możemy poprawić?' },
  ]);
}

async function assertCanReview(guildId, cfg, userId) {
  await assertNotBlacklisted(guildId, userId);
  const hours = cfg.settings?.reviewCooldownHours ?? 24;
  if (!hours) return;
  const u = await User.findOne({ guildId, userId }).select('lastReviewAt').lean();
  if (u?.lastReviewAt && Date.now() - u.lastReviewAt.getTime() < hours * 3600000) {
    const next = Math.floor((u.lastReviewAt.getTime() + hours * 3600000) / 1000);
    throw new UserError(`Kolejną opinię możesz wystawić <t:${next}:R>.`);
  }
}

function reviewEmbed(cfg, r) {
  return embed(cfg, {
    emoji: '⭐',
    section: `OPINIA ${num(r.number)}`,
    color: r.rating >= 4 ? theme.colors.gold : r.rating === 3 ? theme.colors.primary : theme.colors.danger,
    lines: [line('👤', 'Klient', `<@${r.userId}>`, { code: false }), line('🌟', 'Ocena', `${stars(r.rating)} ${r.rating}/5`, { code: false }), quote('💬', `*${r.content}*`)],
  });
}

async function create(guild, cfg, userId, { rating, content, suggestion }) {
  await assertCanReview(guild.id, cfg, userId);
  const n = Number(rating);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new UserError('Wybierz ocenę od 1 do 5.');
  const text = clean(content);
  if (text.length < 10) throw new UserError('Opinia musi mieć co najmniej 10 znaków.');
  const number = await nextNumber(guild.id, 'review');
  const review = await Review.create({ guildId: guild.id, number, userId, rating: n, content: text.slice(0, 800), suggestion: clean(suggestion).slice(0, 400) });
  await User.updateOne({ guildId: guild.id, userId }, { $inc: { reviewsCount: 1 }, $set: { lastReviewAt: new Date() } }, { upsert: true });
  const msg = await sendTo(guild, cfg, 'reviews', { embeds: [reviewEmbed(cfg, review)], allowedMentions: { users: [userId] } });
  if (msg) await Review.updateOne({ _id: review._id }, { $set: { messageId: msg.id } });
  if (review.suggestion) {
    await sendTo(guild, cfg, 'staffQueue', {
      embeds: [embed(cfg, { emoji: '💡', section: `SUGESTIA Z OPINII ${num(number)}`, color: theme.colors.info, lines: [line('👤', 'Od', `<@${userId}>`, { code: false }), quote('💡', review.suggestion)] })],
      allowedMentions: { parse: [] },
    });
  }
  return review;
}

async function hide(guild, cfg, number, actorId) {
  const r = await Review.findOneAndUpdate({ guildId: guild.id, number, hidden: false }, { $set: { hidden: true } }, { returnDocument: 'after' });
  if (!r) throw new UserError('Nie znaleziono widocznej opinii o tym numerze.');
  const ch = getChannel(guild, cfg, 'reviews');
  const msg = r.messageId && (await ch?.messages.fetch(r.messageId).catch(() => null));
  await msg?.delete().catch(() => {});
  await audit(guild, actorId, `Ukryto opinię ${num(r.number)}`, r.content.slice(0, 200), { target: `<@${r.userId}>` });
  return r;
}

module.exports = { buildPanel, reviewModal, assertCanReview, create, hide };
