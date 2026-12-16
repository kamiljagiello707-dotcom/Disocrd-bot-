// Powitalnia: karta z awatarem dla nowej osoby + logi wejść i wyjść.
const config = require('../config');
const ui = require('../style/ui');
const ids = require('../ids');
const { log } = require('../logs');

async function guildMemberAdd(member) {
  const guild = member.guild;
  const kanal = ids.kanal(guild, 'powitalnia');
  const dalej = config.weryfikacja.wlaczona ? ids.kanalId(guild, 'weryfikacja') : ids.kanalId(guild, 'cennik');
  if (kanal) {
    await kanal
      .send(
        ui.panel({
          title: 'Witaj',
          small: true,
          emoji: '👋',
          blocks: [
            {
              text: [
                ui.quote(`**Siema** ${member}! Wbijasz jako ${ui.code(`#${guild.memberCount}`)} osoba.`, 'witaj'),
                ui.row('Konto Od', ui.ts(member.user.createdAt, 'R'), 'kalendarz'),
                ...(dalej ? [ui.cta(config.weryfikacja.wlaczona ? `**Zweryfikuj się** na <#${dalej}>!` : `**Zajrzyj** do <#${dalej}>!`)] : []),
              ].join('\n'),
              thumbnail: member.user.displayAvatarURL({ size: 256 }),
            },
          ],
          footer: 'Powitalnia',
          mentions: { users: [member.id] },
        }),
      )
      .catch((err) => console.warn(`[powitalnia] ${err.message}`));
  }
  await log(guild, 'system', 'Nowa Osoba', [
    ['Kto', `${member} ${ui.code(member.user.username)}`],
    ['Konto Od', ui.ts(member.user.createdAt, 'R')],
    ['Osób', ui.code(guild.memberCount)],
  ]);
}

async function guildMemberRemove(member) {
  await log(member.guild, 'system', 'Osoba Wyszła', [
    ['Kto', `${member.user ?? member} ${ui.code(member.user?.username || member.id)}`],
    ['Była Od', member.joinedAt ? ui.ts(member.joinedAt, 'R') : ui.code('-')],
  ]);
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd, guildMemberRemove } };
