// 🌴 BeachShop︲PANEL SPRZEDAWCY: obrót, ostatnie zamówienia, co sprzedaje (widać to na #nasza·kadra) i własne dane do płatności.
// Rola „Sprzedawca” nadana albo zabrana ręcznie na Discordzie liczy się tak samo jak z Panelu Ownera (także gdy bot był wtedy wyłączony).
// Pilnuje też dopisku z limitem w nicku sprzedawcy („Fala [LIMIT 100]”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const rozliczenia = require('./settlements.js');
const team = require('./team.js');
const liczby = require('../services/liczby.js');
const { Sale, Period, Ticket } = require('../db/models');

const { e } = ui;
const TX = config.texts.seller;

registry.register('seller', async (guild) => {
  const czeka = { guildId: guild.id, status: 'open', type: 'zamowienie', claimedBy: null };
  const [n, [najstarszy], dzis, naj] = await Promise.all([Ticket.countDocuments(czeka), Ticket.find(czeka, { createdAt: 1 }).sort({ createdAt: 1 }).limit(1).lean(), liczby.sprzedaz(guild.id, ui.poczatekDnia()), liczby.sprzedawcaMiesiaca(guild.id)]);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'koszyk', {
      tytul: TX.info, znak: 'dzwonek', wiersze: [
        n ? ui.row('Czekają Na Przejęcie', ui.code(ui.odm(n, 'ticket', 'tickety', 'ticketów')), e('ticket')) : null,
        najstarszy ? ui.row('Najdłużej Czeka', ui.ts(najstarszy.createdAt), e('zegar')) : null,
        dzis.n ? ui.row('Dzisiaj Razem', `${ui.code(ui.zl(dzis.gr))} z ${ui.code(ui.odm(dzis.n, 'zamówienia', 'zamówień', 'zamówień'))}`, e('pieniadze')) : null,
        naj ? ui.row('Sprzedawca Miesiąca', `<@${naj._id}>`, e('korona')) : null,
      ],
    }),
    rows: [
      ui.select('sp:opt', TX.placeholder, [
        { label: 'Moja Sprzedaż', description: 'Obrót, zamówienia i rozliczenie', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Ostatnie Zamówienia', description: 'Twoje 10 ostatnich zamówień', value: 'ostatnie', emoji: e('zegar') },
        { label: TX.top, description: 'Kto sprzedał najwięcej w tym miesiącu', value: 'topka', emoji: e('topka') },
        { label: 'Co Sprzedaję', description: 'To widać na Twojej karcie w kadrze', value: 'skills', emoji: e('metka') },
        { label: 'Moje Dane Do Płatności', description: 'Numery i adresy dla klientów', value: 'dane', emoji: e('karta') },
      ]),
    ],
    banner: 'seller',
    footer: TX.title,
  });
});

// ───────────── SPRZEDAŻ ─────────────
const sprzedaz = async (guildId, sellerId, od) => {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId, ...(od ? { createdAt: { $gte: od } } : {}) } }, { $group: { _id: null, gr: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, zarobek: r?.zarobek || 0, n: r?.n || 0 };
};
// poniedziałek, 00:00 w strefie serwera
const poczatekTygodnia = () => {
  const dzis = ui.dzien();
  return ui.poczatekDnia(ui.naDate(ui.plusDni(dzis, -((ui.naDate(dzis).getUTCDay() + 6) % 7))));
};
async function zarobki(i) {
  const [gid, uid] = [i.guildId, i.user.id];
  const okres = await Period.findOne({ guildId: gid }).sort({ number: -1 }).lean();
  const [razem, teraz, tydzien, doZaplaty] = await Promise.all([sprzedaz(gid, uid), sprzedaz(gid, uid, okres?.createdAt), sprzedaz(gid, uid, poczatekTygodnia()), rozliczenia.dlug(gid, uid)]);
  return ui.panel({
    title: 'Twoja Sprzedaż',
    blocks: [[
      ui.row('Łączny Obrót', ui.code(ui.zl(razem.gr)), e('pieniadze')),
      razem.zarobek ? ui.row('Łączny Zarobek', ui.code(ui.zl(razem.zarobek)), e('portfel')) : null,
      okres ? ui.row('W Tym Okresie', ui.code(ui.zl(teraz.gr)), e('kalendarz')) : null,
      ui.row('Zrealizowane Zamówienia', ui.code(razem.n), e('koszyk')),
      ui.row('W Tym Tygodniu', ui.code(tydzien.n), e('zegar')),
      doZaplaty ? ui.row('Rozliczenie Do Zapłaty', ui.code(ui.zl(doZaplaty)), e('ltc')) : null,
    ].filter(Boolean).join('\n')],
    ephemeral: true,
    footer: TX.title,
  });
}
async function ostatnie(i) {
  const lista = await Sale.find({ guildId: i.guildId, sellerId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Nie masz** jeszcze żadnego __zamówienia__.', 'info');
  return ui.panel({ title: 'Ostatnie Zamówienia', blocks: [ui.numery('Twoje Zamówienia', lista.map((s) => `${ui.tnij(ui.clean(s.product) || 'Zakup', 80)} . ${ui.zl(s.amountGr)} . ${ui.ts(s.createdAt)}`))], ephemeral: true, footer: TX.title });
}
// ranking z tego miesiąca; kto jest poza dziesiątką (albo jeszcze nic nie sprzedał), ma swój wynik na dole
async function topka(i) {
  const wszyscy = await liczby.ranking(i.guildId, liczby.poczatekMiesiaca(), null, 1000);
  if (!wszyscy.length) return ui.notice('**W tym miesiącu** nikt jeszcze nic __nie sprzedał__.', 'info');
  const wynik = (r) => `${ui.code(ui.zl(r.gr))} . ${ui.odm(r.n, 'zamówienie', 'zamówienia', 'zamówień')}`;
  const nr = wszyscy.findIndex((r) => r._id === i.user.id);
  return ui.panel({
    title: TX.top,
    blocks: [
      wszyscy.slice(0, 10).map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${wynik(r)}`)).join('\n'),
      ...(nr >= 10 ? ['sep', ui.row('Twoje Miejsce', `${ui.code(`${nr + 1}.`)} ${wynik(wszyscy[nr])}`, e('osoba'))] : []),
    ],
    ephemeral: true,
    footer: TX.title,
  });
}
const WIDOKI = { zarobki, ostatnie, topka, dane: (i) => require('./payments.js').widokDanych(i) };
// to, co widać na karcie w #nasza·kadra (administracja nie jest na liście sprzedawców, więc nie ma czego ustawiać)
const SKILLE = config.kadra.skills;
const okienkoSprzedaje = (s) =>
  ui.modal('sp:skillsM', 'Co Sprzedaję', [
    { id: 'skills', label: 'Czym Handlujesz?', type: 'select', placeholder: 'Zaznacz wszystko, co masz...', required: false, maxValues: SKILLE.length, options: SKILLE.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji), default: s.skills?.includes(x.id) })) },
  ]);
async function zapiszSprzedaje(i) {
  const wybrane = SKILLE.filter((s) => [].concat(ui.wartosc(i, 'skills')).includes(s.id));
  const s = await sellers.zmienSkille(i.guildId, i.user.id, wybrane.map((x) => x.id));
  if (!s) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
  return i.reply(ui.notice(wybrane.length ? `**Na Twojej karcie:** ${wybrane.map((x) => ui.code(x.label)).join(' ')}` : '**Twoja karta** jest teraz bez __oferty__.', 'ok'));
}
async function handle(i) {
  if (!ids.isSeller(i.member)) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
  if (i.customId === 'sp:skillsM') return zapiszSprzedaje(i);
  if (i.customId === 'sp:opt' && i.values[0] === 'skills') {
    const s = await sellers.aktywny(i.guildId, i.user.id);
    await (s ? i.showModal(okienkoSprzedaje(s)) : i.reply(ui.notice(config.texts.errors.noSeller, 'err')));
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
// start bota: role i lista sprzedawców znowu się zgadzają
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

module.exports = { name: 'panel sprzedawcy', prefix: 'sp', handle, onReady, events: { guildMemberUpdate, guildMemberRemove } };
