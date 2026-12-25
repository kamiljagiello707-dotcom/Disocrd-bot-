// ⚔️ AnarchiaShop︲🔒 PRZEJĘTY TICKET: po „Przejmij Ticketa” kanał zmienia nazwę na „🔒︲zakup-nick”, a pisać mogą tylko klient, osoba, która przejęła ticket,
// dodane osoby i administracja – reszta obsługi dalej widzi ticket, ale nie pisze. „Dodaj Sprzedawców” wpuszcza na ticket całą rolę Sprzedawca.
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
const bity = (lista) => lista.reduce((a, b) => a | b, 0n);

// nazwa kanału ticketu: „🆘︲pomoc-nick”, po przejęciu „🔒︲pomoc-nick”
const nazwa = (typ, tag, locked = false) => ticketChannelName(locked ? T.lockEmoji : typ.chEmoji || '🎫', typ.short, cleanNick(tag));

// pełna lista uprawnień kanału: kategoria działu + klient + dodane osoby (+ sprzedawcy, + blokada pisania, gdy ticket jest przejęty)
function uprawnienia(guild, parent, { userId, members = [], claimedBy = null, locked = false, sellersIn = false }) {
  const zawszePisza = new Set(['admin', 'coowner', 'owner'].map((k) => ids.roleId(guild.id, k)).filter(Boolean));
  const perms = parent.permissionOverwrites.cache
    .filter((o) => o.type !== 0 || guild.roles.cache.has(o.id)) // skasowana rola potrafi jeszcze wisieć w pamięci – z nią Discord nie przyjąłby kanału
    .map((o) => ({ id: o.id, type: o.type, allow: BigInt(o.allow.bitfield), deny: BigInt(o.deny.bitfield) }));
  const sprzedawca = sellersIn && ids.roleId(guild.id, 'seller');
  if (sprzedawca && !perms.some((w) => w.id === sprzedawca)) perms.push({ id: sprzedawca, type: 0, allow: bity(OSOBA), deny: bity(BEZ_PINGU) });
  if (locked)
    for (const w of perms) {
      if (w.type !== 0 || w.id === guild.id || zawszePisza.has(w.id) || !(w.allow & P.SendMessages)) continue;
      w.allow &= ~PISANIE;
      w.deny |= PISANIE;
    }
  for (const id of new Set([userId, ...members, ...(locked && claimedBy ? [claimedBy] : [])])) perms.push({ id, type: 1, allow: OSOBA, deny: BEZ_PINGU });
  return perms;
}

// ustaw uprawnienia i nazwę kanału wg stanu ticketu
async function zastosuj(guild, ch, t) {
  const typ = T.types.find((x) => x.id === t.type) || T.types.find((x) => x.id === T.fallback);
  const parentId = ids.categoryId(guild.id, typ.category) || ch.parentId;
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) return;
  const locked = Boolean(T.lockOnClaim && t.claimedBy);
  const powod = locked ? 'Ticket przejęty' : 'Ticket otwarty';
  await ch.permissionOverwrites
    .set(uprawnienia(guild, parent, { userId: t.userId, members: t.members, claimedBy: t.claimedBy, locked, sellersIn: t.sellersIn }), powod)
    .catch((err) => console.error('⚠️ Uprawnienia ticketu:', err.message));
  if (t.locked !== locked) await t.updateOne({ locked });
  t.locked = locked;
  // zmiana nazwy leci przez kolejkę (Discord pozwala na 2 zmiany w 10 min) – nic nie blokuje bota
  liczniki.zmien(ch, nazwa(typ, t.userTag, locked), powod);
}

module.exports = { nazwa, uprawnienia, zastosuj };
