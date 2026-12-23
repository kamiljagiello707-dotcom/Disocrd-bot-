// 💧 Anatrade™︲LOGI SERWERA: usunięte i edytowane wiadomości, wejścia i wyjścia (z wiekiem konta), role i nicki, bany, kanały
// i kanały głosowe. Każdy rodzaj można wyłączyć w config.serverLogs. Tickety i cenniki mają swoje logi, więc tu ich nie ma.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { wTrakcie } = require('../setup.js');
const { Ticket } = require('../db/models');
const { log, kto, KANAL } = require('../logs.js');
const { swojBan } = require('../services/moderacja.js');

const { e } = ui;
const L = config.serverLogs;
const DZIEN = 24 * 60 * 60 * 1000;
const { ok: ZIELONY, err: CZERWONY } = ui.KOLORY;
// kanały logów i dowodów nie logują same siebie (inaczej pętla)
const kanalLogow = (guildId, channelId) => Object.values(KANAL).some((k) => ids.channelId(guildId, k) === channelId);
const tresc = (s) => ui.code(ui.tnij(s || 'Bez tekstu (sam załącznik)', 900));
const lista = (kolekcja) => kolekcja.map((r) => ui.code(r.name)).join(' ');
const osoba = (u) => ui.row('Osoba', kto(u), e('osoba'));
// kanał, który robi sam bot: w trakcie /setup, cenniki i tickety (mają swoje logi)
async function kanalBota(ch) {
  const gid = ch.guild.id;
  if (wTrakcie(gid)) return true;
  if (ch.parentId && ['catCennik', ...config.ticketCategories.map((k) => k.key)].some((k) => ids.categoryId(gid, k) === ch.parentId)) return true;
  return Boolean(await Ticket.exists({ channelId: ch.id }));
}

// ───────────── WIADOMOŚCI ─────────────
async function messageDelete(msg) {
  if (!L.messages || !msg.guild || msg.author?.bot || kanalLogow(msg.guild.id, msg.channelId)) return null;
  const kanal = ui.row('Kanał', `<#${msg.channelId}>`, e('hashtag'));
  if (!msg.author) return log(msg.guild, 'wiadomosci', 'Usunięta Wiadomość', [kanal, ui.row('Treść', ui.code('Nieznana (sprzed startu bota)'), e('czat'))]);
  const zal = [...(msg.attachments?.values() || [])].map((a) => a.name).join(', ');
  return log(msg.guild, 'wiadomosci', 'Usunięta Wiadomość', [osoba(msg.author), kanal, ui.row('Treść', tresc(msg.content), e('czat')), zal ? ui.row('Załączniki', ui.code(ui.tnij(zal, 200)), e('obraz')) : null, ui.row('Napisana', ui.ts(msg.createdTimestamp / 1000), e('zegar'))], { user: msg.author });
}
async function messageUpdate(stara, nowa) {
  if (!L.messages || !nowa.guild || !nowa.author || nowa.author.bot || kanalLogow(nowa.guild.id, nowa.channelId)) return null;
  if (stara.partial || stara.content === nowa.content || !nowa.content) return null; // podgląd linku albo nieznana treść
  return log(nowa.guild, 'wiadomosci', 'Edytowana Wiadomość', [osoba(nowa.author), ui.row('Przed', tresc(stara.content), e('minus')), ui.row('Po', tresc(nowa.content), e('plus')), ui.row('Wiadomość', nowa.url, e('link'))], { user: nowa.author });
}

// ───────────── LUDZIE ─────────────
async function guildMemberAdd(m) {
  if (!L.members) return null;
  const wiek = Math.floor((Date.now() - m.user.createdTimestamp) / DZIEN);
  return log(m.guild, 'wejscia', 'Nowa Osoba', [osoba(m.user), ui.row('Konto Od', `${ui.ts(m.user.createdTimestamp / 1000, 'D')} ${ui.code(ui.odm(wiek, 'dzień', 'dni', 'dni'))}`, e('kalendarz')), wiek < 7 ? ui.row('Uwaga', ui.code('Nowe konto'), e('uwaga')) : null, ui.row('Osoby Na Serwerze', ui.code(m.guild.memberCount), e('osoby'))], { user: m.user, color: ZIELONY });
}
async function guildMemberRemove(m) {
  if (!L.members) return null;
  const role = m.roles?.cache?.filter((r) => r.id !== m.guild.id);
  return log(m.guild, 'wejscia', 'Wyjście Osoby', [osoba(m.user), m.joinedTimestamp ? ui.row('Na Serwerze Od', ui.ts(m.joinedTimestamp / 1000), e('kalendarz')) : null, role?.size ? ui.row('Role', lista(role), e('medal')) : null, ui.row('Osoby Na Serwerze', ui.code(m.guild.memberCount), e('osoby'))], { user: m.user, color: CZERWONY });
}
async function guildMemberUpdate(stary, nowy) {
  if (stary.partial) return;
  if (L.roles) {
    const dodane = nowy.roles.cache.filter((r) => !stary.roles.cache.has(r.id));
    const zabrane = stary.roles.cache.filter((r) => !nowy.roles.cache.has(r.id));
    if (dodane.size || zabrane.size) await log(nowy.guild, 'serwer', 'Zmiana Ról', [osoba(nowy.user), dodane.size ? ui.row('Dodane', lista(dodane), e('plus')) : null, zabrane.size ? ui.row('Zabrane', lista(zabrane), e('minus')) : null], { user: nowy.user });
  }
  if (L.nicks && stary.nickname !== nowy.nickname && !(nowy.user.bot && wTrakcie(nowy.guild.id)))
    await log(nowy.guild, 'serwer', 'Zmiana Nicku', [osoba(nowy.user), stary.nickname ? ui.row('Przed', ui.code(stary.nickname), e('minus')) : null, nowy.nickname ? ui.row('Po', ui.code(nowy.nickname), e('plus')) : null], { user: nowy.user });
}
async function guildBanAdd(ban) {
  if (swojBan(ban.user.id) || !L.bans) return null;
  const pelny = await ban.fetch().catch(() => ban);
  return log(ban.guild, 'kary', 'Ban', [osoba(ban.user), pelny.reason ? ui.row('Powód', ui.code(pelny.reason), e('info')) : null], { user: ban.user, color: CZERWONY });
}
async function guildBanRemove(ban) {
  return !swojBan(ban.user.id) && L.bans ? log(ban.guild, 'kary', 'Zdjęty Ban', [osoba(ban.user)], { user: ban.user, color: ZIELONY }) : null;
}
async function voiceStateUpdate(stary, nowy) {
  const u = nowy.member?.user;
  if (!L.voice || !u || u.bot || stary.channelId === nowy.channelId) return null;
  const [tytul, ...wiersze] = !stary.channelId
    ? ['Wejście Na Kanał Głosowy', ui.row('Kanał', `<#${nowy.channelId}>`, e('hashtag'))]
    : !nowy.channelId
      ? ['Wyjście Z Kanału Głosowego', ui.row('Kanał', `<#${stary.channelId}>`, e('hashtag'))]
      : ['Zmiana Kanału Głosowego', ui.row('Z', `<#${stary.channelId}>`, e('minus')), ui.row('Na', `<#${nowy.channelId}>`, e('plus'))];
  return log(nowy.guild, 'serwer', tytul, [osoba(u), ...wiersze], { user: u });
}

// ───────────── KANAŁY I ROLE ─────────────
const TYP = { 0: 'Tekstowy', 2: 'Głosowy', 4: 'Kategoria', 5: 'Ogłoszeniowy', 13: 'Scena', 15: 'Forum' };
const typ = (ch) => ui.row('Typ', ui.code(TYP[ch.type] || ch.type), e('folder'));
const bezCyfr = (s) => String(s).replace(/\d+/g, '');
async function channelCreate(ch) {
  if (!L.channels || !ch.guild || (await kanalBota(ch))) return null;
  return log(ch.guild, 'serwer', 'Nowy Kanał', [ui.row('Kanał', `<#${ch.id}> ${ui.code(ch.name)}`, e('hashtag')), typ(ch)]);
}
async function channelDelete(ch) {
  if (!L.channels || !ch.guild || (await kanalBota(ch))) return null;
  return log(ch.guild, 'serwer', 'Usunięty Kanał', [ui.row('Kanał', ui.code(ch.name), e('hashtag')), typ(ch)], { color: CZERWONY });
}
async function channelUpdate(stary, nowy) {
  // sama zmiana liczby = licznik w nazwie kanału
  if (!L.channels || !nowy.guild || bezCyfr(stary.name) === bezCyfr(nowy.name) || (await kanalBota(nowy))) return null;
  return log(nowy.guild, 'serwer', 'Zmiana Nazwy Kanału', [ui.row('Kanał', `<#${nowy.id}>`, e('hashtag')), ui.row('Przed', ui.code(stary.name), e('minus')), ui.row('Po', ui.code(nowy.name), e('plus'))]);
}
const roleCreate = async (r) => (L.roles && !wTrakcie(r.guild.id) ? log(r.guild, 'serwer', 'Nowa Rola', [ui.row('Rola', `<@&${r.id}> ${ui.code(r.name)}`, e('medal'))]) : null);
const roleDelete = async (r) => (L.roles ? log(r.guild, 'serwer', 'Usunięta Rola', [ui.row('Rola', ui.code(r.name), e('medal'))], { color: CZERWONY }) : null);

module.exports = {
  name: 'logi serwera',
  events: { messageDelete, messageUpdate, guildMemberAdd, guildMemberRemove, guildMemberUpdate, guildBanAdd, guildBanRemove, channelCreate, channelDelete, channelUpdate, roleCreate, roleDelete, voiceStateUpdate },
};
