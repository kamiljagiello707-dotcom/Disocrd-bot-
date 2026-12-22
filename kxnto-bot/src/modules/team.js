// 💙 kxnto™︲ZESPÓŁ (Panel Admina → Zespół): Dodaj Sprzedawcę, Awansuj, Zdegraduj, Nadaj / Zabierz Rangę, Ostrzeżenia, Wyrzuć, Skład.
// Każda zmiana sama ląduje na #zmiany jako karta („OSTRZEŻENIE”, „WYRZUCENIE SPRZEDAWCY”, „AWANS”, „DEGRADACJA”, „NOWY SPRZEDAWCA”…),
// osoba dostaje PV, a wszystko trafia do logów zespołu. Ostrzeżenia zespołu 3/3 = bot sam kończy współpracę z powodem „3 warny”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Seller, Warn } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TM = config.team;
const DZIEN = 24 * 60 * 60 * 1000;
const nazwaRangi = (k) => config.roles.find((r) => r.key === k)?.name || k;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Zespół');

// ───────────── KARTY NA #ZMIANY ─────────────
// zmiana(guild, { tytul, staffId, osoba (GuildMember|User), wiersze: [[etykieta, wartość, ikona]] , pv: 'tekst na PV' })
async function zmiana(guild, { tytul, staffId, osoba, etykieta = 'Sprzedawca', wiersze = [], pv }) {
  const user = osoba.user || osoba;
  const linie = [ui.row('Staff', staffId ? `<@${staffId}>` : ui.code('Automat'), e('person')), ui.row(etykieta, `<@${user.id}>`, e('person')), ...wiersze.filter(Boolean).map(([l, w, ikona]) => ui.row(l, w, e(ikona || 'arrow')))];
  const id = ids.channelId(guild.id, 'changes');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.panel({ title: tytul, blocks: [linie.join('\n')], footer: 'Zmiany' })).catch((err) => console.error('⚠️ Zmiany:', err.message));
  if (pv) await user.send(ui.panel({ title: tytul, small: true, blocks: [ui.quote(pv, e('info')), linie.join('\n')], footer: 'Zespół' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row('Osoba', kto(user)), ...linie.filter((_, n) => n !== 1)], { user });
}
const POWOD_W = (powod) => (powod ? ['Powód', ui.code(powod), 'pencil'] : null);

// ───────────── KTO KOGO MOŻE RUSZYĆ ─────────────
// pozycja osoby na drabince (-1 = nikt z zespołu); właściciel zawsze najwyżej
const poziom = (member) => {
  if (!member) return -1;
  if (ids.isOwner(member)) return TM.ladder.length + 1;
  let n = -1;
  TM.ladder.forEach((k, i) => {
    if (ids.maRole(member, [k])) n = i;
  });
  if (n < 0 && ids.maRole(member, TM.extra)) return 0;
  return n;
};
const rangaOsoby = (member) => {
  if (ids.isOwner(member)) return 'Właściciel';
  const k = [...TM.ladder].reverse().concat(TM.extra).find((x) => ids.maRole(member, [x]));
  return k ? nazwaRangi(k) : 'Brak';
};
function mozna(kto_, kogo) {
  if (!kogo) return 'Tej osoby **nie ma** na serwerze!';
  if (kogo.user.bot) return 'Botów **nie ruszamy** - my je __kodujemy__!';
  if (kogo.id === kto_.id) return 'Siebie **nie ruszysz** - poproś __właściciela__!';
  if (ids.isOwner(kto_)) return null;
  if (poziom(kogo) >= poziom(kto_) && poziom(kogo) >= 0) return 'Ta osoba ma **równą albo wyższą** rangę - to sprawa dla __właściciela__.';
  return null;
}
const wolno = (member, klucz) => !TM.ownerOnly.includes(klucz) || ids.isOwner(member);

// ───────────── WYRZUCENIE (ręczne i automatyczne po 3 warnach) ─────────────
async function wyrzuc(guild, userId, { byId, powod }) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const bylSprzedawca = Boolean(await Seller.exists({ guildId: guild.id, userId, active: true })) || ids.maRole(member, TM.sellerRanks);
  const role = member ? [...TM.ladder, ...TM.extra, 'urlop'].map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r)) : [];
  if (!role.length && !bylSprzedawca) return null;
  const { doZaplatyGr } = await sellers.saldo(guild.id, userId);
  await sellers.usun(guild, userId);
  if (member && role.length) await member.roles.remove(role, `Wyrzucenie z zespołu: ${powod}`.slice(0, 500)).catch((err) => console.error('⚠️ Rangi zespołu:', err.message));
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => ({ id: userId, send: async () => null })));
  await Warn.updateMany({ guildId: guild.id, userId, kind: 'zespol', active: true }, { active: false, removedBy: byId || 'automat' });
  await zmiana(guild, {
    tytul: bylSprzedawca ? 'Wyrzucenie Sprzedawcy' : 'Wyrzucenie Z Zespołu',
    staffId: byId, osoba: user, etykieta: bylSprzedawca ? 'Sprzedawca' : 'Osoba',
    wiersze: [POWOD_W(powod), doZaplatyGr ? ['Nierozliczona Opłata', ui.code(ui.zl(doZaplatyGr)), 'money'] : null],
    pv: `**Kończymy współpracę** w ${ui.marka()}. Dzięki za __wspólny kod__!${doZaplatyGr ? ` Została jeszcze **opłata** do rozliczenia: ${ui.code(ui.zl(doZaplatyGr))}.` : ''}`,
  });
  registry.refreshSoon(guild, 'settlements');
  registry.refreshSoon(guild, 'admin');
  return { doZaplatyGr, role: role.length };
}

// ───────────── OSTRZEŻENIA ZESPOŁU ─────────────
const warny = (guildId, userId) => Warn.find({ guildId, userId, kind: 'zespol', active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).lean();
async function ostrzez(guild, member, byId, powod) {
  await Warn.create({ guildId: guild.id, userId: member.id, modId: byId, kind: 'zespol', reason: ui.tnij(powod, 300), expiresAt: new Date(Date.now() + TM.warnDays * DZIEN) });
  const n = (await warny(guild.id, member.id)).length;
  await zmiana(guild, {
    tytul: 'Ostrzeżenie', staffId: byId, osoba: member, etykieta: ids.maRole(member, TM.sellerRanks) ? 'Sprzedawca' : 'Osoba',
    wiersze: [POWOD_W(powod), ['Ostrzeżenia', ui.code(`${n}/${TM.warnLimit}`), 'warn']],
    pv: `**Dostałeś ostrzeżenie** w ${ui.marka()}! Przy ${ui.code(`${TM.warnLimit}/${TM.warnLimit}`)} __kończymy współpracę__, a to zniknie samo za ${ui.odm(TM.warnDays, 'dzień', 'dni', 'dni')}.`,
  });
  const wylot = n >= TM.warnLimit ? await wyrzuc(guild, member.id, { byId, powod: `${n} warny` }) : null;
  return { n, wylot };
}
async function zdejmijWarna(guild, id, byId) {
  const w = await Warn.findOneAndUpdate({ _id: id, guildId: guild.id, kind: 'zespol', active: true }, { active: false, removedBy: byId }, { new: true }).catch(() => null);
  if (!w) return null;
  const user = await guild.client.users.fetch(w.userId).catch(() => null);
  const n = (await warny(guild.id, w.userId)).length;
  if (user) await zmiana(guild, { tytul: 'Zdjęte Ostrzeżenie', staffId: byId, osoba: user, wiersze: [POWOD_W(w.reason), ['Ostrzeżenia', ui.code(`${n}/${TM.warnLimit}`), 'warn']], pv: `**Dobra robota!** Jedno ostrzeżenie w ${ui.marka()} __zniknęło__ z Twojego konta.` });
  return w;
}
async function widokWarnow(guild) {
  const lista = await Warn.find({ guildId: guild.id, kind: 'zespol', active: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(25).lean();
  const nazwy = new Map();
  for (const w of lista) if (!nazwy.has(w.userId)) nazwy.set(w.userId, (await guild.client.users.fetch(w.userId).catch(() => null))?.username || w.userId);
  return ui.panel({
    title: 'Ostrzeżenia Zespołu',
    blocks: [lista.length ? lista.slice(0, 12).map((w) => ui.li(`<@${w.userId}> ${ui.code(ui.tnij(w.reason, 60))} ${ui.ts(w.createdAt)}`)).join('\n') : ui.quote('**Czysto!** Cały zespół __bez ostrzeżeń__.', e('ok'))],
    rows: [ui.buttons(ui.button('tm:warnDaj', 'Daj Ostrzeżenie', e('warn'))), lista.length ? ui.select('tm:warnZdejmij', 'Wybierz ostrzeżenie do zdjęcia...', lista.map((w) => ({ label: ui.tnij(`${nazwy.get(w.userId)} - ${w.reason}`, 95), value: String(w._id) }))) : null],
    ephemeral: true,
    footer: 'Zespół',
  });
}

// ───────────── WIDOK ─────────────
const OPCJE = [
  { label: 'Awansuj', value: 'awans', emoji: 'rocket' },
  { label: 'Zdegraduj', value: 'degrad', emoji: 'refresh' },
  { label: 'Nadaj Rangę', value: 'nadaj', emoji: 'plus' },
  { label: 'Zabierz Rangę', value: 'zabierz', emoji: 'leave' },
  { label: 'Ostrzeżenia Zespołu', value: 'warn', emoji: 'warn' },
  { label: 'Wyrzuć Z Zespołu', value: 'wyrzuc', emoji: 'ban' },
  { label: 'Skład Zespołu', value: 'sklad', emoji: 'users' },
];
async function widok() {
  return ui.panel({
    title: 'Zespół',
    blocks: [[ui.quote(`**Awans**, __ostrzeżenie__ czy **koniec współpracy**? Bot sam ogarnie rangi i **limit**, a karta wleci na zmiany!`, e('users')), '', ui.cta('**Wybierz** opcję __**poniżej**__!')].join('\n')],
    rows: [ui.select('tm:opt', 'Wybierz opcję, a zajmiemy się tym...', OPCJE.map((o) => ({ ...o, emoji: e(o.emoji) })))],
    ephemeral: true,
    footer: 'Zespół',
  });
}
async function sklad(guild) {
  await guild.members.fetch().catch(() => null);
  const bloki = [];
  for (const k of [...TM.ladder].reverse().concat(TM.extra)) {
    const rola = guild.roles.cache.get(ids.roleId(guild.id, k));
    const lista = rola ? [...rola.members.values()].slice(0, 15) : [];
    bloki.push(ui.row(`${nazwaRangi(k)} (${lista.length})`, lista.length ? lista.map((m) => `<@${m.id}>`).join(' ') : ui.code('Brak'), e(TM.extra.includes(k) ? 'handshake' : 'crown')));
  }
  return ui.panel({ title: 'Skład Zespołu', blocks: [bloki.join('\n')], ephemeral: true, footer: 'Zespół' });
}

// ───────────── OKIENKA ─────────────
const OSOBA = { id: 'osoba', label: 'Osoba', type: 'user', maxValues: 1 };
const POWOD = { id: 'powod', label: 'Powód (Opcjonalnie)', placeholder: 'np. Świetna robota przy projektach!', required: false, max: 200 };
const opcjeRang = (member, klucze) => klucze.filter((k) => wolno(member, k) && config.roles.some((r) => r.key === k)).map((k) => ({ label: nazwaRangi(k), value: k, emoji: e(TM.ladder.includes(k) ? 'crown' : 'medal') }));

// ranga od zleceń → limit w nicku i rozliczenia; brak takiej rangi → limit zdjęty
async function poZmianie(guild, member, byId, limitGr) {
  const swiezy = (await guild.members.fetch({ user: member.id, force: true }).catch(() => null)) || member;
  const sprzedawca = ids.maRole(swiezy, TM.sellerRanks);
  const s = await Seller.findOne({ guildId: guild.id, userId: member.id, active: true }).lean();
  if (sprzedawca && !s) await sellers.dodaj(guild, swiezy, limitGr || TM.defaultLimit * 100, byId);
  if (!sprzedawca && s) await sellers.usun(guild, member.id);
  registry.refreshSoon(guild, 'admin');
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'warnDaj') return i.showModal(ui.modal('tm:m:warn', 'Ostrzeżenie Zespołu', [OSOBA, { ...POWOD, label: 'Powód', required: true, placeholder: 'np. Brak odpowiedzi na tickecie' }]));
  if (akcja === 'warnZdejmij') {
    await i.deferUpdate();
    await zdejmijWarna(i.guild, i.values[0], i.user.id);
    return i.editReply(ui.forEdit(await widokWarnow(i.guild)));
  }
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'sklad') return i.update(ui.forEdit(await sklad(i.guild)));
    if (v === 'warn') return i.update(ui.forEdit(await widokWarnow(i.guild)));
    const ranga = (label, klucze, extra = []) => ({ id: 'ranga', label, type: 'select', options: [...extra, ...opcjeRang(i.member, klucze)] });
    if (v === 'awans') return i.showModal(ui.modal('tm:m:awans', 'Awansuj', [OSOBA, ranga('Na Rangę', [...TM.ladder, ...TM.extra]), { id: 'limit', label: 'Limit Zł (Tylko Rangi Od Zleceń)', placeholder: `puste = ${TM.defaultLimit}`, required: false, max: 6 }, POWOD]));
    if (v === 'degrad') return i.showModal(ui.modal('tm:m:degrad', 'Zdegraduj', [OSOBA, ranga('Na Rangę', TM.ladder.slice(0, -1), [{ label: 'Bez Rangi Zespołu', value: 'brak', emoji: e('leave') }]), POWOD]));
    if (v === 'nadaj') return i.showModal(ui.modal('tm:m:nadaj', 'Nadaj Rangę', [OSOBA, ranga('Ranga', [...TM.assignable, ...TM.ownerOnly]), POWOD]));
    if (v === 'zabierz') return i.showModal(ui.modal('tm:m:zabierz', 'Zabierz Rangę', [OSOBA, ranga('Ranga', [...TM.assignable, ...TM.ownerOnly]), POWOD]));
    if (v === 'wyrzuc') return i.showModal(ui.modal('tm:m:wyrzuc', 'Wyrzuć Z Zespołu', [OSOBA, { ...POWOD, label: 'Powód', required: true, placeholder: 'np. Nieaktywność' }]));
    return null;
  }
  if (akcja !== 'm') return null;

  const uid = ui.osoby(i, 'osoba')[0];
  const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
  const blad = mozna(i.member, member);
  if (blad) return i.reply(ODP(blad, 'err'));
  const powod = ui.wartosc(i, 'powod');
  if (a1 === 'warn') {
    if (poziom(member) < 0) return i.reply(ODP(`<@${uid}> **nie jest** w zespole - zwykłe ostrzeżenie dasz komendą __/warn__.`, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const { n, wylot } = await ostrzez(i.guild, member, i.user.id, powod);
    return i.editReply(ui.forEdit(ODP(`**Ostrzeżenie dla** <@${uid}>: ${ui.code(`${n}/${TM.warnLimit}`)}.${wylot ? ' To był limit - osoba __wyleciała__ z zespołu.' : ''}`)));
  }
  if (a1 === 'wyrzuc') {
    await i.deferReply({ flags: ui.EPH });
    const r = await wyrzuc(i.guild, uid, { byId: i.user.id, powod });
    if (!r) return i.editReply(ui.forEdit(ODP(`<@${uid}> **nie jest** w zespole.`, 'err')));
    return i.editReply(ui.forEdit(ODP(`**Wyrzucono** <@${uid}> z zespołu.${r.doZaplatyGr ? ` Nierozliczona opłata ${ui.code(ui.zl(r.doZaplatyGr))} zostaje w __rozliczeniach__.` : ''}`)));
  }

  // zmiany rang
  const klucz = ui.wartosc(i, 'ranga');
  if (!klucz) return i.reply(ODP('Wybierz **rangę** z listy!', 'err'));
  if (klucz !== 'brak' && !wolno(i.member, klucz)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  const rola = klucz === 'brak' ? null : ids.roleId(i.guildId, klucz);
  if (klucz !== 'brak' && !rola) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const z = rangaOsoby(member);
  const nazwa = klucz === 'brak' ? 'Bez Rangi' : nazwaRangi(klucz);

  if (a1 === 'awans' || a1 === 'degrad') {
    const awans = a1 === 'awans';
    const naDrabince = TM.ladder.indexOf(klucz);
    const teraz = TM.ladder.reduce((n, k, idx) => (ids.maRole(member, [k]) ? idx : n), -1);
    if (awans && (member.roles.cache.has(rola) || (naDrabince >= 0 && naDrabince <= teraz))) return i.editReply(ui.forEdit(ODP(`<@${uid}> ma już ${ui.code(z)} - to nie byłby __awans__!`, 'err')));
    if (!awans && (teraz < 0 || naDrabince >= teraz)) return i.editReply(ui.forEdit(ODP(`To **nie jest** degradacja - <@${uid}> ma teraz ${ui.code(z)}.`, 'err')));
    // drabinka = jedna ranga naraz; rangi obok (Developer, Grafik…) zostają
    const zdejmij = TM.ladder.map((k) => ids.roleId(i.guildId, k)).filter((r) => r && r !== rola && member.roles.cache.has(r));
    if (rola) await member.roles.add(rola, `${awans ? 'Awans' : 'Degradacja'} • ${i.user.tag}`);
    if (zdejmij.length && (naDrabince >= 0 || klucz === 'brak')) await member.roles.remove(zdejmij, `${awans ? 'Awans' : 'Degradacja'} • ${i.user.tag}`).catch(() => {});
    const limit = awans ? ui.grosze(ui.wartosc(i, 'limit')) : null;
    await poZmianie(i.guild, member, i.user.id, limit >= 100 ? limit : null);
    await zmiana(i.guild, {
      tytul: awans ? 'Awans' : 'Degradacja', staffId: i.user.id, osoba: member, etykieta: 'Osoba',
      wiersze: [['Zmiana', `${ui.code(z)} ${e('next')} ${ui.code(nazwa)}`, awans ? 'rocket' : 'refresh'], POWOD_W(powod)],
      pv: awans ? `**Gratulacje!** Wbijasz na rangę **${nazwa}** - __dzięki__ za robotę w ${ui.marka()}!` : `Twoja ranga w ${ui.marka()} **zmieniła się** na __${nazwa}__.`,
    });
    return i.editReply(ui.forEdit(ODP(`**${awans ? 'Awansowano' : 'Zdegradowano'}** <@${uid}> na ${ui.code(nazwa)}!`)));
  }

  const ma = member.roles.cache.has(rola);
  if (a1 === 'nadaj' && ma) return i.editReply(ui.forEdit(ODP(`<@${uid}> **ma już** rangę ${ui.code(nazwa)}.`, 'err')));
  if (a1 === 'zabierz' && !ma) return i.editReply(ui.forEdit(ODP(`<@${uid}> **nie ma** rangi ${ui.code(nazwa)}.`, 'err')));
  if (a1 === 'nadaj') await member.roles.add(rola, `Nadana • ${i.user.tag}`);
  else await member.roles.remove(rola, `Zabrana • ${i.user.tag}`);
  await poZmianie(i.guild, member, i.user.id);
  const zespolowa = [...TM.ladder, ...TM.extra].includes(klucz);
  const wiersze = [['Ranga', ui.code(nazwa), 'medal'], POWOD_W(powod)];
  if (zespolowa) await zmiana(i.guild, { tytul: a1 === 'nadaj' ? 'Nowa Ranga' : 'Zabrana Ranga', staffId: i.user.id, osoba: member, etykieta: 'Osoba', wiersze, pv: a1 === 'nadaj' ? `**Witaj** na pokładzie! Masz nową rangę **${nazwa}** w ${ui.marka()}.` : `Ranga **${nazwa}** w ${ui.marka()} została __zabrana__.` });
  else await log(i.guild, 'team', a1 === 'nadaj' ? 'Nadana Ranga' : 'Zabrana Ranga', [ui.row('Osoba', kto(member.user)), ui.row('Ranga', ui.code(nazwa)), ui.row('Kto', `<@${i.user.id}>`)], { user: member.user });
  return i.editReply(ui.forEdit(ODP(a1 === 'nadaj' ? `**Nadano** <@${uid}> rangę ${ui.code(nazwa)}.` : `**Zabrano** <@${uid}> rangę ${ui.code(nazwa)}.`)));
}

// wygasłe ostrzeżenia zespołu znikają same (serwerowe sprząta modules/warns.js)
async function tick(guild) {
  await Warn.updateMany({ guildId: guild.id, kind: 'zespol', active: true, expiresAt: { $lte: new Date() } }, { active: false });
}

module.exports = { name: 'zespol', prefix: 'tm', handle, tick, widok, zmiana, mozna, wyrzuc, ostrzez, warny, poziom, rangaOsoby };
