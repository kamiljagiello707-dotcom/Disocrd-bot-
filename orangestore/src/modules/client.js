// 🍊 OrangeStore︲PANEL KLIENTA: statystyki (ile wydane, ranga, ile brakuje, a niżej zamówienia, rekord, miejsce w topce, ulubiony sprzedawca…),
// historia zakupów ze szczegółami każdego z nich, topka z własnym miejscem, ukrywanie rang i przenoszenie wszystkiego na nowe konto kluczem. Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kody = require('../services/kody.js');
const ustawienia = require('../services/ustawienia.js');
const { ZAKUPY } = require('./tickets.js');
const { Ticket, LegitCheck, Review, Sale, InviteJoin, InviteBonus, Transfer, ClientPref, DiscountCode } = require('../db/models');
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
    blocks: [ui.zaczepka(tx, 'portfel')],
    rows: [
      ui.select('cl:opt', tx.placeholder, [
        { label: 'Moje Statystyki', description: 'Wydatki, ranga i miejsce w topce', value: 'stats', emoji: e('statystyki') },
        { label: 'Historia Zakupów', description: 'Twoje zakupy ze szczegółami', value: 'orders', emoji: e('zegar') },
        { label: 'Topka Klientów', description: 'Kto wydał najwięcej i które masz miejsce?', value: 'top', emoji: e('topka') },
        { label: 'Ukryj Rangi', description: 'Zostaje samo Klient', value: 'hide', emoji: e('klodka') },
        { label: 'Odkryj Rangi', description: 'Pokaż znowu wszystkie rangi', value: 'show', emoji: e('otwarta') },
        { label: 'Przenieś Dane Klienta', description: 'Klucz na nowe konto', value: 'move', emoji: e('klucz') },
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
// (osoba z blacklisty rang nie dostaje; zdjeta = właśnie z niej schodzi)
async function nadajRangi(guild, userId, zdjeta = false) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member || (!zdjeta && ids.maRole(member, ['blacklisted', 'scammer']))) return null;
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
  await w.member.send(ui.panel({ title: 'Nowa Ranga', blocks: [ui.quote(`**Gratulacje!** Wpada Ci ranga __${nazwaRangi(w.nowa)}__!`, e('medal')), config.vipZone.includes(w.nowa) && ids.channelId(guild.id, 'vipChat') ? ui.cta(`**Strefa VIP** jest już otwarta: <#${ids.channelId(guild.id, 'vipChat')}>`) : null], footer: config.texts.client.title })).catch(() => {});
  await log(guild, 'serwer', 'Nowa Ranga', [ui.row('Klient', kto(w.member.user), e('osoba')), ui.row('Ranga', ui.code(nazwaRangi(w.nowa)), e('medal')), ui.row('Wydane', ui.code(ui.zl(w.gr)), e('pieniadze'))], { user: w.member.user });
}

// ───────────── WIDOKI ─────────────
const karta = (tytul, blocks, dalej = {}) => ui.panel({ title: tytul, blocks, ephemeral: true, footer: tytul, ...dalej });
// miejsce tej osoby w topce → { nr, z } (ta sama kwota: kolejność jak w topce)
async function miejsce(guildId, userId, gr) {
  const [r] = await Ticket.aggregate([
    { $match: zakonczone(guildId) },
    { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } },
    { $group: { _id: null, z: { $sum: 1 }, wyzej: { $sum: { $cond: [{ $or: [{ $gt: ['$gr', gr] }, { $and: [{ $eq: ['$gr', gr] }, { $lt: ['$_id', userId] }] }] }, 1, 0] } } } },
  ]);
  return { nr: (r?.wyzej || 0) + 1, z: r?.z || 1 };
}
// reszta liczb pod kreską: tylko to, co już jest (bez zakupów – nic); zniżkę widzi sam klient
async function wiecej(guildId, userId, gr, cudze) {
  const moj = zakonczone(guildId, { userId });
  const [[s], [ulubiony], lc, top, [kod]] = await Promise.all([
    Ticket.aggregate([{ $match: moj }, { $group: { _id: null, n: { $sum: 1 }, max: { $max: '$priceGr' }, od: { $min: '$realizedAt' } } }]),
    Ticket.aggregate([{ $match: { ...moj, realizedBy: { $ne: null } } }, { $group: { _id: '$realizedBy', n: { $sum: 1 }, ost: { $max: '$realizedAt' } } }, { $sort: { n: -1, ost: -1 } }, { $limit: 1 }]),
    LegitCheck.countDocuments({ guildId, userId }),
    miejsce(guildId, userId, gr),
    cudze ? [] : kody.moje(guildId, userId),
  ]);
  return [
    s ? ui.row('Zrealizowane Zamówienia', ui.code(s.n), e('koszyk')) : null,
    s && s.n > 1 ? ui.row('Największy Zakup', ui.code(ui.zl(s.max)), e('pieniadze')) : null,
    s ? ui.row('Miejsce W Topce', ui.code(`${top.nr} z ${top.z}`), e('topka')) : null,
    ulubiony ? ui.row('Najczęściej U', `<@${ulubiony._id}>`, e('kadra')) : null,
    lc ? ui.row('Legitki', ui.code(lc), e('legit')) : null,
    s ? ui.row('Pierwszy Zakup', ui.ts(s.od, 'D'), e('kalendarz')) : null,
    kod ? ui.row('Twoja Zniżka', `${ui.code(`${kod.code} (-${kod.pct}%)`)} ${ui.ts(kod.expiresAt)}`, e('procent')) : null,
  ].filter(Boolean);
}
// na górze 3 osobne cytaty: ile wydane • ranga • ile brakuje, niżej reszta liczb (cudze = /klient dla ekipy)
async function kartaStatystyk(guild, user, cudze = false) {
  const { gr } = await wydane(guild.id, user.id);
  const { obecna, nastepna } = rangaDla(gr);
  const linie = [
    ui.quote(`**${cudze ? 'Wydane' : 'Wydałeś'} u nas:** ${ui.code(ui.zl(gr))}`),
    ui.quote(`**${cudze ? 'Aktualna' : 'Twoja'} ranga:** ${obecna ? wzmianka(guild.id, obecna.key) : ui.code('Brak rangi')}`),
    ui.quote(nastepna ? `**Do następnej:** ${ui.code(ui.zl(nastepna.min * 100 - gr))}` : 'To już **__najwyższa__ ranga**!'),
  ];
  const reszta = await wiecej(guild.id, user.id, gr, cudze);
  return karta(cudze ? 'Statystyki Klienta' : 'Twoje Statystyki', [{ text: linie.join('\n\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }, ...(reszta.length ? ['sep', reszta.join('\n')] : [])]);
}

// 10 ostatnich zakupów + menu: szczegóły każdego z 25 ostatnich
const nazwaZakupu = (t) => ui.clean(t.product) || 'Zakup';
async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(25).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnych __zakupów__.', 'info');
  const wpis = (t) => `${ui.tnij(nazwaZakupu(t), 80)} . ${ui.zl(t.priceGr)} . ${ui.ts(t.realizedAt)}`;
  return karta('Historia Zakupów', [ui.numery('Ostatnie Zakupy', lista.slice(0, 10).map(wpis))], {
    rows: [ui.select('cl:zakup', config.texts.client.pickOrder, lista.map((t) => ({ label: nazwaZakupu(t), description: `${ui.zl(t.priceGr)} • ${ui.dataTxt(t.realizedAt)}`, value: t.code, emoji: e('pudelko') })))],
  });
}
// jeden zakup: wszystko, co przydaje się np. przy reklamacji
async function zakup(i, code) {
  const t = await Ticket.findOne(zakonczone(i.guildId, { userId: i.user.id, code: String(code) })).lean();
  if (!t) return historia(i); // zwrócony w międzyczasie
  const lc = await LegitCheck.findOne({ guildId: i.guildId, ticketCode: t.code }, { messageId: 1 }).lean();
  const kanal = ids.channelUrl(i.guildId, 'lc');
  return karta('Twój Zakup', [
    [
      ui.row('Kupione', ui.code(ui.tnij(nazwaZakupu(t), 200)), e('pudelko')),
      ui.row('Kwota', ui.code(ui.zl(t.priceGr)), e('pieniadze')),
      t.method ? ui.row('Metoda Płatności', ui.code(ustawienia.nazwaMetody(t.method)), e('karta')) : null,
      t.order?.codePct ? ui.row('Zniżka', ui.code(`-${t.order.codePct}%`), e('procent')) : null,
      t.realizedBy ? ui.row('Sprzedawca', `<@${t.realizedBy}>`, e('kadra')) : null,
      ui.row('Data', ui.ts(t.realizedAt, 'f'), e('kalendarz')),
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ].filter(Boolean).join('\n'),
  ], { rows: [ui.buttons(lc?.messageId && kanal ? ui.linkButton(`${kanal}/${lc.messageId}`, config.texts.client.lc, e('legit')) : null, ui.button('cl:zakupy', config.texts.client.back, e('powrot')))], footer: 'Historia Zakupów' });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__.', 'info');
  const bloki = [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(ui.zl(r.gr))} ${ui.code(ui.odm(r.n, 'zakup', 'zakupy', 'zakupów'))}`)).join('\n')];
  // poza dziesiątką → własne miejsce na dole
  if (!top.some((r) => r._id === i.user.id)) {
    const { gr, n } = await wydane(i.guildId, i.user.id);
    if (n) bloki.push('sep', ui.row('Twoje Miejsce', `${ui.code((await miejsce(i.guildId, i.user.id, gr)).nr)} ${ui.code(ui.zl(gr))}`, e('osoba')));
  }
  return karta('Topka Klientów', bloki);
}

// ukryte rangi: zostaje „Klient” i „Zweryfikowany”, progi znikają z profilu (wydane kwoty liczą się dalej)
const ukryj = (hideRanks) => async (i) => {
  await i.deferReply({ flags: ui.EPH });
  await ClientPref.updateOne({ guildId: i.guildId, userId: i.user.id }, { hideRanks }, { upsert: true });
  await nadajRangi(i.guild, i.user.id);
  return ODP(hideRanks ? '**Ukryte!** Na profilu zostaje samo __Klient__ i __Zweryfikowany__.' : '**Gotowe!** Twoje __rangi__ znowu **widać**.');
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
  // ticket po zrealizowanym zamówieniu jeszcze wisi → ten zakup zostałby na starym koncie
  if (await Ticket.exists(zakonczone(i.guildId, { userId: t.userId, status: 'open' }))) return odp('Na starym koncie **jest jeszcze** otwarty __ticket__. Użyj klucza, gdy się __zamknie__!', 'info');
  if (!(await Transfer.findOneAndDelete({ _id: t._id }))) return zly(); // jeden klucz = jedno użycie
  const ile = await przeniesDane(i.guild, t.userId, i.user);
  registry.refreshSoon(i.guild, 'inviteTop');
  await log(i.guild, 'serwer', 'Konto Przeniesione', [ui.row('Stare Konto', `<@${t.userId}> ${ui.code(t.userId)}`, e('osoba')), ui.row('Nowe Konto', kto(i.user), e('konto')), ui.row('Tickety', ui.code(ile), e('ticket'))], { user: i.user });
  // właściciel starego konta dowiaduje się od razu (gdyby ktoś podkradł klucz)
  const url = ids.channelUrl(i.guildId, 'tickets');
  const stary = await i.client.users.fetch(t.userId).catch(() => null);
  await stary?.send(ui.panel({ title: 'Konto Przeniesione', blocks: [ui.row('Nowe Konto', `<@${i.user.id}>`, e('konto'))], rows: url ? [ui.buttons(ui.linkButton(url, 'To Nie Ja', e('uwaga')))] : [], footer: config.texts.client.title })).catch(() => {});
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
  // historia: szczegóły zakupu i powrót do listy w tej samej wiadomości
  if (akcja === 'zakup' || akcja === 'zakupy') {
    await i.deferUpdate();
    return i.editReply(ui.forEdit(await (akcja === 'zakup' ? zakup(i, i.values[0]) : historia(i))));
  }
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
