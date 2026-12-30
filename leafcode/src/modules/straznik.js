// 🍂 LeafCode︲STRAŻ SERWERA i ANTY BOT: jedna groźna zmiana wystarczy, żeby stracić serwer, więc bot cofa ją od razu, zanim ktoś z niej skorzysta:
//   • groźne uprawnienia dołożone do rangi (Administrator, zarządzanie serwerem, bany, @everyone…) • ranga zarządu dana ręcznie na Discordzie
//   • obcy webhook • zmieniona nazwa, ikona albo słabsza weryfikacja serwera • obcy bot (wylatuje, a założyciel ma przycisk „Wpuść Bota”)
// Nie dotyczy to założyciela i Zaufanych. Za kilka takich prób w minutę jest kwarantanna (config.guard.limits.prawa).
// Pilnuje też kwarantanny: ranga oddana takiej osobie ręcznie znika, dopóki ktoś zaufany nie kliknie „Oddaj Rangi”.
const { AuditLogEvent: A, WebhookType } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const straz = require('../services/straz.js');
const antynuke = require('./antynuke.js');
const ustawienia = require('../services/ustawienia.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Quarantine } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.guard;
const TO = config.texts.ochrona;
const POWOD = `${config.name} – ${TO.items.straz.name}`;
const zmiana = (wpis, klucz) => wpis.changes?.find((c) => c.key === klucz);
const kim = async (guild, userId) => guild.client.users.fetch(userId).catch(() => null);
const cofniete = (ok) => ui.row('Cofnięte', ui.code(ok ? 'Tak' : 'Nie - rola bota jest zbyt nisko'), e(ok ? 'tak' : 'nie'));
const tak = () => true;
const nie = (err) => {
  console.error('⚠️ Straż serwera:', err.message);
  return false;
};
// alarm + jedna próba więcej do limitu
async function zglos(guild, userId, tytul, wiersze, dane = {}) {
  const user = await kim(guild, userId);
  await straz.alarm(guild, tytul, [ui.row('Osoba', user ? kto(user) : `<@${userId}>`, e('osoba')), ...wiersze], { user, ...dane });
  await antynuke.licz(guild, userId, { co: 'prawa' });
}

// ───────────── UPRAWNIENIA I RANGI ─────────────
// groźne uprawnienia, których ta ranga wcześniej nie miała (nie liczymy tych, które i tak ma @everyone)
const dolozone = (guild, roleId, nowe, stare = 0n) => BigInt(nowe || 0) & ~BigInt(stare || 0) & straz.GROZNE & (roleId === guild.id ? ~0n : ~guild.roles.everyone.permissions.bitfield);
async function ranga(guild, wpis) {
  const z = zmiana(wpis, 'permissions');
  const grozne = z && dolozone(guild, wpis.targetId, z.new, z.old);
  const rola = grozne && (await guild.roles.fetch(wpis.targetId, { force: true }).catch(() => null)); // świeżo z Discorda – wpis w dzienniku bywa szybszy niż sama zmiana
  if (!rola || !(rola.permissions.bitfield & grozne)) return; // ktoś zdążył to już cofnąć
  // zostaje reszta zmian, znika tylko to, co groźne
  const ok = await rola.setPermissions(rola.permissions.bitfield & ~grozne, POWOD).then(tak, nie);
  await zglos(guild, wpis.executorId, TX.role, [ui.row('Ranga', rola.id === guild.id ? '@everyone' : `<@&${rola.id}>`, e('medal')), ui.row('Dodane uprawnienia', straz.nazwyPraw(grozne), e('uwaga')), cofniete(ok)]);
}
// „Administrator” wybrany ręcznie w profilu osoby
async function rangaOsoby(guild, wpis) {
  const dodane = (zmiana(wpis, '$add')?.new || []).map((r) => guild.roles.cache.get(r.id)).filter(Boolean);
  const zarzad = config.guard.roles.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
  const zla = dodane.filter((r) => zarzad.includes(r.id) || dolozone(guild, r.id, r.permissions.bitfield));
  if (!zla.length || straz.zaufany(guild, wpis.targetId)) return;
  const member = await guild.members.fetch({ user: wpis.targetId, force: true }).catch(() => null);
  if (!member || member.user.bot || !zla.some((r) => member.roles.cache.has(r.id))) return; // boty mają swoją rangę od Discorda
  const ok = await member.roles.remove(zla, POWOD).then(tak, nie);
  await zglos(guild, wpis.executorId, TX.rank, [ui.row('Dla', `<@${member.id}>`, e('dalej')), ui.row('Ranga', zla.map((r) => `<@&${r.id}>`).join(' '), e('medal')), cofniete(ok)]);
}

// ───────────── WEBHOOKI ─────────────
async function webhook(guild, wpis) {
  const w = (await guild.fetchWebhooks().catch(() => null))?.get(wpis.targetId);
  if (!w || w.type !== WebhookType.Incoming) return; // obserwowanie ogłoszeń innego serwera jest w porządku
  const ok = await w.delete(POWOD).then(tak, nie);
  await zglos(guild, wpis.executorId, TX.webhook, [ui.row('Kanał', `<#${w.channelId}>`, e('hashtag')), ui.row('Webhook', ui.code(w.name), e('link')), cofniete(ok)]);
}

// ───────────── NAZWA, IKONA I WERYFIKACJA SERWERA ─────────────
async function serwer(guild, wpis) {
  const [nazwa, ikona, poziom] = ['name', 'icon_hash', 'verification_level'].map((k) => zmiana(wpis, k));
  const wiersze = [];
  let ok = true;
  const teraz = await guild.fetch().catch(() => guild);
  if (nazwa?.old && teraz.name === nazwa.new) {
    ok = (await guild.setName(nazwa.old, POWOD).then(tak, nie)) && ok;
    wiersze.push(ui.row('Nazwa', `${ui.code(nazwa.old)} ➜ ${ui.code(nazwa.new)}`, e('olowek')));
  }
  if (ikona && (teraz.icon || null) === (ikona.new || null)) {
    ok = (await guild.setIcon(ikona.old ? guild.client.rest.cdn.icon(guild.id, ikona.old, { size: 1024, extension: 'png' }) : null, POWOD).then(tak, nie)) && ok;
    wiersze.push(ui.row('Ikona', ui.code('Nowa'), e('obraz')));
  }
  if (poziom && poziom.new < poziom.old && teraz.verificationLevel === poziom.new) {
    ok = (await guild.setVerificationLevel(poziom.old, POWOD).then(tak, nie)) && ok;
    wiersze.push(ui.row('Weryfikacja Discorda', ui.code('Słabsza'), e('weryfikacja')));
  }
  if (wiersze.length) await zglos(guild, wpis.executorId, TX.server, [...wiersze, cofniete(ok)]);
}

// ───────────── ANTY BOT ─────────────
async function bot(guild, wpis) {
  const id = wpis.targetId;
  if (ustawienia.wez(guild.id, 'wpuszczone').includes(id) || straz.zaufany(guild, id)) return;
  const member = await guild.members.fetch({ user: id, force: true }).catch(() => null);
  if (!member) return;
  const ok = await KARY.kick.zrob(member, `${config.name} – ${TO.items.boty.name}`).then(tak, nie);
  const user = await kim(guild, wpis.executorId);
  await straz.alarm(guild, TX.bot, [ui.row('Bot', kto(member.user), e('ustawienia')), ui.row('Dodaje', user ? `<@${user.id}> ${ui.code(user.tag)}` : `<@${wpis.executorId}>`, e('osoba')), ui.row('Usunięty', ui.code(ok ? 'Tak' : 'Nie - wymagane ręczne usunięcie'), e(ok ? 'tak' : 'nie'))], {
    user: member.user,
    rows: [ui.buttons(ui.button(`st:bot:${id}`, TO.botAllow, e('plus')))],
    pv: true,
  });
}

const CO = { [A.RoleUpdate]: ranga, [A.RoleCreate]: ranga, [A.MemberRoleUpdate]: rangaOsoby, [A.WebhookCreate]: webhook, [A.GuildUpdate]: serwer };
async function guildAuditLogEntryCreate(wpis, guild) {
  if (straz.pomijany(guild, wpis.executorId)) return null;
  const O = ustawienia.ochrona(guild.id);
  if (wpis.action === A.BotAdd) return O.boty ? bot(guild, wpis) : null;
  return O.straz ? CO[wpis.action]?.(guild, wpis) : null;
}
const guildMemberUpdate = (_, nowy) => straz.pilnuj(nowy);
// osoba z kwarantanny wyszła i weszła jeszcze raz – rang już nie ma, a weryfikacja jej nie przepuści (modules/verify.js)

// ───────────── PRZYCISKI NA ALARMACH ─────────────
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (!straz.zaufany(i.guild, i.user.id)) return i.reply(ui.notice(TO.onlyTrusted, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const odp = (tekst, rodzaj = 'ok') => i.editReply(ui.forReply(ui.notice(ui.fill(tekst, { user: id }), rodzaj)));
  if (akcja === 'bot') {
    await ustawienia.ustaw(i.guildId, 'wpuszczone', [...new Set([...ustawienia.wez(i.guildId, 'wpuszczone'), id])].slice(-50));
    return odp(TO.botAllowed);
  }
  if (akcja === 'oddaj') return (await oddaj(i.guild, id, i.user)) ? odp(TO.jailDone) : odp(TO.jailNone, 'info');
  if (akcja === 'ban') return (await zbanuj(i.guild, id, i.user)) ? odp(TO.jailBanned) : odp(config.texts.errors.generic, 'err');
  return null;
}
async function oddaj(guild, userId, by) {
  if (!(await straz.wypusc(guild, userId, `Oddaje ${by.tag}`))) return false;
  await log(guild, 'ochrona', TO.jailBack, [ui.row('Osoba', kto(await kim(guild, userId)), e('osoba')), ui.row('Oddaje', `<@${by.id}>`, e('korona'))], { user: await kim(guild, userId), color: ui.KOLORY.ok });
  return true;
}
async function zbanuj(guild, userId, by) {
  oznacz(userId);
  if (!(await guild.bans.create(userId, { reason: `${config.name} – ${by.tag}` }).then(tak, nie))) return false;
  await Quarantine.deleteOne({ guildId: guild.id, userId });
  await straz.wczytaj();
  await log(guild, 'ochrona', 'Ban', [ui.row('Osoba', kto(await kim(guild, userId)), e('osoba')), ui.row('Banuje', `<@${by.id}>`, e('korona'))], { user: await kim(guild, userId), color: ui.KOLORY.err });
  return true;
}

module.exports = { name: 'straż serwera', prefix: 'sz', handle, oddaj, events: { guildAuditLogEntryCreate, guildMemberUpdate } };
