// 🍃 AstraShop ˈ POWITALNIA – powitanie z awatarem, numerem osoby i tym, kto zaprosił + automatyczne role i log wyjść
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const invites = require('./invites.js');
const { log } = require('../logs.js');

const T = () => config.texts.welcome;

function buildWelcome(member, inviterId) {
  const guild = member.guild;
  const ile = invites.razem(invites.stat(inviterId || '0'));
  const linki = [
    ids.channelUrl(guild.id, 'pricing') && ui.linkButton(ids.channelUrl(guild.id, 'pricing'), 'Cennik', ui.e('cart')),
    ids.channelUrl(guild.id, 'tickets') && ui.linkButton(ids.channelUrl(guild.id, 'tickets'), 'Stwórz ticket', ui.e('ticket')),
    ids.channelUrl(guild.id, 'promos') && ui.linkButton(ids.channelUrl(guild.id, 'promos'), 'Promocje', ui.e('fire')),
  ].filter(Boolean);
  return ui.panel({
    title: T().title,
    blocks: [
      {
        text: [
          ui.quote(ui.e('wave'), ui.fill(T().p1, { user: `<@${member.id}>`, serwer: config.name })),
          ui.row(ui.e('users'), 'Jesteś naszym', ui.code(`${guild.memberCount}.`) + ' członkiem'),
          ui.row(ui.e('invite'), 'Zaprosił Cię', inviterId ? `<@${inviterId}> ${invites.ileZaproszen(ile)}` : ui.code('nie wiemy 🤔')),
          ui.row(ui.e('calendar'), 'Konto założone', ui.ts(member.user.createdTimestamp / 1000, 'R')),
        ].join('\n'),
        thumbnail: member.user.displayAvatarURL({ extension: 'png', size: 256 }),
      },
      ui.cta(ui.fill(T().cta, { cennik: ids.channelMention('pricing'), tickety: ids.channelMention('tickets') })),
    ],
    rows: linki.length ? [ui.buttons(...linki)] : [],
    banner: 'witamy',
    footer: T().footer,
    mentions: { users: [member.id] },
  });
}

async function onJoin(member, inviterId) {
  if (!config.welcome.enabled) return;
  // role na start
  for (const r of config.welcome.autoRoles || []) {
    const id = ids.roleId(r);
    if (id) await member.roles.add(id).catch((e) => console.error('⚠️ Rola powitalna:', e.message));
  }
  const ch = ids.channelId('welcome') && (await member.guild.channels.fetch(ids.channelId('welcome')).catch(() => null));
  if (ch) await ch.send(buildWelcome(member, inviterId)).catch((e) => console.error('⚠️ Powitanie:', e.message));
  if (config.welcome.dm) await member.send({ ...buildWelcome(member, inviterId), allowedMentions: { parse: [] } }).catch(() => {});
}

async function onLeave(member, inviterId) {
  if (!config.welcome.leaveLog) return;
  await log(member.guild, 'Wyjście', [
    ui.quote(ui.e('wave'), ui.fill(T().leave, { user: `<@${member.id}> ${ui.code(member.user?.username || member.id)}`, liczba: member.guild.memberCount + 1 })),
    inviterId ? ui.row(ui.e('invite'), 'Zaprosił go', `<@${inviterId}> ${invites.ileZaproszen(invites.razem(invites.stat(inviterId)))}`) : null,
  ].filter(Boolean));
}

module.exports = { buildWelcome, onJoin, onLeave };
