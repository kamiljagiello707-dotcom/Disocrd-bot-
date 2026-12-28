// 🍊 OrangeStore︲PANEL KLIENTA: statystyki (ile wydane, ranga, ile brakuje + szczegóły zakupów), historia zakupów, topka, ukrywanie rang
// i przenoszenie wszystkiego na nowe konto kluczem. Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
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
        { label: 'Moje Statystyki', description: 'Wydane, ranga i Twoje zamówienia', value: 'stats', emoji: e('statystyki') },
        { label: 'Historia Zakupów', description: 'Twoje ostatnie zakupy', value: 'orders', emoji: e('zegar') },
        { label: 'Topka Klientów', description: 'Kto wydał najwięcej?', value: 'top', emoji: e('topka') },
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
// szczegóły pod statystykami (dopiero po pierwszym zakupie)
async function szczegoly(guildId, userId, gr) {
  const [[z], [ulubiony], wyzej, legitki, opinie] = await Promise.all([
    Ticket.aggregate([{ $match: zakonczone(guildId, { userId }) }, { $group: { _id: null, n: { $sum: 1 }, max: { $max: '$priceGr' }, od: { $min: '$realizedAt' }, ost: { $max: '$realizedAt' } } }]),
    Ticket.aggregate([{ $match: zakonczone(guildId, { userId, realizedBy: { $ne: null } }) }, { $group: { _id: '$realizedBy', n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 1 }]),
    miejsce(guildId, userId, gr),
    LegitCheck.countDocuments({ guildId, userId }),
    Review.countDocuments({ guildId, userId }),
  ]);
  if (!z) return null;
  return [
    ui.row('Zrealizowane', ui.code(ui.odm(z.n, 'zamówienie', 'zamówienia', 'zamówień')), e('koszyk')),
    ui.row('Średnio Za Zakup', ui.code(ui.zl(gr / z.n)), e('statystyki')),
    ui.row('Największy Zakup', ui.code(ui.zl(z.max)), e('pieniadze')),
    ui.row('Miejsce Na Topce', ui.code(`#${wyzej}`), e('topka')),
    ulubiony ? ui.row('Najczęściej U', `<@${ulubiony._id}>`, e('osoba')) : null,
    ui.row('Legitki', ui.code(legitki), e('legit')),
    ui.row('Opinie', ui.code(opinie), e('opinie')),
    ui.row('Klient Od', ui.ts(z.od, 'D'), e('kalendarz')),
    ui.row('Ostatni Zakup', ui.ts(z.ost), e('zegar')),
  ].filter(Boolean).join('\n');
}
// które miejsce na topce (ta sama kolejność co w topka: kwota, a przy remisie ID)
async function miejsce(guildId, userId, gr) {
  const [r] = await Ticket.aggregate([{ $match: zakonczone(guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $match: { $or: [{ gr: { $gt: gr } }, { gr, _id: { $lt: userId } }] } }, { $count: 'n' }]);
  return (r?.n || 0) + 1;
}
// 3 osobne cytaty: ile wydane • ranga • ile brakuje, pod kreską szczegóły (cudze = /klient dla ekipy)
async function kartaStatystyk(guild, user, cudze = false) {
  const { gr } = await wydane(guild.id, user.id);
  const wiecej = await szczegoly(guild.id, user.id, gr);
  const { obecna, nastepna } = rangaDla(gr);
  const linie = [
    ui.quote(`**${cudze ? 'Wydane' : 'Wydałeś'} u nas:** ${ui.code(ui.zl(gr))}`),
    ui.quote(`**${cudze ? 'Aktualna' : 'Twoja'} ranga:** ${obecna ? wzmianka(guild.id, obecna.key) : ui.code('Brak rangi')}`),
    ui.quote(nastepna ? `**Do następnej:** ${ui.code(ui.zl(nastepna.min * 100 - gr))}` : 'To już **__najwyższa__ ranga**!'),
  ];
  return karta(cudze ? 'Statystyki Klienta' : 'Twoje Statystyki', [{ text: linie.join('\n\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }, ...(wiecej ? ['sep', wiecej] : [])]);
}

async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnych __zakupów__.', 'info');
  const { gr, n } = await wydane(i.guildId, i.user.id);
  const wpis = (t) => `${ui.tnij(ui.clean(t.product) || 'Zakup', 80)} . ${ui.zl(t.priceGr)}${t.realizedBy ? ` . <@${t.realizedBy}>` : ''} . ${ui.ts(t.realizedAt)}`;
  return karta('Historia Zakupów', [[ui.row('Zrealizowane', ui.code(ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień')), e('koszyk')), ui.row('Wydane', ui.code(ui.zl(gr)), e('pieniadze'))].join('\n'), 'sep', ui.numery('Ostatnie Zakupy', lista.map(wpis))]);
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__.', 'info');
  // ktoś spoza dziesiątki widzi pod listą swoje miejsce
  const { gr, n } = await wydane(i.guildId, i.user.id);
  const moje = n && !top.some((r) => r._id === i.user.id) ? ui.row('Twoje Miejsce', `${ui.code(`#${await miejsce(i.guildId, i.user.id, gr)}`)} ${ui.code(ui.zl(gr))}`, e('topka')) : null;
  return karta('Topka Klientów', [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(ui.zl(r.gr))}`)).join('\n'), ...(moje ? ['sep', moje] : [])]);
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
