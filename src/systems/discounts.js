const { Discount } = require('../models');
const { embed, line, theme } = require('../utils/embeds');
const { btn, row } = require('../utils/discord');
const { UserError } = require('../utils/reply');
const { money, percent, ts } = require('../utils/format');
const { baseCurrency } = require('../config/bot');

const valueLabel = (d) => (d.type === 'percent' ? `−${percent(d.value)} prowizji` : `−${money(d.value, baseCurrency)} prowizji`);

function usedBy(d, userId) {
  return (d.usage || []).filter((u) => u.userId === userId && u.status !== 'released').length;
}

/** Sprawdza kod dla klienta i platformy. Zwraca dokument albo rzuca UserError z powodem. */
async function findUsable(guildId, code, userId, platformKey) {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return null;
  const d = await Discount.findOne({ guildId, code: c }).lean();
  if (!d || !d.active) throw new UserError(`Kod **${c}** nie istnieje lub jest nieaktywny.`);
  if (d.expiresAt && d.expiresAt < new Date()) throw new UserError(`Kod **${c}** wygasł.`);
  if (d.maxUses && d.uses >= d.maxUses) throw new UserError(`Kod **${c}** został już wykorzystany maksymalną liczbę razy.`);
  if (d.allowedUsers?.length && !d.allowedUsers.includes(userId)) throw new UserError(`Kod **${c}** nie jest przypisany do Ciebie.`);
  if (d.platforms?.length && platformKey && !d.platforms.includes(platformKey)) throw new UserError(`Kod **${c}** nie działa dla tej platformy.`);
  if (d.perUser && usedBy(d, userId) >= d.perUser) throw new UserError(`Wykorzystałeś już kod **${c}**.`);
  return d;
}

/** Atomowo rezerwuje użycie kodu dla wymiany (limit ogólny i na osobę sprawdzany w bazie). */
async function reserve(discount, userId, exchange, savedAmount, session) {
  const res = await Discount.findOneAndUpdate(
    {
      _id: discount._id,
      active: true,
      $expr: {
        $and: [
          { $or: [{ $eq: ['$maxUses', 0] }, { $lt: ['$uses', '$maxUses'] }] },
          {
            $or: [
              { $eq: ['$perUser', 0] },
              {
                $lt: [
                  { $size: { $filter: { input: '$usage', cond: { $and: [{ $eq: ['$$this.userId', userId] }, { $ne: ['$$this.status', 'released'] }] } } } },
                  '$perUser',
                ],
              },
            ],
          },
        ],
      },
    },
    { $inc: { uses: 1 }, $push: { usage: { userId, exchangeId: exchange._id, exchangeNumber: exchange.number, amount: savedAmount, status: 'reserved' } } },
    { session, returnDocument: 'after' },
  );
  if (!res) throw new UserError(`Kod **${discount.code}** właśnie się wyczerpał.`);
  return res;
}

/** Zwalnia rezerwację po anulowaniu wymiany. */
async function release(guildId, code, exchangeId, session = null) {
  if (!code) return;
  await Discount.updateOne(
    { guildId, code, usage: { $elemMatch: { exchangeId, status: 'reserved' } } },
    { $inc: { uses: -1 }, $set: { 'usage.$.status': 'released' } },
    { session },
  );
}

/** Oznacza użycie jako wykorzystane po zrealizowaniu wymiany. */
async function markUsed(guildId, code, exchangeId, session = null) {
  if (!code) return;
  await Discount.updateOne({ guildId, code, usage: { $elemMatch: { exchangeId, status: 'reserved' } } }, { $set: { 'usage.$.status': 'used' } }, { session });
}

/** Kody, które klient może teraz użyć. */
async function availableFor(guildId, userId) {
  const now = new Date();
  const list = await Discount.find({
    guildId,
    active: true,
    $and: [{ $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }, { $or: [{ public: true, allowedUsers: { $size: 0 } }, { allowedUsers: userId }] }],
  }).lean();
  return list.filter((d) => (!d.maxUses || d.uses < d.maxUses) && (!d.perUser || usedBy(d, userId) < d.perUser));
}

function describe(d, platformsCfg = []) {
  const names = (d.platforms || []).map((k) => platformsCfg.find((p) => p.key === k)?.name || k);
  return [
    line('🏷️', 'Rabat', valueLabel(d)),
    line('🔁', 'Użycia', d.maxUses ? `${d.uses}/${d.maxUses}` : `${d.uses} (bez limitu)`),
    line('⏳', 'Ważny do', d.expiresAt ? ts(d.expiresAt) : 'Bez limitu', { code: !d.expiresAt }),
    line('💠', 'Platformy', names.length ? names.join(', ') : 'Wszystkie'),
  ];
}

async function buildPanel(guild, cfg) {
  const now = new Date();
  const list = (
    await Discount.find({ guildId: guild.id, active: true, public: true, allowedUsers: { $size: 0 }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean()
  ).filter((d) => !d.maxUses || d.uses < d.maxUses);
  const fields = list.map((d) => ({ name: `🎁 ${d.code}${d.description ? ` ︲ ${d.description}` : ''}`, value: describe(d, cfg.platforms).join('\n') }));
  return {
    embeds: [
      embed(cfg, {
        emoji: '🚀',
        section: 'ZNIŻKI',
        color: theme.colors.gold,
        banner: true,
        description: list.length
          ? 'Aktywne kody rabatowe – wpisz kod w formularzu wymiany, a prowizja spadnie automatycznie.'
          : 'Obecnie nie ma publicznych kodów rabatowych. Zaglądaj tu podczas eventów! ❄️',
        fields,
      }),
    ],
    components: [row(btn('dc:check', 'Sprawdź kod', '🔍', 'secondary'))],
  };
}

module.exports = { findUsable, reserve, release, markUsed, availableFor, describe, valueLabel, buildPanel, usedBy };
