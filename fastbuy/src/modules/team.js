// 💧 FastBuy™︲TEAM (Admin Panel → Team): Promote, Demote, Give / Remove Role, Team Warnings, Remove From Team, Team Members.
// Każda zmiana sama ląduje na #team-changes jako karta, osoba dostaje PV, a wszystko trafia do logów zespołu.
// Ostrzeżenia zespołu 3/3 = bot sam kończy współpracę.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Warn } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TM = config.team;
const RANGI = TM.ladders.flat(); // wszystkie rangi zespołu
const DZIEN = 24 * 60 * 60 * 1000;
const nazwaRangi = (k) => config.roles.find((r) => r.key === k)?.name || k;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Team');

// ───────────── KARTY NA #TEAM-CHANGES ─────────────
// zmiana(guild, { tytul, staffId, osoba (GuildMember | User), etykieta, wiersze: [[etykieta, wartość, ikona]], pv: 'tekst na PV', pvWiersze })
async function zmiana(guild, { tytul, staffId, osoba, etykieta = 'Seller', wiersze = [], pv, pvWiersze = wiersze }) {
  const user = osoba.user || osoba;
  const dane = (lista) => lista.filter(Boolean).map(([l, w, ikona]) => ui.row(l, w, e(ikona || 'arrow')));
  const staff = ui.row('Staff', staffId ? `<@${staffId}>` : ui.code('System'), e('shield'));
  const id = ids.channelId(guild.id, 'changes');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.panel({ title: tytul, blocks: [[ui.row(etykieta, `<@${user.id}>`, e('person')), ...dane(wiersze), staff].join('\n')], footer: 'Team Changes' })).catch((err) => console.error('⚠️ Zmiany w zespole:', err.message));
  if (pv) await user.send(ui.panel({ title: tytul, small: true, blocks: [ui.zaczepka({ body: pv }, 'info', ...dane(pvWiersze))], footer: 'Team' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row(etykieta, kto(user)), ...dane(wiersze), staff], { user });
}
const zPowodem = (powod) => (powod ? ['Reason', ui.code(powod), 'pencil'] : null);

// ───────────── KTO KOGO MOŻE RUSZYĆ ─────────────
// pozycja osoby: -1 nikt, 0 sprzedawca, 1… obsługa, wyżej administracja i właściciel
const poziom = (m) => {
  if (!m) return -1;
  if (ids.isOwner(m)) return 99;
  if (ids.isAdmin(m)) return 50;
  return Math.max(ids.maRole(m, TM.sellerRanks) ? 0 : -1, ...TM.ladders[0].map((k, n) => (ids.maRole(m, [k]) ? n + 1 : -1)));
};
const rangaOsoby = (m) => (ids.isOwner(m) ? 'Owner' : nazwaRangi([...TM.ladders[0]].reverse().concat([...TM.sellerRanks].reverse()).find((k) => ids.maRole(m, [k])) || 'No Rank'));
// → powód odmowy albo null
function mozna(ktoRobi, kogo) {
  if (!kogo) return 'This person **is not** on the __server__.';
  if (kogo.user.bot) return 'You **cannot** do this to a __bot__.';
  if (kogo.id === ktoRobi.id) return 'You **cannot** change your __own__ rank.';
  if (!ids.isOwner(ktoRobi) && poziom(kogo) >= poziom(ktoRobi)) return 'This person has an **equal or higher** rank. Please contact the __server owner__.';
  return null;
}
const wolno = (member, klucz) => !TM.ownerOnly.includes(klucz) || ids.isOwner(member);

// ───────────── KONIEC WSPÓŁPRACY (ręcznie i automatycznie po 3 ostrzeżeniach) ─────────────
async function wyrzuc(guild, userId, { byId, powod }) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const sprzedawca = Boolean(await sellers.aktywny(guild.id, userId)) || ids.maRole(member, TM.sellerRanks);
  const role = member ? [...RANGI, 'vacation'].map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r)) : [];
  if (!role.length && !sprzedawca) return null;
  const { doZaplatyGr } = await sellers.saldo(guild.id, userId);
  await sellers.usun(guild, userId);
  const zostaly = member ? role.filter((r) => member.roles.cache.has(r)) : [];
  if (zostaly.length) await member.roles.remove(zostaly, `Removed from the team: ${powod}`.slice(0, 500)).catch((err) => console.error('⚠️ Rangi zespołu:', err.message));
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => null)) || { id: userId, send: async () => null };
  await Warn.updateMany({ guildId: guild.id, userId, kind: 'team', active: true }, { active: false, removedBy: byId || 'system' });
  await zmiana(guild, {
    tytul: sprzedawca ? 'Seller Removed' : 'Team Member Removed', staffId: byId, osoba: user, etykieta: sprzedawca ? 'Seller' : 'Member',
    wiersze: [zPowodem(powod), doZaplatyGr ? ['Outstanding Balance', ui.code(ui.zl(doZaplatyGr)), 'money'] : null],
    pv: `**Your cooperation** with ${ui.marka()} has __ended__.`,
  });
  registry.refreshSoon(guild, 'admin');
  return { doZaplatyGr };
}

// ───────────── OSTRZEŻENIA ZESPOŁU ─────────────
const warny = (guildId, userId) => Warn.countDocuments({ guildId, userId, kind: 'team', active: true, expiresAt: { $gt: new Date() } });
async function ostrzez(guild, member, byId, powod) {
  await Warn.create({ guildId: guild.id, userId: member.id, modId: byId, kind: 'team', reason: ui.tnij(powod, 300), expiresAt: new Date(Date.now() + TM.warnDays * DZIEN) });
  const n = await warny(guild.id, member.id);
  await zmiana(guild, {
    tytul: 'Team Warning', staffId: byId, osoba: member, etykieta: ids.maRole(member, TM.sellerRanks) ? 'Seller' : 'Member',
    wiersze: [zPowodem(powod), ['Warnings', ui.code(`${n}/${TM.warnLimit}`), 'warn']],
    pv: `**You have received** a __team warning__ at ${ui.marka()}.`,
  });
  return { n, koniec: n >= TM.warnLimit && Boolean(await wyrzuc(guild, member.id, { byId, powod: `${n} team warnings` })) };
}
async function zdejmijOstrzezenie(guild, id, byId) {
  const w = await Warn.findOneAndUpdate({ _id: id, guildId: guild.id, kind: 'team', active: true }, { active: false, removedBy: byId }, { new: true });
  const user = w && (await guild.client.users.fetch(w.userId).catch(() => null));
  if (!user) return;
  await zmiana(guild, {
    tytul: 'Team Warning Removed', staffId: byId, osoba: user, etykieta: 'Member',
    wiersze: [zPowodem(w.reason), ['Warnings', ui.code(`${await warny(guild.id, w.userId)}/${TM.warnLimit}`), 'warn']],
    pv: `**One of your** team warnings at ${ui.marka()} has been __removed__.`,
  });
}
async function widokOstrzezen(guild) {
  const lista = await Warn.find({ guildId: guild.id, kind: 'team', active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(25).lean();
  const nazwy = new Map();
  for (const w of lista) if (!nazwy.has(w.userId)) nazwy.set(w.userId, (await guild.client.users.fetch(w.userId).catch(() => null))?.username || w.userId);
  return ui.panel({
    title: 'Team Warnings',
    blocks: [lista.length ? lista.slice(0, 12).map((w) => ui.li(`<@${w.userId}> ${ui.code(ui.tnij(w.reason, 60))} ${ui.ts(w.createdAt, 'D')}`)).join('\n') : ui.quote('There are **no** active __team warnings__.', e('ok'))],
    rows: [ui.buttons(ui.button('tm:warnAdd', 'Issue A Warning', e('warn'))), lista.length ? ui.select('tm:warnDel', 'Select a warning to remove...', lista.map((w) => ({ label: `${nazwy.get(w.userId)} - ${w.reason}`, value: String(w._id) }))) : null],
    ephemeral: true,
  });
}

// ───────────── WIDOKI ─────────────
const OPCJE = [
  { label: 'Promote', value: 'promote', emoji: 'medal' },
  { label: 'Demote', value: 'demote', emoji: 'refresh' },
  { label: 'Give Role', value: 'give', emoji: 'plus' },
  { label: 'Remove Role', value: 'take', emoji: 'leave' },
  { label: 'Team Warnings', value: 'warn', emoji: 'warn' },
  { label: 'Remove From Team', value: 'remove', emoji: 'ban' },
  { label: 'Team Members', value: 'list', emoji: 'users' },
];
const widok = () =>
  ui.panel({
    title: 'Team',
    blocks: [ui.zaczepka({ body: '**What would you like** to change in the __team__?', cta: '**Select** an option from the menu __**below**__.' }, 'crown')],
    rows: [ui.select('tm:opt', 'Select an option...', OPCJE.map((o) => ({ ...o, emoji: e(o.emoji) })))],
    ephemeral: true,
  });
async function sklad(guild) {
  await guild.members.fetch().catch(() => null);
  const linie = [];
  for (const k of [...TM.ladders[0]].reverse().concat([...TM.sellerRanks].reverse())) {
    const lista = [...(guild.roles.cache.get(ids.roleId(guild.id, k))?.members.values() || [])].slice(0, 15);
    if (lista.length) linie.push(ui.row(nazwaRangi(k), lista.map((m) => `<@${m.id}>`).join(' '), e(TM.sellerRanks.includes(k) ? 'handshake' : 'shield')));
  }
  return ui.panel({ title: 'Team Members', blocks: [linie.join('\n') || ui.quote('The team has **no** members __yet__.', e('users'))], ephemeral: true });
}

// ───────────── OKIENKA ─────────────
const OSOBA = { id: 'user', label: 'Member', type: 'user', maxValues: 1 };
const POWOD = { id: 'reason', label: 'Reason (Optional)', placeholder: 'e.g. Outstanding work with clients', required: false, max: 200 };
const opcjeRang = (member, klucze) => klucze.filter((k) => wolno(member, k)).map((k) => ({ label: nazwaRangi(k), value: k, emoji: e(TM.sellerRanks.includes(k) ? 'handshake' : RANGI.includes(k) ? 'shield' : 'medal') }));
const ranga = (member, label, klucze) => ({ id: 'rank', label, type: 'select', placeholder: 'Select a role...', options: opcjeRang(member, klucze) });

const OKIENKA = {
  // najniższa ranga sprzedawcy wymaga limitu – daje ją „Add Seller”
  promote: (m) => ['Promote', [OSOBA, ranga(m, 'New Rank', RANGI.filter((k) => k !== TM.sellerRanks[0])), POWOD]],
  demote: (m) => ['Demote', [OSOBA, ranga(m, 'New Rank', TM.ladders.flatMap((l) => l.slice(0, -1))), { ...POWOD, placeholder: 'e.g. Low activity' }]],
  give: (m) => ['Give Role', [OSOBA, ranga(m, 'Role', [...TM.assignable, ...TM.ownerOnly]), { ...POWOD, placeholder: 'e.g. Giveaway prize' }]],
  take: (m) => ['Remove Role', [OSOBA, ranga(m, 'Role', [...TM.assignable, ...TM.ownerOnly]), { ...POWOD, placeholder: 'e.g. No longer needed' }]],
  remove: () => ['Remove From Team', [OSOBA, { ...POWOD, label: 'Reason', required: true, placeholder: 'e.g. Inactivity' }]],
  warnAdd: () => ['Issue A Team Warning', [OSOBA, { ...POWOD, label: 'Reason', required: true, placeholder: 'e.g. No reply in a ticket' }]],
};
const pokaz = (i, akcja) => {
  const [tytul, pola] = OKIENKA[akcja](i.member);
  return i.showModal(ui.modal(`tm:m:${akcja}`, tytul, pola));
};

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'warnAdd') return pokaz(i, 'warnAdd');
  if (akcja === 'warnDel') {
    await i.deferUpdate();
    await zdejmijOstrzezenie(i.guild, i.values[0], i.user.id);
    return i.editReply(ui.forEdit(await widokOstrzezen(i.guild)));
  }
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'list') return i.update(ui.forEdit(await sklad(i.guild)));
    if (v === 'warn') return i.update(ui.forEdit(await widokOstrzezen(i.guild)));
    return OKIENKA[v] ? pokaz(i, v) : null;
  }
  if (akcja !== 'm') return null;

  const uid = ui.osoby(i, 'user')[0];
  const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
  const odmowa = mozna(i.member, member);
  if (odmowa) return i.reply(ODP(odmowa, 'err'));
  const powod = ui.clean(ui.wartosc(i, 'reason'));
  await i.deferReply({ flags: ui.EPH });
  const koniec = (tresc, rodzaj) => i.editReply(ui.forEdit(ODP(tresc, rodzaj)));

  if (a1 === 'warnAdd') {
    if (poziom(member) < 0) return koniec(`<@${uid}> **is not** a team member. Please use __/warn__ instead.`, 'err');
    const w = await ostrzez(i.guild, member, i.user.id, powod);
    return koniec(`<@${uid}> has received a **team warning**: ${ui.code(`${w.n}/${TM.warnLimit}`)}.${w.koniec ? ' They have been **removed** from the __team__.' : ''}`);
  }
  if (a1 === 'remove') {
    const r = await wyrzuc(i.guild, uid, { byId: i.user.id, powod });
    return r ? koniec(`<@${uid}> has been **removed** from the __team__.${r.doZaplatyGr ? ` Outstanding balance: ${ui.code(ui.zl(r.doZaplatyGr))}` : ''}`) : koniec(`<@${uid}> **is not** a team member.`, 'err');
  }

  // zmiany rang
  const klucz = ui.wartosc(i, 'rank');
  const rola = klucz && ids.roleId(i.guildId, klucz);
  if (!klucz) return koniec('Please select a **role** from the __list__.', 'err');
  if (!wolno(i.member, klucz)) return koniec(config.texts.errors.noOwner, 'err');
  if (!rola) return koniec(config.texts.errors.notSetup, 'err');
  const nazwa = nazwaRangi(klucz);
  const przed = rangaOsoby(member);

  if (a1 === 'promote' || a1 === 'demote') {
    const awans = a1 === 'promote';
    const drabinka = TM.ladders.find((l) => l.includes(klucz)) || [];
    const teraz = drabinka.reduce((n, k, idx) => (ids.maRole(member, [k]) ? idx : n), -1);
    const nowa = drabinka.indexOf(klucz);
    if (TM.sellerRanks.includes(klucz) && !(await sellers.aktywny(i.guildId, uid))) return koniec(`<@${uid}> **is not** a verified seller. Please __add__ them first.`, 'err');
    if (nowa < 0 || (awans ? nowa <= teraz : nowa >= teraz)) return koniec(`<@${uid}> currently holds ${ui.code(przed)}, so this would **not** be a __${awans ? 'promotion' : 'demotion'}__.`, 'err');
    // jedna drabinka = jedna ranga naraz (najpierw nowa, potem zdejmujemy starą – sprzedawca ani na chwilę nie zostaje bez rangi)
    await member.roles.add(rola, `${awans ? 'Promotion' : 'Demotion'} • ${i.user.username}`);
    const stare = drabinka.map((k) => ids.roleId(i.guildId, k)).filter((r) => r && r !== rola && member.roles.cache.has(r));
    if (stare.length) await member.roles.remove(stare, `${awans ? 'Promotion' : 'Demotion'} • ${i.user.username}`);
    await zmiana(i.guild, {
      tytul: awans ? 'Promotion' : 'Demotion', staffId: i.user.id, osoba: member, etykieta: 'Member',
      wiersze: [['Rank', `${ui.code(przed)} ${e('next')} ${ui.code(nazwa)}`, awans ? 'medal' : 'refresh'], zPowodem(powod)],
      pvWiersze: [zPowodem(powod)],
      pv: awans ? `**Congratulations!** You have been __promoted__ to **${nazwa}** at ${ui.marka()}.` : `**Your rank** at ${ui.marka()} has been __changed__ to **${nazwa}**.`,
    });
    registry.refreshSoon(i.guild, 'sellers');
    return koniec(`<@${uid}> has been **${awans ? 'promoted' : 'demoted'}** to ${ui.code(nazwa)}.`);
  }

  if (a1 !== 'give' && a1 !== 'take') return null;
  const daj = a1 === 'give';
  if (daj === member.roles.cache.has(rola)) return koniec(`<@${uid}> **${daj ? 'already has' : 'does not have'}** the ${ui.code(nazwa)} role.`, 'err');
  await member.roles[daj ? 'add' : 'remove'](rola, `${daj ? 'Granted' : 'Removed'} • ${i.user.username}`);
  const wiersze = [['Role', ui.code(nazwa), 'medal'], zPowodem(powod)];
  const tytul = daj ? 'Role Granted' : 'Role Removed';
  if (RANGI.includes(klucz) || TM.ownerOnly.includes(klucz)) await zmiana(i.guild, { tytul, staffId: i.user.id, osoba: member, etykieta: 'Member', wiersze, pv: `**Your roles** at ${ui.marka()} have been __updated__.` });
  else await log(i.guild, 'team', tytul, [ui.row('Member', kto(member.user)), ui.row('Role', ui.code(nazwa)), powod ? ui.row('Reason', ui.code(powod)) : null, ui.row('Staff', `<@${i.user.id}>`)], { user: member.user });
  return koniec(`The ${ui.code(nazwa)} role has been **${daj ? 'given to' : 'removed from'}** <@${uid}>.`);
}

module.exports = { name: 'zespół', prefix: 'tm', handle, widok, zmiana, mozna, wyrzuc };
