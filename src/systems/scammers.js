// 🚫 Oszuści: zgłoszenie z dowodami → weryfikacja moderatora → publikacja (bez danych prywatnych)
const { ScamReport } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, modal, sendTo, getChannel } = require('../utils/discord');
const { num, ts, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const blacklist = require('./blacklist');

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🚫',
        section: 'OSZUŚCI',
        color: theme.colors.danger,
        banner: true,
        description: 'Tu publikujemy **zweryfikowane** zgłoszenia oszustów. Zostałeś oszukany? Zgłoś to – moderacja sprawdzi dowody przed publikacją.',
        lines: [
          quote('📎', 'Zgłoszenie **wymaga dowodów** (linki do zrzutów ekranu / nagrań)'),
          quote('🛡️', 'Publikujemy dopiero po **weryfikacji** przez moderację'),
          quote('🔒', 'Nie publikujemy danych osobowych ani prywatnych informacji'),
        ],
      }),
    ],
    components: [row(btn('sc:report', 'Zgłoś oszusta', '🚨', 'danger'))],
  };
}

function reportModal() {
  return modal('sc:form', '🚨 Zgłoś oszusta', [
    { id: 'suspect', type: 'user', label: 'Kto Cię oszukał?' },
    { id: 'description', label: 'Co się stało?', style: 'paragraph', min: 20, max: 1000 },
    { id: 'evidence', label: 'Dowody (linki, każdy w nowej linii)', style: 'paragraph', max: 1000, placeholder: 'https://…' },
  ]);
}

const URL_RE = /https?:\/\/[^\s<>]+/g;

function staffView(cfg, r) {
  const colors = { pending: theme.colors.warning, approved: theme.colors.danger, rejected: theme.colors.neutral };
  return {
    embeds: [
      embed(cfg, {
        emoji: '🚨',
        section: `ZGŁOSZENIE OSZUSTA ${num(r.number)}`,
        color: colors[r.status],
        blocks: [
          [line('👤', 'Zgłaszający', `<@${r.reporterId}>`, { code: false }), line('🎯', 'Zgłoszony', `<@${r.suspectId}> (\`${r.suspectId}\`)`, { code: false }), line('📅', 'Data', ts(r.createdAt), { code: false })],
          [`>>> ${r.description}`],
          ['> **📎 Dowody:**', ...r.evidence.map((u, i) => `> ${i + 1}. ${u}`)],
          r.status !== 'pending'
            ? [line('📊', 'Decyzja', r.status === 'approved' ? '✅ Opublikowano' : '❌ Odrzucono'), line('🛡️', 'Weryfikował', `<@${r.reviewedBy}>`, { code: false }), r.reviewNote ? line('📝', 'Uwagi', r.reviewNote) : null]
            : null,
        ],
      }),
    ],
    components: r.status === 'pending' ? [row(btn(`sc:approve:${r._id}`, 'Zweryfikuj i opublikuj', '✅', 'success'), btn(`sc:reject:${r._id}`, 'Odrzuć', '❌', 'danger'))] : [],
    allowedMentions: { parse: [] },
  };
}

async function create(guild, cfg, reporter, { suspect, description, evidence }) {
  if (!suspect) throw new UserError('Wskaż osobę, którą zgłaszasz.');
  if (suspect.id === reporter.id) throw new UserError('Nie możesz zgłosić samego siebie.');
  const links = [...new Set(String(evidence).match(URL_RE) || [])].slice(0, 10);
  if (!links.length) throw new UserError('Dodaj co najmniej jeden link do dowodu (zrzut ekranu, nagranie).');
  if (await ScamReport.exists({ guildId: guild.id, reporterId: reporter.id, suspectId: suspect.id, status: 'pending' })) {
    throw new UserError('Twoje zgłoszenie tej osoby czeka już na weryfikację.');
  }
  const number = await nextNumber(guild.id, 'scam');
  const r = await ScamReport.create({ guildId: guild.id, number, reporterId: reporter.id, suspectId: suspect.id, description: clean(description).slice(0, 1000), evidence: links });
  const msg = await sendTo(guild, cfg, 'staffQueue', staffView(cfg, r));
  if (msg) await ScamReport.updateOne({ _id: r._id }, { $set: { staffMessageId: msg.id } });
  await audit(guild, reporter.id, `Zgłoszenie oszusta ${num(number)}`, '', { target: `<@${suspect.id}>` });
  return r;
}

function approveModal(r) {
  return modal(`sc:approveform:${r._id}`, `Publikacja ${num(r.number)}`, [
    { id: 'summary', label: 'Publiczny opis (bez danych prywatnych)', style: 'paragraph', min: 10, max: 500 },
    {
      id: 'blacklist',
      type: 'select',
      label: 'Dodać do blacklisty?',
      options: [
        { label: 'Tak – dodaj do blacklisty', value: 'yes', emoji: '🚨' },
        { label: 'Nie', value: 'no', emoji: '➖' },
      ],
    },
  ]);
}

async function review(guild, cfg, id, actorId, approve, { summary = '', note = '', addToBlacklist = false } = {}) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) throw new UserError('Nieprawidłowe zgłoszenie.');
  const r = await ScamReport.findOneAndUpdate(
    { _id: id, guildId: guild.id, status: 'pending' },
    { $set: { status: approve ? 'approved' : 'rejected', reviewedBy: actorId, publicSummary: clean(summary).slice(0, 500), reviewNote: clean(note).slice(0, 300) } },
    { returnDocument: 'after' },
  );
  if (!r) throw new UserError('To zgłoszenie zostało już rozpatrzone.');
  const q = getChannel(guild, cfg, 'staffQueue');
  const sm = r.staffMessageId && (await q?.messages.fetch(r.staffMessageId).catch(() => null));
  await sm?.edit(staffView(cfg, r)).catch(() => {});
  if (approve) {
    const msg = await sendTo(guild, cfg, 'scammers', {
      embeds: [
        embed(cfg, {
          emoji: '🚫',
          section: `OSZUST ${num(r.number)}`,
          color: theme.colors.danger,
          lines: [
            line('👤', 'Użytkownik', `<@${r.suspectId}>`, { code: false }),
            line('🆔', 'ID', r.suspectId),
            quote('📝', r.publicSummary),
            line('🛡️', 'Zweryfikował', `<@${actorId}>`, { code: false }),
            line('📅', 'Data', ts(new Date()), { code: false }),
          ],
          footer: `${cfg.branding.footer} ︲ zgłoszenie zweryfikowane przez moderację`,
        }),
      ],
      allowedMentions: { parse: [] },
    });
    if (msg) await ScamReport.updateOne({ _id: r._id }, { $set: { publishedMessageId: msg.id } });
    if (addToBlacklist) await blacklist.add(guild, cfg, r.suspectId, `Oszustwo – zgłoszenie ${num(r.number)}`, actorId);
  }
  const reporter = await guild.client.users.fetch(r.reporterId).catch(() => null);
  await reporter
    ?.send({
      embeds: [
        embed(cfg, {
          emoji: approve ? '✅' : '❄️',
          section: `ZGŁOSZENIE ${num(r.number)}`,
          description: approve ? 'Twoje zgłoszenie zostało **zweryfikowane i opublikowane**. Dziękujemy!' : `Twoje zgłoszenie zostało **odrzucone**.${note ? `\n> 📝 ${note}` : ''}`,
        }),
      ],
    })
    .catch(() => {});
  await audit(guild, actorId, `Zgłoszenie oszusta ${num(r.number)}: ${approve ? 'opublikowano' : 'odrzucono'}`, approve ? summary : note, { target: `<@${r.suspectId}>` });
  return r;
}

module.exports = { buildPanel, reportModal, create, approveModal, review, staffView };
