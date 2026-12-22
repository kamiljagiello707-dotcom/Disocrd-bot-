// 💙 kxnto™︲POWITALNIA: karta powitalna z awatarem (który członek, kto zaprosił, wiek konta) + PV z krokami na start,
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
              ui.quote(`**Hej** <@${member.id}>! Witamy na ${ui.marka()} - kodujemy **boty**, __strony__ i **grafiki**, które __robią robotę__!`, e('party')),
              '',
              ui.row('Jesteś Naszym', ui.code(`${member.guild.memberCount}. członkiem`)),
              ui.row('Zaprosił Cię', z?.inviterId ? `<@${z.inviterId}>` : ui.code(z?.code ? 'Link serwera' : 'Nieznane')),
              ui.row('Konto Założone', ui.ts(member.user.createdTimestamp / 1000)),
            ].join('\n'),
            thumbnail: member.user.displayAvatarURL({ size: 256 }),
          },
          'sep',
          { text: ui.cta(`**Zweryfikuj się** na ${weryfikacja} i **sprawdź** nasz __regulamin__!`), button: ui.button('rg:czytaj', 'Sprawdź Regulamin', e('scroll')) },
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
              ui.quote(`**Siema!** Dzięki, że wbiłeś na ${ui.marka()}! Tak zaczniesz w __3 krokach__:`, e('party')),
              '',
              ui.li(`**Zweryfikuj się** na ${weryfikacja}`),
              ui.li(`**Zerknij** na nasze projekty: ${ids.channelMention(member.guild.id, 'portfolio', '#portfolio')}`),
              ui.li(`**Opisz pomysł** na ${ids.channelMention(member.guild.id, 'tickets', 'ticketach')} - resztę __zakodujemy my__!`),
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
