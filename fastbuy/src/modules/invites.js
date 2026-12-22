// 💧 FastBuy™︲INVITES: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń), odrzuca fałszywe konta i wyjścia,
// daje rangi za progi (config.invites.rewards) i zabiera je, gdy ktoś spadnie poniżej. #top-invites odświeża się na żywo.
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
const cache = new Map(); // guildId → Map(code → { uses, inviterId, maxUses })
const zapro = (n) => ui.odm(n, 'invite');
const osoby = (n) => ui.odm(n, 'person', 'people');

// zaproszenia zrobione przez boty nie liczą się nikomu
const osoba = (u) => (u && !u.bot ? u.id : null);
async function wczytajZaproszenia(guild) {
  const lista = await guild.invites.fetch().catch(() => null);
  if (!lista) return null;
  const m = new Map(lista.map((inv) => [inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses || 0 }]));
  if (guild.vanityURLCode) {
    const v = await guild.fetchVanityData().catch(() => null);
    if (v) m.set(guild.vanityURLCode, { uses: v.uses || 0, inviterId: null, maxUses: 0 });
  }
  cache.set(guild.id, m);
  return m;
}

// licznik jednej osoby: prawdziwe (konto nie jest nowe i dalej tu jest) + bonus z /invites bonus
async function liczba(guildId, userId) {
  const [r] = await InviteJoin.aggregate([
    { $match: { guildId, inviterId: userId } },
    { $group: { _id: null, fake: { $sum: { $cond: ['$fake', 1, 0] } }, wyszli: { $sum: { $cond: [{ $and: ['$left', { $not: '$fake' }] }, 1, 0] } }, prawdziwe: { $sum: { $cond: [{ $or: ['$fake', '$left'] }, 0, 1] } } } },
  ]);
  const b = await InviteBonus.findOne({ guildId, userId }).lean();
  return { fake: r?.fake || 0, wyszli: r?.wyszli || 0, bonus: b?.bonus || 0, razem: Math.max(0, (r?.prawdziwe || 0) + (b?.bonus || 0)) };
}
// ranking: [{ _id, n }] – najwięcej na górze (limit 0 = wszyscy)
async function ranking(guildId, limit = I.top || 10) {
  const [joins, bonusy] = await Promise.all([
    InviteJoin.aggregate([{ $match: { guildId, inviterId: { $ne: null }, fake: false, left: false } }, { $group: { _id: '$inviterId', n: { $sum: 1 } } }]),
    InviteBonus.find({ guildId, bonus: { $ne: 0 } }).lean(),
  ]);
  const m = new Map(joins.map((x) => [x._id, x.n]));
  for (const b of bonusy) m.set(b.userId, (m.get(b.userId) || 0) + b.bonus);
  const lista = [...m].map(([_id, n]) => ({ _id, n })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a._id.localeCompare(b._id));
  return limit ? lista.slice(0, limit) : lista;
}

// rangi za progi – dodaje i zabiera, ogłasza nowe; przy okazji odświeża ranking
async function nagrody(guild, userId) {
  registry.refreshSoon(guild, 'inviteTop');
  const member = userId && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return;
  const { razem } = await liczba(guild.id, userId);
  for (const n of I.rewards) {
    const rola = ids.roleId(guild.id, n.role);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    if (razem < n.at && ma) await member.roles.remove(rola, `Invites: ${razem}`).catch(() => {});
    if (razem < n.at || ma) continue;
    await member.roles.add(rola, `Invites: ${razem}`).catch(() => {});
    const id = ids.channelId(guild.id, 'invites');
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    await ch.send(ui.info([ui.quote(`**Congratulations!** <@${userId}> has reached ${ui.code(zapro(razem))} and received <@&${rola}>.`, e('medal'))], { title: 'New Rank', footer: 'Invites', mentions: { users: [userId] } })).catch(() => {});
    sticky.poWiadomosci(ch, 'invites');
  }
}

// ───────────── PANELE ─────────────
registry.register('invites', async () => {
  const tx = config.texts.invites;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'plane')],
    rows: [
      ui.select('iv:opt', tx.placeholder, [
        { label: 'My Invites', value: 'mine', emoji: e('chart') },
        { label: 'People I Invited', value: 'list', emoji: e('users') },
        { label: 'Who Invited Me', value: 'who', emoji: e('search') },
      ]),
    ],
    banner: 'invites',
    footer: 'Invites',
  });
});
registry.register('inviteTop', async (guild) => {
  const tx = config.texts.inviteTop;
  const linie = (await ranking(guild.id)).map((r, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}> ${ui.code(zapro(r.n))}`, e(['crown', 'medal', 'star'][n] || 'arrow')));
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'crown', ...linie)], rows: [ui.buttons(ui.button('iv:place', tx.button, e('chart')))], banner: 'inviteTop', footer: 'Top Invites' });
});

// ───────────── WIDOKI (prywatne) ─────────────
async function widokMiejsce(guild, user) {
  const lista = await ranking(guild.id, 0);
  const nr = lista.findIndex((r) => r._id === user.id);
  if (nr < 0) return ui.notice('You are **not ranked** yet. Invite someone to __join__ the ranking.', 'info', 'My Position');
  const wyzej = lista[nr - 1];
  return ui.panel({
    title: 'My Position',
    blocks: [
      {
        text: [
          ui.row('Position', ui.code(`${nr + 1}.`), e('medal')),
          ui.row('Invited', ui.code(osoby(lista[nr].n)), e('users')),
          ui.row('Next Position', wyzej ? `${ui.code(`${nr}.`)} in ${ui.code(zapro(wyzej.n - lista[nr].n + 1))}` : ui.code('You Are First'), e('chart')),
        ].join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}
async function widokMoje(guild, user, tytul = 'My Invites') {
  const s = await liczba(guild.id, user.id);
  const nast = I.rewards.find((n) => s.razem < n.at);
  return ui.panel({
    title: tytul,
    blocks: [
      {
        text: [
          ui.row('Invited', ui.code(osoby(s.razem)), e('users')),
          s.wyszli ? ui.row('Left The Server', ui.code(osoby(s.wyszli)), e('leave')) : null,
          s.fake ? ui.row('Not Counted (New Accounts)', ui.code(osoby(s.fake)), e('warn')) : null,
          ui.row('Next Rank', nast ? `${ids.roleMention(guild.id, nast.role) || ui.code(`${nast.at}+`)} in ${ui.code(zapro(nast.at - s.razem))}` : ui.code('Highest Rank Reached'), e('medal')),
        ].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}
async function widokLista(guild, user) {
  const lista = await InviteJoin.find({ guildId: guild.id, inviterId: user.id }).sort({ createdAt: -1 }).limit(15).lean();
  if (!lista.length) return ui.notice('You have **not invited** anyone __yet__.', 'info', 'People I Invited');
  return ui.panel({ title: 'People I Invited', blocks: [lista.map((z) => ui.li(`<@${z.userId}> ${ui.code(z.fake ? 'New Account' : z.left ? 'Left' : 'Active')} ${ui.ts(z.createdAt)}`)).join('\n')], ephemeral: true });
}
async function widokKto(guild, user) {
  const z = await InviteJoin.findOne({ guildId: guild.id, userId: user.id }).lean();
  return ui.notice(z?.inviterId ? `You were **invited** by <@${z.inviterId}> ${ui.ts(z.createdAt)}.` : z?.code ? 'You joined through the **server link**.' : 'We **do not know** who invited you.', 'info', 'Who Invited Me');
}

const WIDOKI = { mine: widokMoje, list: widokLista, who: widokKto };
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'place') return i.reply(await widokMiejsce(i.guild, i.user));
  const widok = akcja === 'opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.reply(await widok(i.guild, i.user));
  return registry.reset(i, 'invites');
}

// ręczna korekta (/invites bonus) – tylko administracja
async function bonus(guild, user, ile, byId) {
  await InviteBonus.updateOne({ guildId: guild.id, userId: user.id }, { $inc: { bonus: ile } }, { upsert: true });
  await nagrody(guild, user.id);
  const { razem } = await liczba(guild.id, user.id);
  await log(guild, 'zaproszenia', 'Invites Adjusted', [ui.row('Member', kto(user)), ui.row('Change', ui.code(ile > 0 ? `+${ile}` : ile)), ui.row('Total', ui.code(zapro(razem))), ui.row('By', `<@${byId}>`)], { user });
  return razem;
}

// ───────────── ZDARZENIA ─────────────
async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const { guild } = member;
  const stare = cache.get(guild.id) || new Map();
  const nowe = (await wczytajZaproszenia(guild)) || new Map();
  // użyte zaproszenie = to, którego licznik urósł; jednorazowe znika od razu po użyciu, więc szukamy też tego, którego już nie ma
  const uzyte = [...nowe].find(([c, v]) => v.uses > (stare.get(c)?.uses || 0)) || [...stare].find(([c, v]) => !nowe.has(c) && v.maxUses && v.uses + 1 >= v.maxUses);
  const code = uzyte?.[0] || '';
  const inviterId = uzyte && uzyte[1].inviterId !== member.id ? uzyte[1].inviterId : null;
  const fake = Date.now() - member.user.createdTimestamp < I.fakeDays * DZIEN;
  const byl = await InviteJoin.findOne({ guildId: guild.id, userId: member.id }).lean();
  await InviteJoin.updateOne({ guildId: guild.id, userId: member.id }, { inviterId, code, fake, left: false, rejoin: Boolean(byl) }, { upsert: true });
  if (byl?.inviterId && byl.inviterId !== inviterId) await nagrody(guild, byl.inviterId);
  await nagrody(guild, inviterId);
  const s = inviterId && (await liczba(guild.id, inviterId));
  await log(
    guild,
    'zaproszenia',
    'Member Joined',
    [ui.row('Member', kto(member.user)), ui.row('Invited By', s ? `<@${inviterId}> ${ui.code(zapro(s.razem))}` : ui.code(code ? `Server link ${code}` : 'Unknown')), fake ? ui.row('Not Counted', ui.code(`Account younger than ${I.fakeDays} days`)) : null, byl ? ui.row('Returning Member', ui.code('Yes')) : null],
    { user: member.user },
  );
}
async function guildMemberRemove(member) {
  if (member.user?.bot) return;
  const z = await InviteJoin.findOneAndUpdate({ guildId: member.guild.id, userId: member.id }, { left: true }, { new: true }).lean();
  if (z?.inviterId) await nagrody(member.guild, z.inviterId);
  await log(member.guild, 'zaproszenia', 'Member Left', [ui.row('Member', kto(member.user)), ui.row('Invited By', z?.inviterId ? `<@${z.inviterId}>` : ui.code('Unknown'))], { user: member.user });
}
async function inviteCreate(inv) {
  if (!inv.guild) return;
  const m = cache.get(inv.guild.id) || new Map();
  m.set(inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses || 0 });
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
const ktoZaprosil = (guildId, userId) => InviteJoin.findOne({ guildId, userId }).lean(); // dla powitalni

module.exports = { name: 'zaproszenia', prefix: 'iv', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, ktoZaprosil, widokMoje, bonus };
