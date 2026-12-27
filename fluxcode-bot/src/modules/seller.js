// 🤖 FluxCode︲PANEL DEVELOPERA: obrót, ostatnie projekty, specjalizacje (widać je na #nasza_kadra) i własne dane do płatności.
// Rola „Developer” nadana albo zabrana ręcznie na Discordzie liczy się tak samo jak z Panelu Ownera (także gdy bot był wtedy wyłączony).
// Pilnuje też dopisku z limitem w nicku developera („Fala [ MAX 100 PLN ]”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const rozliczenia = require('./settlements.js');
const team = require('./team.js');
const { Sale, Period } = require('../db/models');

const { e } = ui;
const TX = config.texts.seller;

registry.register('seller', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'kod')],
    rows: [
      ui.select('sp:opt', TX.placeholder, [
        { label: 'Moje Statystyki', description: 'Obrót, projekty i rozliczenie', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Ostatnie Projekty', description: 'Co było robione ostatnio', value: 'ostatnie', emoji: e('zegar') },
        { label: 'Moja Specjalizacja', description: 'Co widać na Twojej karcie w kadrze', value: 'skills', emoji: e('kod') },
        { label: 'Moje Dane Do Płatności', description: 'Numery i adresy dla klientów', value: 'dane', emoji: e('karta') },
      ]),
    ],
    banner: 'seller',
    footer: TX.title,
  }),
);

// ───────────── WIDOKI ─────────────
const obrot = async (guildId, sellerId, od) => {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId, ...(od ? { createdAt: { $gte: od } } : {}) } }, { $group: { _id: null, gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0 };
};
// poniedziałek, 00:00 w strefie serwera
const poczatekTygodnia = () => {
  const dzis = ui.dzien();
  return ui.poczatekDnia(ui.naDate(ui.plusDni(dzis, -((ui.naDate(dzis).getUTCDay() + 6) % 7))));
};
async function zarobki(i) {
  const [gid, uid] = [i.guildId, i.user.id];
  const okres = await Period.findOne({ guildId: gid }).sort({ number: -1 }).lean();
  const [razem, teraz, tydzien, doZaplaty] = await Promise.all([obrot(gid, uid), obrot(gid, uid, okres?.createdAt), obrot(gid, uid, poczatekTygodnia()), rozliczenia.dlug(gid, uid)]);
  return ui.panel({
    title: 'Twoje Statystyki',
    blocks: [[
      ui.row('Łączny Obrót', ui.code(ui.zl(razem.gr)), e('pieniadze')),
      okres ? ui.row('W Tym Okresie', ui.code(ui.zl(teraz.gr)), e('kalendarz')) : null,
      ui.row('Oddane Projekty', ui.code(razem.n), e('koszyk')),
      ui.row('W Tym Tygodniu', ui.code(tydzien.n), e('zegar')),
      doZaplaty ? ui.row('Rozliczenie Do Zapłaty', ui.code(ui.zl(doZaplaty)), e('ltc')) : null,
    ].filter(Boolean).join('\n')],
    ephemeral: true,
    footer: TX.title,
  });
}
async function ostatnie(i) {
  const lista = await Sale.find({ guildId: i.guildId, sellerId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Nie masz** jeszcze żadnego __projektu__.', 'info');
  return ui.panel({ title: 'Ostatnie Projekty', blocks: [ui.numery('Twoje Projekty', lista.map((s) => `${ui.tnij(ui.clean(s.product) || 'Projekt', 80)} . ${ui.zl(s.amountGr)} . ${ui.ts(s.createdAt)}`))], ephemeral: true, footer: TX.title });
}
const WIDOKI = { zarobki, ostatnie, dane: (i) => require('./payments.js').widokDanych(i) };
// specjalizacje na kartę w #nasza_kadra (administracja nie jest na liście developerów, więc nie ma czego ustawiać)
const SKILLE = config.kadra.skills;
const okienkoSpecjalizacji = (s) =>
  ui.modal('sp:skillsM', 'Moja Specjalizacja', [
    { id: 'skills', label: 'Co Robisz?', type: 'select', placeholder: 'Zaznacz wszystko, co ogarniasz...', required: false, maxValues: SKILLE.length, options: SKILLE.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji), default: s.skills?.includes(x.id) })) },
  ]);
async function zapiszSpecjalizacje(i) {
  const wybrane = [].concat(ui.wartosc(i, 'skills')).filter((x) => SKILLE.some((s) => s.id === x));
  const s = await sellers.zmienSkille(i.guildId, i.user.id, wybrane);
  if (!s) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
  return i.reply(ui.notice(wybrane.length ? `**Na Twojej karcie:** ${wybrane.map((x) => ui.code(SKILLE.find((s2) => s2.id === x).label)).join(' ')}` : '**Specjalizacje** zniknęły z Twojej __karty__.', 'ok'));
}
async function handle(i) {
  if (!ids.isSeller(i.member)) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
  if (i.customId === 'sp:skillsM') return zapiszSpecjalizacje(i);
  if (i.customId === 'sp:opt' && i.values[0] === 'skills') {
    const s = await sellers.aktywny(i.guildId, i.user.id);
    await (s ? i.showModal(okienkoSpecjalizacji(s)) : i.reply(ui.notice(config.texts.errors.noSeller, 'err')));
    return registry.reset(i, 'seller');
  }
  const widok = i.customId === 'sp:opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.deferReply({ flags: ui.EPH });
  await i.editReply(ui.forReply(await widok(i)));
  return registry.reset(i, 'seller');
}

// ───────────── ROLA NADANA RĘCZNIE ─────────────
// (gdy rolę daje sam bot, osoba jest już zapisana, więc nic nie zrobi się drugi raz)
async function doszla(member) {
  if (member.user.bot || !(await sellers.wlacz(member))) return;
  await sellers.poZmianie(member.guild);
  await team.sklad(member.guild, 'changes', { tytul: 'Nowa Osoba W Ekipie', osoba: member.user, wiersze: [team.RANGA()], pv: team.powitanie(member.guild) });
}
async function odeszla(guild, userId, user) {
  if (!(await sellers.wylacz(guild, userId))) return;
  await sellers.poZmianie(guild);
  if (user) await team.sklad(guild, 'changes', { tytul: 'Koniec Współpracy', osoba: user, wiersze: [team.RANGA()] });
}
async function guildMemberUpdate(stary, nowy) {
  const rola = ids.roleId(nowy.guild.id, 'seller');
  if (!rola) return;
  const ma = nowy.roles.cache.has(rola);
  if (stary.partial || stary.roles.cache.has(rola) !== ma) await (ma ? doszla(nowy) : odeszla(nowy.guild, nowy.id, nowy.user));
  // zmiana nicku nie zdejmie dopisku z limitem
  else if (ma && stary.nickname !== nowy.nickname) await sellers.ustawNick(nowy, await sellers.aktywny(nowy.guild.id, nowy.id));
}
const guildMemberRemove = (member) => odeszla(member.guild, member.id, member.user);
// start bota: role i lista developerów znowu się zgadzają
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid);
    const rola = guild && ids.roleId(gid, 'seller');
    if (!rola || !guild.roles.cache.has(rola)) continue;
    const zRola = guild.members.cache.filter((m) => m.roles.cache.has(rola));
    for (const m of zRola.values()) await doszla(m);
    for (const s of await sellers.aktywni(gid)) {
      if (zRola.has(s.userId)) continue;
      const m = await guild.members.fetch(s.userId).catch((err) => (err.code === 10007 ? 'brak' : null)); // null = Discord chwilowo nie odpowiada
      if (m === 'brak' || (m && !m.roles.cache.has(rola))) await odeszla(guild, s.userId, m.user || (await client.users.fetch(s.userId).catch(() => null)));
    }
    await sellers.ustawNicki(guild);
  }
}

module.exports = { name: 'panel developera', prefix: 'sp', handle, onReady, events: { guildMemberUpdate, guildMemberRemove } };
