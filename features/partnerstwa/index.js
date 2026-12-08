// Funkcja: Partnerstwa – panel z wymaganiami (propozycja = ticket), liczenie partnerstw realizatorów.
const config = require('../../config');
const db = require('../../database');
const shop = require('../../database/shop');
const builder = require('../../utils/messageBuilder');
const emojis = require('../../utils/emojis');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { isStaff } = require('../../utils/permissions');
const { replies, staff, sendTo } = require('../../utils/feature');

const TITLE = 'Partnerstwa';
const { err } = replies(TITLE);
const cfg = () => config.partnerships;
const INVITE = /(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]{2,32})/i;
const isMaker = (member) => isStaff(member, cfg().makerRoleIds) || staff(member);

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [
      [f.line(':partner:', 'Chcesz nawiązać **partnerstwo** z naszym sklepem?'), f.line(':strzalka_prawo:', '__Sprawdź__ wymagania i złóż propozycję.')].join('\n'),
      [f.title(':lista:', 'Wymagania'), ...cfg().requirements.map((r) => f.line(':tak:', r))].join('\n'),
    ],
    image: cfg().banner,
    rows: ui.buttonRows(
      ui.button({ id: 'partnerstwa:propose', text: 'Złóż propozycję', icon: 'partner' }),
      ui.button({ id: 'partnerstwa:mine', text: 'Moje partnerstwa', icon: 'statystyki' }),
    ),
  });
}

const partnerships = () => db.get('shop:partnerships', []);
const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

function mineView(guild, userId) {
  const mine = partnerships().filter((p) => p.makerId === userId);
  const today = mine.filter((p) => p.createdAt >= startOfDay()).length;
  return builder.build({
    guild, title: TITLE, ephemeral: true,
    blocks: [[
      f.title(':partner:', 'Twoje partnerstwa'),
      f.field(':kalendarz:', 'Dzisiaj', f.number(today)),
      f.field(':lista:', 'Łącznie', f.number(mine.length)),
      f.field(':pieniadze:', 'Zarobiono', f.money(mine.length * cfg().ratePerPartnership)),
      f.field(':portfel:', 'Do wypłaty', f.money(shop.available(userId))),
      f.hint(':info:', `Stawka: ${f.money(cfg().ratePerPartnership)} za partnerstwo. Wypłatę zlecisz w rozliczeniach.`),
    ].join('\n')],
  });
}

function logView(guild, p, inviteInfo, count) {
  const lines = [
    f.title(':partner:', 'Nowe partnerstwo'),
    f.fieldRaw(':support:', 'Realizator', `<@${p.makerId}>`),
    f.fieldRaw(':link:', 'Zaproszenie', f.code(`discord.gg/${p.code}`)),
  ];
  if (inviteInfo?.name) lines.push(f.field(':sklep:', 'Serwer', f.esc(inviteInfo.name)));
  if (inviteInfo?.members) lines.push(f.field(':members:', 'Osoby', f.number(inviteInfo.members)));
  lines.push(f.field(':lista:', 'Partnerstwa realizatora', f.number(count)));
  return builder.build({ guild, title: TITLE, blocks: [lines.join('\n')] });
}

const warning = (guild, userId, text) => builder.build({ guild, title: TITLE, pings: [{ user: userId }], blocks: [`> :nie: ︲ ${text}\n${f.hint(':zegar:', 'Ta wiadomość zniknie za 15 sekund.')}`] });

async function messageCreate(message) {
  if (!cfg().channelId || message.channelId !== cfg().channelId || message.author.bot || !message.guild) return null;
  if (!isMaker(message.member)) return null;
  const m = INVITE.exec(message.content);
  if (!m) return null;
  const code = m[1];
  const since = Date.now() - cfg().duplicateDays * 86400000;
  const react = async (name) => { const e = emojis.component(name); await message.react(e.id ?? e.name).catch(() => {}); };

  if (partnerships().some((p) => p.code.toLowerCase() === code.toLowerCase() && p.createdAt >= since)) {
    await react('nie');
    const warn = await message.channel.send(warning(message.guild, message.author.id, `Partnerstwo z tym serwerem było już w ostatnich **${cfg().duplicateDays} dniach** – nie zostało policzone.`)).catch(() => null);
    if (warn) setTimeout(() => warn.delete().catch(() => {}), 15000).unref?.();
    return { ok: false, reason: 'duplicate' };
  }

  const entry = { makerId: message.author.id, code, messageId: message.id, createdAt: Date.now() };
  db.update('shop:partnerships', (list) => [...(list ?? []), entry]);
  shop.addBalance(message.author.id, cfg().ratePerPartnership, `Partnerstwo: ${code}`);
  await react('tak');
  const info = await message.client.fetchInvite?.(code).then((i) => ({ name: i.guild?.name, members: i.memberCount })).catch(() => null);
  const count = partnerships().filter((p) => p.makerId === message.author.id).length;
  await sendTo(message.client, cfg().logChannelId, logView(message.guild, entry, info, count));
  return { ok: true, entry };
}

module.exports = {
  name: 'partnerstwa',
  title: TITLE,
  views: { panel, mineView, logView },
  commands: [],
  interactions: {
    propose: (i) => require('../tickety').startTicket(i, 'partnerstwo'),
    mine: (i) => (isMaker(i.member) ? i.reply(mineView(i.guild, i.user.id)) : err(i, 'Statystyki partnerstw są dla **realizatorów** partnerstw.')),
  },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'partnerstwa', channelId: cfg().panelChannelId, payload: panel }),
    messageCreate,
  },
};
