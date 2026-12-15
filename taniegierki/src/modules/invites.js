// 🎮 TanieGierki︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń), odrzuca fałszywe konta
// i wyjścia, daje rangi za progi (5 / 15 / 30) i zabiera je, gdy ktoś spadnie poniżej. Panel: Moje / Topka / Kto Mnie Zaprosił.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const { InviteJoin, InviteBonus } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const I = config.invites;
const DZIEN = 24 * 60 * 60 * 1000;
const cache = new Map(); // guildId → Map(code → { uses, inviterId })

async function wczytajZaproszenia(guild) {
  const lista = await guild.invites.fetch().catch(() => null);
  if (!lista) return null;
  const m = new Map(lista.map((inv) => [inv.code, { uses: inv.uses || 0, inviterId: inv.inviter?.id || null, maxUses: inv.maxUses || 0 }]));
  if (guild.vanityURLCode) {
    const v = await guild.fetchVanityData().catch(() => null);
    if (v) m.set(guild.vanityURLCode, { uses: v.uses || 0, inviterId: null, vanity: true });
  }
  cache.set(guild.id, m);
  return m;
}

// licznik zaproszeń osoby
async function liczba(guildId, userId) {
  const [r] = await InviteJoin.aggregate([
    { $match: { guildId, inviterId: userId } },
    { $group: { _id: null, wszystkie: { $sum: 1 }, fake: { $sum: { $cond: ['$fake', 1, 0] } }, wyszli: { $sum: { $cond: [{ $and: ['$left', { $not: '$fake' }] }, 1, 0] } }, prawdziwe: { $sum: { $cond: [{ $or: ['$fake', '$left'] }, 0, 1] } } } },
  ]);
  const bonus = (await InviteBonus.findOne({ guildId, userId }).lean())?.bonus || 0;
  const s = { wszystkie: r?.wszystkie || 0, fake: r?.fake || 0, wyszli: r?.wyszli || 0, prawdziwe: r?.prawdziwe || 0, bonus };
  s.razem = Math.max(0, s.prawdziwe + bonus);
  return s;
}

// rangi za progi – dodaje i zabiera, ogłasza nowe
async function nagrody(guild, userId) {
  if (!userId) return;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return;
  const { razem } = await liczba(guild.id, userId);
  for (const n of I.rewards) {
    const rola = ids.roleId(guild.id, n.role);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    if (razem >= n.at && !ma) {
      await member.roles.add(rola, `Zaproszenia: ${razem}`).catch(() => {});
      const id = ids.channelId(guild.id, 'invites');
      const ch = id && (await guild.channels.fetch(id).catch(() => null));
      if (ch) {
        await ch.send(ui.info([ui.quote(`**Level up!** <@${userId}> ma już ${ui.code(ui.odm(razem, 'zaproszenie', 'zaproszenia', 'zaproszeń'))} i wbija rangę <@&${rola}>!`, e('party'))], { mentions: { users: [userId] }, footer: 'Zaproszenia' })).catch(() => {});
        sticky.poWiadomosci(ch, 'invites');
      }
    } else if (razem < n.at && ma) await member.roles.remove(rola, `Zaproszenia: ${razem}`).catch(() => {});
  }
}

// ───────────── PANEL ─────────────
async function panelZaproszen(guild) {
  const nagr = I.rewards.map((n) => `> ${e('gift')} ${ui.sep()} **${ui.odm(n.at, 'Zaproszenie', 'Zaproszenia', 'Zaproszeń')}** — ${ids.roleMention(guild.id, n.role) || ui.code(n.role)}`);
  return ui.panel({
    title: 'Zaproszenia',
    blocks: [
      [
        ui.quote(`**Zapraszaj** znajomych na ${ui.marka()} i **zgarniaj** __rangi__! Liczą się tylko **prawdziwe** konta, które __zostają__ na serwerze.`, e('invite')),
        '',
        ...nagr,
        '',
        ui.cta('**Wybierz** opcję __poniżej__ i sprawdź swoje **zaproszenia**!'),
      ].join('\n'),
    ],
    rows: [
      ui.select('zp:opt', 'Wybierz, co chcesz sprawdzić...', [
        { label: 'Moje Zaproszenia', value: 'moje', emoji: e('chart'), description: 'Prawdziwe, fałszywe, wyjścia i bonus' },
        { label: 'Topka Zapraszających', value: 'top', emoji: e('crown'), description: 'Kto zaprosił najwięcej osób?' },
        { label: 'Moi Zaproszeni', value: 'lista', emoji: e('users'), description: 'Kogo udało Ci się zaprosić' },
        { label: 'Kto Mnie Zaprosił', value: 'kto', emoji: e('search'), description: 'Sprawdź, kto Cię tu zaprosił' },
      ]),
    ],
    banner: 'zaproszenia',
    footer: 'Zaproszenia',
  });
}
registry.register('invites', panelZaproszen);

async function widokMoje(guild, user) {
  const s = await liczba(guild.id, user.id);
  const nast = I.rewards.find((n) => s.razem < n.at);
  return ui.panel({
    title: 'Twoje Zaproszenia',
    blocks: [
      {
        text: [
          ui.row('Osoba', `<@${user.id}>`),
          ui.row('Zaproszenia', ui.code(s.razem)),
          ui.row('Prawdziwe', ui.code(s.prawdziwe)),
          ui.row('Fałszywe', ui.code(s.fake)),
          ui.row('Wyszli', ui.code(s.wyszli)),
          s.bonus ? ui.row('Bonus', ui.code(s.bonus)) : null,
          nast ? ui.row('Do Następnej Rangi', `${ui.code(`${s.razem}/${nast.at}`)} ${ui.code(ui.pasek(s.razem / nast.at))}`) : ui.row('Rangi', ui.code('Wszystkie zdobyte!')),
        ]
          .filter(Boolean)
          .join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
    footer: 'Zaproszenia',
  });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  let odp;
  if (v === 'moje') odp = await widokMoje(i.guild, i.user);
  if (v === 'top') {
    const top = await InviteJoin.aggregate([{ $match: { guildId: i.guildId, inviterId: { $ne: null }, fake: false, left: false } }, { $group: { _id: '$inviterId', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 10 }]);
    const medale = ['🥇', '🥈', '🥉'];
    const linie = top.map((t, n) => ui.li(`${medale[n] || ui.code(`${n + 1}.`)} <@${t._id}> — ${ui.code(ui.odm(t.n, 'zaproszenie', 'zaproszenia', 'zaproszeń'))}`));
    odp = ui.panel({ title: 'Topka Zapraszających', blocks: [linie.length ? linie.join('\n') : ui.quote('**Pusto!** Bądź __pierwszy__ i zaproś znajomych!', e('crown'))], ephemeral: true, footer: 'Zaproszenia' });
  }
  if (v === 'lista') {
    const lista = await InviteJoin.find({ guildId: i.guildId, inviterId: i.user.id }).sort({ createdAt: -1 }).limit(15).lean();
    const linie = lista.map((z) => ui.li(`<@${z.userId}> ${ui.code(z.fake ? 'Fałszywe' : z.left ? 'Wyszedł' : 'Jest z nami')} ${ui.ts(z.createdAt)}`));
    odp = ui.panel({ title: 'Moi Zaproszeni', blocks: [linie.length ? linie.join('\n') : ui.quote('**Nikogo** jeszcze nie zaprosiłeś - __czas to zmienić__!', e('users'))], ephemeral: true, footer: 'Zaproszenia' });
  }
  if (v === 'kto') {
    const z = await InviteJoin.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
    const tekst = z?.inviterId ? `Zaprosił Cię <@${z.inviterId}> ${ui.code(z.code || '—')} ${ui.ts(z.createdAt)}` : z?.code ? `Wszedłeś przez ${ui.code(z.code)} (link serwera)` : 'Nie wiemy, kto Cię zaprosił - wszedłeś __zanim__ bot zaczął liczyć.';
    odp = ui.notice(tekst, 'info', 'Kto Mnie Zaprosił');
  }
  await i.reply(odp);
  return registry.reset(i, 'invites');
}

// ───────────── ZDARZENIA ─────────────
async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const guild = member.guild;
  const stare = cache.get(guild.id) || new Map();
  const nowe = (await wczytajZaproszenia(guild)) || new Map();
  let code = '';
  let inviterId = null;
  for (const [c, v] of nowe) {
    if (v.uses > (stare.get(c)?.uses || 0)) {
      code = c;
      inviterId = v.inviterId;
      break;
    }
  }
  // zaproszenie z limitem użyć znika po ostatnim użyciu – wtedy szukamy tego, którego już nie ma
  if (!code)
    for (const [c, v] of stare)
      if (!nowe.has(c) && v.maxUses && v.uses + 1 >= v.maxUses) {
        code = c;
        inviterId = v.inviterId;
        break;
      }
  if (inviterId === member.id) inviterId = null;
  const fake = Date.now() - member.user.createdTimestamp < I.fakeDays * DZIEN;
  const byl = await InviteJoin.findOne({ guildId: guild.id, userId: member.id }).lean();
  await InviteJoin.updateOne({ guildId: guild.id, userId: member.id }, { inviterId, code, fake, left: false, rejoin: Boolean(byl) }, { upsert: true });
  if (byl?.inviterId && byl.inviterId !== inviterId) await nagrody(guild, byl.inviterId);
  await nagrody(guild, inviterId);
  const s = inviterId ? await liczba(guild.id, inviterId) : null;
  await log(guild, 'zaproszenia', 'Nowa Osoba', [ui.row('Osoba', kto(member.user)), ui.row('Zaprosił', inviterId ? `<@${inviterId}> ${ui.code(`${s.razem} zaproszeń`)}` : ui.code(code ? `link ${code}` : 'Nieznane')), fake ? ui.row('Uwaga', ui.code(`Konto młodsze niż ${I.fakeDays} dni - fałszywe`)) : null, byl ? ui.row('Powrót', ui.code('Był już na serwerze')) : null], { user: member.user });
}
async function guildMemberRemove(member) {
  if (member.user?.bot) return;
  const z = await InviteJoin.findOneAndUpdate({ guildId: member.guild.id, userId: member.id }, { left: true }, { new: true }).lean();
  if (z?.inviterId) await nagrody(member.guild, z.inviterId);
  await log(member.guild, 'zaproszenia', 'Osoba Wyszła', [ui.row('Osoba', kto(member.user)), ui.row('Zaprosił', z?.inviterId ? `<@${z.inviterId}>` : ui.code('Nieznane'))], { user: member.user });
}
async function inviteCreate(inv) {
  if (!inv.guild) return;
  const m = cache.get(inv.guild.id) || new Map();
  m.set(inv.code, { uses: inv.uses || 0, inviterId: inv.inviter?.id || null, maxUses: inv.maxUses });
  cache.set(inv.guild.id, m);
}
async function inviteDelete(inv) {
  // nie usuwamy od razu – jednorazowe zaproszenie znika ZARAZ po użyciu i musimy je jeszcze rozpoznać w guildMemberAdd
  setTimeout(() => cache.get(inv.guild?.id)?.delete(inv.code), 10000).unref?.();
}

async function onReady(client) {
  for (const gid of state.guildIds()) {
    const g = client.guilds.cache.get(gid);
    if (g) await wczytajZaproszenia(g);
  }
}

// ktoZaprosil – dla powitalni
const ktoZaprosil = (guildId, userId) => InviteJoin.findOne({ guildId, userId }).lean();

module.exports = { name: 'zaproszenia', prefix: 'zp', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, liczba, nagrody, ktoZaprosil, widokMoje };
