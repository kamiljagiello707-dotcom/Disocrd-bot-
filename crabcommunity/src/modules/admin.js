// 🦀 CrabCommunity︲PANEL ADMINISTRACJI (#panel·administracji): kary, sprawdzanie osób, ogłoszenia, konkursy, ankiety, wydarzenia i statystyki w jednym menu.
// Panel widzi cała ekipa, a bot przy każdym kliknięciu sprawdza, czy ta osoba może to zrobić.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const xp = require('../services/xp.js');
const bank = require('../services/muszelki.js');
const kary = require('./kary.js');
const poziomy = require('./poziomy.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.admin;
const ERR = config.texts.errors;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const okienkoOsoby = () => ui.modal('ad:osobaM', 'Sprawdź Osobę', [{ id: 'osoba', label: 'Kogo Sprawdzić?', type: 'user' }]);
const okienkoXp = () =>
  ui.modal('ad:dajM', 'Muszelki I XP', [
    { id: 'osoba', label: 'Komu?', type: 'user' },
    { id: 'co', label: 'Co?', type: 'select', options: [{ label: 'Muszelki', value: 'shells', emoji: e('muszelka'), default: true }, { label: 'XP', value: 'xp', emoji: e('poziom') }] },
    { id: 'ile', label: 'Ile?', description: 'Liczba na minusie zabiera', placeholder: 'np. 500 albo -500', max: 8 },
  ]);
// modal = okienko, widok = prywatna odpowiedź; kto = najniższa ranga
const OPCJE = [
  { id: 'osoba', label: 'Sprawdź Osobę', text: 'Kary, poziom i muszelki', icon: 'lupa', kto: 'isMod', modal: okienkoOsoby },
  { id: 'kara', label: 'Daj Karę', text: 'Ostrzeżenie, wyciszenie albo ban', icon: 'mlotek', kto: 'isMod', modal: () => kary.okienko() },
  { id: 'ankiety', label: 'Ankiety', text: 'Nowa albo koniec trwającej', icon: 'ankieta', kto: 'isMod', widok: (g) => require('./ankiety.js').widok(g) },
  { id: 'wydarzenia', label: 'Wydarzenia', text: 'Nowe albo odwołanie', icon: 'wydarzenie', kto: 'isMod', widok: (g) => require('./wydarzenia.js').widok(g) },
  { id: 'konkursy', label: 'Konkursy', text: 'Nowy, koniec i losowanie', icon: 'prezent', kto: 'isAdmin', widok: (g) => require('./konkursy.js').widok(g) },
  { id: 'ogloszenie', label: 'Nowe Ogłoszenie', text: 'Dla wszystkich albo ekipy', icon: 'megafon', kto: 'isAdmin', modal: () => require('./ogloszenia.js').okienko() },
  { id: 'daj', label: 'Muszelki I XP', text: 'Dodaj albo zabierz', icon: 'muszelka', kto: 'isAdmin', modal: okienkoXp },
  { id: 'statystyki', label: 'Statystyki', text: 'Dziś i ostatnie 7 dni', icon: 'statystyki', kto: 'isTeam', widok: (g) => require('./statystyki.js').widok(g) },
];
const ODMOWA = { isTeam: ERR.noTeam, isMod: ERR.noMod, isAdmin: ERR.noAdmin };

registry.register('admin', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'tarcza')],
    rows: [ui.select('ad:opt', TX.placeholder, OPCJE.map((o) => ({ label: o.label, description: o.text, value: o.id, emoji: e(o.icon) })))],
    banner: 'admin',
  }),
);

// kary tej osoby + poziom i muszelki
async function widokOsoby(guild, user) {
  const { Profile } = require('../db/models');
  const [p, profil] = await Promise.all([kary.widok(guild, user), Profile.findOne({ guildId: guild.id, userId: user.id }).lean()]);
  const wiersze = [ui.row('Poziom', `${ui.code(xp.poziomZ(profil?.xp || 0))} ${ui.code(`${profil?.xp || 0} XP`)}`, e('poziom')), ui.row('Muszelki', bank.txt(profil?.shells || 0), e('muszelka')), ui.row('Wiadomości', ui.code(profil?.messages || 0), e('czat'))].join('\n');
  return { p, profil: ui.panel({ title: 'Aktywność', blocks: [wiersze], ephemeral: true }) };
}
async function daj(i) {
  const [id] = ui.osoby(i, 'osoba');
  const ile = Number(String(ui.wartosc(i, 'ile')).replace(/\s/g, '').replace('−', '-'));
  const user = id && (await i.client.users.fetch(id).catch(() => null));
  if (!user || user.bot) return ODP(ERR.notHere, 'err');
  if (!Number.isInteger(ile) || !ile || Math.abs(ile) > 1000000) return ODP('**Wpisz** liczbę, np. `500` albo `-500`.', 'err');
  const muszle = ui.wartosc(i, 'co') !== 'xp';
  let teraz;
  if (muszle) {
    const ma = await bank.stan(i.guildId, id);
    teraz = ile > 0 ? await bank.dodaj(i.guildId, id, ile) : await bank.zabierz(i.guildId, id, Math.min(-ile, ma));
  } else {
    const p = await xp.zmien(i.guildId, id, ile);
    if (ile > 0) await poziomy.sprawdzPoziom(i.guild, p);
    else await poziomy.nadajRangi(i.guild, id, p.level);
    teraz = p.xp;
  }
  const stan = muszle ? bank.txt(teraz || 0) : ui.code(`${teraz} XP`);
  await log(i.guild, 'serwer', muszle ? 'Zmiana Muszelek' : 'Zmiana XP', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Zmiana', ui.code(ile > 0 ? `+${ile}` : ile), e(ile > 0 ? 'plus' : 'minus')), ui.row('Teraz', stan, e('portfel')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user });
  return ODP(`<@${id}> ma teraz ${stan}.`);
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  const o = akcja === 'opt' ? OPCJE.find((x) => x.id === i.values[0]) : OPCJE.find((x) => `${x.id}M` === akcja);
  if (!o) return null;
  if (!ids[o.kto](i.member)) {
    await i.reply(ODP(ODMOWA[o.kto], 'err'));
    return akcja === 'opt' ? registry.reset(i, 'admin') : null;
  }
  if (akcja === 'opt' && o.modal) {
    await i.showModal(o.modal());
    return registry.reset(i, 'admin');
  }
  await i.deferReply({ flags: ui.EPH });
  if (akcja === 'dajM') return i.editReply(ui.forReply(await daj(i)));
  if (akcja === 'osobaM') {
    const user = await i.client.users.fetch(ui.osoby(i, 'osoba')[0] || '0').catch(() => null);
    if (!user) return i.editReply(ui.forReply(ODP(ERR.notHere, 'err')));
    const w = await widokOsoby(i.guild, user);
    await i.editReply(ui.forReply(w.p));
    return i.followUp(w.profil);
  }
  await i.editReply(ui.forReply(await o.widok(i.guild)));
  return registry.reset(i, 'admin');
}

module.exports = { name: 'panel administracji', prefix: 'ad', handle };
