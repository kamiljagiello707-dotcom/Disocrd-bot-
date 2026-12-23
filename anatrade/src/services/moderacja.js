// 💧 Anatrade™︲KARY (/przerwa, /kick, /ban, /unban i automatyczne po ostrzeżeniach): kto kogo może ruszyć, PV przed karą
// (po wyrzuceniu z serwera bot już by nie napisał), sama kara i log.
const ui = require('../style/ui.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const MIN = 60 * 1000;
const H = 60 * MIN;
const DZIEN = 24 * H;
const MAX_PRZERWA = 28 * DZIEN; // tyle najdłużej pozwala Discord
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const dlugosc = (ms) => (ms % DZIEN === 0 ? ui.odm(ms / DZIEN, 'dzień', 'dni', 'dni') : ms % H === 0 ? `${ms / H} h` : `${Math.round(ms / MIN)} min`);

// bany od bota (komenda, ostrzeżenia, blacklista) mają pełny log, więc zdarzenie Discorda nie loguje ich drugi raz
const swoje = new Set();
const oznacz = (userId) => {
  swoje.add(userId);
  setTimeout(() => swoje.delete(userId), 30000).unref?.();
};
const swojBan = (userId) => swoje.delete(userId);

const KARY = {
  timeout: { tytul: 'Przerwa', opis: (ms) => `Przerwa ${dlugosc(ms)}`, moze: (m) => m.moderatable, zrob: (m, powod, ms) => m.timeout(ms, powod) },
  kick: { tytul: 'Wyrzucenie', opis: () => 'Wyrzucenie', moze: (m) => m.kickable, zrob: (m, powod) => m.kick(powod) },
  ban: {
    tytul: 'Ban', opis: () => 'Ban', moze: (m) => m.bannable,
    zrob: (m, powod) => {
      oznacz(m.id);
      return m.ban({ reason: powod });
    },
  },
};

async function zKomendy(i, rodzaj) {
  const K = KARY[rodzaj];
  const STOP = (tresc) => i.reply(ODP(tresc, 'err'));
  const user = i.options.getUser('osoba');
  const powod = ui.clean(i.options.getString('powod'));
  const ms = rodzaj === 'timeout' ? ui.czas(i.options.getString('czas')) : 0;
  if (!powod) return STOP('**Wpisz** powód.');
  if (rodzaj === 'timeout' && !ms) return STOP(`**Czas** wpisz tak: ${ui.code('30m')} albo ${ui.code('24h')}.`);
  if (ms > MAX_PRZERWA) return STOP(`**Przerwa** może trwać najdłużej ${ui.code('28 dni')}.`);
  const member = await i.guild.members.fetch(user.id).catch(() => null);
  // ban działa też na osobę, której już nie ma na serwerze
  const odmowa = member || rodzaj !== 'ban' ? require('../modules/team.js').mozna(i.member, member) : null;
  if (odmowa) return STOP(odmowa);
  if (member && !K.moze(member)) return STOP('**Rola bota** jest __za nisko__ - przesuń ją wyżej na liście ról.');
  await i.deferReply({ flags: ui.EPH });
  const wiersze = [ui.row('Powód', ui.code(powod), e('info')), ms ? ui.row('Do', ui.ts((Date.now() + ms) / 1000, 'f'), e('zegar')) : null];
  if (member) await user.send(ui.panel({ title: K.tytul, small: true, blocks: [wiersze.filter(Boolean).join('\n')], footer: 'Moderacja' })).catch(() => {});
  if (rodzaj === 'ban') oznacz(user.id);
  const wpis = `${powod} (${i.user.tag || i.user.username})`.slice(0, 500);
  if (rodzaj === 'ban' && i.options.getBoolean('wiadomosci')) await i.guild.bans.create(user.id, { reason: wpis, deleteMessageSeconds: DZIEN / 1000 });
  else if (member) await K.zrob(member, wpis, ms);
  else await i.guild.bans.create(user.id, { reason: wpis });
  await log(i.guild, 'kary', K.tytul, [ui.row('Osoba', kto(user), e('osoba')), ...wiersze, ui.row('Daje', `<@${i.user.id}>`, e('korona'))], { user, color: ui.KOLORY.err });
  return i.editReply(ui.forEdit(ODP(`<@${user.id}>: ${ui.code(K.opis(ms))}`)));
}
async function odbanuj(i) {
  const user = i.options.getUser('osoba');
  await i.deferReply({ flags: ui.EPH });
  oznacz(user.id);
  const ok = await i.guild.bans.remove(user.id, `Zdjęty ban (${i.user.tag || i.user.username})`).then(() => true, (err) => (err.code === 10026 ? false : Promise.reject(err)));
  if (!ok) {
    swoje.delete(user.id);
    return i.editReply(ui.forEdit(ODP('Ta osoba **nie ma** __bana__.', 'err')));
  }
  await log(i.guild, 'kary', 'Zdjęty Ban', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Zdejmuje', `<@${i.user.id}>`, e('korona'))], { user, color: ui.KOLORY.ok });
  return i.editReply(ui.forEdit(ODP(`<@${user.id}> **nie ma** już __bana__.`)));
}

module.exports = { KARY, zKomendy, odbanuj, swojBan, oznacz };
