// 🤝 Middleman: zgłoszenie → wybór/przypisanie pracownika → realizacja → potwierdzenie obu stron i middlemana
const { MiddlemanRequest } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, select, modal, createPrivateChannel, fetchMember } = require('../utils/discord');
const { num, ts, slug, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { staffRoleIds } = require('../utils/permissions');
const { archiveAndDelete } = require('../utils/closeChannel');
const { assertNotBlacklisted } = require('./blacklist');

const STATUS = theme.middlemanStatus;

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🤝',
        section: 'MIDDLEMAN',
        banner: true,
        description: 'Wymieniasz się z inną osobą i potrzebujesz **zaufanego pośrednika**?\nZgłoś zapotrzebowanie – nasz middleman przeprowadzi transakcję bezpiecznie.',
        lines: [
          quote('👥', 'Wskaż drugą stronę wymiany i opisz, czego dotyczy'),
          quote('🛡️', 'Middleman zostanie przypisany do zgłoszenia'),
          quote('✅', 'Zakończenie potwierdzają **obie strony i middleman**'),
        ],
      }),
    ],
    components: [row(btn('mm:open', 'Zamów middlemana', '🤝', 'primary'))],
  };
}

function requestModal() {
  return modal('mm:form', '🤝 Zamów middlemana', [
    { id: 'other', type: 'user', label: 'Druga strona wymiany' },
    { id: 'subject', label: 'Co jest przedmiotem wymiany?', max: 200, placeholder: 'np. 100 PLN PayPal ↔ konto w grze' },
    { id: 'value', label: 'Wartość wymiany', max: 60, placeholder: 'np. 100 PLN' },
    { id: 'details', label: 'Szczegóły (opcjonalnie)', style: 'paragraph', required: false, max: 1000 },
  ]);
}

/** Członkowie z rolą middlemana (do wyboru w menu). */
function availableMiddlemen(guild, cfg) {
  const roleId = cfg.roles?.middleman;
  const role = roleId && guild.roles.cache.get(roleId);
  if (!role) return [];
  return [...role.members.values()].filter((m) => !m.user.bot).slice(0, 25);
}

function render(guild, cfg, r) {
  const s = STATUS[r.status];
  const id = r._id.toString();
  const c = r.confirmations || {};
  const mark = (d) => (d ? `✅ ${ts(d, 'R')}` : '⏳ `czeka`');
  const final = ['completed', 'cancelled'].includes(r.status);
  const components = [];
  if (!final && r.status === 'pending') {
    const mms = availableMiddlemen(guild, cfg);
    if (mms.length) {
      components.push(row(select(`mm:assign:${id}`, '🛡️ Wybierz dostępnego middlemana', mms.map((m) => ({ label: m.displayName, value: m.id, emoji: '🤝' })))));
    }
  }
  if (!final) {
    components.push(
      row(
        btn(`mm:claim:${id}`, r.assignedTo ? 'Przypisany' : 'Przejmij (middleman)', '📋', 'primary', !!r.assignedTo),
        btn(`mm:start:${id}`, 'Rozpocznij', '▶️', 'secondary', r.status !== 'assigned'),
        btn(`mm:confirm:${id}`, 'Potwierdź zakończenie', '✅', 'success', r.status !== 'in_progress'),
        btn(`mm:cancel:${id}`, 'Anuluj', '❌', 'danger'),
      ),
    );
  }
  components.push(row(btn(`mm:history:${id}`, 'Historia działań', '📜'), ...(final ? [btn(`mm:close:${id}`, 'Zamknij kanał', '🔒', 'danger')] : [])));
  return {
    embeds: [
      embed(cfg, {
        emoji: '🤝',
        section: `MIDDLEMAN ${num(r.number)}`,
        color: s.color,
        blocks: [
          [
            line('👤', 'Zgłaszający', `<@${r.requesterId}>`, { code: false }),
            line('👥', 'Druga strona', `<@${r.otherPartyId}>`, { code: false }),
            line('📦', 'Przedmiot', r.subject),
            line('💰', 'Wartość', r.value),
            r.details ? quote('📝', clean(r.details).slice(0, 800)) : null,
          ],
          [
            line('📊', 'Status', `${s.emoji} ${s.label}`),
            line('🛡️', 'Middleman', r.assignedTo ? `<@${r.assignedTo}>` : null, { code: !r.assignedTo }),
            line('📅', 'Utworzono', ts(r.createdAt), { code: false }),
          ],
          r.status === 'in_progress' || r.status === 'completed'
            ? [`> **Potwierdzenia zakończenia:**`, `> 👤 Zgłaszający: ${mark(c.requester)}`, `> 👥 Druga strona: ${mark(c.otherParty)}`, `> 🛡️ Middleman: ${mark(c.middleman)}`]
            : null,
        ],
      }),
    ],
    components,
  };
}

async function create(guild, cfg, user, { other, subject, value, details }) {
  await assertNotBlacklisted(guild.id, user.id);
  if (!other) throw new UserError('Wskaż drugą stronę wymiany.');
  if (other.id === user.id) throw new UserError('Druga strona musi być inną osobą.');
  if (other.bot) throw new UserError('Druga strona nie może być botem.');
  await assertNotBlacklisted(guild.id, other.id).catch(() => {
    throw new UserError('Druga strona jest na blackliście serwera – nie możemy przeprowadzić tej wymiany.');
  });
  const otherMember = await fetchMember(guild, other.id);
  if (!otherMember) throw new UserError('Druga strona musi być na tym serwerze.');
  const open = await MiddlemanRequest.countDocuments({ guildId: guild.id, requesterId: user.id, status: { $in: ['pending', 'assigned', 'in_progress'] } });
  if (open >= 2) throw new UserError('Masz już 2 otwarte zgłoszenia middlemana.');

  const number = await nextNumber(guild.id, 'middleman');
  const r = await MiddlemanRequest.create({
    guildId: guild.id,
    number,
    requesterId: user.id,
    otherPartyId: other.id,
    subject: clean(subject).slice(0, 200),
    value: clean(value).slice(0, 60),
    details: clean(details).slice(0, 1000),
    history: [{ action: 'Utworzono zgłoszenie', by: user.id }],
  });
  let channel;
  try {
    channel = await createPrivateChannel(guild, {
      name: `🤝・mm-${String(number).padStart(4, '0')}-${slug(user.username, 14)}`,
      parentKey: 'catMiddleman',
      cfg,
      topic: `🤝 Middleman ${num(number)} ︲ ${user.tag} ↔ ${other.tag}`,
      userIds: [user.id, other.id],
      roleIds: staffRoleIds(cfg, 'middleman'),
    });
  } catch (e) {
    await MiddlemanRequest.updateOne({ _id: r._id }, { $set: { status: 'cancelled' }, $push: { history: { action: 'Błąd tworzenia kanału', by: 'system' } } });
    throw e;
  }
  r.channelId = channel.id;
  const msg = await channel.send(render(guild, cfg, r));
  await MiddlemanRequest.updateOne({ _id: r._id }, { $set: { channelId: channel.id, messageId: msg.id } });
  channel.send({ content: [`<@${user.id}>`, `<@${other.id}>`, ...staffRoleIds(cfg, 'middleman').map((x) => `<@&${x}>`)].join(' ') }).catch(() => {});
  await audit(guild, user.id, `Zgłoszenie middlemana ${num(number)}`, `${r.subject} (${r.value})`, { target: `<#${channel.id}>` });
  return { request: r, channel };
}

async function load(id, guildId) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) throw new UserError('Nieprawidłowe zgłoszenie.');
  const r = await MiddlemanRequest.findOne({ _id: id, guildId });
  if (!r) throw new UserError('Nie znaleziono zgłoszenia.');
  return r;
}

async function refresh(guild, cfg, r) {
  const ch = guild.channels.cache.get(r.channelId);
  const msg = r.messageId && (await ch?.messages.fetch(r.messageId).catch(() => null));
  await msg?.edit(render(guild, cfg, r)).catch((e) => console.error('Middleman (edycja):', e.message));
}

async function assign(guild, cfg, r, middlemanId, actorId) {
  const member = await fetchMember(guild, middlemanId);
  if (!member?.roles.cache.has(cfg.roles?.middleman)) throw new UserError('Ta osoba nie ma roli middlemana.');
  if ([r.requesterId, r.otherPartyId].includes(middlemanId)) throw new UserError('Middleman nie może być stroną wymiany.');
  const upd = await MiddlemanRequest.findOneAndUpdate(
    { _id: r._id, status: 'pending' },
    { $set: { assignedTo: middlemanId, status: 'assigned' }, $push: { history: { action: `Przypisano middlemana <@${middlemanId}>`, by: actorId } } },
    { returnDocument: 'after' },
  );
  if (!upd) throw new UserError('Middleman jest już przypisany.');
  await refresh(guild, cfg, upd);
  const ch = guild.channels.cache.get(upd.channelId);
  ch?.send({ content: `> 🛡️ ︲ <@${middlemanId}> został przypisany jako middleman.` }).catch(() => {});
  await audit(guild, actorId, `Middleman ${num(upd.number)}: przypisano`, '', { target: `<@${middlemanId}>` });
  return upd;
}

async function start(guild, cfg, r, actorId) {
  const upd = await MiddlemanRequest.findOneAndUpdate(
    { _id: r._id, status: 'assigned' },
    { $set: { status: 'in_progress' }, $push: { history: { action: 'Rozpoczęto realizację', by: actorId } } },
    { returnDocument: 'after' },
  );
  if (!upd) throw new UserError('Nie można teraz rozpocząć tej wymiany.');
  await refresh(guild, cfg, upd);
  return upd;
}

/** Potwierdzenie zakończenia przez stronę lub middlemana. Zakończona dopiero, gdy potwierdzą wszyscy trzej. */
async function confirm(guild, cfg, r, userId) {
  const role = userId === r.requesterId ? 'requester' : userId === r.otherPartyId ? 'otherParty' : userId === r.assignedTo ? 'middleman' : null;
  if (!role) throw new UserError('Zakończenie potwierdzają tylko strony wymiany i przypisany middleman.');
  const upd = await MiddlemanRequest.findOneAndUpdate(
    { _id: r._id, status: 'in_progress', [`confirmations.${role}`]: null },
    { $set: { [`confirmations.${role}`]: new Date() }, $push: { history: { action: 'Potwierdzono zakończenie', by: userId } } },
    { returnDocument: 'after' },
  );
  if (!upd) throw new UserError('Już potwierdziłeś albo wymiana nie jest w trakcie.');
  const c = upd.confirmations;
  let final = upd;
  if (c.requester && c.otherParty && c.middleman) {
    final =
      (await MiddlemanRequest.findOneAndUpdate(
        { _id: r._id, status: 'in_progress' },
        { $set: { status: 'completed', completedAt: new Date() }, $push: { history: { action: 'Wymiana zakończona (wszystkie potwierdzenia)', by: 'system' } } },
        { returnDocument: 'after' },
      )) || upd;
    await audit(guild, userId, `Middleman ${num(final.number)}: zakończono`, final.subject, { color: theme.colors.success });
  }
  await refresh(guild, cfg, final);
  return final;
}

async function cancel(guild, cfg, r, actorId, reason) {
  const upd = await MiddlemanRequest.findOneAndUpdate(
    { _id: r._id, status: { $in: ['pending', 'assigned', 'in_progress'] } },
    { $set: { status: 'cancelled' }, $push: { history: { action: 'Anulowano', by: actorId, note: reason } } },
    { returnDocument: 'after' },
  );
  if (!upd) throw new UserError('To zgłoszenie jest już zakończone.');
  await refresh(guild, cfg, upd);
  await audit(guild, actorId, `Middleman ${num(upd.number)}: anulowano`, reason, { color: theme.colors.danger });
  return upd;
}

function historyEmbed(cfg, r) {
  return embed(cfg, {
    emoji: '📜',
    section: `HISTORIA ${num(r.number)}`,
    lines: r.history.slice(-20).map((h) => `> ${ts(h.at, 'f')} ︲ ${h.by === 'system' ? '`System`' : `<@${h.by}>`} ︲ ${h.action}${h.note ? ` – *${h.note}*` : ''}`),
  });
}

async function close(guild, cfg, r, actorId, channel) {
  const upd = await MiddlemanRequest.findOneAndUpdate({ _id: r._id, closedAt: null, status: { $in: ['completed', 'cancelled'] } }, { $set: { closedAt: new Date() } });
  if (!upd) throw new UserError('Kanał jest już zamykany.');
  await archiveAndDelete({
    guild,
    cfg,
    channel,
    title: `Middleman ${num(r.number)}`,
    info: [
      ['Status', STATUS[r.status].label],
      ['Middleman', r.assignedTo ? guild.members.cache.get(r.assignedTo)?.displayName || r.assignedTo : '—'],
      ['Wartość', r.value],
    ],
    dmUserIds: [r.requesterId, r.otherPartyId],
    actorId,
  });
}

module.exports = { buildPanel, requestModal, render, create, load, assign, start, confirm, cancel, historyEmbed, close, availableMiddlemen };
