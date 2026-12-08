// Funkcja: Zaproszenia – licznik zaproszeń, logi wejść, topka i odbiór nagród (ticket).
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { ensurePanel } = require('../../utils/panels');
const { replies, sendTo } = require('../../utils/feature');
const service = require('./service');

const TITLE = 'Zaproszenia';
const { err } = replies(TITLE);
const cfg = () => config.invites;
const rewards = () => [...cfg().rewards].sort((a, b) => a.invites - b.invites);

function panel(guild) {
  const list = [f.title(':prezent:', 'Nagrody'), ...rewards().map((r) => f.line(':prezent:', `**${r.invites} ${f.plural(r.invites, 'zaproszenie', 'zaproszenia', 'zaproszeń')}** · __${f.esc(r.reward)}__`))];
  return builder.build({
    guild, title: TITLE,
    blocks: [
      [f.line(':zaproszenie:', 'Zapraszaj **znajomych** i odbieraj **nagrody**!'), f.line(':strzalka_prawo:', '__Sprawdź__ swój licznik albo odbierz nagrodę.')].join('\n'),
      list.join('\n') + '\n' + f.hint(':info:', `Konta młodsze niż ${cfg().fakeAccountDays} dni i osoby, które wyszły, nie są liczone.`),
    ],
    image: cfg().banner,
    rows: ui.buttonRows(
      ui.button({ id: 'zaproszenia:mine', text: 'Moje zaproszenia', icon: 'zaproszenie' }),
      ui.button({ id: 'zaproszenia:top', text: 'Topka', icon: 'topka' }),
      ui.button({ id: 'zaproszenia:claim', text: 'Odbierz nagrodę', icon: 'prezent' }),
    ),
  });
}

function mineView(guild, userId) {
  const s = service.stats(userId);
  const n = service.effective(s);
  const next = rewards().find((r) => r.invites > n);
  return builder.build({
    guild, title: TITLE, ephemeral: true,
    blocks: [[
      f.title(':zaproszenie:', 'Twoje zaproszenia'),
      f.field(':tak:', 'Zaliczone', f.number(n)),
      f.field(':members:', 'Dołączyło', f.number(s.joins)),
      f.field(':strzalka_lewo:', 'Wyszło', f.number(s.left)),
      f.field(':ostrzezenie:', 'Fałszywe', f.number(s.fake)),
      next ? f.hint(':prezent:', `Do nagrody **${next.reward}** brakuje ${next.invites - n} ${f.plural(next.invites - n, 'zaproszenia', 'zaproszeń', 'zaproszeń')}.`) : f.hint(':prezent:', 'Masz wszystkie progi nagród!'),
    ].join('\n')],
  });
}

function topView(guild) {
  const icons = [':nr1:', ':nr2:', ':nr3:'];
  const lines = [f.title(':topka:', 'Topka zaproszeń')];
  const t = service.top(10);
  if (!t.length) lines.push(f.line(':info:', 'Nikt jeszcze nikogo nie zaprosił.'));
  t.forEach((x, i) => lines.push(`> ${icons[i] ?? ':medal:'} ︲ **#${i + 1}** <@${x.userId}> · __${f.number(x.count)} ${f.plural(x.count, 'zaproszenie', 'zaproszenia', 'zaproszeń')}__`));
  return builder.build({ guild, title: TITLE, ephemeral: true, blocks: [lines.join('\n')] });
}

function joinLog(guild, member, record) {
  const lines = [f.line(':zaproszenie:', record.inviterId ? `<@${member.id}> dołączył(a) z zaproszenia <@${record.inviterId}>.` : `<@${member.id}> dołączył(a) – nie udało się ustalić zaproszenia.`)];
  if (record.inviterId) lines.push(f.field(':members:', 'Zaproszenia zapraszającego', f.number(service.effective(service.stats(record.inviterId)))));
  if (record.code) lines.push(f.fieldRaw(':link:', 'Kod', f.code(record.code)));
  if (record.fake) lines.push(f.hint(':ostrzezenie:', 'Konto jest za młode – zaproszenie nie zostało zaliczone.'));
  return builder.build({ guild, title: TITLE, blocks: [lines.join('\n')] });
}

async function claim(interaction) {
  const n = service.effective(service.stats(interaction.user.id));
  const reached = rewards().filter((r) => r.invites <= n).pop();
  if (!reached) return err(interaction, `Masz **${n}** ${f.plural(n, 'zaproszenie', 'zaproszenia', 'zaproszeń')}. Pierwsza nagroda od __${rewards()[0]?.invites ?? '?'}__ zaproszeń.`);
  return require('../tickety').startTicket(interaction, 'nagroda', { nagroda: reached.reward, skad: `Zaproszenia (${n})` });
}

async function cacheGuild(guild) {
  const invites = await guild.invites.fetch().catch(() => null);
  if (invites) service.remember(guild.id, invites);
  else console.warn('[zaproszenia] Brak uprawnienia Zarządzanie serwerem – licznik zaproszeń nie działa.');
}

module.exports = {
  name: 'zaproszenia',
  title: TITLE,
  views: { panel, mineView, topView, joinLog },
  commands: [],
  interactions: {
    mine: (i) => i.reply(mineView(i.guild, i.user.id)),
    top: (i) => i.reply(topView(i.guild)),
    claim,
  },
  events: {
    botReady: async (client) => {
      for (const guild of client.guilds.cache.values()) await cacheGuild(guild);
      return ensurePanel(client, { key: 'zaproszenia', channelId: cfg().panelChannelId, payload: panel });
    },
    inviteCreate: (invite) => invite.guild && cacheGuild(invite.guild),
    inviteDelete: (invite) => invite.guild && cacheGuild(invite.guild),
    guildMemberAdd: async (member) => {
      if (member.user.bot) return null;
      const invites = await member.guild.invites.fetch().catch(() => null);
      const used = invites ? service.findUsed(member.guild.id, invites) : null;
      const record = service.recordJoin(member, used);
      return sendTo(member.client, cfg().logChannelId, joinLog(member.guild, member, record));
    },
    guildMemberRemove: (member) => service.recordLeave(member.id),
  },
};
