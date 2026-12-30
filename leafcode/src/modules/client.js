// 🍂 LeafCode︲PANEL KLIENTA: statystyki (ile wydane, ranga, ile brakuje, po prawej avatar, a pod kreską ostatnie zakupy),
// historia zamówień ze szczegółami każdego z nich, ranking z własnym miejscem, ukrywanie rang i przenoszenie wszystkiego na nowe konto kluczem. Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kody = require('../services/kody.js');
const katalog = require('../services/katalog.js');
const ustawienia = require('../services/ustawienia.js');
const { ZAKUPY } = require('./tickets.js');
const { Ticket, LegitCheck, Review, Sale, InviteJoin, InviteBonus, Transfer, ClientPref, DiscountCode, Hosting, LtcPayment } = require('../db/models');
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
        { label: 'Moje statystyki', description: 'Wydatki, ranga i ostatnie zamówienia', value: 'stats', emoji: e('statystyki') },
        { label: 'Historia zamówień', description: 'Twoje zamówienia ze szczegółami', value: 'orders', emoji: e('zegar') },
        { label: 'Ranking klientów', description: 'Zestawienie i Twoja pozycja', value: 'top', emoji: e('topka') },
        { label: 'Ukryj rangi', description: 'W profilu pozostanie tylko Klient', value: 'hide', emoji: e('klodka') },
        { label: 'Pokaż rangi', description: 'Przywrócenie wszystkich rang', value: 'show', emoji: e('otwarta') },
        { label: 'Przenieś dane klienta', description: 'Klucz do przeniesienia na nowe konto', value: 'move', emoji: e('klucz') },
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
  await w.member.send(ui.panel({ title: 'Nowa ranga', blocks: [ui.quote(`**Dziękujemy** za __współpracę__! Twoja nowa ranga: **${nazwaRangi(w.nowa)}**`, e('medal')), config.vipZone.includes(w.nowa) && ids.channelId(guild.id, 'vipChat') ? ui.cta(`**Otwiera się** dla Ciebie __Strefa VIP__: <#${ids.channelId(guild.id, 'vipChat')}>`) : null], footer: config.texts.client.title })).catch(() => {});
  await log(guild, 'serwer', 'Nowa ranga', [ui.row('Klient', kto(w.member.user), e('osoba')), ui.row('Ranga', ui.code(nazwaRangi(w.nowa)), e('medal')), ui.row('Wydatki', ui.code(ui.zl(w.gr)), e('pieniadze'))], { user: w.member.user });
}

// ───────────── WIDOKI ─────────────
const karta = (tytul, blocks, dalej = {}) => ui.panel({ title: tytul, blocks, ephemeral: true, footer: tytul, ...dalej });
// prywatna wiadomość nikogo nie pinguje, a z tym telefon pokazuje nick zamiast „@nieznany-użytkownik”
const widac = (...osoby) => ({ users: osoby.filter(Boolean) });
// miejsce tej osoby w topce (ta sama kwota: kolejność jak w topce)
async function miejsce(guildId, userId, gr) {
  const [r] = await Ticket.aggregate([
    { $match: zakonczone(guildId) },
    { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } },
    { $group: { _id: null, wyzej: { $sum: { $cond: [{ $or: [{ $gt: ['$gr', gr] }, { $and: [{ $eq: ['$gr', gr] }, { $lt: ['$_id', userId] }] }] }, 1, 0] } } } },
  ]);
  return (r?.wyzej || 0) + 1;
}
const nazwaZakupu = (t) => t.order?.name || t.product || 'Usługa';
const pozycja = (t) => ui.pozycja(1, nazwaZakupu(t), t.priceGr, t.method && ustawienia.nazwaMetody(t.method));
// na górze zawsze to samo: ile wydane • ranga • ile brakuje, a pod kreską ostatnie zakupy (cudze = /klient dla zespołu, bez kodu rabatowego)
async function kartaStatystyk(guild, user, cudze = false) {
  const [{ gr }, ostatnie, [kod]] = await Promise.all([
    wydane(guild.id, user.id),
    Ticket.find(zakonczone(guild.id, { userId: user.id })).sort({ realizedAt: -1 }).limit(5).lean(),
    cudze ? [] : kody.moje(guild.id, user.id),
  ]);
  const { obecna, nastepna } = rangaDla(gr);
  const wiersze = [
    cudze ? ui.row('Klient', `<@${user.id}>`) : null,
    ui.row('Suma wydatków', ui.code(ui.zl(gr))),
    ui.row('Ranga', obecna ? wzmianka(guild.id, obecna.key) : ui.code('Brak rangi')),
    nastepna ? ui.row('Do następnej rangi', ui.code(ui.zl(nastepna.min * 100 - gr))) : ui.li('**Masz już** u nas __najwyższą rangę__!'),
    kod ? ui.row('Kod rabatowy', `${ui.code(`${kod.code} (-${kod.pct}%)`)} ${ui.ts(kod.expiresAt)}`) : null,
  ];
  return karta(cudze ? 'Statystyki klienta' : 'Twoje statystyki', [
    { text: wiersze.filter(Boolean).join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) },
    ...(ostatnie.length ? ['sep', ui.numery('Ostatnie zamówienia', ostatnie.map(pozycja))] : []),
  ], { mentions: widac(user.id) });
}

// 10 ostatnich zakupów + menu: szczegóły każdego z 25 ostatnich
async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(25).lean();
  if (!lista.length) return ODP('**Nie masz** u nas jeszcze żadnych __zamówień__.', 'info');
  return karta('Historia zamówień', [ui.numery('Ostatnie zamówienia', lista.slice(0, 10).map(pozycja))], {
    rows: [ui.select('cl:zakup', config.texts.client.pickOrder, lista.map((t) => ({ label: ui.clean(nazwaZakupu(t)), description: `${ui.zl(t.priceGr)} • ${ui.dataTxt(t.realizedAt)}`, value: t.code, emoji: e('pudelko') })))],
  });
}
// jeden zakup: to, co przydaje się np. przy reklamacji
async function zakup(i, code) {
  const t = await Ticket.findOne(zakonczone(i.guildId, { userId: i.user.id, code: String(code) })).lean();
  if (!t) return historia(i); // zwrócony w międzyczasie
  const lc = await LegitCheck.findOne({ guildId: i.guildId, ticketCode: t.code }, { messageId: 1 }).lean();
  const kanal = ids.channelUrl(i.guildId, 'lc');
  const kwota = [ui.zl(t.priceGr), t.method ? ustawienia.nazwaMetody(t.method) : '', t.order?.codePct ? `-${t.order.codePct}%` : ''].filter(Boolean).map(ui.code).join(' ');
  const dalejJest = t.order?.itemKey && (await katalog.produkt(i.guildId, t.order.itemKey)); // „Zamów ponownie” tylko, gdy ta usługa jest jeszcze w ofercie
  return karta('Twoje zamówienie', [
    [
      ui.row('Usługa', ui.code(ui.tnij(ui.clean(nazwaZakupu(t)), 200))),
      ui.row('Kwota', kwota),
      t.realizedBy ? ui.row('Developer', `<@${t.realizedBy}>`) : null,
      ui.row('Data', ui.ts(t.realizedAt, 'f')),
      ui.row('ID ticketa', ui.code(t.code)),
    ].filter(Boolean).join('\n'),
  ], { rows: [ui.buttons(lc?.messageId && kanal ? ui.linkButton(`${kanal}/${lc.messageId}`, config.texts.client.lc, e('legit')) : null, dalejJest ? ui.button(`np:kup:${t.order.itemKey}`, config.texts.client.again, e('koszyk')) : null, ui.button('cl:zakupy', config.texts.client.back, e('powrot')))], mentions: widac(t.realizedBy) });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Ranking** jest jeszcze __pusty__.', 'info');
  const bloki = [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(ui.zl(r.gr))}`)).join('\n')];
  // poza dziesiątką → własne miejsce na dole
  if (!top.some((r) => r._id === i.user.id)) {
    const { gr, n } = await wydane(i.guildId, i.user.id);
    if (n) bloki.push('sep', ui.row('Twoje miejsce', `${ui.code(await miejsce(i.guildId, i.user.id, gr))} ${ui.code(ui.zl(gr))}`));
  }
  return karta('Ranking klientów', bloki, { mentions: widac(...top.map((r) => r._id)) });
}

// ukryte rangi: zostaje „Klient” i „Zweryfikowany”, progi znikają z profilu (wydane kwoty liczą się dalej)
const ukryj = (hideRanks) => async (i) => {
  await ClientPref.updateOne({ guildId: i.guildId, userId: i.user.id }, { hideRanks }, { upsert: true });
  await nadajRangi(i.guild, i.user.id);
  return ODP(hideRanks ? '**Gotowe!** W Twoim profilu widać teraz tylko __Klient__ i **Zweryfikowany**.' : '**Gotowe!** Twoje rangi są znowu __widoczne__.');
};

// ───────────── KLUCZ PRZENOSZENIA ─────────────
const KLUCZ_H = 24;
async function widokKlucza(i) {
  const t = await Transfer.findOne({ guildId: i.guildId, userId: i.user.id, expiresAt: { $gt: new Date() } }).lean();
  return karta(
    'Klucz przenoszenia',
    t
      ? [`${ui.linia(e('klucz'), '**Twój klucz:**')}\n\`\`\`${t.key}\`\`\``, [ui.row('Wygasa', ui.ts(t.expiresAt), e('zegar')), '', ui.cta('**Użyj** go na __nowym koncie__ i **nie pokazuj** nikomu!')].join('\n')]
      : [ui.zaczepka({ body: '**Zmieniasz** konto na Discordzie? Zabierz ze sobą __rangi__ i **całą historię** zamówień!', cta: '**Wygeneruj** klucz tutaj, a potem **użyj** go na __nowym koncie__!' }, 'klucz')],
    { rows: [ui.buttons(t ? ui.button('cl:keyDel', 'Usuń klucz', e('kosz')) : ui.button('cl:keyNew', 'Wygeneruj klucz', e('klucz')), ui.button('cl:keyUse', 'Użyj klucza', e('tak')))] },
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
const NIC = () => ODP('**To konto** nie ma jeszcze nic do __przeniesienia__.', 'info');
const usunKlucz = async (i) => (await Transfer.deleteOne({ guildId: i.guildId, userId: i.user.id })).deletedCount > 0;
const okienkoKlucza = () => ui.modal('cl:keyM', 'Użyj klucza', [{ id: 'key', label: 'Klucz ze starego konta', placeholder: 'np. A2B3C4D5E6F7', min: 12, max: 20 }]);

async function przeniesDane(guild, staryId, user) {
  const gid = guild.id;
  const [tickety] = await Promise.all([
    Ticket.updateMany({ guildId: gid, userId: staryId, status: 'closed' }, { userId: user.id, userTag: user.tag || user.username }),
    LegitCheck.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Review.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Sale.updateMany({ guildId: gid, clientId: staryId }, { clientId: user.id }),
    InviteJoin.updateMany({ guildId: gid, inviterId: staryId }, { inviterId: user.id }),
    DiscountCode.updateMany({ guildId: gid, ownerId: staryId, usedAt: null }, { ownerId: user.id }),
    Hosting.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    LtcPayment.updateMany({ guildId: gid, sellerId: staryId, kind: 'hosting' }, { sellerId: user.id }),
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
  const zly = () => odp('**Ten klucz** jest zły albo już __nie działa__.', 'err');
  const t = await Transfer.findOne({ guildId: i.guildId, key, expiresAt: { $gt: new Date() } }).lean();
  if (!t) return zly();
  if (t.userId === i.user.id) return odp('**Tego klucza** użyj na __nowym koncie__.', 'err');
  // ticket po zrealizowanym zamówieniu jeszcze wisi → ten zakup zostałby na starym koncie
  if (await Ticket.exists(zakonczone(i.guildId, { userId: t.userId, status: 'open' }))) return odp('**Na starym koncie** jest jeszcze __otwarty ticket__. Użyj klucza, gdy się **zamknie**.', 'info');
  if (!(await Transfer.findOneAndDelete({ _id: t._id }))) return zly(); // jeden klucz = jedno użycie
  const ile = await przeniesDane(i.guild, t.userId, i.user);
  registry.refreshSoon(i.guild, 'inviteTop');
  await log(i.guild, 'serwer', 'Konto przeniesione', [ui.row('Poprzednie konto', `<@${t.userId}> ${ui.code(t.userId)}`, e('osoba')), ui.row('Nowe konto', kto(i.user), e('konto')), ui.row('Tickety', ui.code(ile), e('ticket'))], { user: i.user });
  // właściciel starego konta dowiaduje się od razu (gdyby ktoś podkradł klucz)
  const url = ids.channelUrl(i.guildId, 'tickets');
  const stary = await i.client.users.fetch(t.userId).catch(() => null);
  await stary?.send(ui.panel({ title: 'Konto przeniesione', blocks: [ui.row('Nowe konto', `<@${i.user.id}>`, e('konto'))], rows: url ? [ui.buttons(ui.linkButton(url, 'Zgłoś nieprawidłowość', e('uwaga')))] : [], footer: config.texts.client.title })).catch(() => {});
  return odp('**Gotowe!** Wszystko jest już na __tym koncie__.');
}

// z menu: nowa odpowiedź • z przycisków pod kluczem: ta sama wiadomość się podmienia
const WIDOKI = {
  stats: (i) => kartaStatystyk(i.guild, i.user), orders: historia, top: topka, hide: ukryj(true), show: ukryj(false), move: widokKlucza,
  keyNew: async (i) => ((await nowyKlucz(i)) ? widokKlucza(i) : NIC()),
  keyDel: async (i) => ((await usunKlucz(i)) ? ODP('**Gotowe!** Klucz już __nie działa__.') : ODP('**Nie masz** teraz żadnego __klucza__.', 'info')),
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
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forReply(await WIDOKI[co](i)));
  }
  return registry.reset(i, 'client');
}

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRangi, poZakupie, wydane, rangaDla, wzmianka, zakonczone, kartaStatystyk };
