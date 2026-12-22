// 💧 FastBuy™︲LISTY: Scammers i Blacklist działają tak samo – karta na kanale listy, ranga (albo kick / ban z configu), PV, log i licznik.
// Osoba z listy traci rangę Member i sprzedawanie, widzi tylko #appeals. Wpis bez ID Discorda też działa (znany nick, telefon, link).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('./proofy.js');
const sticky = require('./sticky.js');
const liczniki = require('./liczniki.js');
const identity = require('./identity.js');
const { ListEntry, ScamReport } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const LISTY = {
  scammer: { kanal: 'scam', rola: 'scammer', nazwa: 'Scammers', jako: 'scammers list', tytul: 'Scammer', ikona: 'scam', banner: 'scam', color: config.checks.verdicts.scam.color, zdanie: '**Do not buy** from this person. They are a **__confirmed scammer__**.' },
  blacklist: { kanal: 'blacklist', rola: 'blacklisted', nazwa: 'Blacklist', jako: 'blacklist', tytul: 'Blacklist', ikona: 'ban', banner: 'blacklist', color: config.color, zdanie: '**This person** can no longer use our __services__.' },
};
const osoba = ({ userId, tag }) => [userId ? `<@${userId}>` : '', tag ? ui.code(tag) : ''].filter(Boolean).join(' ') || ui.code('Unknown');

// kogo nie wolno wpisać: bot, właściciel i administracja → tekst odmowy albo null
async function nieWolno(guild, userId) {
  if (!userId) return null;
  if (userId === guild.client.user.id || userId === guild.ownerId) return 'This person **cannot** be added to a __list__.';
  const m = await guild.members.fetch(userId).catch(() => null);
  return m && ids.isAdmin(m) ? 'An **administrator** cannot be added to a __list__.' : null;
}
// wpis tej osoby (Scammers przed Blacklist) albo null
const naLiscie = (guildId, userId, kind) => ListEntry.findOne({ guildId, userId, ...(kind ? { kind } : {}) }).sort({ kind: -1 }).lean();

// „Our Records” w tickecie: co już wiemy o osobie (listy, poprzedni werdykt, otwarte zgłoszenia, zweryfikowany sprzedawca) → gotowe wiersze
//   refId = dokument tego ticketu (sprawdzenie albo zgłoszenie) – jego samego nie liczymy
async function historia(guild, { id, keys, refId }) {
  const W = config.checks.verdicts;
  const { wpisy, check, seller } = await identity.dane(guild.id, { id, keys, bezChecka: refId });
  const zgloszenia = await ScamReport.countDocuments({ guildId: guild.id, status: 'open', _id: { $ne: refId }, $or: [{ keys: { $in: keys } }, { suspectId: id || 'none' }] });
  return [
    ...wpisy.filter((x) => String(x.refId) !== String(refId)).map((x) => ui.row(LISTY[x.kind].nazwa, ui.code(x.reason), e(LISTY[x.kind].ikona))),
    check ? ui.row('Previous Verdict', `${ui.code(W[check.verdict].label)} ${ui.ts(check.decidedAt, 'D')}`, e(W[check.verdict].emoji)) : null,
    zgloszenia ? ui.row('Open Reports', ui.code(zgloszenia), e('pirate')) : null,
    seller ? ui.row('Verified Seller', ui.code(`Limit ${ui.zl(seller.limitGr)}`), e('safe')) : null,
  ].filter(Boolean);
}

// ───────────── karta na kanale listy ─────────────
async function karta(guild, w, { ping = false } = {}) {
  const L = LISTY[w.kind];
  const user = w.userId ? await guild.client.users.fetch(w.userId).catch(() => null) : null;
  const rola = ping && w.kind === 'scammer' ? ids.roleId(guild.id, 'pingScam') : '';
  const tekst = [
    ui.quote(L.zdanie, e(L.ikona)),
    '',
    ui.row('Person', osoba(w)),
    w.userId ? ui.row('User ID', ui.code(w.userId)) : null,
    ui.row('Reason', ui.code(w.reason)),
    ui.row('Added', ui.ts(w.createdAt, 'D')),
  ].filter((x) => x !== null).join('\n');
  return ui.panel({
    title: L.tytul,
    blocks: [{ text: tekst, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }],
    rows: w.proofs?.length ? [ui.buttons(ui.button(`ls:ev:${w._id}`, 'View Evidence', e('proof')))] : [],
    banner: L.banner,
    footer: L.nazwa,
    color: L.color,
    top: rola ? `<@&${rola}>` : undefined,
    mentions: rola ? { roles: [rola] } : undefined,
  });
}
const wiadomosc = async (guild, w) => {
  const ch = w.channelId && (await guild.channels.fetch(w.channelId).catch(() => null));
  return ch && w.messageId ? ch.messages.fetch(w.messageId).catch(() => null) : null;
};
async function opublikuj(guild, w) {
  const stara = await wiadomosc(guild, w);
  if (stara) return stara.edit(ui.forEdit(await karta(guild, w))).catch((err) => console.error('⚠️ Karta listy:', err.message));
  const id = ids.channelId(guild.id, LISTY[w.kind].kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  const msg = await ch.send(await karta(guild, w, { ping: true })).catch((err) => console.error('⚠️ Karta listy:', err.message));
  if (msg) await ListEntry.updateOne({ _id: w._id }, { channelId: ch.id, messageId: msg.id });
  await sticky.przyklej(ch, LISTY[w.kind].kanal).catch(() => {}); // panel wraca na sam dół
  return msg;
}

// ───────────── co bot robi z osobą (config.lists) ─────────────
async function ogranicz(guild, w) {
  const akcja = config.lists[w.kind] || 'none';
  if (!w.userId || akcja === 'none') return '';
  const powod = ui.tnij(`${LISTY[w.kind].nazwa}: ${w.reason}`, 400);
  const blad = (err) => console.error(`⚠️ ${LISTY[w.kind].nazwa} (${akcja}):`, err.message);
  if (akcja === 'ban') return guild.bans.create(w.userId, { reason: powod }).then(() => 'Banned', (err) => (blad(err), ''));
  const member = await guild.members.fetch(w.userId).catch(() => null);
  if (!member) return '';
  if (akcja === 'kick') return member.kick(powod).then(() => 'Kicked', (err) => (blad(err), ''));
  // ranga Member musi zniknąć – inaczej osoba dalej widziałaby kanały
  const rola = ids.roleId(guild.id, LISTY[w.kind].rola);
  const czlonek = ids.roleId(guild.id, 'member');
  if (czlonek && member.roles.cache.has(czlonek)) {
    await member.roles.remove(czlonek, powod).catch(blad);
    await ListEntry.updateOne({ _id: w._id }, { hadMember: true });
  }
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, powod).catch(blad);
  return 'Access restricted';
}
const dm = async (guild, userId, tresc, wiersze = [], wezwanie = '') => {
  const user = userId && (await guild.client.users.fetch(userId).catch(() => null));
  if (user && !user.bot) await user.send(ui.panel({ title: 'Your Status', small: true, blocks: [ui.zaczepka({ body: tresc, cta: wezwanie }, 'shield', ...wiersze)], footer: 'Your Status' })).catch(() => {});
};

// ───────────── DODAJ (drugi raz ta sama osoba = aktualizacja wpisu) → { wpis, nowy } ─────────────
async function dodaj(guild, kind, { userId = null, tag = '', tekst = '', reason, proofs = [], byId, source = 'admin', refId = null }) {
  const L = LISTY[kind];
  const user = userId ? await guild.client.users.fetch(userId).catch(() => null) : null;
  const nazwa = ui.tnij(user?.username || tag, 100);
  const keys = identity.kluczeOsoby({ id: userId, tag: user?.username, tekst: tekst || tag });
  const stary = await ListEntry.findOne({ guildId: guild.id, kind, $or: [...(userId ? [{ userId }] : []), { userId: null, keys: { $in: keys } }] });
  const pola = { tag: nazwa || stary?.tag || '', reason: ui.tnij(ui.clean(reason), 400), addedBy: byId, source, refId, ...(proofs.length ? { proofs } : {}) };
  const w = stary
    ? await ListEntry.findOneAndUpdate({ _id: stary._id }, { $set: { ...pola, ...(userId ? { userId } : {}) }, $addToSet: { keys: { $each: keys } } }, { new: true, runValidators: true })
    : await ListEntry.create({ guildId: guild.id, kind, userId, keys, ...pola });
  // sprzedawca albo ktoś z zespołu trafia na listę → od razu traci swoje rangi
  const member = userId && (await guild.members.fetch(userId).catch(() => null));
  if (member) {
    await require('./sellers.js').usun(guild, userId);
    const role = [...config.team.ladders.flat(), 'vacation'].map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r));
    if (role.length) await member.roles.remove(role, L.nazwa).catch(() => {});
  }
  if (!stary) {
    const odwolanie = config.lists[kind] === 'role' && member ? `You may **submit an appeal** on ${ids.channelMention(guild.id, 'appeals', '#appeals')}.` : '';
    await dm(guild, userId, `You have been **added** to the **__${L.jako}__** of ${ui.marka()}.`, [ui.row('Reason', ui.code(w.reason))], odwolanie);
  }
  const skutek = await ogranicz(guild, w);
  await opublikuj(guild, w);
  await log(
    guild,
    'kary',
    stary ? `${L.nazwa}: Entry Updated` : `${L.nazwa}: Person Added`,
    [
      ui.row('Person', user ? kto(user) : osoba(w)),
      ui.row('Reason', ui.code(w.reason)),
      ui.row('Added By', `<@${byId}>`),
      skutek ? ui.row('Action', ui.code(skutek)) : null,
      ui.row('Search Keys', keys.map((k) => ui.code(k.replace(/^(\w+):/, '$1 '))).join(' ')),
      w.proofs.length ? ui.row('Evidence', proofy.linki(w.proofs)) : null,
    ],
    { user },
  );
  if (kind === 'scammer') await liczniki.odswiez(guild, 'scammers');
  registry.refreshSoon(guild, 'admin');
  return { wpis: w, nowy: !stary };
}

// ───────────── USUŃ → true, gdy wpis naprawdę zniknął ─────────────
async function usun(guild, w, { byId, powod = '', cicho = false } = {}) {
  const r = await ListEntry.deleteOne({ _id: w._id });
  if (!r.deletedCount) return false;
  const L = LISTY[w.kind];
  const msg = await wiadomosc(guild, w);
  if (msg) await msg.delete().catch(() => {});
  if (w.userId) {
    if (config.lists[w.kind] === 'ban') await guild.bans.remove(w.userId, `${L.nazwa}: removed`).catch(() => {});
    const member = await guild.members.fetch(w.userId).catch(() => null);
    const rola = ids.roleId(guild.id, L.rola);
    if (member && rola && member.roles.cache.has(rola)) await member.roles.remove(rola, `${L.nazwa}: removed`).catch(() => {});
    const inny = await naLiscie(guild.id, w.userId); // dalej na drugiej liście → bez powrotu rangi
    const czlonek = ids.roleId(guild.id, 'member');
    if (member && w.hadMember && czlonek && !inny) await member.roles.add(czlonek, `${L.nazwa}: removed`).catch(() => {});
    if (inny && w.hadMember) await ListEntry.updateOne({ _id: inny._id }, { hadMember: true });
    if (!cicho) await dm(guild, w.userId, `You have been **removed** from the **__${L.jako}__** of ${ui.marka()}.`);
  }
  await log(guild, 'kary', `${L.nazwa}: Person Removed`, [ui.row('Person', osoba(w)), w.userId ? ui.row('User ID', ui.code(w.userId)) : null, ui.row('Removed By', byId ? `<@${byId}>` : ui.code('System')), powod ? ui.row('Reason', ui.code(powod)) : null, ui.row('Previous Reason', ui.code(w.reason))]);
  if (w.kind === 'scammer') await liczniki.odswiez(guild, 'scammers');
  registry.refreshSoon(guild, 'admin');
  return true;
}

// ───────────── ktoś wchodzi na serwer → true, gdy jest na liście ─────────────
async function wejscie(member) {
  const w = await naLiscie(member.guild.id, member.id);
  if (w) {
    const skutek = await ogranicz(member.guild, w);
    await log(member.guild, 'kary', 'Listed Person Joined', [ui.row('Person', kto(member.user)), ui.row('List', ui.code(LISTY[w.kind].nazwa)), ui.row('Reason', ui.code(w.reason)), skutek ? ui.row('Action', ui.code(skutek)) : null], { user: member.user });
    return true;
  }
  // wpis bez ID, ale z tą samą nazwą użytkownika – tylko sygnał dla obsługi
  const podobny = await ListEntry.findOne({ guildId: member.guild.id, userId: null, keys: `nick:${member.user.username.toLowerCase()}` }).lean();
  if (podobny) await log(member.guild, 'kary', 'Possible Listed Person Joined', [ui.row('Person', kto(member.user)), ui.row('List', ui.code(LISTY[podobny.kind].nazwa)), ui.row('Same Username As', ui.code(podobny.tag)), ui.row('Reason', ui.code(podobny.reason))], { user: member.user });
  return false;
}

module.exports = { LISTY, osoba, nieWolno, naLiscie, historia, dodaj, usun, wejscie };
