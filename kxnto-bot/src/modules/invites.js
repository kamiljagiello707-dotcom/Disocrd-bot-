// 💙 kxnto™︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń), odrzuca fałszywe konta
// i wyjścia, daje rangi za progi (5 / 15 / 30) i zabiera je, gdy ktoś spadnie poniżej.
// #zaproszenia: Moje Zaproszenia / Moi Zaproszeni / Kto Mnie Zaprosił • #topka-zaproszeń: topka na żywo (odświeża się po każdym wejściu i wyjściu).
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
const TZ = () => config.texts.invites;
const DZIEN = 24 * 60 * 60 * 1000;
const cache = new Map(); // guildId → Map(code → { uses, inviterId })

// zaproszenia robione przez boty (np. stały link do reklamy partnerstw) to „link serwera” – nie liczą się nikomu
const osoba = (u) => (u && !u.bot ? u.id : null);
async function wczytajZaproszenia(guild) {
  const lista = await guild.invites.fetch().catch(() => null);
  if (!lista) return null;
  const m = new Map(lista.map((inv) => [inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses || 0 }]));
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
  const b = await InviteBonus.findOne({ guildId, userId }).lean();
  const s = { wszystkie: r?.wszystkie || 0, fake: r?.fake || 0, wyszli: r?.wyszli || 0, prawdziwe: r?.prawdziwe || 0, bonus: b?.bonus || 0 };
  s.razem = Math.max(0, s.prawdziwe + s.bonus);
  return s;
}

// topka: [{ _id, n }] – prawdziwe zaproszenia + bonusy, najwięcej na górze
async function topka(guildId, limit = I.top || 10) {
  const [joins, bonusy] = await Promise.all([
    InviteJoin.aggregate([{ $match: { guildId, inviterId: { $ne: null }, fake: false, left: false } }, { $group: { _id: '$inviterId', n: { $sum: 1 } } }]),
    InviteBonus.find({ guildId, bonus: { $ne: 0 } }).lean(),
  ]);
  const m = new Map(joins.map((x) => [x._id, x.n]));
  for (const b of bonusy) m.set(b.userId, (m.get(b.userId) || 0) + b.bonus);
  const lista = [...m].map(([_id, n]) => ({ _id, n })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a._id.localeCompare(b._id));
  return limit ? lista.slice(0, limit) : lista;
}

// rangi za progi – dodaje i zabiera, ogłasza nowe; przy okazji odświeża topkę
async function nagrody(guild, userId) {
  registry.refreshSoon(guild, 'inviteTop');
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

// ───────────── PANEL „ZAPROSZENIA” ─────────────
function panelZaproszen() {
  return ui.panel({
    title: TZ().title,
    blocks: [[ui.quote(TZ().body, e('invite')), '', ui.cta(TZ().cta)].join('\n')],
    rows: [
      ui.select('zp:opt', TZ().placeholder, [
        { label: 'Moje Zaproszenia', value: 'moje', emoji: e('chart') },
        { label: 'Moi Zaproszeni', value: 'lista', emoji: e('users') },
        { label: 'Kto Mnie Zaprosił', value: 'kto', emoji: e('search') },
      ]),
    ],
    banner: 'zapro',
    footer: 'Zaproszenia',
  });
}
registry.register('invites', panelZaproszen);

// ───────────── PANEL „TOPKA ZAPROSZEŃ” (na żywo) ─────────────
const zapro = (n) => ui.odm(n, 'zaproszenie', 'zaproszenia', 'zaproszeń');
async function panelTopki(guild) {
  const tx = config.texts.inviteTop;
  const top = await topka(guild.id);
  const linie = top.map((r, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}> - ${ui.code(zapro(r.n))}`, e(['crown', 'medal', 'star'][n] || 'arrow')));
  return ui.panel({
    title: tx.title,
    blocks: [ui.quote(tx.body, e('crown')), 'sep', linie.length ? linie.join('\n') : ui.quote('**Topka jest pusta!** Zaproś kogoś i bądź __pierwszy__!', e('invite')), 'sep', ui.cta(tx.cta)],
    rows: [ui.buttons(ui.button('zp:miejsce', tx.button, e('search')))],
    banner: 'topkaZapro',
    footer: 'Topka Zaproszeń',
  });
}
registry.register('inviteTop', panelTopki);

// „które miejsce zajmujesz” – ile brakuje do osoby wyżej
async function widokMiejsce(guild, user) {
  const lista = await topka(guild.id, 0);
  const nr = lista.findIndex((r) => r._id === user.id);
  if (nr < 0) return ui.notice('**Nie ma Cię** jeszcze w __topce__ - zaproś pierwszą osobę i **wskakuj**!', 'info', 'Twoje Miejsce');
  const wyzej = lista[nr - 1];
  return ui.panel({
    title: 'Twoje Miejsce',
    blocks: [
      {
        text: [
          ui.row('Miejsce', `${ui.code(`${nr + 1}.`)} ${ui.code(`z ${lista.length}`)}`),
          ui.row('Zaproszenia', ui.code(lista[nr].n)),
          wyzej ? ui.row('Do Wyższego Miejsca', `brakuje ${ui.code(zapro(wyzej.n - lista[nr].n + 1))}`) : ui.row('Do Wyższego Miejsca', ui.code('Jesteś pierwszy!')),
        ].join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
    footer: 'Topka Zaproszeń',
  });
}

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
  if (akcja === 'miejsce') return i.reply(await widokMiejsce(i.guild, i.user));
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  let odp;
  if (v === 'moje') odp = await widokMoje(i.guild, i.user);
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
  await log(guild, 'zaproszenia', 'Nowa Osoba', [ui.row('Osoba', kto(member.user)), ui.row('Zaprosił', inviterId ? `<@${inviterId}> ${ui.code(zapro(s.razem))}` : ui.code(code ? `link ${code}` : 'Nieznane')), fake ? ui.row('Uwaga', ui.code(`Konto młodsze niż ${I.fakeDays} dni - fałszywe`)) : null, byl ? ui.row('Powrót', ui.code('Był już na serwerze')) : null], { user: member.user });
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
  m.set(inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses });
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

module.exports = { name: 'zaproszenia', prefix: 'zp', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, liczba, topka, nagrody, ktoZaprosil, widokMoje };
