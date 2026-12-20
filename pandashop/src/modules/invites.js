// 🐼 PandaShop︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń), odrzuca fałszywe konta
// i wyjścia, daje rangi za progi (5 / 15 / 30) i zabiera je, gdy ktoś spadnie poniżej.
// #sprawdź-zapro: Moje / Topka / Moi Zaproszeni / Kto Mnie Zaprosił • #nagrody-za-zapro: wymiana zaproszeń na kasę (ticket „Odbierz Nagrodę”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const nagrodySrv = require('../services/nagrody.js');
const { InviteJoin, InviteBonus } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const I = config.invites;
const TZ = () => config.texts.invites;
const TN = () => config.texts.inviteRewards;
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
  const b = await InviteBonus.findOne({ guildId, userId }).lean();
  const s = { wszystkie: r?.wszystkie || 0, fake: r?.fake || 0, wyszli: r?.wyszli || 0, prawdziwe: r?.prawdziwe || 0, bonus: b?.bonus || 0, spent: b?.spent || 0 };
  s.razem = Math.max(0, s.prawdziwe + s.bonus);
  s.dostepne = Math.max(0, s.razem - s.spent); // do wymiany na nagrody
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

// ───────────── PANEL „SPRAWDŹ ZAPRO” ─────────────
function panelZaproszen() {
  return ui.panel({
    title: TZ().title,
    blocks: [[ui.quote(TZ().body, e('invite')), '', ui.cta(TZ().cta)].join('\n')],
    rows: [
      ui.select('zp:opt', TZ().placeholder, [
        { label: 'Moje Zaproszenia', value: 'moje', emoji: e('chart') },
        { label: 'Topka Zapraszających', value: 'top', emoji: e('crown') },
        { label: 'Moi Zaproszeni', value: 'lista', emoji: e('users') },
        { label: 'Kto Mnie Zaprosił', value: 'kto', emoji: e('search') },
      ]),
    ],
    banner: 'zapro',
    footer: 'Sprawdź Zapro',
  });
}
registry.register('invites', panelZaproszen);

// ───────────── PANEL „NAGRODY ZA ZAPRO” ─────────────
function panelNagrod() {
  return ui.panel({
    title: TN().title,
    blocks: [[ui.quote(TN().body, e('crown')), '', ...I.prizes.map((p) => ui.row(ui.odm(p.at, 'Zaproszenie', 'Zaproszenia', 'Zaproszeń'), ui.code(p.label))), '', ui.cta(TN().cta)].join('\n')],
    rows: [ui.buttons(ui.button('zp:nagr', TN().button, e('gift')))],
    banner: 'nagrodyZapro',
    footer: 'Nagrody Za Zapro',
  });
}
registry.register('inviteRewards', panelNagrod);

// widok wymiany: ile masz do wymiany + menu z nagrodami, na które Cię stać
async function widokNagrod(guild, user) {
  const s = await liczba(guild.id, user.id);
  const stac = I.prizes.filter((p) => p.at <= s.dostepne);
  const nast = I.prizes.find((p) => p.at > s.dostepne);
  return ui.panel({
    title: 'Nagrody Za Zapro',
    blocks: [
      [
        ui.row('Twoje Zaproszenia', ui.code(s.razem)),
        ui.row('Wymienione', ui.code(s.spent)),
        ui.row('Do Wymiany', ui.code(s.dostepne)),
        nast ? ui.row('Do Nagrody', `${ui.code(`${s.dostepne}/${nast.at}`)} ${ui.code(nast.label)}`) : null,
      ]
        .filter(Boolean)
        .join('\n'),
      stac.length
        ? ui.cta('**Wybierz** nagrodę __**poniżej**__ - zaproszenia **się wymienią**, a kaskę odbierzesz na tickecie!')
        : nast
          ? ui.cta(`**Zaproś** jeszcze __${ui.odm(nast.at - s.dostepne, 'osobę', 'osoby', 'osób')}__ i **odbierz** nagrodę!`)
          : null,
    ],
    rows: stac.length ? [ui.select('zp:odbierz', 'Wybierz nagrodę którą chcesz odebrać...', stac.map((p) => ({ label: p.label, value: p.id, emoji: e('gift') })))] : [],
    ephemeral: true,
    footer: 'Nagrody Za Zapro',
  });
}

// odebranie: zaproszenia schodzą atomowo (dwa kliki naraz nie wydadzą ich dwa razy) → nagroda do odebrania na tickecie
async function odbierz(i, prizeId) {
  const p = I.prizes.find((x) => x.id === prizeId);
  if (!p) return i.update(ui.forEdit(ui.notice('Tej nagrody **już nie ma**.', 'err')));
  if (await require('./blacklist.js').czyNaLiscie(i.guildId, i.user.id)) return i.update(ui.forEdit(ui.notice(config.texts.errors.blacklisted, 'err')));
  const s = await liczba(i.guildId, i.user.id);
  if (s.dostepne < p.at) return i.update(ui.forEdit(ui.notice(`Masz **za mało** zaproszeń - potrzebujesz ${ui.code(p.at)}, masz ${ui.code(s.dostepne)}.`, 'err')));
  await InviteBonus.updateOne({ guildId: i.guildId, userId: i.user.id }, { $setOnInsert: { bonus: 0, spent: 0 } }, { upsert: true });
  const ok = await InviteBonus.findOneAndUpdate({ guildId: i.guildId, userId: i.user.id, spent: { $lte: s.razem - p.at } }, { $inc: { spent: p.at } }, { new: true });
  if (!ok) return i.update(ui.forEdit(ui.notice('Te zaproszenia **już poszły** na inną nagrodę!', 'err')));
  let n;
  try {
    n = await nagrodySrv.daj(i.guild, { userId: i.user.id, source: 'zapro', label: p.label, kasa: p.kasa });
  } catch (err) {
    await InviteBonus.updateOne({ guildId: i.guildId, userId: i.user.id }, { $inc: { spent: -p.at } });
    throw err;
  }
  await log(i.guild, 'zaproszenia', 'Nagroda Za Zapro', [ui.row('Osoba', kto(i.user)), ui.row('Nagroda', ui.code(p.label)), ui.row('Wymienione', ui.code(p.at)), ui.row('Zostało', ui.code(Math.max(0, s.razem - ok.spent))), ui.row('Kod', ui.code(n.code))], { user: i.user });
  return i.update(
    ui.forEdit(
      ui.panel({
        title: 'Nagroda Odebrana',
        blocks: [[ui.quote(`**Gratulacje!** Wymieniłeś ${ui.code(p.at)} zaproszeń na __${p.label}__!`, e('gift')), '', nagrodySrv.jakOdebrac(i.guildId, n), '', ui.cta('**Kliknij** __**poniżej**__ i odbierz kaskę na **tickecie**!')].join('\n')],
        rows: [ui.buttons(nagrodySrv.przycisk(n))],
        ephemeral: true,
        footer: 'Nagrody Za Zapro',
      }),
    ),
  );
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
          ui.row('Do Wymiany Na Nagrody', ui.code(s.dostepne)),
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
  if (akcja === 'nagr') return i.reply(await widokNagrod(i.guild, i.user));
  if (akcja === 'odbierz') return odbierz(i, i.values[0]);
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
