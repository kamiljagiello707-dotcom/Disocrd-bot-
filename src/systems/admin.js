// ⚙️ Panel administracyjny: przegląd, sekcje konfiguracji, ustawienia w formularzach
const { Exchange, Ticket, MiddlemanRequest, Payout, Discount, Event, LegitCheck, Rate, Commission, AuditLog, Blacklist } = require('../models');
const structure = require('../config/structure');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, select, modal } = require('../utils/discord');
const { money, num, percent, rateStr, ts } = require('../utils/format');
const { baseCurrency } = require('../config/bot');
const { dayRange } = require('../utils/time');
const discounts = require('./discounts');

const SECTIONS = [
  { value: 'overview', label: 'Przegląd', emoji: '📊', description: 'Najważniejsze liczby' },
  { value: 'platforms', label: 'Platformy i metody', emoji: '💠', description: 'Platformy wymiany i metody płatności' },
  { value: 'rates', label: 'Kursy i prowizje', emoji: '💱', description: 'Kursy, prowizje, limity' },
  { value: 'channels', label: 'Kanały', emoji: '📁', description: 'Przypisane kanały' },
  { value: 'roles', label: 'Role i rangi', emoji: '🎭', description: 'Role obsługi i rangi klientów' },
  { value: 'discounts', label: 'Zniżki', emoji: '🎁', description: 'Kody rabatowe' },
  { value: 'events', label: 'Eventy i Happy Hour', emoji: '🎉', description: 'Eventy, polowanie, happy hour' },
  { value: 'payouts', label: 'Wypłaty i legit checki', emoji: '💰', description: 'Wypłaty, LC, blacklista' },
  { value: 'logs', label: 'Ostatnie logi', emoji: '📁', description: 'Ostatnie czynności administracyjne' },
  { value: 'settings', label: 'Ustawienia', emoji: '⚙️', description: 'Limity, raport, anty-spam, poziomy' },
];

const menu = (current) =>
  row(select('adm:section', '⚙️ Wybierz sekcję', SECTIONS.map((s) => ({ ...s, default: s.value === current }))));

const actions = () =>
  row(
    btn('adm:refresh', 'Odśwież panele', '🔄', 'secondary'),
    btn('adm:branding', 'Wygląd', '🎨', 'secondary'),
    btn('adm:settings', 'Ustawienia', '⚙️', 'secondary'),
    btn('adm:rules', 'Regulamin', '📜', 'secondary'),
    btn('adm:reactions', 'Reakcje', '📌', 'secondary'),
  );

async function overview(guild, cfg) {
  const { start, end } = dayRange();
  const [open, today, tickets, mm, payouts, lcToday] = await Promise.all([
    Exchange.aggregate([{ $match: { guildId: guild.id, status: { $in: ['pending', 'in_progress', 'awaiting_confirmation'] } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Exchange.aggregate([{ $match: { guildId: guild.id, status: 'completed', completedAt: { $gte: start, $lt: end } } }, { $group: { _id: null, n: { $sum: 1 }, v: { $sum: '$volume' } } }]),
    Ticket.countDocuments({ guildId: guild.id, type: 'ticket', status: 'open' }),
    MiddlemanRequest.countDocuments({ guildId: guild.id, status: { $in: ['pending', 'assigned', 'in_progress'] } }),
    Payout.countDocuments({ guildId: guild.id, status: { $in: ['pending', 'approved'] } }),
    LegitCheck.countDocuments({ guildId: guild.id, status: 'verified', createdAt: { $gte: start, $lt: end } }),
  ]);
  const o = Object.fromEntries(open.map((x) => [x._id, x.n]));
  return [
    [
      line('⏳', 'Wymiany – oczekujące', o.pending || 0),
      line('🔄', 'Wymiany – w realizacji', o.in_progress || 0),
      line('📨', 'Wymiany – do potwierdzenia', o.awaiting_confirmation || 0),
      line('✅', 'Zrealizowane dziś', `${today[0]?.n || 0} (${money(today[0]?.v || 0, baseCurrency)})`),
      line('⭐', 'Legit checki dziś', lcToday),
    ],
    [line('🎫', 'Otwarte tickety', tickets), line('🤝', 'Aktywny middleman', mm), line('💰', 'Wypłaty do realizacji', payouts), line('🗓️', 'Happy Hour', cfg.happyHour?.active ? `trwa (${percent(cfg.happyHour.activePercent)})` : 'nie')],
  ];
}

async function section(guild, cfg, name) {
  switch (name) {
    case 'platforms':
      return [
        ['> **💠 Platformy**', ...(cfg.platforms.length ? cfg.platforms.map((p) => `> ${p.enabled ? '🟢' : '🔴'} ${p.emoji} **${p.name}** \`${p.key}\` ︲ ${p.currency}`) : ['> `Brak – /platforma dodaj`'])],
        ['> **💳 Metody płatności**', ...(cfg.methods.length ? cfg.methods.map((m) => `> ${m.enabled ? '🟢' : '🔴'} ${m.emoji} **${m.name}** \`${m.key}\``) : ['> `Brak – /metoda dodaj`'])],
        [quote('🛠️', '`/platforma dodaj|edytuj|usun` ︲ `/metoda dodaj|edytuj|usun`')],
      ];
    case 'rates': {
      const [rates, comms] = await Promise.all([Rate.find({ guildId: guild.id }).lean(), Commission.find({ guildId: guild.id }).lean()]);
      const lines = rates.map((r) => {
        const c = comms.find((x) => x.platform === r.platform && x.direction === r.direction);
        const p = cfg.platforms.find((x) => x.key === r.platform);
        return `> ${theme.directions[r.direction].emoji} **${p?.name || r.platform}** ︲ kurs \`${rateStr(r.rate)}\` ︲ prowizja \`${c ? percent(c.percent) : '0%'}\`${c?.minAmount ? ` ︲ min \`${money(c.minAmount, '')}\`` : ''}${c?.maxAmount ? ` ︲ max \`${money(c.maxAmount, '')}\`` : ''}`;
      });
      return [lines.length ? lines : ['> `Brak kursów – /kurs ustaw`'], [quote('🛠️', '`/kurs ustaw|usun` ︲ `/prowizja ustaw|usun` – panel listy prowizji odświeży się sam')]];
    }
    case 'channels':
      return [
        Object.entries(structure.channels).map(([k, d]) => `> ${cfg.channels?.[k] ? `<#${cfg.channels[k]}>` : '`—`'} ︲ ${d.label} \`${k}\``),
        [quote('🛠️', '`/admin kanal` – przypisz kanał ︲ `/setup` – utwórz brakujące')],
      ];
    case 'roles':
      return [
        Object.entries(structure.roles).map(([k, d]) => `> ${cfg.roles?.[k] ? `<@&${cfg.roles[k]}>` : '`—`'} ︲ ${d.label} \`${k}\``),
        ['> **🎖️ Rangi klientów**', ...(cfg.ranks || []).map((r) => `> ${r.emoji} **${r.name}** ︲ od \`${r.minExchanges}\` wymian i \`${money(r.minVolume, baseCurrency)}\`${r.roleId ? ` ︲ <@&${r.roleId}>` : ''}`)],
        [quote('🛠️', '`/admin rola` ︲ `/admin ranga dodaj|usun`')],
      ];
    case 'discounts': {
      const list = await Discount.find({ guildId: guild.id, active: true }).sort({ createdAt: -1 }).limit(15).lean();
      return [
        list.length ? list.map((d) => `> 🎁 **${d.code}** ︲ ${discounts.valueLabel(d)} ︲ \`${d.uses}${d.maxUses ? `/${d.maxUses}` : ''}\` użyć${d.expiresAt ? ` ︲ do ${ts(d.expiresAt, 'd')}` : ''}${d.public ? '' : ' ︲ 🔒'}`) : ['> `Brak aktywnych kodów`'],
        [quote('🛠️', '`/znizka dodaj|edytuj|usun|info|lista`')],
      ];
    }
    case 'events': {
      const evs = await Event.find({ guildId: guild.id, status: { $in: ['planned', 'active'] } }).sort({ startsAt: 1 }).limit(10).lean();
      const hh = cfg.happyHour || {};
      return [
        evs.length ? evs.map((e) => `> ${e.status === 'active' ? '🟢' : '🗓️'} **${num(e.number)} ${e.name}** ︲ ${ts(e.startsAt, 'f')}`) : ['> `Brak eventów`'],
        [
          line('🗓️', 'Happy Hour (harmonogram)', hh.scheduleEnabled ? `${hh.start}–${hh.end}, ${percent(hh.percent)}` : 'wyłączony'),
          line('🦌', 'Polowanie', cfg.hunt?.active ? `trwa (co ${cfg.hunt.intervalMinutes} min)` : 'nie'),
          quote('🛠️', '`/event` ︲ `/zadanie` ︲ `/polowanie` ︲ `/happyhour`'),
        ],
      ];
    }
    case 'payouts': {
      const [p, lc, bl] = await Promise.all([
        Payout.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$status', n: { $sum: 1 }, v: { $sum: '$amount' } } }]),
        LegitCheck.countDocuments({ guildId: guild.id, status: 'verified' }),
        Blacklist.countDocuments({ guildId: guild.id, active: true }),
      ]);
      return [
        p.length ? p.map((x) => `> ${theme.payoutStatus[x._id].emoji} **${theme.payoutStatus[x._id].label}** ︲ \`${x.n}\` ︲ \`${money(x.v, baseCurrency)}\``) : ['> `Brak wypłat`'],
        [line('✅', 'Legit checki', lc), line('🚨', 'Osoby na blackliście', bl), quote('🛠️', '`/wyplata` ︲ `/legitcheck` ︲ `/blacklista`')],
      ];
    }
    case 'logs': {
      const logs = await AuditLog.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(15).lean();
      return [logs.length ? logs.map((l) => `> ${ts(l.createdAt, 'R')} ︲ ${l.actorId === 'system' ? '`System`' : `<@${l.actorId}>`} ︲ ${l.action}`) : ['> `Brak logów`']];
    }
    case 'settings': {
      const s = cfg.settings || {};
      return [
        [
          line('🎫', 'Limit otwartych ticketów', s.maxOpenTickets),
          line('💱', 'Limit otwartych wymian', s.maxOpenExchanges),
          line('🔥', 'Godzina raportu dziennego', s.dailyReportTime),
          line('⭐', 'Odstęp między opiniami', `${s.reviewCooldownHours} h`),
          line('🔒', 'Opóźnienie zamknięcia kanału', `${s.closeDelaySeconds} s`),
          line('💼', 'Stanowiska w rekrutacji', s.recruitmentPositions || 'dowolne'),
        ],
        [
          line('🛡️', 'Anty-spam', s.antiSpam?.enabled ? `${s.antiSpam.maxMessages} wiad./${s.antiSpam.intervalSeconds} s, wyciszenie ${s.antiSpam.timeoutMinutes} min` : 'wyłączony'),
          line('⭐', 'Poziomy', s.levels?.enabled ? `${s.levels.xpMin}–${s.levels.xpMax} XP co ${s.levels.cooldownSeconds} s` : 'wyłączone'),
          line('👋', 'Powitania', s.welcomeEnabled ? 'włączone' : 'wyłączone'),
          quote('🛠️', '`/admin antyspam` ︲ `/admin poziomy` ︲ przycisk **Ustawienia**'),
        ],
      ];
    }
    default:
      return overview(guild, cfg);
  }
}

async function view(guild, cfg, name = 'overview') {
  const s = SECTIONS.find((x) => x.value === name) || SECTIONS[0];
  return {
    embeds: [embed(cfg, { emoji: '⚙️', section: `PANEL ADMINA ︲ ${s.label}`, blocks: await section(guild, cfg, s.value) })],
    components: [menu(s.value), actions()],
    flags: EPHEMERAL,
    allowedMentions: { parse: [] },
  };
}

function brandingModal(cfg) {
  const b = cfg.branding;
  return modal('adm:brandingform', '🎨 Wygląd bota', [
    { id: 'name', label: 'Nazwa w nagłówkach', value: b.name, max: 32 },
    { id: 'emoji', label: 'Emoji nagłówka', value: b.emoji, max: 64 },
    { id: 'color', label: 'Kolor (HEX)', value: `#${b.color.toString(16).padStart(6, '0')}`, max: 7 },
    { id: 'footer', label: 'Stopka', value: b.footer, max: 100 },
    { id: 'banner', label: 'Baner (link do obrazka, opcjonalnie)', value: b.bannerUrl, required: false, max: 300 },
  ]);
}

function settingsModal(cfg) {
  const s = cfg.settings;
  return modal('adm:settingsform', '⚙️ Ustawienia', [
    { id: 'tickets', label: 'Limit otwartych ticketów (1–10)', value: String(s.maxOpenTickets), max: 2 },
    { id: 'exchanges', label: 'Limit otwartych wymian (1–10)', value: String(s.maxOpenExchanges), max: 2 },
    { id: 'report', label: 'Godzina raportu dziennego (GG:MM)', value: s.dailyReportTime, max: 5 },
    { id: 'review', label: 'Odstęp między opiniami (godziny)', value: String(s.reviewCooldownHours), max: 4 },
    { id: 'positions', label: 'Stanowiska w rekrutacji (po przecinku)', value: s.recruitmentPositions, required: false, max: 300 },
  ]);
}

function rulesModal(cfg) {
  return modal('adm:rulesform', '📜 Regulamin', [{ id: 'rules', label: 'Treść regulaminu (Markdown)', style: 'paragraph', value: cfg.settings.rulesText, max: 4000 }]);
}

function reactionsModal(cfg) {
  const p = cfg.reactionPanel || {};
  return modal('adm:reactionsform', '📌 Panel reakcji', [
    { id: 'title', label: 'Tytuł', value: p.title, max: 40 },
    { id: 'description', label: 'Opis', style: 'paragraph', value: p.description, max: 500, required: false },
    {
      id: 'options',
      label: 'Reakcje: emoji | opis (każda w nowej linii)',
      style: 'paragraph',
      max: 1000,
      value: (p.options || []).map((o) => `${o.emoji} | ${o.label}`).join('\n'),
      placeholder: '✅ | Polecam\n❄️ | Szybka obsługa',
    },
  ]);
}

module.exports = { SECTIONS, view, brandingModal, settingsModal, rulesModal, reactionsModal };
