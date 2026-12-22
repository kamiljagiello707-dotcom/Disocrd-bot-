// 💙 kxnto™︲LOGI SERWEROWE: usunięte i edytowane wiadomości, wejścia i wyjścia (z wiekiem konta), rangi i nicki,
// bany, kanały, rangi serwera i kanały głosowe. Każdy rodzaj można wyłączyć w config.serverLogs. Wygląd jak reszta logów.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { log, kto } = require('../logs.js');

const L = config.serverLogs;
const DZIEN = 24 * 60 * 60 * 1000;
// kanały logów nie logują same siebie (inaczej pętla)
const kanalyLogow = (guildId) => new Set(['logGeneral', 'logMembers', 'logMessages', 'logServer', 'logTickets', 'logLc', 'logPunish', 'logInvites', 'logMoney', 'logPartners', 'logTeam', 'transcripts', 'proofs'].map((k) => ids.channelId(guildId, k)).filter(Boolean));
const tresc = (s) => ui.code(ui.tnij(s || '(pusta / tylko załącznik)', 900));

async function messageDelete(msg) {
  if (!L.messages || !msg.guild || msg.author?.bot || kanalyLogow(msg.guild.id).has(msg.channelId)) return;
  if (msg.partial && !msg.author) return log(msg.guild, 'wiadomosci', 'Usunięta Wiadomość', [ui.row('Kanał', `<#${msg.channelId}>`), ui.row('Treść', ui.code('Stara wiadomość - bot jej nie pamięta'))]);
  const zal = msg.attachments?.size ? [...msg.attachments.values()].map((a) => a.name).join(', ') : '';
  return log(msg.guild, 'wiadomosci', 'Usunięta Wiadomość', [ui.row('Autor', kto(msg.author)), ui.row('Kanał', `<#${msg.channelId}>`), ui.row('Treść', tresc(msg.content)), zal ? ui.row('Załączniki', ui.code(ui.tnij(zal, 200))) : null, ui.row('Wysłana', ui.ts(msg.createdAt))], { user: msg.author });
}

async function messageUpdate(stara, nowa) {
  if (!L.messages || !nowa.guild || nowa.author?.bot || kanalyLogow(nowa.guild.id).has(nowa.channelId)) return;
  if (stara.partial || stara.content === nowa.content || !nowa.content) return; // embed z linku albo nieznana treść
  return log(nowa.guild, 'wiadomosci', 'Edytowana Wiadomość', [ui.row('Autor', kto(nowa.author)), ui.row('Kanał', `<#${nowa.channelId}>`), ui.row('Przed', tresc(stara.content)), ui.row('Po', tresc(nowa.content)), ui.row('Link', nowa.url)], { user: nowa.author });
}

async function guildMemberAdd(m) {
  if (!L.members) return;
  const wiek = Math.floor((Date.now() - m.user.createdTimestamp) / DZIEN);
  return log(m.guild, 'wejscia', 'Nowa Osoba', [ui.row('Osoba', kto(m.user)), ui.row('Konto Założone', `${ui.ts(m.user.createdAt, 'D')} ${ui.code(ui.odm(wiek, 'dzień', 'dni', 'dni'))}`), wiek < 7 ? ui.row('Uwaga', ui.code('Świeże konto')) : null, ui.row('Osób Na Serwerze', ui.code(m.guild.memberCount))], { user: m.user, color: 0x2ed573 });
}
async function guildMemberRemove(m) {
  if (!L.members) return;
  const role = m.roles?.cache?.filter((r) => r.id !== m.guild.id).map((r) => r.name) || [];
  return log(m.guild, 'wejscia', 'Osoba Wyszła', [ui.row('Osoba', kto(m.user)), m.joinedAt ? ui.row('Dołączyła', ui.ts(m.joinedAt)) : null, role.length ? ui.row('Rangi', ui.code(ui.tnij(role.join(', '), 300))) : null, ui.row('Osób Na Serwerze', ui.code(m.guild.memberCount))], { user: m.user, color: 0xff4757 });
}

async function guildMemberUpdate(stary, nowy) {
  if (stary.partial) return;
  if (L.roles) {
    const dodane = nowy.roles.cache.filter((r) => !stary.roles.cache.has(r.id));
    const zabrane = stary.roles.cache.filter((r) => !nowy.roles.cache.has(r.id));
    if (dodane.size || zabrane.size)
      await log(nowy.guild, 'serwer', 'Zmiana Rang', [ui.row('Osoba', kto(nowy.user)), dodane.size ? ui.row('Dodane', dodane.map((r) => ui.code(r.name)).join(' . ')) : null, zabrane.size ? ui.row('Zabrane', zabrane.map((r) => ui.code(r.name)).join(' . ')) : null], { user: nowy.user });
  }
  if (L.nicks && stary.nickname !== nowy.nickname)
    await log(nowy.guild, 'serwer', 'Zmiana Nicku', [ui.row('Osoba', kto(nowy.user)), ui.row('Przed', ui.code(stary.nickname || '(brak)')), ui.row('Po', ui.code(nowy.nickname || '(brak)'))], { user: nowy.user });
}

async function guildBanAdd(ban) {
  if (!L.bans) return;
  const pelny = await ban.fetch().catch(() => ban);
  return log(ban.guild, 'kary', 'Ban', [ui.row('Osoba', kto(ban.user)), ui.row('Powód', ui.code(pelny.reason || 'Brak powodu'))], { user: ban.user, color: 0xff4757 });
}
async function guildBanRemove(ban) {
  if (!L.bans) return;
  return log(ban.guild, 'kary', 'Unban', [ui.row('Osoba', kto(ban.user))], { user: ban.user, color: 0x2ed573 });
}

const TYP = { 0: 'Tekstowy', 2: 'Głosowy', 4: 'Kategoria', 5: 'Ogłoszenia', 13: 'Scena', 15: 'Forum' };
async function channelCreate(ch) {
  if (!L.channels || !ch.guild) return;
  return log(ch.guild, 'serwer', 'Nowy Kanał', [ui.row('Kanał', `<#${ch.id}> ${ui.code(ch.name)}`), ui.row('Typ', ui.code(TYP[ch.type] || ch.type))]);
}
async function channelDelete(ch) {
  if (!L.channels || !ch.guild) return;
  if (require('./tickets.js').otwarte.has(ch.id) || /^[^a-z0-9]*\s*[ˈ︲•⠀]/i.test(ch.name)) return; // tickety mają swoje logi
  return log(ch.guild, 'serwer', 'Usunięty Kanał', [ui.row('Kanał', ui.code(ch.name)), ui.row('Typ', ui.code(TYP[ch.type] || ch.type))], { color: 0xff4757 });
}
async function channelUpdate(stary, nowy) {
  if (!L.channels || !nowy.guild || stary.name === nowy.name) return;
  if (stary.name.replace(/\d+/g, '') === nowy.name.replace(/\d+/g, '')) return; // liczniki w nazwach kanałów
  if (require('./tickets.js').otwarte.has(nowy.id)) return; // 🔒 kłódka na tickecie
  return log(nowy.guild, 'serwer', 'Zmiana Nazwy Kanału', [ui.row('Kanał', `<#${nowy.id}>`), ui.row('Przed', ui.code(stary.name)), ui.row('Po', ui.code(nowy.name))]);
}
async function roleCreate(r) {
  if (L.roles) return log(r.guild, 'serwer', 'Nowa Ranga', [ui.row('Ranga', `<@&${r.id}> ${ui.code(r.name)}`)]);
}
async function roleDelete(r) {
  if (L.roles) return log(r.guild, 'serwer', 'Usunięta Ranga', [ui.row('Ranga', ui.code(r.name))], { color: 0xff4757 });
}

async function voiceStateUpdate(stary, nowy) {
  if (!L.voice || stary.channelId === nowy.channelId || nowy.member?.user?.bot) return;
  const u = nowy.member?.user;
  if (!u) return;
  if (!stary.channelId) return log(nowy.guild, 'serwer', 'Wejście Na Kanał Głosowy', [ui.row('Osoba', kto(u)), ui.row('Kanał', `<#${nowy.channelId}>`)], { user: u });
  if (!nowy.channelId) return log(nowy.guild, 'serwer', 'Wyjście Z Kanału Głosowego', [ui.row('Osoba', kto(u)), ui.row('Kanał', `<#${stary.channelId}>`)], { user: u });
  return log(nowy.guild, 'serwer', 'Zmiana Kanału Głosowego', [ui.row('Osoba', kto(u)), ui.row('Z', `<#${stary.channelId}>`), ui.row('Na', `<#${nowy.channelId}>`)], { user: u });
}

module.exports = {
  name: 'logi-serwera',
  events: { messageDelete, messageUpdate, guildMemberAdd, guildMemberRemove, guildMemberUpdate, guildBanAdd, guildBanRemove, channelCreate, channelDelete, channelUpdate, roleCreate, roleDelete, voiceStateUpdate },
};
