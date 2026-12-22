// 💙 kxnto™︲POWITALNIA: karta powitalna z awatarem (który członek, kto zaprosił) + PV na start,
// pożegnanie po wyjściu. Osoby z black listy nie dostają powitania (bot i tak ich nie wpuszcza).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');

const { e } = ui;

async function kanal(guild) {
  const id = ids.channelId(guild.id, 'welcome');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
}

async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const { czyNaLiscie } = require('./blacklist.js');
  if (await czyNaLiscie(member.guild.id, member.id)) return;
  const z = await require('./invites.js').ktoZaprosil(member.guild.id, member.id);
  const ch = await kanal(member.guild);
  const weryfikacja = ids.channelMention(member.guild.id, 'verify', 'weryfikacji');
  if (ch)
    await ch.send(
      ui.panel({
        title: 'Witamy Na Serwerze',
        blocks: [
          {
            text: [
              ui.quote(`**Hej** <@${member.id}>! Tu powstają **boty**, __strony__ i **grafiki**!`, e('party')),
              '',
              ui.row('Jesteś Naszym', ui.code(`${member.guild.memberCount}. członkiem`)),
              z?.inviterId ? ui.row('Zaprosił Cię', `<@${z.inviterId}>`) : null,
            ].filter((x) => x !== null).join('\n'),
            thumbnail: member.user.displayAvatarURL({ size: 256 }),
          },
          'sep',
          { text: ui.cta(`**Zweryfikuj się** na ${weryfikacja} i wbijaj __dalej__!`), button: ui.button('rg:czytaj', 'Sprawdź Regulamin', e('scroll')) },
        ],
        banner: 'powitalnia',
        footer: 'Powitalnia',
        top: `<@${member.id}>`,
        mentions: { users: [member.id] },
      }),
    ).catch((err) => console.error('⚠️ Powitanie:', err.message));
  if (config.welcome.dm)
    await member
      .send(
        ui.panel({
          title: 'Witaj',
          small: true,
          blocks: [
            [
              ui.quote(`**Siema!** Dzięki, że wbiłeś na ${ui.marka()}! Masz pomysł na __projekt__?`, e('party')),
              '',
              ui.cta(`**Zweryfikuj się** na ${weryfikacja} i opisz go na ${ids.channelMention(member.guild.id, 'tickets', 'ticketach')}!`),
            ].join('\n'),
          ],
          footer: 'Powitalnia',
        }),
      )
      .catch(() => {});
}

async function guildMemberRemove(member) {
  if (!config.welcome.goodbye || member.user?.bot) return;
  const ch = await kanal(member.guild);
  if (!ch) return;
  await ch
    .send(ui.info([ui.quote(`**${member.user?.username || 'Ktoś'}** opuścił serwer - __do zobaczenia__! Zostało nas ${ui.code(member.guild.memberCount)}.`, e('leave'))], { footer: 'Powitalnia' }))
    .catch(() => {});
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd, guildMemberRemove } };
