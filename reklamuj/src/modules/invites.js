// 📢 Reklamuj™︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń) i wysyła kartę na #zaproszenia.
// Nowe konta i osoby, które wyszły, się nie liczą. Rangi za progi (config.invites.rewards) nadają i zabierają się same.
// #topka-zaproszeń odświeża się na żywo.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const { sekcjaRegulaminu } = require('./welcome.js');
const { InviteJoin, InviteBonus } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const I = config.invites;
const DZIEN = 24 * 60 * 60 * 1000;
const cache = new Map(); // guildId → Map(code → { uses, inviterId, maxUses })
const slowo = (n) => ui.forma(n, 'zaproszenie', 'zaproszenia', 'zaproszeń');
const zapro = (n) => ui.odm(n, 'zaproszenie', 'zaproszenia', 'zaproszeń');
const osoby = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');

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

// licznik jednej osoby: prawdziwe (konto nie jest nowe i dalej tu jest) + bonus z /zaproszenia bonus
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
const kanal = (guild) => {
  const id = ids.channelId(guild.id, 'invites');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};

// rangi za progi – dodaje i zabiera, ogłasza nowe; przy okazji odświeża topkę
async function nagrody(guild, userId) {
  registry.refreshSoon(guild, 'inviteTop');
  const member = userId && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return;
  const { razem } = await liczba(guild.id, userId);
  let nowa = null;
  for (const n of [...I.rewards].sort((a, b) => a.at - b.at)) {
    const rola = ids.roleId(guild.id, n.role);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    if (razem < n.at && ma) await member.roles.remove(rola, `Zaproszenia: ${razem}`).catch(() => {});
    if (razem < n.at || ma) continue;
    await member.roles.add(rola, `Zaproszenia: ${razem}`).catch(() => {});
    nowa = rola;
  }
  // kilka progów naraz (np. po bonusie) = jedna wiadomość z najwyższą rangą
  const ch = nowa && (await kanal(guild));
  if (ch) await ch.send(ui.info([ui.quote(`**Gratulacje** <@${userId}>! Za ${ui.code(zapro(razem))} wpada ranga <@&${nowa}>!`, e('medal'))], { title: 'Nowa Ranga', footer: 'Zaproszenia', mentions: { users: [userId] } })).catch(() => {});
}

// ───────────── TOPKA ─────────────
registry.register('inviteTop', async (guild) => {
  const tx = config.texts.inviteTop;
  const linie = (await ranking(guild.id)).map((r, n) => ui.li(`<@${r._id}> - ${ui.code(zapro(r.n))}`, n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`)));
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'topka', ...linie)], rows: [ui.buttons(ui.button('iv:moje', tx.button, e('statystyki')))], banner: 'inviteTop', footer: 'Topka Zaproszeń' });
});

// prywatnie: ile zaproszeń, które miejsce, ile do kolejnej rangi
async function widokMoje(guild, user, tytul = 'Twoje Zaproszenia') {
  const [s, lista] = await Promise.all([liczba(guild.id, user.id), ranking(guild.id, 0)]);
  const nr = lista.findIndex((r) => r._id === user.id) + 1;
  const nast = I.rewards.find((n) => s.razem < n.at);
  return ui.panel({
    title: tytul,
    blocks: [
      {
        text: [
          ui.row('Zaproszenia', ui.code(s.razem), e('zaproszenie')),
          nr ? ui.row('Miejsce W Topce', ui.code(`${nr}.`), e('topka')) : null,
          s.wyszli ? ui.row('Wyszło Z Serwera', ui.code(osoby(s.wyszli)), e('wyjscie')) : null,
          s.fake ? ui.row('Niezaliczone', ui.code(ui.odm(s.fake, 'nowe konto', 'nowe konta', 'nowych kont')), e('uwaga')) : null,
          ui.row('Do Kolejnej Rangi', nast ? `${ids.roleMention(guild.id, nast.role) || ui.code(`${nast.at}+`)} brakuje ${ui.code(nast.at - s.razem)}` : ui.code('Masz najwyższą rangę'), e('medal')),
        ].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}
async function handle(i) {
  return i.customId === 'iv:moje' ? i.reply(await widokMoje(i.guild, i.user)) : null;
}

// ręczna korekta (/zaproszenia bonus) – tylko administracja
async function bonus(guild, user, ile, byId) {
  await InviteBonus.updateOne({ guildId: guild.id, userId: user.id }, { $inc: { bonus: ile } }, { upsert: true });
  await nagrody(guild, user.id);
  const { razem } = await liczba(guild.id, user.id);
  await log(guild, 'zaproszenia', 'Zmiana Zaproszeń', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Zmiana', ui.code(ile > 0 ? `+${ile}` : ile), e('plus')), ui.row('Razem', ui.code(zapro(razem)), e('zaproszenie')), ui.row('Zmienia', `<@${byId}>`, e('korona'))], { user });
  return razem;
}

// ───────────── KARTA NA #ZAPROSZENIA ─────────────
function karta(guild, member, { inviterId, razem, code, vanity, fake }) {
  const zrodlo = inviterId ? ` dzięki <@${inviterId}> z użyciem __kodu zaproszenia__: ${ui.code(code)}` : vanity ? ` z użyciem __linku serwera__: ${ui.code(code)}` : '!';
  return ui.panel({
    title: 'Zaproszenia',
    blocks: [
      {
        text: [
          ui.li(`<@${member.id}> **dołącza na serwer**${zrodlo}`, e('osoba')),
          inviterId ? ui.li(`<@${inviterId}> **Posiada aktualnie:** ${ui.code(razem)} ${slowo(razem)}`, e('serce')) : null,
          inviterId && fake ? ui.li('Konto jest **za nowe** i __nie liczy się__ do zaproszeń.', e('uwaga')) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      ...sekcjaRegulaminu(guild.id, ui.sekcja(e('regulamin'), 'Sprawdź nasz regulamin'), '-# Zanim __zrobisz__ ticketa - **rzuć okiem** na __nasz regulamin__.'),
    ],
    banner: 'invites',
    footer: 'Zaproszenia',
    mentions: { users: [...new Set([member.id, inviterId].filter(Boolean))] },
  });
}

// ───────────── ZDARZENIA ─────────────
const kolejka = new Map(); // guildId → Promise (kilka osób naraz: każda porównuje licznik po poprzedniej)
function guildMemberAdd(member) {
  if (member.user.bot) return null;
  const poprzednie = kolejka.get(member.guild.id) || Promise.resolve();
  const teraz = poprzednie.catch(() => {}).then(() => noweWejscie(member));
  kolejka.set(member.guild.id, teraz);
  return teraz;
}
async function noweWejscie(member) {
  const { guild } = member;
  const stare = cache.get(guild.id) || new Map();
  const swieze = await wczytajZaproszenia(guild);
  const nowe = swieze || new Map();
  // użyte zaproszenie = to, którego licznik urósł; jednorazowe znika od razu po użyciu, więc szukamy też tego, którego już nie ma
  const uzyte = [...nowe].find(([c, v]) => v.uses > (stare.get(c)?.uses || 0)) || (swieze && [...stare].find(([c, v]) => !nowe.has(c) && v.maxUses && v.uses + 1 >= v.maxUses));
  // dwie osoby naraz na jednym zaproszeniu: licznik skoczył o 2 → drugą osobę też mu zapisujemy
  if (uzyte && nowe.has(uzyte[0]) && uzyte[1].uses - (stare.get(uzyte[0])?.uses || 0) > 1 && stare.has(uzyte[0])) nowe.get(uzyte[0]).uses = stare.get(uzyte[0]).uses + 1;
  const code = uzyte?.[0] || '';
  const inviterId = uzyte && uzyte[1].inviterId !== member.id ? uzyte[1].inviterId : null;
  const fake = Date.now() - member.user.createdTimestamp < I.fakeDays * DZIEN;
  const byl = await InviteJoin.findOne({ guildId: guild.id, userId: member.id }).lean();
  await InviteJoin.updateOne({ guildId: guild.id, userId: member.id }, { inviterId, code, fake, left: false, rejoin: Boolean(byl) }, { upsert: true });
  if (byl?.inviterId && byl.inviterId !== inviterId) await nagrody(guild, byl.inviterId);
  const { razem } = inviterId ? await liczba(guild.id, inviterId) : { razem: 0 };
  const ch = await kanal(guild);
  if (ch) await ch.send(karta(guild, member, { inviterId, razem, code, vanity: Boolean(code) && code === guild.vanityURLCode, fake })).catch((err) => console.error('⚠️ Karta zaproszenia:', err.message));
  await nagrody(guild, inviterId);
  await log(
    guild,
    'zaproszenia',
    'Wejście Na Serwer',
    [
      ui.row('Osoba', kto(member.user), e('osoba')),
      ui.row('Kto Zaprasza', inviterId ? `<@${inviterId}> ${ui.code(zapro(razem))}` : ui.code(code ? 'Link serwera' : 'Nieznane'), e('zaproszenie')),
      code ? ui.row('Kod', ui.code(code), e('link')) : null,
      ui.row('Konto Od', ui.ts(member.user.createdTimestamp / 1000, 'D'), e('kalendarz')),
      fake ? ui.row('Nie Liczy Się', ui.code(`konto młodsze niż ${ui.odm(I.fakeDays, 'dzień', 'dni', 'dni')}`), e('uwaga')) : null,
      byl ? ui.row('Powrót Na Serwer', ui.code('Tak'), e('odswiez')) : null,
    ],
    { user: member.user },
  );
}
async function guildMemberRemove(member) {
  if (member.user?.bot) return;
  const z = await InviteJoin.findOneAndUpdate({ guildId: member.guild.id, userId: member.id }, { left: true }, { new: true }).lean();
  if (z?.inviterId) await nagrody(member.guild, z.inviterId);
  await log(member.guild, 'zaproszenia', 'Wyjście Z Serwera', [ui.row('Osoba', kto(member.user), e('osoba')), z?.inviterId ? ui.row('Kto Zaprosił', `<@${z.inviterId}>`, e('zaproszenie')) : null], { user: member.user });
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

module.exports = { name: 'zaproszenia', prefix: 'iv', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, widokMoje, bonus, liczba, ranking };
