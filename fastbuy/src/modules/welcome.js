// 💧 FastBuy™︲POWITALNIA: karta powitalna z awatarem (który członek, kto zaprosił) + PV na start i pożegnanie po wyjściu.
// Osoby z list nie dostają powitania – bot od razu ogranicza im dostęp (services/lists.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const listy = require('../services/lists.js');

const { e } = ui;
const kanal = (guild) => {
  const id = ids.channelId(guild.id, 'welcome');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};

async function guildMemberAdd(member) {
  if (member.user.bot || (await listy.wejscie(member))) return;
  const { guild } = member;
  const z = await require('./invites.js').ktoZaprosil(guild.id, member.id);
  const cta = `**Verify** your account on ${ids.channelMention(guild.id, 'verify', '#verification')} to __continue__.`;
  const ch = await kanal(guild);
  if (ch)
    await ch
      .send(
        ui.panel({
          title: 'Welcome',
          blocks: [
            {
              text: ui.zaczepka({ body: `**Welcome** to ${ui.marka()}, <@${member.id}>! We **verify** sellers __before__ you pay.`, cta }, 'palm', ui.row('Member', ui.code(`#${guild.memberCount}`)), z?.inviterId ? ui.row('Invited By', `<@${z.inviterId}>`) : null),
              thumbnail: member.user.displayAvatarURL({ size: 256 }),
            },
          ],
          banner: 'welcome',
          footer: 'Welcome',
          top: `<@${member.id}>`,
          mentions: { users: [member.id] },
        }),
      )
      .catch((err) => console.error('⚠️ Powitanie:', err.message));
  if (config.welcome.dm) await member.send(ui.panel({ title: 'Welcome', small: true, blocks: [ui.zaczepka({ body: `**Welcome** to ${ui.marka()}! Not sure about a __seller__? **Ask us** first.`, cta }, 'palm')], footer: 'Welcome' })).catch(() => {});
}

async function guildMemberRemove(member) {
  const ch = config.welcome.goodbye && !member.user?.bot && (await kanal(member.guild));
  if (!ch) return;
  await ch.send(ui.info([ui.quote(`**${ui.clean(member.user?.username || 'A member')}** has __left__ the server.`, e('plane')), '', ui.row('Members', ui.code(member.guild.memberCount))], { title: 'Goodbye', footer: 'Goodbye', banner: 'goodbye' })).catch(() => {});
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd, guildMemberRemove } };
