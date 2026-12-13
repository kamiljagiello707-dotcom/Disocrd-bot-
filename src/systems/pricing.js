// Kursy, prowizje i wyliczanie kwot. Wszystko na podstawie konfiguracji administratora.
const { Rate, Commission } = require('../models');
const { platformOf } = require('../database/guildConfig');
const { baseCurrency } = require('../config/bot');
const { money, percent, rateStr } = require('../utils/format');
const { UserError } = require('../utils/reply');

function currencies(platform, direction) {
  return direction === 'sell' ? { give: platform.currency, get: baseCurrency } : { give: baseCurrency, get: platform.currency };
}

/** Oferta (kurs + prowizja) dla platformy i kierunku albo null, gdy niedostępna. */
async function getOffer(cfg, platformKey, direction) {
  const platform = platformOf(cfg, platformKey);
  if (!platform || !platform.enabled) return null;
  const [rate, commission] = await Promise.all([
    Rate.findOne({ guildId: cfg.guildId, platform: platformKey, direction }).lean(),
    Commission.findOne({ guildId: cfg.guildId, platform: platformKey, direction }).lean(),
  ]);
  if (!rate) return null;
  return {
    platform,
    direction,
    rate: rate.rate,
    commission: commission || { percent: 0, fixed: 0, minAmount: 0, maxAmount: 0, conditions: '' },
    ...currencies(platform, direction),
  };
}

/** Czy Happy Hour obejmuje platformę – zwraca stawkę albo null. */
function happyHourPercent(cfg, platformKey) {
  const hh = cfg.happyHour;
  if (!hh?.active) return null;
  const list = hh.activePlatforms || [];
  if (list.length && !list.includes(platformKey)) return null;
  return hh.activePercent;
}

/**
 * Wylicza wymianę. amount w groszach waluty, którą oddaje klient.
 * discount: dokument Discount (opcjonalnie).
 */
function calculate(cfg, offer, amount, discount = null) {
  const c = offer.commission;
  if (c.minAmount && amount < c.minAmount) throw new UserError(`Minimalna kwota wymiany to **${money(c.minAmount, offer.give)}**.`);
  if (c.maxAmount && amount > c.maxAmount) throw new UserError(`Maksymalna kwota wymiany to **${money(c.maxAmount, offer.give)}**.`);

  const hh = happyHourPercent(cfg, offer.platform.key);
  const pct = hh ?? c.percent;
  const fixed = c.fixed || 0;
  const base = Math.round((amount * pct) / 100) + fixed;
  let commissionAmount = base;
  let effectivePercent = pct;
  if (discount) {
    if (discount.type === 'percent') {
      effectivePercent = Math.max(0, pct - discount.value);
      commissionAmount = Math.round((amount * effectivePercent) / 100) + fixed;
    } else {
      commissionAmount = Math.max(0, base - discount.value);
    }
  }
  commissionAmount = Math.min(commissionAmount, amount);
  const discountAmount = Math.max(0, base - commissionAmount);
  const net = amount - commissionAmount;
  const receiveAmount = Math.floor(net * offer.rate + 1e-7);
  const volume = offer.direction === 'buy' ? amount : receiveAmount;
  return {
    amount,
    percent: pct,
    effectivePercent,
    fixed,
    commissionAmount,
    discountAmount,
    net,
    receiveAmount,
    volume,
    happyHour: hh !== null,
    give: offer.give,
    get: offer.get,
    rate: offer.rate,
  };
}

const rateLine = (offer) => `1 ${offer.give} = ${rateStr(offer.rate)} ${offer.get}`;
const commissionLine = (calc) =>
  `${percent(calc.effectivePercent)}${calc.fixed ? ` + ${money(calc.fixed, calc.give)}` : ''} (${money(calc.commissionAmount, calc.give)})${calc.happyHour ? ' • Happy Hour' : ''}`;

module.exports = { getOffer, calculate, happyHourPercent, currencies, rateLine, commissionLine };
