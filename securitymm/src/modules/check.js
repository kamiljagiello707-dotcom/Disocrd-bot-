// 🛡️ SecurityMm™︲SPRAWDŹ OSOBĘ (#oszuści, #nasi-middlemani i /sprawdz): okienko z osobą z serwera albo ID / nickiem → werdykt:
//   lista oszustów • oficjalna osoba z zespołu • nick łudząco podobny do kogoś z zespołu • nieznana osoba.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const oszusci = require('./oszusci.js');
const middlemani = require('../services/middlemani.js');
const T = require('../services/transakcje.js');
const { doKogo } = require('../services/podobne.js');
const { ranga, nazwa } = require('./team.js');
const { Scammer } = require('../db/models');

const { e } = ui;
const TYTUL = 'Sprawdź Osobę';
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TYTUL);
const bezZnakow = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const okienko = () =>
  ui.modal('sp:form', TYTUL, [
    { id: 'user', label: 'Osoba Z Serwera', type: 'user', required: false, maxValues: 1, placeholder: 'Wybierz osobę z listy...' },
    { id: 'kto', label: 'Albo ID / Nick', placeholder: 'np. 123456789012345678', required: false, max: 40 },
  ]);

// werdykt z awatarem osoby, a pod spodem na całą szerokość: wiersze i szare zdanie + przyciski
const werdykt = ({ body, ikona, wiersze, cta, rows = [], rodzaj, user }) =>
  ui.panel({
    title: TYTUL,
    blocks: [{ text: ui.quote(body, e(ikona)), thumbnail: user?.displayAvatarURL?.({ size: 256 }) }, [...wiersze.flat().filter(Boolean), '', ui.cta(cta)].join('\n')],
    rows,
    color: ui.KOLORY[rodzaj],
    ephemeral: true,
  });
const osoba = (id, user) => [ui.row('Osoba', `<@${id}>`, e('osoba')), user ? ui.row('TAG', ui.code(user.username), e('konto')) : null];

async function oszust(i, s) {
  const user = await i.client.users.fetch(s.userId).catch(() => null);
  const guziki = [oszusci.przyciskDowodow(s), ids.isMod(i.member) ? ui.button(`ol:del:${s.userId}`, 'Zdejmij Z Listy', e('kosz')) : null].filter(Boolean);
  return werdykt({
    body: '**Uwaga!** Ta osoba jest na naszej __liście oszustów__.', ikona: 'oszust', rodzaj: 'err', user,
    wiersze: [oszusci.ktoTo(s), oszusci.zaCo(s)], cta: '**Nie wysyłaj** tej osobie __żadnych środków__ ani przedmiotów!',
    rows: guziki.length ? [ui.buttons(...guziki)] : [],
  });
}
async function zespol(guild, member) {
  const s = await middlemani.aktywny(guild.id, member.id);
  const [{ ile }, oceny] = s ? await Promise.all([T.zrealizowane(guild.id, null, null, { mmId: member.id }), T.srednia(guild.id, member.id)]) : [{ ile: 0 }, null];
  return werdykt({
    body: '**To jest** oficjalna osoba z __naszego zespołu__.', ikona: 'tak', rodzaj: 'ok', user: member.user,
    wiersze: [
      osoba(member.id, member.user),
      ui.row('Ranga', ui.code(nazwa(ranga(member))), e('korona')),
      ile ? ui.row('Zrealizowane Transakcje', ui.code(ile), e('umowa')) : null,
      oceny ? ui.row('Średnia Ocena', `${ui.code(ui.stars(Math.round(oceny.srednia)))} ${ui.code(`${oceny.srednia.toFixed(1)}/5`)}`, e('gwiazda')) : null,
      s ? ui.row('Limit', ui.code(ui.zl(s.limitGr)), e('portfel')) : null,
    ],
    cta: '**Dane** do wpłaty podaje wyłącznie __bot__ na tickecie!',
  });
}
const konto = (user, member) => [
  user ? ui.row('Konto Założone', ui.ts(user.createdTimestamp / 1000, 'D'), e('kalendarz')) : null,
  member?.joinedTimestamp ? ui.row('Na Serwerze Od', ui.ts(member.joinedTimestamp / 1000, 'D'), e('dom')) : null,
];
const podobny = (kto, user, member, wzor) =>
  werdykt({
    body: `**Uwaga!** Ten nick jest __łudząco podobny__ do osoby z naszego zespołu: <@${wzor.id}>.`, ikona: 'uwaga', rodzaj: 'err', user,
    wiersze: [user ? osoba(user.id, user) : ui.row('Nick', ui.code(kto), e('osoba')), ...konto(user, member)],
    cta: '**To nie jest** osoba z __naszego zespołu__ - zgłoś ją poniżej!',
    rows: [ui.buttons(ui.button('os:zglos', 'Zgłoś Oszusta', e('uwaga')))],
  });
async function nieznany(guild, kto, user, member) {
  const { ile } = user ? await T.klient(guild.id, user.id) : { ile: 0 };
  const url = ids.channelUrl(guild.id, 'tickets');
  return werdykt({
    body: '**Tej osoby** nie ma na naszej __liście oszustów__.', ikona: 'lupa', rodzaj: 'info', user,
    wiersze: [user ? osoba(user.id, user) : ui.row('Nick', ui.code(kto), e('osoba')), ...konto(user, member), ile ? ui.row('Udane Transakcje', ui.code(ile), e('umowa')) : null],
    cta: '**Nie znasz** jej? Przeprowadźcie transakcję przez __nasz ticket__!',
    rows: url ? [ui.buttons(ui.linkButton(url, 'Stwórz Ticket', e('ticket')))] : [],
  });
}

// uid albo sam wpisany nick → gotowy panel (null = nie podano nikogo)
async function sprawdz(i, { uid, wpis = '' }) {
  const { guild } = i;
  const id = uid || oszusci.czyteId(wpis);
  const nick = id ? '' : ui.clean(wpis).replace(/^@/, '');
  if (!id && !nick) return null;
  const s = id ? await oszusci.naLiscie(guild.id, id) : await Scammer.findOne({ guildId: guild.id, tag: new RegExp(`^${bezZnakow(nick)}$`, 'i') }).lean();
  if (s) return oszust(i, s);
  const pasuje = (m) => [m.user.username, m.user.globalName, m.nickname].some((n) => n && n.toLowerCase() === nick.toLowerCase());
  const member = id ? await guild.members.fetch(id).catch(() => null) : guild.members.cache.find(pasuje) || null;
  const user = member?.user || (id ? await i.client.users.fetch(id).catch(() => null) : null);
  if (id && !user) return ODP('**Nie ma** konta o takim __ID__.', 'err');
  if (user?.bot) return ODP(user.id === i.client.user.id ? '**To jest** nasz __oficjalny bot__.' : '**To jest** __bot__, a nie osoba z naszego zespołu.', user.id === i.client.user.id ? 'ok' : 'info');
  if (member && ranga(member)) return zespol(guild, member);
  const wzor = doKogo(guild, member || (user ? user.globalName || user.username : nick));
  return wzor ? podobny(nick, user, member, wzor) : nieznany(guild, nick, user, member);
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'start') return i.showModal(okienko());
  if (akcja !== 'form') return null;
  await i.deferReply({ flags: ui.EPH });
  const p = await sprawdz(i, { uid: ui.osoby(i, 'user')[0], wpis: ui.wartosc(i, 'kto') });
  return i.editReply(ui.forEdit(p || ODP('**Wybierz** osobę z listy albo wpisz jej __ID__.', 'err')));
}

module.exports = { name: 'sprawdź osobę', prefix: 'sp', handle, sprawdz };
