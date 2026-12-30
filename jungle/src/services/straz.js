// 🐒 JungleExchange︲STRAŻ: wspólne klocki ochrony serwera – kto jest zaufany, co jest groźne, KWARANTANNA (bot zabiera wszystkie rangi, a potem można je oddać) i alarmy.
// Założyciela serwera, Zaufanych i samego bota ochrona nigdy nie rusza. Zaufanych ustawia tylko założyciel, więc przejęte konto administracji sobie nie pomoże.
const { PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const ustawienia = require('./ustawienia.js');
const { KARY, oznacz } = require('./moderacja.js');
const { Quarantine } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.ochrona;
const DZIEN = 24 * 60 * 60 * 1000;
const bity = (lista) => lista.reduce((a, b) => a | b, 0n);
// z tym da się zepsuć serwer albo wołać wszystkich
const GROZNE = bity([P.Administrator, P.ManageGuild, P.ManageRoles, P.ManageChannels, P.ManageWebhooks, P.BanMembers, P.KickMembers, P.MentionEveryone]);
const NAZWY = [
  [P.Administrator, 'Administrator'], [P.ManageGuild, 'Zarządzanie Serwerem'], [P.ManageRoles, 'Zarządzanie Rolami'], [P.ManageChannels, 'Zarządzanie Kanałami'],
  [P.ManageWebhooks, 'Webhooki'], [P.BanMembers, 'Banowanie'], [P.KickMembers, 'Wyrzucanie'], [P.MentionEveryone, 'Pingowanie Wszystkich'],
];
const nazwyPraw = (prawa) => NAZWY.filter(([b]) => prawa & b).map(([, n]) => ui.code(n)).join(' ');

// ───────────── ZAUFANI ─────────────
const zaufani = (guildId) => ustawienia.wez(guildId, 'zaufani');
const zalozyciel = (guild, userId) => guild.ownerId === userId;
const zaufany = (guild, userId) => zalozyciel(guild, userId) || zaufani(guild.id).includes(userId);
// tych osób ochrona nie sprawdza wcale (razem z samym botem)
const pomijany = (guild, userId) => !userId || userId === guild.client.user.id || zaufany(guild, userId);

// ───────────── KWARANTANNA ─────────────
const zamknieci = new Set(); // „serwer:osoba” – kopia z bazy, żeby każda zmiana rangi nie pytała MongoDB
const klucz = (guildId, userId) => `${guildId}:${userId}`;
const wKwarantannie = (guildId, userId) => zamknieci.has(klucz(guildId, userId));
async function wczytaj() {
  zamknieci.clear();
  for (const q of await Quarantine.find({}, { guildId: 1, userId: 1 }).lean()) zamknieci.add(klucz(q.guildId, q.userId));
}
// rangi, które bot może zabrać (rangi botów i boosterów daje tylko Discord, a tych nad sobą bot nie ruszy)
const doZabrania = (member) => {
  const moja = member.guild.members.me.roles.highest;
  return member.roles.cache.filter((r) => r.id !== member.guild.id && !r.managed && r.comparePositionTo(moja) < 0);
};
async function rozbroj(member, powod) {
  const zabrane = doZabrania(member);
  if (!zabrane.size) return { member };
  const zostaja = member.roles.cache.filter((r) => r.id !== member.guild.id && !zabrane.has(r.id));
  return { member: await member.roles.set([...zostaja.keys()], powod) };
}
// → { kara, user } – „kara” to gotowy tekst do alarmu; null = założyciel, Zaufany albo sam bot
async function zamknij(guild, userId, powod, by = null) {
  if (pomijany(guild, userId)) return null;
  const audyt = `Kwarantanna: ${powod}`.slice(0, 500);
  // świeżo z Discorda: tuż przed atakiem ktoś mógł mu dołożyć rangę
  const member = await guild.members.fetch({ user: userId, force: true }).catch((err) => (err.code === 10007 ? null : guild.members.cache.get(userId) || null));
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => null));
  if (!member) {
    // wyszedł po ataku → ban, żeby nie wrócił
    if (by) return { kara: 'Nie Ma Na Serwerze', user };
    oznacz(userId);
    return guild.bans.create(userId, { reason: audyt }).then(() => ({ kara: 'Ban', user }), () => ({ kara: 'Wyszedł Z Serwera', user }));
  }
  if (user.bot) return KARY.kick.zrob(member, audyt).then(() => ({ kara: 'Bot Wyrzucony', user }), () => ({ kara: 'Bota Trzeba Wyrzucić Ręcznie', user }));
  zamknieci.add(klucz(guild.id, userId));
  // najpierw zapis, potem zabranie rang – po awarii w połowie i tak wiadomo, co oddać
  await Quarantine.updateOne({ guildId: guild.id, userId }, { $setOnInsert: { userTag: user.tag, reason: powod.slice(0, 200), by }, $addToSet: { roles: { $each: [...doZabrania(member).keys()] } } }, { upsert: true }).catch((err) => console.error('⚠️ Kwarantanna (zapis):', err.message));
  const r = await rozbroj(member, audyt).catch((err) => {
    console.error('⚠️ Kwarantanna:', err.message);
    return null;
  });
  const po = r?.member || member;
  if (KARY.timeout.moze(po)) await KARY.timeout.zrob(po, audyt, 28 * DZIEN - 60000).catch(() => {}); // dłuższej przerwy Discord nie daje
  // rola nad botem albo uprawnienia, których nie da się zabrać → założyciel musi to zrobić sam
  const dalejGrozny = !r || Boolean(po.permissions.bitfield & GROZNE & ~guild.roles.everyone.permissions.bitfield);
  return { kara: dalejGrozny ? 'Rola Bota Stoi Za Nisko' : 'Kwarantanna', user, blad: dalejGrozny };
}
// oddaje rangi (te, które jeszcze są) → false = tej osoby nie ma w kwarantannie
async function wypusc(guild, userId, powod = 'Koniec kwarantanny') {
  const q = await Quarantine.findOneAndDelete({ guildId: guild.id, userId }).lean();
  zamknieci.delete(klucz(guild.id, userId));
  if (!q) return false;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return true;
  const moja = guild.members.me.roles.highest;
  const rangi = q.roles.filter((id) => guild.roles.cache.get(id)?.comparePositionTo(moja) < 0);
  if (rangi.length) await member.roles.add(rangi, powod);
  if (member.isCommunicationDisabled()) await member.timeout(null, powod).catch(() => {});
  return true;
}
const lista = (guildId) => Quarantine.find({ guildId }).sort({ createdAt: -1 }).limit(25).lean();
// ktoś oddał rangę ręcznie (np. drugie przejęte konto) → bot znowu ją zabiera
async function pilnuj(member) {
  if (!wKwarantannie(member.guild.id, member.id) || !doZabrania(member).size) return false;
  await rozbroj(member, 'Kwarantanna trwa');
  return true;
}

// ───────────── ALARM ─────────────
// #logi-ochrony z pingiem zarządu + PV do założyciela
const przyciski = (userId) => [ui.buttons(ui.button(`sz:oddaj:${userId}`, TX.jailBack, e('zwrot')), ui.button(`st:ban:${userId}`, TX.jailBan, e('mlotek'), 'red'))];
async function alarm(guild, tytul, wiersze, { user, rows = [], pv = false } = {}) {
  const role = ['owner', 'coowner'].map((k) => ids.roleId(guild.id, k)).filter(Boolean);
  const msg = await log(guild, 'ochrona', tytul, wiersze, { user, rows, color: ui.KOLORY.err, top: [`<@${guild.ownerId}>`, ...role.map((r) => `<@&${r}>`)].join(' '), mentions: { users: [guild.ownerId], roles: role } });
  if (pv) {
    const szef = await guild.client.users.fetch(guild.ownerId).catch(() => null);
    const url = ids.channelUrl(guild.id, 'logGuard');
    await szef?.send(ui.panel({ title: tytul, blocks: [wiersze.filter(Boolean).join('\n')], rows: url ? [ui.buttons(ui.linkButton(url, 'Zobacz Szczegóły', e('tarcza')))] : [], color: ui.KOLORY.err, footer: 'Ochrona Serwera' })).catch(() => {});
  }
  return msg;
}

module.exports = { GROZNE, nazwyPraw, zaufani, zalozyciel, zaufany, pomijany, wczytaj, wKwarantannie, zamknij, wypusc, lista, pilnuj, alarm, przyciski };
