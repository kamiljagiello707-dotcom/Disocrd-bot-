// 🐒 JungleExchange︲🔒 PRZEJĘTY TICKET: po „Przejmij Ticketa” kanał zmienia nazwę na „🔒︲wymiana-nick” i przechodzi do kategorii tego exchangera
// (config.tickets.ownCategory; bot tworzy ją przy jego pierwszym tickecie), a u reszty ekipy do „Przejęte”. Po „Odprzejmij” wraca do swojego działu.
// Pisać mogą tylko klient, osoba, która przejęła ticket, dodane osoby i administracja – reszta obsługi dalej widzi ticket, ale nie pisze.
// Uprawnienia zawsze liczymy od zera z kategorii + stanu ticketu w bazie, więc po restarcie, przekazaniu czy zmianie działu nic się nie rozjeżdża.
const { ChannelType, PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const liczniki = require('./liczniki.js');
const { Ticket, Seller } = require('../db/models');
const { ticketChannelName, ownCategoryName, cleanNick } = require('../style/symbols.js');

const T = config.tickets;
const OSOBA = [P.ViewChannel, P.ReadMessageHistory, P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];
const BEZ_PINGU = [P.MentionEveryone]; // klient nie woła @everyone na tickecie
const PISANIE = P.SendMessages | P.SendMessagesInThreads | P.CreatePublicThreads | P.CreatePrivateThreads;
const bity = (lista) => lista.reduce((a, b) => a | b, 0n);

// nazwa kanału ticketu: „🛟︲pomoc-nick”, po przejęciu „🔒︲pomoc-nick”
const nazwa = (typ, tag, locked = false) => ticketChannelName(locked ? T.lockEmoji : typ.chEmoji || '🎫', typ.short, cleanNick(tag));

// pełna lista uprawnień kanału: kategoria działu + klient + dodane osoby (+ exchangerzy, + blokada pisania, gdy ticket jest przejęty)
function uprawnienia(guild, parent, { userId, members = [], claimedBy = null, locked = false, sellersIn = false }) {
  const zawszePisza = new Set(['admin', 'coowner', 'owner'].map((k) => ids.roleId(guild.id, k)).filter(Boolean));
  const perms = parent.permissionOverwrites.cache
    .filter((o) => o.type !== 0 || guild.roles.cache.has(o.id)) // skasowana rola potrafi jeszcze wisieć w pamięci – z nią Discord nie przyjąłby kanału
    .map((o) => ({ id: o.id, type: o.type, allow: BigInt(o.allow.bitfield), deny: BigInt(o.deny.bitfield) }));
  const exchanger = sellersIn && ids.roleId(guild.id, 'seller');
  if (exchanger && !perms.some((w) => w.id === exchanger)) perms.push({ id: exchanger, type: 0, allow: bity(OSOBA), deny: bity(BEZ_PINGU) });
  if (locked)
    for (const w of perms) {
      if (w.type !== 0 || w.id === guild.id || zawszePisza.has(w.id) || !(w.allow & P.SendMessages)) continue;
      w.allow &= ~PISANIE;
      w.deny |= PISANIE;
    }
  for (const id of new Set([userId, ...members, ...(locked && claimedBy ? [claimedBy] : [])])) perms.push({ id, type: 1, allow: OSOBA, deny: BEZ_PINGU });
  return perms;
}

const typTicketu = (t) => T.types.find((x) => x.id === t.type) || T.types.find((x) => x.id === T.fallback);
// kategoria exchangera – powstaje przy jego pierwszym tickecie, zaraz pod „Przejęte” (dwa tickety naraz nie zrobią dwóch)
const robione = new Map();
function kategoriaExchangera(guild, userId) {
  const klucz = `${guild.id}:${userId}`;
  if (!robione.has(klucz)) robione.set(klucz, znajdzAlboZrob(guild, userId).finally(() => robione.delete(klucz)));
  return robione.get(klucz);
}
async function znajdzAlboZrob(guild, userId) {
  const s = await Seller.findOne({ guildId: guild.id, userId, active: true }).lean();
  if (!s) return null;
  const member = await guild.members.fetch(userId).catch(() => null);
  const nowaNazwa = ownCategoryName(require('./sellers.js').czysty(member?.displayName));
  const jest = s.categoryId && (await guild.channels.fetch(s.categoryId).catch(() => null));
  if (jest) {
    if (member) liczniki.zmien(jest, nowaNazwa, 'Nick exchangera');
    return jest.id;
  }
  const obok = guild.channels.cache.get(ids.categoryId(guild.id, T.claimedCategory)) || guild.channels.cache.get(ids.categoryId(guild.id, 'tkExchange'));
  const permissionOverwrites = require('../setup.js').uprawnienia(guild, 'ticket', Object.fromEntries(config.roles.map((r) => [r.key, ids.roleId(guild.id, r.key)])), guild.client.user.id, ['admin']);
  const ch = await guild.channels
    .create({ name: nowaNazwa, type: ChannelType.GuildCategory, position: obok?.rawPosition, permissionOverwrites, reason: `${config.name} – kategoria exchangera` })
    .catch((err) => console.error('⚠️ Kategoria exchangera:', err.message));
  if (ch) await Seller.updateOne({ _id: s._id }, { categoryId: ch.id });
  return ch?.id || null;
}
// ktoś już u nas nie wymienia, a jego kategoria jest pusta → znika
async function pusta(guild, categoryId) {
  const s = categoryId && (await Seller.findOne({ guildId: guild.id, categoryId, active: false }).lean());
  if (!s || guild.channels.cache.some((c) => c.parentId === categoryId)) return;
  const ch = await guild.channels.fetch(categoryId).catch(() => null);
  if (ch) await ch.delete(`${config.name} – pusta kategoria`).catch(() => {});
  await Seller.updateOne({ _id: s._id }, { categoryId: null });
}
// kategoria, w której ticket ma teraz wisieć: przejęta wymiana → kategoria exchangera, reszta przejętych → „Przejęte”, wolny → kategoria działu
async function miejsce(guild, t) {
  const swoja = t.claimedBy && T.ownCategory && typTicketu(t).order ? await kategoriaExchangera(guild, t.claimedBy) : null;
  return swoja || (t.claimedBy && T.claimedCategory && ids.categoryId(guild.id, T.claimedCategory)) || ids.categoryId(guild.id, typTicketu(t).category);
}
// uprawnienia kanału zostają bez zmian; pełna kategoria (limit 50 kanałów) → ticket po prostu zostaje tam, gdzie był
async function przenies(guild, ch, t) {
  const cel = await miejsce(guild, t);
  const stara = ch.parentId;
  if (!cel || stara === cel) return;
  await ch.setParent(cel, { lockPermissions: false, reason: t.claimedBy ? 'Ticket przejęty' : 'Ticket otwarty' }).catch((err) => console.error(`⚠️ Kategoria ticketu ${t.code}:`, err.message));
  await pusta(guild, stara);
}
// /setup i nowa wersja bota: otwarte tickety trafiają do swoich kategorii
async function ulozTickety(guild) {
  for (const t of await Ticket.find({ guildId: guild.id, status: 'open' }).lean()) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (ch) await przenies(guild, ch, t);
  }
}

// ustaw kategorię, uprawnienia i nazwę kanału wg stanu ticketu
async function zastosuj(guild, ch, t) {
  const typ = typTicketu(t);
  const parentId = ids.categoryId(guild.id, typ.category) || ch.parentId;
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) return;
  const locked = Boolean(T.lockOnClaim && t.claimedBy);
  const powod = locked ? 'Ticket przejęty' : 'Ticket otwarty';
  await przenies(guild, ch, t);
  await ch.permissionOverwrites
    .set(uprawnienia(guild, parent, { userId: t.userId, members: t.members, claimedBy: t.claimedBy, locked, sellersIn: t.sellersIn }), powod)
    .catch((err) => console.error('⚠️ Uprawnienia ticketu:', err.message));
  if (t.locked !== locked) await t.updateOne({ locked });
  t.locked = locked;
  // zmiana nazwy leci przez kolejkę (Discord pozwala na 2 zmiany w 10 min) – nic nie blokuje bota
  liczniki.zmien(ch, nazwa(typ, t.userTag, locked), powod);
}

module.exports = { nazwa, uprawnienia, zastosuj, ulozTickety, pusta };
