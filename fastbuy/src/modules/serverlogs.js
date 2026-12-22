// 💧 FastBuy™︲LOGI SERWEROWE: usunięte i edytowane wiadomości, wejścia i wyjścia (z wiekiem konta), role i nicki, bany, kanały
// i kanały głosowe. Każdy rodzaj można wyłączyć w config.serverLogs. Tickety i liczniki w nazwach kanałów mają swoje logi, więc tu ich nie ma.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Ticket } = require('../db/models');
const { log, kto, KANAL } = require('../logs.js');

const L = config.serverLogs;
const DZIEN = 24 * 60 * 60 * 1000;
const { ok: ZIELONY, err: CZERWONY } = ui.KOLORY;
// kanały logów i dowodów nie logują same siebie (inaczej pętla)
const kanalLogow = (guildId, channelId) => Object.values(KANAL).some((k) => ids.channelId(guildId, k) === channelId);
const tresc = (s) => ui.code(ui.tnij(s || 'No text (attachment only)', 900));
const lista = (kolekcja) => kolekcja.map((r) => ui.code(r.name)).join(' . ');
// kanał ticketu (po kategorii albo z bazy) – tickety mają swoje logi
const ticketowy = async (ch) => config.ticketCategories.some((k) => ch.parentId && ids.categoryId(ch.guild.id, k.key) === ch.parentId) || Boolean(await Ticket.exists({ channelId: ch.id }));

// ───────────── WIADOMOŚCI ─────────────
async function messageDelete(msg) {
  if (!L.messages || !msg.guild || msg.author?.bot || kanalLogow(msg.guild.id, msg.channelId)) return null;
  if (!msg.author) return log(msg.guild, 'wiadomosci', 'Message Deleted', [ui.row('Channel', `<#${msg.channelId}>`), ui.row('Content', ui.code('Unknown (sent before the bot started)'))]);
  const zal = [...(msg.attachments?.values() || [])].map((a) => a.name).join(', ');
  return log(msg.guild, 'wiadomosci', 'Message Deleted', [ui.row('Author', kto(msg.author)), ui.row('Channel', `<#${msg.channelId}>`), ui.row('Content', tresc(msg.content)), zal ? ui.row('Attachments', ui.code(ui.tnij(zal, 200))) : null, ui.row('Sent', ui.ts(msg.createdTimestamp / 1000))], { user: msg.author });
}
async function messageUpdate(stara, nowa) {
  if (!L.messages || !nowa.guild || !nowa.author || nowa.author.bot || kanalLogow(nowa.guild.id, nowa.channelId)) return null;
  if (stara.partial || stara.content === nowa.content || !nowa.content) return null; // podgląd linku albo nieznana treść
  return log(nowa.guild, 'wiadomosci', 'Message Edited', [ui.row('Author', kto(nowa.author)), ui.row('Before', tresc(stara.content)), ui.row('After', tresc(nowa.content)), ui.row('Message', nowa.url)], { user: nowa.author });
}

// ───────────── LUDZIE ─────────────
async function guildMemberAdd(m) {
  if (!L.members) return null;
  const wiek = Math.floor((Date.now() - m.user.createdTimestamp) / DZIEN);
  return log(m.guild, 'wejscia', 'Member Joined', [ui.row('Member', kto(m.user)), ui.row('Account Created', `${ui.ts(m.user.createdTimestamp / 1000, 'D')} ${ui.code(ui.odm(wiek, 'day'))}`), wiek < 7 ? ui.row('Attention', ui.code('New account')) : null, ui.row('Members', ui.code(m.guild.memberCount))], { user: m.user, color: ZIELONY });
}
async function guildMemberRemove(m) {
  if (!L.members) return null;
  const role = m.roles?.cache?.filter((r) => r.id !== m.guild.id);
  return log(m.guild, 'wejscia', 'Member Left', [ui.row('Member', kto(m.user)), m.joinedTimestamp ? ui.row('Joined', ui.ts(m.joinedTimestamp / 1000)) : null, role?.size ? ui.row('Roles', lista(role)) : null, ui.row('Members', ui.code(m.guild.memberCount))], { user: m.user, color: CZERWONY });
}
async function guildMemberUpdate(stary, nowy) {
  if (stary.partial) return;
  if (L.roles) {
    const dodane = nowy.roles.cache.filter((r) => !stary.roles.cache.has(r.id));
    const zabrane = stary.roles.cache.filter((r) => !nowy.roles.cache.has(r.id));
    if (dodane.size || zabrane.size) await log(nowy.guild, 'serwer', 'Roles Changed', [ui.row('Member', kto(nowy.user)), dodane.size ? ui.row('Added', lista(dodane)) : null, zabrane.size ? ui.row('Removed', lista(zabrane)) : null], { user: nowy.user });
  }
  if (L.nicks && stary.nickname !== nowy.nickname)
    await log(nowy.guild, 'serwer', 'Nickname Changed', [ui.row('Member', kto(nowy.user)), stary.nickname ? ui.row('Before', ui.code(stary.nickname)) : null, nowy.nickname ? ui.row('After', ui.code(nowy.nickname)) : null], { user: nowy.user });
}
async function guildBanAdd(ban) {
  if (!L.bans) return null;
  const pelny = await ban.fetch().catch(() => ban);
  return log(ban.guild, 'kary', 'Member Banned', [ui.row('Member', kto(ban.user)), pelny.reason ? ui.row('Reason', ui.code(pelny.reason)) : null], { user: ban.user, color: CZERWONY });
}
async function guildBanRemove(ban) {
  return L.bans ? log(ban.guild, 'kary', 'Member Unbanned', [ui.row('Member', kto(ban.user))], { user: ban.user, color: ZIELONY }) : null;
}
async function voiceStateUpdate(stary, nowy) {
  const u = nowy.member?.user;
  if (!L.voice || !u || u.bot || stary.channelId === nowy.channelId) return null;
  const [tytul, ...wiersze] = !stary.channelId
    ? ['Voice Channel Joined', ui.row('Channel', `<#${nowy.channelId}>`)]
    : !nowy.channelId
      ? ['Voice Channel Left', ui.row('Channel', `<#${stary.channelId}>`)]
      : ['Voice Channel Changed', ui.row('From', `<#${stary.channelId}>`), ui.row('To', `<#${nowy.channelId}>`)];
  return log(nowy.guild, 'serwer', tytul, [ui.row('Member', kto(u)), ...wiersze], { user: u });
}

// ───────────── KANAŁY I ROLE ─────────────
const TYP = { 0: 'Text', 2: 'Voice', 4: 'Category', 5: 'Announcement', 13: 'Stage', 15: 'Forum' };
const bezCyfr = (s) => String(s).replace(/\d+/g, '');
async function channelCreate(ch) {
  if (!L.channels || !ch.guild || (await ticketowy(ch))) return null;
  return log(ch.guild, 'serwer', 'Channel Created', [ui.row('Channel', `<#${ch.id}> ${ui.code(ch.name)}`), ui.row('Type', ui.code(TYP[ch.type] || ch.type))]);
}
async function channelDelete(ch) {
  if (!L.channels || !ch.guild || (await ticketowy(ch))) return null;
  return log(ch.guild, 'serwer', 'Channel Deleted', [ui.row('Channel', ui.code(ch.name)), ui.row('Type', ui.code(TYP[ch.type] || ch.type))], { color: CZERWONY });
}
async function channelUpdate(stary, nowy) {
  // sama zmiana liczby = licznik w nazwie kanału
  if (!L.channels || !nowy.guild || bezCyfr(stary.name) === bezCyfr(nowy.name) || (await ticketowy(nowy))) return null;
  return log(nowy.guild, 'serwer', 'Channel Renamed', [ui.row('Channel', `<#${nowy.id}>`), ui.row('Before', ui.code(stary.name)), ui.row('After', ui.code(nowy.name))]);
}
const roleCreate = async (r) => (L.roles ? log(r.guild, 'serwer', 'Role Created', [ui.row('Role', `<@&${r.id}> ${ui.code(r.name)}`)]) : null);
const roleDelete = async (r) => (L.roles ? log(r.guild, 'serwer', 'Role Deleted', [ui.row('Role', ui.code(r.name))], { color: CZERWONY }) : null);

module.exports = {
  name: 'logi serwerowe',
  events: { messageDelete, messageUpdate, guildMemberAdd, guildMemberRemove, guildMemberUpdate, guildBanAdd, guildBanRemove, channelCreate, channelDelete, channelUpdate, roleCreate, roleDelete, voiceStateUpdate },
};
