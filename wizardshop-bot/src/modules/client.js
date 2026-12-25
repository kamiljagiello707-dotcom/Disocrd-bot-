// 🔮 WizardShop︲PANEL KLIENTA: statystyki (zawsze 3 wiersze: ile wydane, ranga, ile brakuje), historia zakupów, topka, ukrywanie rang
// i przenoszenie wszystkiego na nowe konto kluczem. Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { ZAKUPY } = require('./tickets.js');
const { nazwaMetody } = require('../services/ustawienia.js');
const { Ticket, LegitCheck, Review, Sale, InviteJoin, InviteBonus, DiscountCode, Transfer, ClientPref } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = [...config.clientRanks].sort((a, b) => a.min - b.min);
const nazwaRangi = (key) => config.roles.find((r) => r.key === key)?.name || key;
const wzmianka = (guildId, key) => ids.roleMention(guildId, key) || ui.code(nazwaRangi(key));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('client', async () => {
  const tx = config.texts.client;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'pieniadze')],
    rows: [
      ui.select('cl:opt', tx.placeholder, [
        { label: 'Sprawdź Swoje Statystyki', description: 'Sprawdź ile wydałeś u nas!', value: 'stats', emoji: e('osoba') },
        { label: 'Obczaj Swoją Historię Zakupów', description: 'Zobacz ostatnie transakcje!', value: 'orders', emoji: e('info') },
        { label: 'Zobacz Topkę Klientów', description: 'Obczaj ranking najbogatszych klientów!', value: 'top', emoji: e('pinezka') },
        { label: 'Ukryj Rangi Klienta', description: 'Zostaw Klient i Użytkownik, ukryj progi wydatków', value: 'hide', emoji: e('klodka') },
        { label: 'Odkryj Rangi Klienta', description: 'Przywróć wszystkie zdobyte progi zakupów', value: 'show', emoji: e('tak') },
        { label: 'Przenieś Rangi', description: 'Przenieś dane na nowe konto!', value: 'move', emoji: e('pieniadze') },
        { label: 'Wygeneruj Klucz Przenoszenia', description: 'Wygeneruj nowy klucz od przenoszenia rang!', value: 'keyNew', emoji: e('lupa') },
        { label: 'Usuń Swój Klucz Przenoszenia', description: 'Usuń swój klucz przenoszenia rang!', value: 'keyDel', emoji: e('nie') },
        { label: 'Użyj Klucza Przenoszenia', description: 'Wykorzystaj klucz, jaki wygenerowałeś na innym koncie', value: 'keyUse', emoji: e('pieniadze') },
      ]),
    ],
    banner: 'client',
    footer: tx.title,
  });
});

// ───────────── DANE ─────────────
// zakupy, które się liczą (po zwrocie zakup wypada ze statystyk i rang)
const zakonczone = (guildId, dalej = {}) => ({ guildId, type: { $in: ZAKUPY }, realizedAt: { $ne: null }, refundedAt: null, ...dalej });
async function wydane(guildId, userId) {
  const [r] = await Ticket.aggregate([{ $match: zakonczone(guildId, { userId }) }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0 };
}
// najwyższa zdobyta ranga i następna (progi w walucie bota)
const rangaDla = (gr) => ({ obecna: RANGI.filter((r) => gr >= r.min * 100).pop() || null, nastepna: RANGI.find((r) => r.min * 100 > gr) || null });

// po zamówieniu i po zwrocie: „Klient” + najwyższa zdobyta ranga (ukryte rangi = zostaje samo „Klient”); bez zakupów – bez rangi
async function nadajRangi(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return null;
  const [{ gr }, pref] = await Promise.all([wydane(guild.id, userId), ClientPref.findOne({ guildId: guild.id, userId }).lean()]);
  const { obecna } = rangaDla(gr);
  let nowa = null;
  for (const r of RANGI) {
    const rola = ids.roleId(guild.id, r.key);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    const powinien = Boolean(obecna) && (r.key === RANGI[0].key || (r.key === obecna.key && !pref?.hideRanks));
    if (powinien && !ma) {
      const dana = await member.roles.add(rola, `Ranga klienta (${ui.zl(gr)})`).then(() => true).catch((err) => console.error(`⚠️ Ranga ${r.key}:`, err.message));
      if (dana && r.key !== RANGI[0].key) nowa = r.key;
    } else if (!powinien && ma) await member.roles.remove(rola, 'Ranga klienta').catch(() => {});
  }
  return { member, gr, nowa };
}
// nowa ranga po zakupie: wiadomość na PV i wpis w logach (przy ukrywaniu i odkrywaniu rang – bez tego)
async function poZakupie(guild, userId) {
  const w = await nadajRangi(guild, userId);
  if (!w?.nowa) return;
  await w.member.send(ui.panel({ title: 'Nowa Ranga', small: true, blocks: [ui.quote(`**Gratulacje!** Wpada Ci ranga __${nazwaRangi(w.nowa)}__! Dzięki, że **wracasz** do nas po __zakupy__.`, e('medal'))], footer: config.texts.client.title })).catch(() => {});
  await log(guild, 'serwer', 'Nowa Ranga', [ui.row('Klient', kto(w.member.user), e('osoba')), ui.row('Ranga', ui.code(nazwaRangi(w.nowa)), e('medal')), ui.row('Wydane', ui.code(ui.zl(w.gr)), e('pieniadze'))], { user: w.member.user });
}

// ───────────── WIDOKI ─────────────
const karta = (tytul, blocks, dalej = {}) => ui.panel({ title: tytul, blocks, ephemeral: true, footer: tytul, ...dalej });
// zawsze 3 osobne cytaty: ile wydane • ranga • ile brakuje (cudze = /klient dla ekipy)
async function kartaStatystyk(guild, user, cudze = false) {
  const { gr } = await wydane(guild.id, user.id);
  const { obecna, nastepna } = rangaDla(gr);
  const linie = [
    ui.quote(`**${cudze ? 'Wydane' : 'Wydałeś'} __u nas__:** ${ui.code(ui.zl(gr))}`),
    ui.quote(`${cudze ? '**__Aktualna' : 'Twoja **__aktualna'} ranga__:** ${obecna ? wzmianka(guild.id, obecna.key) : ui.code('Brak rangi')}`),
    ui.quote(nastepna ? `Do **następnej __${cudze ? 'brakuje' : 'potrzebujesz'}__:** ${ui.code(ui.zl(nastepna.min * 100 - gr))}` : 'To już **__najwyższa__ ranga**!'),
  ];
  return karta(cudze ? 'Statystyki Klienta' : 'Twoje Statystyki', [{ text: linie.join('\n\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }]);
}

async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnych __zakupów__. Czas to **zmienić**!', 'info');
  const wpis = (t) => `${ui.tnij(ui.clean(t.product) || 'Zakup', 80)} [${ui.zl(t.priceGr)}]${t.method ? ` [${nazwaMetody(t.method)}]` : ''} ${ui.ts(t.realizedAt)}`;
  return karta('Historia Zakupów', [ui.numery('Ostatnie Zakupy', lista.map(wpis))]);
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__ - **pierwsze miejsce** czeka na Ciebie!', 'info');
  return karta('Topka Klientów', [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(ui.zl(r.gr))}`)).join('\n')]);
}

// ukryte rangi: zostaje „Klient” i „Użytkownik”, progi znikają z profilu (wydane kwoty liczą się dalej)
const ukryj = (hideRanks) => async (i) => {
  await i.deferReply({ flags: ui.EPH });
  await ClientPref.updateOne({ guildId: i.guildId, userId: i.user.id }, { hideRanks }, { upsert: true });
  await nadajRangi(i.guild, i.user.id);
  return ODP(hideRanks ? '**Ukryte!** Na profilu zostaje samo __Klient__ i __Użytkownik__.' : '**Gotowe!** Twoje __rangi__ znowu **widać**.');
};

// ───────────── KLUCZ PRZENOSZENIA ─────────────
const KLUCZ_H = 24;
async function widokKlucza(i) {
  const t = await Transfer.findOne({ guildId: i.guildId, userId: i.user.id, expiresAt: { $gt: new Date() } }).lean();
  return karta(
    'Klucz Przenoszenia',
    t
      ? [`${ui.linia(e('klucz'), '**Twój klucz:**')}\n\`\`\`${t.key}\`\`\``, [ui.row('Wygasa', ui.ts(t.expiresAt), e('zegar')), '', ui.cta('**Wpisz** go na __nowym koncie__ i **nikomu** nie pokazuj!')].join('\n')]
      : [ui.zaczepka({ body: '**Zmieniasz konto?** Zabierz ze sobą swoje __rangi__ i całą **historię zakupów**!', cta: '**Wygeneruj** klucz tutaj, a **użyj go** na __nowym koncie__!' }, 'klucz')],
    { rows: [ui.buttons(t ? ui.button('cl:keyDel', 'Usuń Klucz', e('kosz')) : ui.button('cl:keyNew', 'Wygeneruj Klucz', e('klucz')), ui.button('cl:keyUse', 'Użyj Klucza', e('tak')))] },
  );
}
// klucz tworzy ten, kto ma co przenosić (zakupy, opinie albo zaproszenia)
async function nowyKlucz(i) {
  const moj = { guildId: i.guildId, userId: i.user.id };
  const jest = (await Ticket.exists(zakonczone(i.guildId, { userId: i.user.id }))) || (await Review.exists(moj)) || (await InviteJoin.exists({ guildId: i.guildId, inviterId: i.user.id }));
  if (!jest) return false;
  await Transfer.findOneAndUpdate(moj, { key: ui.kodDuzy(12), expiresAt: new Date(Date.now() + KLUCZ_H * 60 * 60 * 1000) }, { upsert: true });
  return true;
}
const NIC = () => ODP('**Nie masz** jeszcze czego __przenosić__.', 'info');
const usunKlucz = async (i) => (await Transfer.deleteOne({ guildId: i.guildId, userId: i.user.id })).deletedCount > 0;
const okienkoKlucza = () => ui.modal('cl:keyM', 'Użyj Klucza', [{ id: 'key', label: 'Klucz Ze Starego Konta', placeholder: 'np. A2B3C4D5E6F7', min: 12, max: 20 }]);

async function przeniesDane(guild, staryId, user) {
  const gid = guild.id;
  const [tickety] = await Promise.all([
    Ticket.updateMany({ guildId: gid, userId: staryId, status: 'closed' }, { userId: user.id, userTag: user.tag || user.username }),
    LegitCheck.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Review.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Sale.updateMany({ guildId: gid, clientId: staryId }, { clientId: user.id }),
    InviteJoin.updateMany({ guildId: gid, inviterId: staryId }, { inviterId: user.id }),
    DiscountCode.updateMany({ guildId: gid, ownerId: staryId, usedAt: null }, { ownerId: user.id }),
  ]);
  const bonus = await InviteBonus.findOneAndDelete({ guildId: gid, userId: staryId });
  if (bonus?.bonus) await InviteBonus.updateOne({ guildId: gid, userId: user.id }, { $inc: { bonus: bonus.bonus } }, { upsert: true });
  await nadajRangi(guild, staryId); // stare konto traci rangi, nowe dostaje je wg wydanej kwoty
  await nadajRangi(guild, user.id);
  return tickety.modifiedCount;
}
async function uzyjKlucza(i) {
  const key = String(ui.wartosc(i, 'key')).toUpperCase().replace(/[^A-Z0-9]/g, '');
  await i.deferReply({ flags: ui.EPH });
  const odp = (tresc, rodzaj) => i.editReply(ui.forReply(ODP(tresc, rodzaj)));
  const zly = () => odp('Ten klucz **nie działa** albo __wygasł__.', 'err');
  const t = await Transfer.findOne({ guildId: i.guildId, key, expiresAt: { $gt: new Date() } }).lean();
  if (!t) return zly();
  if (t.userId === i.user.id) return odp('Wpisz ten klucz na __nowym koncie__, nie na **tym samym**.', 'err');
  // ticket po wydanej kasce jeszcze wisi → ten zakup zostałby na starym koncie
  if (await Ticket.exists(zakonczone(i.guildId, { userId: t.userId, status: 'open' }))) return odp('Na starym koncie **jest jeszcze** otwarty __ticket__. Użyj klucza, gdy się __zamknie__!', 'info');
  if (!(await Transfer.findOneAndDelete({ _id: t._id }))) return zly(); // jeden klucz = jedno użycie
  const ile = await przeniesDane(i.guild, t.userId, i.user);
  registry.refreshSoon(i.guild, 'inviteTop');
  await log(i.guild, 'serwer', 'Konto Przeniesione', [ui.row('Stare Konto', `<@${t.userId}> ${ui.code(t.userId)}`, e('osoba')), ui.row('Nowe Konto', kto(i.user), e('konto')), ui.row('Tickety', ui.code(ile), e('ticket'))], { user: i.user });
  // właściciel starego konta dowiaduje się od razu (gdyby ktoś podkradł klucz)
  const url = ids.channelUrl(i.guildId, 'tickets');
  const stary = await i.client.users.fetch(t.userId).catch(() => null);
  await stary?.send(ui.panel({ title: 'Konto Przeniesione', small: true, blocks: [ui.row('Nowe Konto', `<@${i.user.id}>`, e('konto'))], rows: url ? [ui.buttons(ui.linkButton(url, 'To Nie Ja', e('uwaga')))] : [], footer: config.texts.client.title })).catch(() => {});
  return odp('**Wszystko** jest już na __tym koncie__!');
}

// z menu: nowa odpowiedź • z przycisków pod kluczem: ta sama wiadomość się podmienia
const WIDOKI = {
  stats: (i) => kartaStatystyk(i.guild, i.user), orders: historia, top: topka, hide: ukryj(true), show: ukryj(false), move: widokKlucza,
  keyNew: async (i) => ((await nowyKlucz(i)) ? widokKlucza(i) : NIC()),
  keyDel: async (i) => ((await usunKlucz(i)) ? ODP('**Usunięte!** Stary __klucz__ już **nie zadziała**.') : ODP('**Nie masz** teraz żadnego __klucza__.', 'info')),
};
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'keyM') return uzyjKlucza(i);
  if (akcja === 'keyUse') return i.showModal(okienkoKlucza());
  if (akcja === 'keyNew') return (await nowyKlucz(i)) ? i.update(ui.forEdit(await widokKlucza(i))) : i.reply(NIC());
  if (akcja === 'keyDel') return usunKlucz(i).then(() => widokKlucza(i)).then((p) => i.update(ui.forEdit(p)));
  if (akcja !== 'opt') return null;
  const [co] = i.values;
  if (co === 'keyUse') await i.showModal(okienkoKlucza());
  else if (!WIDOKI[co]) return null;
  else {
    const p = await WIDOKI[co](i);
    await (i.deferred ? i.editReply(ui.forReply(p)) : i.reply(p));
  }
  return registry.reset(i, 'client');
}

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRangi, poZakupie, wydane, zakonczone, kartaStatystyk };
