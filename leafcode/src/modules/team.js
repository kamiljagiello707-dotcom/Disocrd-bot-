// 🍂 LeafCode︲EKIPA: AWANSE (#awanse – rangi od Okresu Próbnego do Współwłaściciela) i ZMIANY (#zmiany – developera, ceny, zasady).
// Każda zmiana w składzie = karta na kanale + PV do tej osoby + log. Nikt nie ruszy osoby z taką samą albo wyższą rangą.
// Rangi zmieniają /awans i /degradacja, a developerów Panel ownera albo /developer.
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../services/sellers.js');
const { pingnij } = require('../services/ping.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = config.team.ladder; // od najwyższej
const nazwa = (klucz) => config.roles.find((r) => r.key === klucz)?.name || klucz;
const NA_LISCIE = '**Ta osoba** jest na __blackliście__.';

// ───────────── KTO KOGO MOŻE RUSZYĆ ─────────────
// najwyższa ranga osoby (klucz roli z configu) albo null
const ranga = (m) => (m && ids.isOwner(m) ? 'owner' : RANGI.find((k) => ids.maRole(m, [k]))) || null;
// miejsce na liście: 0 = najwyżej, bez rangi = na samym dole; uprawnienie Administrator działa jak ranga Administrator
const poziom = (m) => {
  const r = ranga(m) ? RANGI.indexOf(ranga(m)) : RANGI.length;
  return ids.isAdmin(m) ? Math.min(r, RANGI.indexOf('admin')) : r;
};
// → powód odmowy albo null
function mozna(ktoRobi, kogo) {
  if (!kogo) return '**Tej osoby** nie ma na __serwerze__.';
  if (kogo.user.bot) return '**To konto** to __bot__.';
  if (kogo.id === ktoRobi.id) return config.texts.errors.self;
  return ktoRobi.guild.ownerId === ktoRobi.id || poziom(kogo) > poziom(ktoRobi) ? null : '**Ta osoba** ma rangę __równą lub wyższą__ od Twojej.';
}
// dawać można tylko rangi niższe niż własna
const mozeDac = (ktoRobi, klucz) => ktoRobi.guild.ownerId === ktoRobi.id || RANGI.indexOf(klucz) > poziom(ktoRobi);

// ───────────── KARTY ─────────────
const STOPKI = { changes: 'Zmiany', promotions: 'Awanse' };
// karta na #zmiany albo #awanse: co się stało, kogo dotyczy i szczegóły (osoba = z awatarem po prawej i pingiem)
async function karta(guild, kanal, { tytul, osoba, wiersze, banner = kanal }) {
  const id = ids.channelId(guild.id, kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const tekst = wiersze.filter(Boolean).join('\n');
  await ch?.send(
    ui.panel({
      title: tytul,
      blocks: [osoba ? { text: [ui.row('Osoba', `<@${osoba.id}>`, e('osoba')), tekst].filter(Boolean).join('\n'), thumbnail: osoba.displayAvatarURL({ size: 256 }) } : tekst],
      banner,
      footer: STOPKI[kanal],
      mentions: osoba ? { users: [osoba.id] } : undefined,
    }),
  ).catch((err) => console.error(`⚠️ Karta na #${kanal}:`, err.message));
}
// zmiana w składzie: karta + PV + log (byId null = rola nadana ręcznie na Discordzie)
async function sklad(guild, kanal, { tytul, osoba, wiersze = [], pv, byId }) {
  const zatwierdza = byId ? ui.row('Zatwierdza', `<@${byId}>`, e('korona')) : null;
  await karta(guild, kanal, { tytul, osoba, wiersze: [...wiersze, zatwierdza] });
  await osoba.send(ui.panel({ title: tytul, blocks: [[].concat(pv || wiersze).filter((x) => x !== null).join('\n')], footer: 'Zespół' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row('Osoba', kto(osoba), e('osoba')), ...wiersze, zatwierdza], { user: osoba });
}

// ───────────── AWANS I DEGRADACJA ─────────────
// klucz = nowa ranga (null = koniec w zespole) → { tekst } albo { blad }
async function zmienRange(guild, member, klucz, { byId, powod = '', awans }) {
  const rola = klucz && ids.roleId(guild.id, klucz);
  if (klucz && !rola) return { blad: config.texts.errors.notSetup };
  const stare = config.team.manage.filter((k) => ids.maRole(member, [k])); // config.team.manage idzie od najwyższej
  const bylo = stare[0] || null;
  if (klucz && bylo === klucz) return { blad: `<@${member.id}> ma już rangę **${nazwa(klucz)}**.` };
  if (!klucz && !bylo) return { blad: `<@${member.id}> **nie ma** rangi w zespole.` };
  const wyzej = Boolean(klucz) && (!bylo || RANGI.indexOf(klucz) < RANGI.indexOf(bylo));
  if (awans && !wyzej) return { blad: '**Ta ranga** jest __niższa__ od obecnej. Użyj komendy `/degradacja`.' };
  if (!awans && wyzej) return { blad: '**Ta ranga** jest __wyższa__ od obecnej. Użyj komendy `/awans`.' };
  if (rola) await member.roles.add(rola, `${config.name} – zmiana rangi`);
  for (const k of stare) if (k !== klucz) await member.roles.remove(ids.roleId(guild.id, k), `${config.name} – zmiana rangi`).catch((err) => console.error(`⚠️ Ranga ${k}:`, err.message));
  const tytul = !klucz ? 'Koniec współpracy' : awans ? (bylo ? 'Awans' : 'Nowa osoba w zespole') : 'Degradacja';
  const zmiana = [bylo, klucz].filter(Boolean).map((k) => ui.code(nazwa(k))).join(' ➜ ');
  const wiersze = [ui.row('Ranga', zmiana, e({ Awans: 'awans', Degradacja: 'degradacja' }[tytul] || 'medal')), powod ? ui.row('Powód', ui.code(powod), e('info')) : null];
  const slowa = { Awans: '**Gratulacje!** Dziękujemy za Twoją __pracę__.', 'Nowa osoba w zespole': `**Witamy** w zespole __${config.name}__!` }[tytul];
  await sklad(guild, 'promotions', { tytul, osoba: member.user, wiersze, byId, pv: [slowa ? ui.quote(slowa, e('serce')) : null, ...wiersze] });
  return { tekst: klucz ? `Ranga <@${member.id}>: **${nazwa(klucz)}**` : `<@${member.id}> **nie jest** już w __zespole__.` };
}

// ───────────── DEVELOPERZY ─────────────
// powitanie na PV – co ta osoba ma teraz zrobić
const powitanie = (guild, stanowisko = nazwa('seller')) => [
  ui.quote(`**Witamy** w zespole __${config.name}__ jako **${stanowisko}**!`, e('serce')),
  '',
  ui.cta(ui.fill(config.texts.seller.start, { channel: ids.channelMention(guild.id, 'sellerPanel', '#panel-developera') })),
];
const RANGA = (stanowisko = nazwa('seller')) => ui.row('Ranga', ui.code(stanowisko), e('medal'));
// stanowisko = wpis z config.recruit.positions (np. Grafik dostaje też rangę „Grafik”)
async function dodaj(guild, member, byId, limitGr = 0, stanowisko = null) {
  if (!ids.roleId(guild.id, 'seller')) return { blad: config.texts.errors.notSetup };
  if (member.user.bot) return { blad: '**To konto** to __bot__.' };
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: NA_LISCIE };
  const mial = ids.maRole(member, ['seller']);
  const nowy = await sellers.dodaj(guild, member, byId, limitGr);
  const dodatkowe = await sellers.dodatkoweRangi(guild, member, stanowisko?.extra);
  const jako = stanowisko?.name || nazwa('seller');
  if (!nowy && mial && !dodatkowe) return { blad: `<@${member.id}> **jest już** __developerem__.` };
  await sklad(guild, 'changes', { tytul: 'Nowa osoba w zespole', osoba: member.user, wiersze: [RANGA(jako), limitGr ? ui.row('Limit', ui.code(ui.zl(limitGr)), e('statystyki')) : null], byId, pv: powitanie(guild, jako) });
  return { tekst: `**Gotowe!** <@${member.id}> dołącza do zespołu jako __${jako}__.` };
}
// limit developera: największe zamówienie, jakie może wziąć (0 = bez limitu); bot od razu poprawia dopisek w nicku
const limitOpis = (gr) => ui.code(gr ? ui.zl(gr) : 'Bez limitu');
// tekst z okienka albo komendy → grosze (puste, „NL”, „0” = bez limitu; null = to nie jest liczba)
const czytajLimit = (txt) => (/^\s*(?:nl|brak|bez limitu)?\s*$/i.test(txt || '') ? 0 : ui.grosze(txt));
const ZLY_LIMIT = '**Limit** wpisz jako liczbę, np. __500__.';
async function zmienLimit(guild, member, limitGr, byId) {
  const stary = await sellers.zmienLimit(guild, member, limitGr);
  if (!stary) return { blad: `<@${member.id}> **nie jest** __developerem__.` };
  if (stary.limitGr !== limitGr) await sklad(guild, 'changes', { tytul: 'Zmiana limitu', osoba: member.user, wiersze: [ui.row('Limit', `${limitOpis(stary.limitGr)} ➜ ${limitOpis(limitGr)}`, e('statystyki'))], byId });
  return { tekst: `Limit zamówienia <@${member.id}>: ${limitOpis(limitGr)}` };
}
// (tej osoby mogło już nie być na serwerze – wtedy znika sam wpis z bazy)
async function usun(guild, userId, byId, powod = '') {
  const member = await guild.members.fetch(userId).catch(() => null);
  const mial = ids.maRole(member, ['seller']);
  if (!(await sellers.usun(guild, userId)) && !mial) return { blad: `<@${userId}> **nie jest** __developerem__.` };
  const osoba = member?.user || (await guild.client.users.fetch(userId).catch(() => null));
  if (osoba) await sklad(guild, 'changes', { tytul: 'Koniec współpracy', osoba, wiersze: [RANGA(), powod ? ui.row('Powód', ui.code(powod), e('info')) : null], byId });
  return { tekst: `**Gotowe!** <@${userId}> nie jest już __developerem__.` };
}

// ───────────── MIDDLEMANI ─────────────
const MM = 'middleman';
async function dodajMiddlemana(guild, member, byId) {
  const id = ids.roleId(guild.id, MM);
  if (!id) return { blad: config.texts.errors.notSetup };
  if (member.user.bot) return { blad: '**To konto** to __bot__.' };
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: NA_LISCIE };
  if (ids.maRole(member, [MM])) return { blad: `<@${member.id}> **jest już** __middlemanem__.` };
  await member.roles.add(id, `${config.name} – middleman`);
  await sklad(guild, 'changes', { tytul: 'Nowa osoba w zespole', osoba: member.user, wiersze: [RANGA(nazwa(MM))], byId, pv: [ui.quote(`**Witamy** w zespole __${config.name}__ jako **${nazwa(MM)}**!`, e('serce')), '', ui.cta(config.texts.middleman.start)] });
  return { tekst: `**Gotowe!** <@${member.id}> dołącza do zespołu jako __${nazwa(MM)}__.` };
}
async function usunMiddlemana(guild, userId, byId, powod = '') {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!ids.maRole(member, [MM])) return { blad: `<@${userId}> **nie jest** __middlemanem__.` };
  await member.roles.remove(ids.roleId(guild.id, MM), `${config.name} – koniec współpracy`);
  await sklad(guild, 'changes', { tytul: 'Koniec współpracy', osoba: member.user, wiersze: [RANGA(nazwa(MM)), powod ? ui.row('Powód', ui.code(powod), e('info')) : null], byId });
  return { tekst: `**Gotowe!** <@${userId}> nie jest już __middlemanem__.` };
}
const middlemani = (guild) => [...guild.members.cache.filter((m) => ids.maRole(m, [MM])).values()];

// ───────────── KOMENDY ─────────────
const ODP = (w) => ui.notice(w.blad || w.tekst, w.blad ? 'err' : 'ok');
const DO_WYBORU = config.team.manage.map((k) => ({ name: nazwa(k), value: k }));
// /awans i /degradacja (bez rangi = koniec w zespole)
async function zKomendy(i, awans) {
  const member = i.options.getMember('osoba');
  const klucz = i.options.getString('ranga');
  const blad = mozna(i.member, member) || (!klucz || mozeDac(i.member, klucz) ? null : '**Ta ranga** jest __równa lub wyższa__ od Twojej.') || (awans && ids.maRole(member, ['blacklisted', 'scammer']) ? NA_LISCIE : null);
  if (blad) return i.reply(ODP({ blad }));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(ODP(await zmienRange(i.guild, member, klucz, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')), awans }))));
}
// /developer dodaj | usun | limit
const poleOsoby = (o) => o.setName('osoba').setDescription('Osoba').setRequired(true);
const poleLimitu = (o) => o.setName('limit').setDescription('Maksymalna kwota zamówienia w PLN, np. 500 (puste = bez limitu)').setMaxLength(12);
const komendaDevelopera = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('developer')
    .setDescription('Zarządza zespołem developerów')
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje developera').addUserOption(poleOsoby).addStringOption(poleLimitu))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa developera').addUserOption(poleOsoby).addStringOption((o) => o.setName('powod').setDescription('Powód (opcjonalnie)').setMaxLength(200)))
    .addSubcommand((s) => s.setName('limit').setDescription('Zmienia limit zamówienia developera').addUserOption(poleOsoby).addStringOption(poleLimitu)),
  async execute(i) {
    const user = i.options.getUser('osoba');
    const member = i.options.getMember('osoba');
    const co = i.options.getSubcommand();
    const limitGr = co === 'usun' ? 0 : czytajLimit(i.options.getString('limit'));
    const blad = co !== 'usun' && !member ? '**Tej osoby** nie ma na __serwerze__.'
      : limitGr === null ? ZLY_LIMIT
      : co === 'limit' && ids.swojeKonto(i.member, user.id) ? config.texts.errors.self
      : co === 'usun' && member && user.id !== i.user.id ? mozna(i.member, member) : null;
    if (blad) return i.reply(ODP({ blad }));
    await i.deferReply({ flags: ui.EPH });
    const w = co === 'dodaj' ? await dodaj(i.guild, member, i.user.id, limitGr) : co === 'limit' ? await zmienLimit(i.guild, member, limitGr, i.user.id) : await usun(i.guild, user.id, i.user.id, ui.clean(i.options.getString('powod')));
    return i.editReply(ui.forReply(ODP(w)));
  },
};

// /middleman dodaj | usun
const komendaMiddlemana = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('middleman')
    .setDescription('Zarządza middlemanami')
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje middlemana').addUserOption(poleOsoby))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa middlemana').addUserOption(poleOsoby).addStringOption((o) => o.setName('powod').setDescription('Powód (opcjonalnie)').setMaxLength(200))),
  async execute(i) {
    const user = i.options.getUser('osoba');
    const member = i.options.getMember('osoba');
    const dodaje = i.options.getSubcommand() === 'dodaj';
    const blad = !member ? '**Tej osoby** nie ma na __serwerze__.' : !dodaje && user.id !== i.user.id ? mozna(i.member, member) : null;
    if (blad) return i.reply(ODP({ blad }));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(ODP(dodaje ? await dodajMiddlemana(i.guild, member, i.user.id) : await usunMiddlemana(i.guild, user.id, i.user.id, ui.clean(i.options.getString('powod'))))));
  },
};

// ───────────── /zmiana ─────────────
// własny wpis na #zmiany (każda linia = osobny punkt), z pingiem całego zespołu albo bez
const okienkoZmiany = () =>
  ui.modal('tm:zmianaM', 'Nowa zmiana', [
    { id: 'tresc', label: 'Treść zmiany', description: 'Każda zmiana w nowej linii', style: 'paragraph', placeholder: 'np. Minimalna kwota zamówienia wynosi 50 PLN', max: 1500 },
    { id: 'ping', label: 'Ping', type: 'select', options: [{ label: 'Powiadom cały zespół', value: 'tak', emoji: e('dzwonek'), default: true }, { label: 'Bez pingu', value: 'nie', emoji: e('nie') }] },
  ]);
async function handle(i) {
  if (i.customId !== 'tm:zmianaM') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  const tresc = String(ui.wartosc(i, 'tresc') || '').trim();
  const id = ids.channelId(i.guildId, 'changes');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
  if (!tresc) return i.reply(ui.notice('**Wpisz**, co się __zmienia__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const role = ui.wartosc(i, 'ping') === 'nie' ? [] : [...new Set(config.roles.filter((r) => r.team).map((r) => ids.roleId(i.guildId, r.key)).filter(Boolean))];
  const msg = await ch.send(ui.panel({ title: 'Zmiana', blocks: [[ui.quote(tresc, e('zmiana')), '', ui.row('Dodaje', `<@${i.user.id}>`, e('korona'))].join('\n')], banner: 'changes', footer: STOPKI.changes }));
  await pingnij(ch, { roles: role });
  await log(i.guild, 'team', 'Zmiana', [ui.quote(tresc), ui.row('Dodaje', `<@${i.user.id}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ui.notice(`**Zmiana** jest już na <#${ch.id}>.`)));
}

module.exports = { name: 'ekipa', prefix: 'tm', handle, NA_LISCIE, RANGI, ranga, zmienRange, limitOpis, DO_WYBORU, nazwa, dodaj, usun, czytajLimit, ZLY_LIMIT, zmienLimit, karta, sklad, okienkoZmiany, powitanie, RANGA, zKomendy, komendaDevelopera, MM, dodajMiddlemana, usunMiddlemana, middlemani, komendaMiddlemana };
