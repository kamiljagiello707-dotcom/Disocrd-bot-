// ⚔️ AnarchiaShop︲PANEL SPRZEDAWCY: zarobki, ostatnio sprzedane produkty i własne dane płatnicze.
// Rola „Sprzedawca” nadana albo zabrana ręcznie na Discordzie liczy się tak samo jak z Panelu Ownera (także gdy bot był wtedy wyłączony).
// Pilnuje też dopisku z limitem w nicku sprzedawcy („Steve [Limit 100PLN]”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ustawienia = require('../services/ustawienia.js');
const rozliczenia = require('./settlements.js');
const team = require('./team.js');
const { Sale, Due, Period, LegitCheck } = require('../db/models');

const { e } = ui;
const TX = config.texts.seller;

registry.register('seller', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'koszyk')],
    rows: [
      ui.select('sp:opt', TX.placeholder, [
        { label: 'Sprawdź ile zarobiłeś', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Sprawdź ostatnie sprzedane produkty', value: 'ostatnie', emoji: e('koszyk') },
        { label: 'Zarządzaj Swoimi Danymi', value: 'dane', emoji: e('ustawienia') },
      ], { emoji: config.brandEmoji }),
    ],
    banner: 'seller',
    footer: TX.title,
  }),
);

// ───────────── ZAROBKI ─────────────
const sprzedaz = async (guildId, sellerId, od) => {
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
  const [okres, s, nastepne] = await Promise.all([Period.findOne({ guildId: gid }).sort({ number: -1 }).lean(), sellers.aktywny(gid, uid), rozliczenia.nastepne(gid)]);
  const [razem, teraz, tydzien, lc, [oplacone], doZaplaty] = await Promise.all([
    sprzedaz(gid, uid),
    sprzedaz(gid, uid, okres?.createdAt),
    sprzedaz(gid, uid, poczatekTygodnia()),
    LegitCheck.countDocuments({ guildId: gid, sellerId: uid }),
    Due.aggregate([{ $match: { guildId: gid, sellerId: uid, paidAt: { $ne: null }, method: { $ne: rozliczenia.DAROWANE } } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
    rozliczenia.dlug(gid, uid),
  ]);
  const wiersz = (l, v) => ui.li(`**${l}:** ${ui.code(v)}`);
  const linie = [
    ui.quote('**Oto podsumowanie Twoich zarobków w naszym sklepie:**', e('pieniadze')),
    '',
    wiersz('Łączny zarobek z produktów', ui.zl(Math.max(0, razem.gr - (oplacone?.gr || 0)))),
    wiersz('Zarobek w bieżącym okresie', ui.zl(teraz.gr)),
    wiersz('Sprzedane zamówienia w tym tygodniu', tydzien.n),
    wiersz('Rozliczenie do zapłaty', ui.zl(doZaplaty)),
    wiersz('Zrealizowane zamówienia łącznie', `${lc} LC`),
    wiersz('Łączny obrót ze sprzedaży', ui.zl(razem.gr)),
  ];
  // osoby zwolnione z opłat nie mają czego pilnować
  if (s && !s.free) linie.push('', ui.cta(`*Rozliczenie: ${ui.zl(ustawienia.wez(gid, 'settleGr'))} co ${ui.odm(ustawienia.wez(gid, 'settleDays'), 'dzień', 'dni', 'dni')}.${nastepne ? ` Następne: ${ui.dataTxt(ui.naDate(nastepne))}.` : ''}*`, e('info')));
  return ui.panel({ title: 'Twoje Zarobki', small: 'litery', strip: false, blocks: [linie.join('\n')], ephemeral: true, footer: TX.title });
}
async function ostatnie(i) {
  const lista = await Sale.find({ guildId: i.guildId, sellerId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Nie masz** jeszcze żadnej __sprzedaży__.', 'info');
  return ui.panel({
    title: 'Sprzedane Produkty',
    blocks: [ui.numery('Ostatnie Sprzedane Produkty', lista.map((s) => `${ui.tnij(ui.clean(s.product) || 'Zakup', 80)} [${ui.zl(s.amountGr)}]${s.method ? ` [${ustawienia.nazwaMetody(s.method)}]` : ''} ${ui.ts(s.createdAt)}`))],
    ephemeral: true,
    footer: TX.title,
  });
}

const WIDOKI = { zarobki, ostatnie, dane: (i) => require('./payments.js').widokDanych(i) };
async function handle(i) {
  if (!ids.isSeller(i.member)) return i.reply(ui.notice(config.texts.errors.noSeller, 'err'));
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
  await team.sklad(member.guild, 'changes', { tytul: 'Nowa Osoba W Ekipie', osoba: member.user, wiersze: [team.wierszRangi('seller')], pv: team.powitanie(member.guild, 'seller') });
}
async function odeszla(guild, userId, user) {
  if (!(await sellers.wylacz(guild, userId))) return;
  await sellers.poZmianie(guild);
  if (user) await team.sklad(guild, 'changes', { tytul: 'Koniec Współpracy', osoba: user, wiersze: [team.wierszRangi('seller')] });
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
