// 📢 Reklamuj™︲POWITALNIA: karta „Nowa Osoba” z awatarem, przypomnienie o regulaminie z przyciskiem obok i licznik osób w wyszarzonym przycisku.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');

const { e } = ui;
// sekcja „Sprawdź nasz regulamin” z przyciskiem po prawej + szary dopisek pod nią (powitalnia i #zaproszenia)
function sekcjaRegulaminu(guildId, naglowek, dopisek) {
  const url = ids.channelUrl(guildId, 'rules');
  return url ? ['sep', { text: naglowek, button: ui.linkButton(url, 'Sprawdź', e('info')) }, dopisek] : [];
}

const karta = (member) =>
  ui.panel({
    title: 'Nowa Osoba',
    blocks: [
      {
        // pusta linia na końcu = odstęp przed szarym dopiskiem
        text: [ui.linia(e('osoba'), `**Siemka** <@${member.id}>! Fajnie **Cię** u __nas widzieć__!`), ui.linia(e('serce'), '**Mega mega** miło, że __jesteś z nami__. Rozgość się!'), '\u200b'].join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      `-# ${ui.S(e('pinezka'))}**Pamiętaj**, że za __łamanie__ naszego **regulaminu** można wylecieć z __serwera__.`,
      ...sekcjaRegulaminu(member.guild.id, `${ui.S(e('regulamin'))}**Sprawdź nasz regulamin**`, '-# Zanim __zrobisz__ ticketa **zerknij** - to tylko __chwila__.'),
    ],
    rows: [ui.buttons(ui.button('wl:nr', `Dzięki, że jesteś! Wbijasz jako ${member.guild.memberCount}. osoba!`, e('osoby'), 'gray', true))],
    banner: 'welcome',
    footer: 'Nowa Osoba',
    mentions: { users: [member.id] },
  });

async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const id = ids.channelId(member.guild.id, 'welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(member)).catch((err) => console.error('⚠️ Powitanie:', err.message));
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd }, sekcjaRegulaminu, karta };
