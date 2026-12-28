// 🦀 CrabCommunity︲EKIPA: AWANSE (#awanse – rangi od Okresu Próbnego do Współwłaściciela, Media i Realizatorzy) i ZMIANY (#zmiany – zasady i ogłoszenia dla ekipy).
// Każda zmiana w składzie = karta na kanale + PV do tej osoby + log. Nikt nie ruszy osoby z taką samą albo wyższą rangą.
// Rangi zmieniają /awans i /degradacja, a Media i Realizatorów Partnerstw rekrutacja albo Panel Ownera.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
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
  if (!kogo) return config.texts.errors.notHere;
  if (kogo.user.bot) return 'To jest **bot**.';
  if (kogo.id === ktoRobi.id) return config.texts.errors.self;
  return ktoRobi.guild.ownerId === ktoRobi.id || poziom(kogo) > poziom(ktoRobi) ? null : 'Ta osoba ma **taką samą** albo __wyższą__ rangę.';
}
// dawać można tylko rangi niższe niż własna
const mozeDac = (ktoRobi, klucz) => ktoRobi.guild.ownerId === ktoRobi.id || RANGI.indexOf(klucz) > poziom(ktoRobi);

// ───────────── KARTY ─────────────
// karta na #zmiany albo #awanse: co się stało, kogo dotyczy i szczegóły (osoba = z awatarem po prawej i pingiem)
async function karta(guild, kanal, { tytul, osoba, wiersze }) {
  const id = ids.channelId(guild.id, kanal);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const tekst = wiersze.filter(Boolean).join('\n');
  await ch?.send(
    ui.panel({
      title: tytul,
      blocks: [osoba ? { text: [ui.row('Osoba', `<@${osoba.id}>`, e('osoba')), tekst].filter(Boolean).join('\n'), thumbnail: osoba.displayAvatarURL({ size: 256 }) } : tekst],
      banner: kanal,
      mentions: osoba ? { users: [osoba.id] } : undefined,
    }),
  ).catch((err) => console.error(`⚠️ Karta na #${kanal}:`, err.message));
}
// zmiana w składzie: karta + PV + log (byId null = rola nadana ręcznie na Discordzie)
async function sklad(guild, kanal, { tytul, osoba, wiersze = [], pv, byId }) {
  const zatwierdza = byId ? ui.row('Zatwierdza', `<@${byId}>`, e('korona')) : null;
  await karta(guild, kanal, { tytul, osoba, wiersze: [...wiersze, zatwierdza] });
  await osoba.send(ui.panel({ title: tytul, blocks: [[].concat(pv || wiersze).filter((x) => x !== null).join('\n')] })).catch(() => {});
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
// ───────────── /zmiana ─────────────
// własny wpis na #zmiany (każda linia = osobny punkt), z pingiem całej ekipy albo bez
const okienkoZmiany = () =>
  ui.modal('tm:zmianaM', 'Nowa Zmiana', [
    { id: 'tresc', label: 'Co Się Zmienia?', description: 'Każda zmiana w nowej linii', style: 'paragraph', placeholder: 'np. Od dziś **zgłoszenia** ogarniamy w ciągu doby', max: 1500 },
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
  const msg = await ch.send(ui.panel({ title: 'Zmiana', blocks: [[ui.quote(tresc, e('zmiana')), '', ui.row('Dodaje', `<@${i.user.id}>`, e('korona'))].join('\n')], banner: 'changes' }));
  await pingnij(ch, { roles: role });
  await log(i.guild, 'team', 'Zmiana', [ui.quote(tresc), ui.row('Dodaje', `<@${i.user.id}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ui.notice(`**Zmiana** jest już na <#${ch.id}>.`)));
}

module.exports = { name: 'ekipa', prefix: 'tm', handle, NA_LISCIE, RANGI, ranga, mozna, zmienRange, DO_WYBORU, nazwa, sklad, okienkoZmiany, zKomendy };
