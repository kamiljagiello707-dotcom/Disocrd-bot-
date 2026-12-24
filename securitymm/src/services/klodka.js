// 🛡️ SecurityMm™︲🔒 PRZEJĘTY TICKET: po „Przejmij Ticketa” kanał zmienia nazwę na „🔒︲nickˑnick”, a pisać mogą tylko strony, osoba prowadząca,
// dodane osoby i administracja – reszta zespołu dalej widzi ticket, ale nie pisze.
// Uprawnienia zawsze liczymy od zera z kategorii + stanu ticketu w bazie, więc po restarcie, przekazaniu czy zmianie działu nic się nie rozjeżdża.
const { PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const liczniki = require('./liczniki.js');
const { ticketChannelName, cleanNick } = require('../style/symbols.js');

const T = config.tickets;
const OSOBA = [P.ViewChannel, P.ReadMessageHistory, P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];
const BEZ_PINGU = [P.MentionEveryone]; // klient nie woła @everyone na tickecie
const PISANIE = P.SendMessages | P.SendMessagesInThreads | P.CreatePublicThreads | P.CreatePrivateThreads;

// pełna lista uprawnień kanału: kategoria działu + klient + dodane osoby (+ blokada pisania, gdy ticket jest przejęty)
function uprawnienia(guild, parent, { userId, partnerId = null, members = [], claimedBy = null, locked = false }) {
  const zawszePisza = new Set(['admin', 'coowner', 'owner'].map((k) => ids.roleId(guild.id, k)).filter(Boolean));
  const perms = parent.permissionOverwrites.cache.map((o) => {
    const w = { id: o.id, type: o.type, allow: BigInt(o.allow.bitfield), deny: BigInt(o.deny.bitfield) };
    if (locked && o.type === 0 && o.id !== guild.id && !zawszePisza.has(o.id) && w.allow & P.SendMessages) {
      w.allow &= ~PISANIE;
      w.deny |= PISANIE;
    }
    return w;
  });
  for (const id of new Set([userId, partnerId, ...members, ...(locked && claimedBy ? [claimedBy] : [])].filter(Boolean))) perms.push({ id, type: 1, allow: OSOBA, deny: BEZ_PINGU });
  return perms;
}
// „🤝︲nickˑnick” (druga strona dopisuje się, gdy już ją znamy), po przejęciu z kłódką
const nazwa = (t, chEmoji, locked = false) => ticketChannelName(locked ? T.lockEmoji : chEmoji || '🎫', cleanNick(t.userTag), t.partnerTag ? cleanNick(t.partnerTag) : null);

// ustaw uprawnienia i nazwę kanału wg stanu ticketu (chEmoji = emotka działu)
async function zastosuj(guild, ch, t, chEmoji) {
  const typ = T.types.find((x) => x.id === t.type);
  const parentId = ids.categoryId(guild.id, typ?.category) || ch.parentId;
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) return;
  const locked = Boolean(T.lockOnClaim && t.claimedBy);
  await ch.permissionOverwrites
    .set(uprawnienia(guild, parent, { userId: t.userId, partnerId: t.partnerId, members: t.members, claimedBy: t.claimedBy, locked }), locked ? 'Ticket przejęty' : 'Ticket otwarty')
    .catch((err) => console.error('⚠️ Uprawnienia ticketu:', err.message));
  if (t.locked !== locked) await t.updateOne({ locked });
  t.locked = locked;
  // zmiana nazwy leci przez kolejkę (Discord pozwala na 2 zmiany w 10 min) – nic nie blokuje bota
  liczniki.zmien(ch, nazwa(t, chEmoji, locked), locked ? 'Ticket przejęty' : 'Ticket otwarty');
}

module.exports = { BEZ_PINGU, uprawnienia, nazwa, zastosuj };
