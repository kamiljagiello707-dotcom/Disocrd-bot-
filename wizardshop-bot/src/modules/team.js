// 🔮 WizardShop︲EKIPA: AWANSE (#awanse – rangi od Okresu Próbnego do Współwłaściciela) i ZMIANY (#zmiany – sprzedawcy, realizatorzy, ceny, zasady).
// Każda zmiana w składzie = karta na kanale + PV do tej osoby + log. Nikt nie ruszy osoby z taką samą albo wyższą rangą.
// Rangi zmieniają /awans i /degradacja, sprzedawców i realizatorów Panel Ownera albo /sprzedawca i /realizator.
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
const NA_LISCIE = 'Ta osoba jest na naszej **__blackliście__**.';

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
  if (!kogo) return 'Tej osoby **nie ma** na __serwerze__.';
  if (kogo.user.bot) return 'To jest **bot**.';
  if (kogo.id === ktoRobi.id) return config.texts.errors.self;
  return ktoRobi.guild.ownerId === ktoRobi.id || poziom(kogo) > poziom(ktoRobi) ? null : 'Ta osoba ma **taką samą** albo __wyższą__ rangę.';
}
// dawać można tylko rangi niższe niż własna
const mozeDac = (ktoRobi, klucz) => ktoRobi.guild.ownerId === ktoRobi.id || RANGI.indexOf(klucz) > poziom(ktoRobi);

// ───────────── KARTY ─────────────
const STOPKI = { changes: 'Zmiany', promotions: 'Awanse' };
const IKONY = { changes: 'zmiana', promotions: 'awans' };
// karta na #zmiany albo #awanse: co się stało, kogo dotyczy i szczegóły (osoba = z awatarem po prawej i pingiem)
async function karta(guild, kanal, { tytul, osoba, wiersze }) {
  const id = ids.channelId(guild.id, kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const naglowek = ui.sekcja(e(IKONY[kanal]), `${tytul}:`); // na górze jest pasek i baner, więc tytuł zmiany stoi w treści
  const tekst = wiersze.filter(Boolean).join('\n');
  await ch?.send(
    ui.panel({
      title: tytul,
      blocks: [osoba ? { text: [naglowek, ui.row('Osoba', `<@${osoba.id}>`, e('osoba')), tekst].join('\n'), thumbnail: osoba.displayAvatarURL({ size: 256 }) } : [naglowek, tekst].join('\n')],
      banner: kanal,
      footer: STOPKI[kanal],
      mentions: osoba ? { users: [osoba.id] } : undefined,
    }),
  ).catch((err) => console.error(`⚠️ Karta na #${kanal}:`, err.message));
}
// zmiana w składzie: karta + PV + log (byId null = rola nadana ręcznie na Discordzie)
async function sklad(guild, kanal, { tytul, osoba, wiersze = [], pv, byId }) {
  const zatwierdza = byId ? ui.row('Zatwierdza', `<@${byId}>`, e('korona')) : null;
  await karta(guild, kanal, { tytul, osoba, wiersze: [...wiersze, zatwierdza] });
  await osoba.send(ui.panel({ title: tytul, small: true, blocks: [[].concat(pv || wiersze).filter((x) => x !== null).join('\n')], footer: 'Ekipa' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row('Osoba', kto(osoba), e('osoba')), ...wiersze, zatwierdza], { user: osoba });
}

// ───────────── AWANS I DEGRADACJA ─────────────
// klucz = nowa ranga (null = koniec w ekipie) → { tekst } albo { blad }
async function zmienRange(guild, member, klucz, { byId, powod = '', awans }) {
  const rola = klucz && ids.roleId(guild.id, klucz);
  if (klucz && !rola) return { blad: config.texts.errors.notSetup };
  const stare = config.team.manage.filter((k) => ids.maRole(member, [k])); // config.team.manage idzie od najwyższej
  const bylo = stare[0] || null;
  if (klucz && bylo === klucz) return { blad: `<@${member.id}> **ma już** rangę ${ui.code(nazwa(klucz))}.` };
  if (!klucz && !bylo) return { blad: `<@${member.id}> **nie ma** żadnej __rangi__ w ekipie.` };
  const wyzej = Boolean(klucz) && (!bylo || RANGI.indexOf(klucz) < RANGI.indexOf(bylo));
  if (awans && !wyzej) return { blad: 'To byłaby **niższa** ranga - użyj __/degradacja__.' };
  if (!awans && wyzej) return { blad: 'To byłaby **wyższa** ranga - użyj __/awans__.' };
  if (rola) await member.roles.add(rola, `${config.name} – zmiana rangi`);
  for (const k of stare) if (k !== klucz) await member.roles.remove(ids.roleId(guild.id, k), `${config.name} – zmiana rangi`).catch((err) => console.error(`⚠️ Ranga ${k}:`, err.message));
  const tytul = !klucz ? 'Koniec Współpracy' : awans ? (bylo ? 'Awans' : 'Nowa Osoba W Ekipie') : 'Degradacja';
  const zmiana = [bylo, klucz].filter(Boolean).map((k) => ui.code(nazwa(k))).join(' ➜ ');
  const wiersze = [ui.row('Ranga', zmiana, e({ Awans: 'awans', Degradacja: 'degradacja' }[tytul] || 'medal')), powod ? ui.row('Powód', ui.code(powod), e('info')) : null];
  const slowa = { Awans: '**Gratulacje!** Wpada Ci __nowa ranga__!', 'Nowa Osoba W Ekipie': '**Witaj** w __naszej ekipie__!' }[tytul];
  await sklad(guild, 'promotions', { tytul, osoba: member.user, wiersze, byId, pv: [slowa ? ui.quote(slowa, e('konfetti')) : null, ...wiersze] });
  return { tekst: klucz ? `<@${member.id}> ma teraz rangę ${ui.code(nazwa(klucz))}.` : `<@${member.id}> **nie jest** już w __ekipie__.` };
}

// ───────────── SPRZEDAWCY I REALIZATORZY ─────────────
const ROLE = ['seller', 'realizator'];
const PANELE = { seller: 'sellerPanel', realizator: 'realizatorPanel' };
// „Witaj w ekipie” – co ta osoba ma teraz zrobić (dane do wpłat albo do wypłat)
const powitanie = (guild, rola) => [
  ui.quote(`**Witaj** w __naszej ekipie__! Od teraz jesteś u nas jako **${nazwa(rola)}**.`, e('konfetti')),
  '',
  ui.cta(`**Dodaj** swoje dane płatnicze na ${ids.channelMention(guild.id, PANELE[rola], '#panel')}, żeby ${rola === 'seller' ? '__klienci__ mieli gdzie zapłacić' : '__wypłata__ miała gdzie trafić'}!`),
];
const wierszRangi = (rola) => ui.row('Ranga', ui.code(nazwa(rola)), e('medal'));
async function dodaj(guild, member, rola, byId, limitGr = 0) {
  const id = ids.roleId(guild.id, rola);
  if (!id) return { blad: config.texts.errors.notSetup };
  if (member.user.bot) return { blad: 'To jest **bot**.' };
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: NA_LISCIE };
  const mial = member.roles.cache.has(id);
  if (rola === 'seller') {
    if (!(await sellers.dodaj(guild, member, byId, limitGr)) && mial) return { blad: `<@${member.id}> **już** u nas __sprzedaje__.` };
  } else if (mial) return { blad: `<@${member.id}> **już** robi u nas __partnerstwa__.` };
  else await member.roles.add(id, `${config.name} – realizator`);
  await sklad(guild, 'changes', { tytul: 'Nowa Osoba W Ekipie', osoba: member.user, wiersze: [wierszRangi(rola), rola === 'seller' && limitGr ? ui.row('Limit', ui.code(ui.zl(limitGr)), e('statystyki')) : null], byId, pv: powitanie(guild, rola) });
  return { tekst: `<@${member.id}> jest już w __ekipie__ jako ${ui.code(nazwa(rola))}.` };
}
// limit sprzedawcy: największe zamówienie, jakie może wziąć (0 = bez limitu); bot od razu poprawia dopisek w nicku
const limitOpis = (gr) => ui.code(gr ? ui.zl(gr) : 'Bez Limitu');
// tekst z okienka albo komendy → grosze (puste, „NL”, „0” = bez limitu; null = to nie jest liczba)
const czytajLimit = (txt) => (/^\s*(?:nl|brak|bez limitu)?\s*$/i.test(txt || '') ? 0 : ui.grosze(txt));
const ZLY_LIMIT = '**Limit** wpisz jako liczbę, np. __100__.';
async function zmienLimit(guild, member, limitGr, byId) {
  const stary = await sellers.zmienLimit(guild, member, limitGr);
  if (!stary) return { blad: `<@${member.id}> **nie jest** u nas __sprzedawcą__.` };
  if (stary.limitGr !== limitGr) await sklad(guild, 'changes', { tytul: 'Zmiana Limitu', osoba: member.user, wiersze: [ui.row('Limit', `${limitOpis(stary.limitGr)} ➜ ${limitOpis(limitGr)}`, e('statystyki'))], byId });
  return { tekst: `**Limit** <@${member.id}>: ${limitOpis(limitGr)}` };
}
// (sprzedawcy mogło już nie być na serwerze – wtedy znika sam wpis z bazy)
async function usun(guild, userId, rola, byId, powod = '') {
  const id = ids.roleId(guild.id, rola);
  const member = await guild.members.fetch(userId).catch(() => null);
  const mial = Boolean(id && member?.roles.cache.has(id));
  if (rola === 'seller') {
    if (!(await sellers.usun(guild, userId)) && !mial) return { blad: `<@${userId}> **nie jest** u nas __sprzedawcą__.` };
  } else if (!mial) return { blad: `<@${userId}> **nie jest** u nas __realizatorem__.` };
  else await member.roles.remove(id, `${config.name} – koniec współpracy`);
  const osoba = member?.user || (await guild.client.users.fetch(userId).catch(() => null));
  if (osoba) await sklad(guild, 'changes', { tytul: 'Koniec Współpracy', osoba, wiersze: [wierszRangi(rola), powod ? ui.row('Powód', ui.code(powod), e('info')) : null], byId });
  return { tekst: `<@${userId}> **nie jest** już u nas ${rola === 'seller' ? '__sprzedawcą__' : '__realizatorem__'}.` };
}

// ───────────── KOMENDY ─────────────
const ODP = (w) => ui.notice(w.blad || w.tekst, w.blad ? 'err' : 'ok');
const DO_WYBORU = config.team.manage.map((k) => ({ name: nazwa(k), value: k }));
// /awans i /degradacja (bez rangi = koniec w ekipie)
async function zKomendy(i, awans) {
  const member = i.options.getMember('osoba');
  const klucz = i.options.getString('ranga');
  const blad = mozna(i.member, member) || (!klucz || mozeDac(i.member, klucz) ? null : 'To jest **taka sama** albo __wyższa__ ranga niż Twoja.') || (awans && ids.maRole(member, ['blacklisted', 'scammer']) ? NA_LISCIE : null);
  if (blad) return i.reply(ODP({ blad }));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(ODP(await zmienRange(i.guild, member, klucz, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')), awans }))));
}
// /sprzedawca i /realizator
const poleOsoby = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
// (sprzedawca ma jeszcze limit: przy dodawaniu i osobno w /sprzedawca limit)
const poleLimitu = (o) => o.setName('limit').setDescription('Największe zamówienie w PLN, np. 100 (puste = bez limitu)').setMaxLength(12);
const komendaRoli = (rola, komenda, opis) => {
  const zLimitem = rola === 'seller';
  const data = new SlashCommandBuilder()
    .setName(komenda)
    .setDescription(opis)
    .addSubcommand((s) => (zLimitem ? s.addUserOption(poleOsoby).addStringOption(poleLimitu) : s.addUserOption(poleOsoby)).setName('dodaj').setDescription('Dodaje osobę do ekipy'))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa osobę z ekipy').addUserOption(poleOsoby).addStringOption((o) => o.setName('powod').setDescription('Dlaczego? (opcjonalnie)').setMaxLength(200)));
  if (zLimitem) data.addSubcommand((s) => s.setName('limit').setDescription('Zmienia limit sprzedawcy').addUserOption(poleOsoby).addStringOption(poleLimitu));
  return {
    dostep: 'admin',
    data,
    async execute(i) {
      const user = i.options.getUser('osoba');
      const member = i.options.getMember('osoba');
      const co = i.options.getSubcommand();
      const limitGr = zLimitem && co !== 'usun' ? czytajLimit(i.options.getString('limit')) : 0;
      const blad = co !== 'usun' && !member ? 'Tej osoby **nie ma** na __serwerze__.'
        : limitGr === null ? ZLY_LIMIT
        : co === 'limit' && ids.swojeKonto(i.member, user.id) ? config.texts.errors.self
        : co === 'usun' && member && user.id !== i.user.id ? mozna(i.member, member) : null;
      if (blad) return i.reply(ODP({ blad }));
      await i.deferReply({ flags: ui.EPH });
      const w = co === 'dodaj' ? await dodaj(i.guild, member, rola, i.user.id, limitGr) : co === 'limit' ? await zmienLimit(i.guild, member, limitGr, i.user.id) : await usun(i.guild, user.id, rola, i.user.id, ui.clean(i.options.getString('powod')));
      return i.editReply(ui.forReply(ODP(w)));
    },
  };
};

// ───────────── /zmiana ─────────────
// własny wpis na #zmiany (każda linia = osobny punkt), z pingiem całej ekipy albo bez
const okienkoZmiany = () =>
  ui.modal('tm:zmianaM', 'Nowa Zmiana', [
    { id: 'tresc', label: 'Co Się Zmienia?', description: 'Każda zmiana w nowej linii', style: 'paragraph', placeholder: 'np. Od dziś **minimalne** zamówienie to 15 PLN', max: 1500 },
    { id: 'ping', label: 'Ping', type: 'select', options: [{ label: 'Pinguj Całą Ekipę', value: 'tak', emoji: e('dzwonek'), default: true }, { label: 'Bez Pingu', value: 'nie', emoji: e('nie') }] },
  ]);
async function handle(i) {
  if (i.customId !== 'tm:zmianaM') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  const tresc = String(ui.wartosc(i, 'tresc') || '').trim();
  const id = ids.channelId(i.guildId, 'changes');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
  if (!tresc) return i.reply(ui.notice('**Wpisz** co się __zmienia__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const role = ui.wartosc(i, 'ping') === 'nie' ? [] : [...new Set(config.roles.filter((r) => r.team).map((r) => ids.roleId(i.guildId, r.key)).filter(Boolean))];
  const msg = await ch.send(ui.panel({ title: 'Zmiana', blocks: [[ui.quote(tresc), '', ui.row('Dodaje', `<@${i.user.id}>`, e('korona'))].join('\n')], banner: 'changes', footer: STOPKI.changes }));
  await pingnij(ch, { roles: role });
  await log(i.guild, 'team', 'Zmiana', [ui.quote(tresc), ui.row('Dodaje', `<@${i.user.id}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ui.notice(`**Zmiana** jest już na <#${ch.id}>.`)));
}

module.exports = { name: 'ekipa', prefix: 'tm', handle, NA_LISCIE, RANGI, ranga, zmienRange, limitOpis, ROLE, DO_WYBORU, nazwa, dodaj, usun, czytajLimit, ZLY_LIMIT, zmienLimit, karta, sklad, okienkoZmiany, wierszRangi, powitanie, zKomendy, komendaRoli };
