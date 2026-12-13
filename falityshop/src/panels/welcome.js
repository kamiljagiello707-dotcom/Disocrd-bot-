// 💎 FalityShop︲POWITALNIA – każda nowa osoba dostaje kartę powitalną na #powitalnia (awatar, ping, który jest gościem z kolei,
// „Hej, widzę, że do nas wpadłeś…” + „Psst… nieprzestrzeganie regulaminu wiąże się z lotem!”). Konta botów pomijamy.
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');

const T = () => config.texts.welcome;

function buildWelcome(member) {
  const tresc = [
    ui.quote(ui.e('wave'), `${ui.fill(T().p1, { user: `<@${member.id}>` })}\n${T().p2}`),
    '',
    [ui.row(ui.e('users'), 'Jesteś Naszym', ui.code(`${member.guild.memberCount}. gościem`)), ui.row(ui.e('calendar'), 'Konto Założone', ui.ts(member.user.createdTimestamp / 1000, 'R'))].join('\n'),
  ].join('\n');
  return ui.panel({
    title: T().title,
    blocks: [{ text: tresc, thumbnail: member.displayAvatarURL({ extension: 'png', size: 256 }) }, ui.psst(ui.fill(T().psst, { regulamin: ids.channelMention('rules') }))],
    banner: 'powitalnia',
    mentions: { users: [member.id] },
  });
}

async function onJoin(member) {
  if (member.user.bot) return;
  const id = ids.channelId('welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(buildWelcome(member)).catch((e) => console.error('⚠️ Powitalnia:', e.message));
}

module.exports = { buildWelcome, onJoin };
