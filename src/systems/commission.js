// 📊 Lista prowizji (panel odświeżany po każdej zmianie) i kalkulator prowizji
const { Rate, Commission } = require('../models');
const { platformOf } = require('../database/guildConfig');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, select, modal } = require('../utils/discord');
const { money, percent, rateStr, clean } = require('../utils/format');
const { fmtDate } = require('../utils/time');
const pricing = require('./pricing');

const DIR = theme.directions;

async function buildListPanel(guild, cfg) {
  const platforms = cfg.platforms.filter((p) => p.enabled);
  const [rates, comms] = await Promise.all([Rate.find({ guildId: guild.id }).lean(), Commission.find({ guildId: guild.id }).lean()]);
  const hh = cfg.happyHour?.active ? cfg.happyHour : null;

  const fields = [];
  for (const p of platforms.slice(0, 24)) {
    const rowsTxt = [];
    for (const dir of ['sell', 'buy']) {
      const r = rates.find((x) => x.platform === p.key && x.direction === dir);
      if (!r) continue;
      const c = comms.find((x) => x.platform === p.key && x.direction === dir) || { percent: 0, fixed: 0 };
      const { give, get } = pricing.currencies(p, dir);
      const hhPct = pricing.happyHourPercent(cfg, p.key);
      const pct = hhPct !== null ? `~~${percent(c.percent)}~~ **${percent(hhPct)}** ❄️` : `\`${percent(c.percent)}\``;
      rowsTxt.push(`> ${DIR[dir].emoji} **${DIR[dir].short}** ︲ kurs \`1 ${give} = ${rateStr(r.rate)} ${get}\` ︲ prowizja ${pct}${c.fixed ? ` + \`${money(c.fixed, give)}\`` : ''}`);
      const limits = [c.minAmount ? `min \`${money(c.minAmount, give)}\`` : null, c.maxAmount ? `max \`${money(c.maxAmount, give)}\`` : null].filter(Boolean);
      if (limits.length) rowsTxt.push(`> ↳ ${limits.join(' ︲ ')}`);
      if (c.conditions) rowsTxt.push(`> ↳ 📝 ${clean(c.conditions)}`);
    }
    fields.push({ name: `${p.emoji} ${p.name} ︲ ${p.currency}`, value: rowsTxt.length ? rowsTxt.join('\n').slice(0, 1024) : '> `Brak aktywnych kursów`' });
  }

  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'LISTA PROWIZJI',
        banner: true,
        description: platforms.length
          ? 'Aktualne kursy, prowizje i limity wymian. Stawki są aktualizowane automatycznie.'
          : 'Administracja nie dodała jeszcze żadnej platformy. Lista pojawi się tu automatycznie.',
        blocks: [
          hh
            ? [
                quote('🗓️', `**Trwa Happy Hour!** Prowizja \`${percent(hh.activePercent)}\`${hh.activePlatforms?.length ? ` dla: ${hh.activePlatforms.map((k) => platformOf(cfg, k)?.name || k).join(', ')}` : ' na wszystkie platformy'}`),
                hh.activeUntil ? quote('⏳', `Do: \`${fmtDate(hh.activeUntil)}\``) : null,
              ]
            : null,
        ],
        fields,
      }),
    ],
    components: [row(btn('cc:open', 'Oblicz prowizję', '🧮', 'primary'), btn('ex:start', 'Rozpocznij wymianę', '💱', 'success'))],
  };
}

function buildCalcPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🏔️',
        section: 'OBLICZ PROWIZJĘ',
        banner: true,
        description: 'Sprawdź, ile otrzymasz, zanim rozpoczniesz wymianę.\nKliknij przycisk, wybierz **platformę**, **kierunek** i wpisz **kwotę**.',
        lines: [quote('💡', 'Wynik liczymy na podstawie aktualnych kursów i prowizji'), quote('🎁', 'Masz kod rabatowy? Wpisz go w kalkulatorze')],
      }),
    ],
    components: [row(btn('cc:open', 'Oblicz prowizję', '🧮', 'primary'))],
  };
}

async function renderCalcStart(cfg, state = {}) {
  const platforms = cfg.platforms.filter((p) => p.enabled);
  const offer = state.platform && state.direction ? await pricing.getOffer(cfg, state.platform, state.direction) : null;
  const warn = state.platform && state.direction && !offer ? quote('⚠️', 'Ten kierunek nie jest obecnie dostępny dla tej platformy.') : null;
  return {
    embeds: [
      embed(cfg, {
        emoji: '🧮',
        section: 'KALKULATOR',
        description: 'Wybierz platformę i kierunek wymiany, a potem kliknij **Wpisz kwotę**.',
        lines: [
          line('💠', 'Platforma', platformOf(cfg, state.platform)?.name),
          line('🔁', 'Kierunek', state.direction ? DIR[state.direction].short : null),
          offer ? line('💱', 'Kurs', pricing.rateLine(offer)) : null,
          warn,
        ],
      }),
    ],
    components: [
      row(select('cc:sel:platform', '💠 Wybierz platformę', platforms.map((p) => ({ label: p.name, value: p.key, emoji: p.emoji, default: state.platform === p.key })))),
      row(select('cc:sel:direction', '🔁 Kierunek wymiany', Object.entries(DIR).map(([k, d]) => ({ label: d.label, value: k, emoji: d.emoji, default: state.direction === k })))),
      row(btn('cc:next', 'Wpisz kwotę', '🧮', 'success', !offer)),
    ],
  };
}

function calcModal(offer, state) {
  return modal(`cc:form:${state.platform}:${state.direction}`, `🧮 ${offer.platform.name} – kalkulator`, [
    { id: 'amount', label: `Kwota (${offer.give})`, placeholder: 'np. 100', max: 20 },
    { id: 'code', label: 'Kod rabatowy (opcjonalnie)', required: false, max: 20 },
  ]);
}

function renderCalcResult(cfg, offer, calc, code) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🧮',
        section: 'WYNIK',
        color: theme.colors.success,
        lines: [
          line('💠', 'Platforma', `${offer.platform.name} • ${DIR[offer.direction].short}`),
          line('💸', 'Kwota początkowa', money(calc.amount, calc.give)),
          line('📉', 'Prowizja', pricing.commissionLine(calc)),
          code ? line('🎁', 'Zniżka', `${code} (−${money(calc.discountAmount, calc.give)})`) : null,
          line('💰', 'Kwota po prowizji', money(calc.net, calc.give)),
          line('💱', 'Kurs', pricing.rateLine(offer)),
          line('🎯', 'Otrzymasz', money(calc.receiveAmount, calc.get)),
        ],
        footer: `${cfg.branding.footer} ︲ wynik orientacyjny – wiąże wyliczenie w zgłoszeniu`,
      }),
    ],
    components: [row(btn('ex:start', 'Rozpocznij wymianę', '💱', 'success'))],
  };
}

module.exports = { buildListPanel, buildCalcPanel, renderCalcStart, calcModal, renderCalcResult };
