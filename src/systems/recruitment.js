// 📝 Rekrutacja: formularz → administracja → decyzja (DM do kandydata)
const { Ticket } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, modal, sendTo, getChannel } = require('../utils/discord');
const { num, ts, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { assertNotBlacklisted } = require('./blacklist');

const positions = (cfg) =>
  String(cfg.settings?.recruitmentPositions || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 25);

function buildPanel(guild, cfg) {
  const list = positions(cfg);
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎄',
        section: 'REKRUTACJA',
        banner: true,
        description: 'Chcesz dołączyć do naszego zespołu? **Wypełnij formularz** – administracja odpowie Ci w wiadomości prywatnej.',
        lines: [list.length ? quote('💼', `Szukamy: ${list.map((p) => `\`${p}\``).join(', ')}`) : null, quote('📩', 'Odpowiedź otrzymasz na DM – nie blokuj wiadomości prywatnych')],
      }),
    ],
    components: [row(btn('rc:apply', 'Aplikuj', '📝', 'primary'))],
  };
}

function applyModal(cfg) {
  const list = positions(cfg);
  return modal('rc:form', '📝 Rekrutacja', [
    { id: 'nick', label: 'Nick', max: 40 },
    { id: 'age', label: 'Wiek (opcjonalnie)', required: false, max: 3, placeholder: 'np. 18' },
    { id: 'experience', label: 'Doświadczenie', style: 'paragraph', max: 800, placeholder: 'Gdzie i czym się zajmowałeś?' },
    list.length
      ? { id: 'position', type: 'select', label: 'Stanowisko', options: list.map((p) => ({ label: p, value: p.slice(0, 100) })) }
      : { id: 'position', label: 'Stanowisko', max: 60 },
    { id: 'why', label: 'Dlaczego chcesz dołączyć?', style: 'paragraph', max: 800 },
  ]);
}

function render(cfg, app) {
  const a = app.answers instanceof Map ? Object.fromEntries(app.answers) : app.answers || {};
  const colors = { pending: theme.colors.warning, accepted: theme.colors.success, rejected: theme.colors.danger };
  const labels = { pending: '⏳ Oczekuje na decyzję', accepted: '✅ Przyjęte', rejected: '❌ Odrzucone' };
  return {
    embeds: [
      embed(cfg, {
        emoji: '📝',
        section: `ZGŁOSZENIE REKRUTACYJNE ${num(app.number)}`,
        color: colors[app.status] || theme.colors.primary,
        blocks: [
          [
            line('👤', 'Kandydat', `<@${app.ownerId}>`, { code: false }),
            line('🏷️', 'Nick', a.nick),
            line('🎂', 'Wiek', a.age || 'Nie podano'),
            line('💼', 'Stanowisko', a.position),
            line('📅', 'Wysłano', ts(app.createdAt), { code: false }),
          ],
          ['> **🧠 Doświadczenie:**', `>>> ${a.experience || '—'}`],
          ['> **❓ Dlaczego chce dołączyć:**', `>>> ${a.why || '—'}`],
          [line('📊', 'Status', labels[app.status]), app.claimedBy ? line('🛡️', 'Rozpatrzył', `<@${app.claimedBy}>`, { code: false }) : null, app.reason ? line('📝', 'Uwagi', app.reason) : null],
        ],
      }),
    ],
    components:
      app.status === 'pending'
        ? [row(btn(`rc:accept:${app._id}`, 'Przyjmij', '✅', 'success'), btn(`rc:reject:${app._id}`, 'Odrzuć', '❌', 'danger'))]
        : [],
    allowedMentions: { parse: [] },
  };
}

async function create(guild, cfg, user, input) {
  await assertNotBlacklisted(guild.id, user.id);
  if (await Ticket.exists({ guildId: guild.id, type: 'recruitment', ownerId: user.id, status: 'pending' })) {
    throw new UserError('Masz już zgłoszenie oczekujące na decyzję.');
  }
  if (input.age && !/^\d{1,3}$/.test(input.age)) throw new UserError('Wiek podaj jako liczbę (lub zostaw puste).');
  const list = positions(cfg);
  if (list.length && !list.includes(input.position)) throw new UserError('Wybierz stanowisko z listy.');
  const number = await nextNumber(guild.id, 'recruitment');
  const answers = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, clean(v).slice(0, 800)]));
  const app = await Ticket.create({ guildId: guild.id, number, type: 'recruitment', category: answers.position || 'inne', ownerId: user.id, answers, status: 'pending' });
  const msg = await sendTo(guild, cfg, 'staffQueue', render(cfg, app));
  if (!msg) {
    await Ticket.deleteOne({ _id: app._id });
    throw new UserError('Rekrutacja jest chwilowo niedostępna (brak kanału zgłoszeń). Powiadom administrację.');
  }
  await Ticket.updateOne({ _id: app._id }, { $set: { channelId: msg.channelId, messageId: msg.id } });
  await audit(guild, user.id, `Zgłoszenie rekrutacyjne ${num(number)}`, answers.position);
  return app;
}

async function decide(guild, cfg, id, actorId, accept, note = '') {
  const app = await Ticket.findOneAndUpdate(
    { _id: id, guildId: guild.id, type: 'recruitment', status: 'pending' },
    { $set: { status: accept ? 'accepted' : 'rejected', claimedBy: actorId, closedAt: new Date(), closedBy: actorId, reason: note } },
    { returnDocument: 'after' },
  );
  if (!app) throw new UserError('To zgłoszenie zostało już rozpatrzone.');
  const ch = getChannel(guild, cfg, 'staffQueue');
  const msg = app.messageId && (await ch?.messages.fetch(app.messageId).catch(() => null));
  await msg?.edit(render(cfg, app)).catch(() => {});
  const user = await guild.client.users.fetch(app.ownerId).catch(() => null);
  await user
    ?.send({
      embeds: [
        embed(cfg, {
          emoji: accept ? '🎉' : '❄️',
          section: 'REKRUTACJA',
          color: accept ? theme.colors.success : theme.colors.danger,
          description: accept
            ? `Gratulacje! Twoje zgłoszenie **${num(app.number)}** zostało **przyjęte**. Administracja wkrótce się z Tobą skontaktuje.`
            : `Twoje zgłoszenie **${num(app.number)}** zostało **odrzucone**. Dziękujemy za chęć dołączenia!`,
          lines: [note ? quote('📝', note) : null],
        }),
      ],
    })
    .catch(() => {});
  await audit(guild, actorId, `Rekrutacja ${num(app.number)}: ${accept ? 'przyjęto' : 'odrzucono'}`, note, { target: `<@${app.ownerId}>` });
  return app;
}

module.exports = { buildPanel, applyModal, create, decide, render };
