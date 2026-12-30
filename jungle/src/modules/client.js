// 🐒 JungleExchange︲PANEL KLIENTA: statystyki (ile wymienione, ranga, ile brakuje, a po prawej avatar),
// historia wymian ze szczegółami każdej z nich, topka z własnym miejscem, ukrywanie rang i przenoszenie wszystkiego na nowe konto kluczem. Rangi za wymienioną kwotę (config.clientRanks) nadają się same po każdej wymianie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const { WYMIANY } = require('./tickets.js');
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
        { label: 'Moje Statystyki', description: 'Wymienione i Twoja ranga', value: 'stats', emoji: e('statystyki') },
        { label: 'Historia Wymian', description: 'Wszystkie Twoje wymiany', value: 'orders', emoji: e('zegar') },
        { label: 'Topka Klientów', description: 'Kto wymienia najwięcej?', value: 'top', emoji: e('topka') },
        { label: 'Przenieś Rangi', description: 'Masz już klucz? Użyj go tutaj', value: 'keyUse', emoji: e('zmiana') },
        { label: 'Klucz Przenoszenia', description: 'Zabierz dane na nowe konto', value: 'move', emoji: e('klucz') },
        { label: 'Ukryj Lub Pokaż Rangi', description: 'Na Twoim profilu', value: 'hide', emoji: e('klodka') },
      ]),
    ],
    banner: 'client',
    footer: tx.title,
  });
});

// ───────────── DANE ─────────────
// wymiany, które się liczą (po zwrocie wymiana wypada ze statystyk i rang)
const zakonczone = (guildId, dalej = {}) => ({ guildId, type: { $in: WYMIANY }, realizedAt: { $ne: null }, refundedAt: null, ...dalej });
async function wymienione(guildId, userId) {
  const [r] = await Ticket.aggregate([{ $match: zakonczone(guildId, { userId }) }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0 };
}
// najwyższa zdobyta ranga i następna (progi w walucie bota)
const rangaDla = (gr) => ({ obecna: RANGI.filter((r) => gr >= r.min * 100).pop() || null, nastepna: RANGI.find((r) => r.min * 100 > gr) || null });

// po wymianie i po zwrocie: „Klient” + najwyższa zdobyta ranga (ukryte rangi = zostaje samo „Klient”); bez wymian – bez rangi
// (osoba z blacklisty rang nie dostaje; zdjeta = właśnie z niej schodzi)
async function nadajRangi(guild, userId, zdjeta = false) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member || (!zdjeta && ids.maRole(member, ['blacklisted', 'scammer']))) return null;
  const [{ gr }, pref] = await Promise.all([wymienione(guild.id, userId), ClientPref.findOne({ guildId: guild.id, userId }).lean()]);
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
// nowa ranga po wymianie: wiadomość na PV i wpis w logach (przy ukrywaniu i odkrywaniu rang – bez tego)
async function poWymianie(guild, userId) {
  const w = await nadajRangi(guild, userId);
  if (!w?.nowa) return;
  await w.member.send(ui.panel({ title: 'Nowa Ranga', blocks: [ui.quote(`**Gratulacje!** Wpada Ci ranga __${nazwaRangi(w.nowa)}__!`, e('medal'))], footer: config.texts.client.title })).catch(() => {});
  await log(guild, 'serwer', 'Nowa Ranga', [ui.row('Klient', kto(w.member.user), e('osoba')), ui.row('Ranga', ui.code(nazwaRangi(w.nowa)), e('medal')), ui.row('Wymienione', ui.code(ui.zl(w.gr)), e('pieniadze'))], { user: w.member.user });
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
const pozycja = (t) => `${ui.code(ui.tnij(ui.clean(t.product), 80))} . ${ui.code(ui.zl(t.priceGr))} . ${ui.ts(t.realizedAt)}`;
// trzy osobne cytaty: ile wymienione • ranga • ile brakuje do następnej (cudze = /klient dla ekipy, z ostatnimi wymianami pod kreską)
async function kartaStatystyk(guild, user, cudze = false) {
  const [{ gr }, ostatnie] = await Promise.all([
    wymienione(guild.id, user.id),
    cudze ? Ticket.find(zakonczone(guild.id, { userId: user.id })).sort({ realizedAt: -1 }).limit(5).lean() : [],
  ]);
  const { obecna, nastepna } = rangaDla(gr);
  const wiersze = [
    cudze ? ui.row('Klient', `<@${user.id}>`, e('osoba')) : null,
    ui.row('Wymienione U Nas', ui.code(ui.zl(gr)), e('pieniadze')),
    ui.row(cudze ? 'Ranga' : 'Twoja Ranga', obecna ? wzmianka(guild.id, obecna.key) : ui.code('Brak'), e('medal')),
    nastepna ? ui.row('Do Następnej Brakuje', ui.code(ui.zl(nastepna.min * 100 - gr)), e('topka')) : ui.linia(e('topka'), 'To już **najwyższa** __ranga__!'),
  ];
  return karta(cudze ? 'Statystyki Klienta' : 'Twoje Statystyki', [
    { text: wiersze.filter(Boolean).join('\n\n'), thumbnail: user.displayAvatarURL({ size: 256 }) },
    ...(ostatnie.length ? ['sep', ui.numery('Ostatnie Wymiany', ostatnie.map(pozycja))] : []),
  ], { mentions: widac(user.id) });
}

// 10 ostatnich wymian + menu: szczegóły każdego z 25 ostatnich
async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(25).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnych __wymian__.', 'info');
  return karta('Historia Wymian', [ui.linia(e('zegar'), config.texts.client.history), 'sep', ui.numery('Ostatnie Wymiany', lista.slice(0, 10).map(pozycja))], {
    rows: [ui.select('cl:wymiana', config.texts.client.pickOrder, lista.map((t) => ({ label: ui.clean(t.product), description: `${ui.zl(t.priceGr)} • ${ui.dataTxt(t.realizedAt)}`, value: t.code, emoji: e('wymiana') })))],
  });
}
// jedna wymiana: ile poszło, ile wróciło i kto ją robił (przydaje się, gdy coś się nie zgadza)
async function wymiana(i, code) {
  const t = await Ticket.findOne(zakonczone(i.guildId, { userId: i.user.id, code: String(code) })).lean();
  if (!t) return historia(i); // zwrócona w międzyczasie
  const lc = await LegitCheck.findOne({ guildId: i.guildId, ticketCode: t.code }, { messageId: 1 }).lean();
  const kanal = ids.channelUrl(i.guildId, 'lc');
  const { from, to, outGr } = t.order || {};
  const strona = (gr, id) => [ui.zl(gr), id ? ustawienia.nazwaWaluty(id) : ''].filter(Boolean).map(ui.code).join(' ');
  const dalejJest = from && to && ustawienia.wlaczone(i.guildId).filter((w) => [from, to].includes(w.id)).length === 2 && ustawienia.prowizja(i.guildId, from, to) !== null;
  return karta('Twoja Wymiana', [
    [
      ui.row('Wysłane', strona(t.priceGr, from), e('wplata')),
      outGr ? ui.row('Otrzymane', strona(outGr, to), e('wyplata')) : null,
      t.realizedBy ? ui.row('Exchanger', `<@${t.realizedBy}>`, e('osoba')) : null,
      ui.row('Data', ui.ts(t.realizedAt, 'f'), e('kalendarz')),
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ].filter(Boolean).join('\n'),
  ], { rows: [ui.buttons(dalejJest ? ui.button(`wy:start:${from}:${to}`, config.texts.client.again, e('wymiana')) : null, lc?.messageId && kanal ? ui.linkButton(`${kanal}/${lc.messageId}`, config.texts.client.lc, e('legit')) : null, ui.button('cl:wymiany', config.texts.client.back, e('powrot')))], footer: 'Historia Wymian', mentions: widac(t.realizedBy) });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__.', 'info');
  const bloki = [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(ui.zl(r.gr))}`)).join('\n')];
  // poza dziesiątką → własne miejsce na dole
  if (!top.some((r) => r._id === i.user.id)) {
    const { gr, n } = await wymienione(i.guildId, i.user.id);
    if (n) bloki.push('sep', ui.row('Twoje Miejsce', `${ui.code(await miejsce(i.guildId, i.user.id, gr))} ${ui.code(ui.zl(gr))}`));
  }
  return karta('Topka Klientów', bloki, { mentions: widac(...top.map((r) => r._id)) });
}

// ukryte rangi: zostaje „Klient” i „Zweryfikowany”, progi znikają z profilu (kwoty liczą się dalej)
const ukryj = async (i) => {
  const moje = { guildId: i.guildId, userId: i.user.id };
  const hideRanks = !(await ClientPref.findOne(moje, { hideRanks: 1 }).lean())?.hideRanks;
  await ClientPref.updateOne(moje, { hideRanks }, { upsert: true });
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
      : [ui.zaczepka({ body: '**Zmieniasz konto?** Zabierz ze sobą swoje __rangi__ i całą **historię wymian**!', cta: '**Wygeneruj** klucz tutaj, a **użyj go** na __nowym koncie__!' }, 'klucz')],
    { rows: [ui.buttons(t ? ui.button('cl:keyDel', 'Usuń Klucz', e('kosz')) : ui.button('cl:keyNew', 'Wygeneruj Klucz', e('klucz')), ui.button('cl:keyUse', 'Użyj Klucza', e('tak')))] },
  );
}
// klucz tworzy ten, kto ma co przenosić (wymiany, opinie albo zaproszenia)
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
  await nadajRangi(guild, staryId); // stare konto traci rangi, nowe dostaje je wg wymienionej kwoty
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
  // ticket po zrobionej wymianie jeszcze wisi → ta wymiana zostałaby na starym koncie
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
  stats: (i) => kartaStatystyk(i.guild, i.user), orders: historia, top: topka, hide: ukryj, move: widokKlucza,
  keyNew: async (i) => ((await nowyKlucz(i)) ? widokKlucza(i) : NIC()),
  keyDel: async (i) => ((await usunKlucz(i)) ? ODP('**Usunięte!** Stary __klucz__ już **nie zadziała**.') : ODP('**Nie masz** teraz żadnego __klucza__.', 'info')),
};
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'keyM') return uzyjKlucza(i);
  if (akcja === 'keyUse') return i.showModal(okienkoKlucza());
  if (akcja === 'keyNew') return (await nowyKlucz(i)) ? i.update(ui.forEdit(await widokKlucza(i))) : i.reply(NIC());
  if (akcja === 'keyDel') return usunKlucz(i).then(() => widokKlucza(i)).then((p) => i.update(ui.forEdit(p)));
  // historia: szczegóły wymiany i powrót do listy w tej samej wiadomości
  if (akcja === 'wymiana' || akcja === 'wymiany') {
    await i.deferUpdate();
    return i.editReply(ui.forEdit(await (akcja === 'wymiana' ? wymiana(i, i.values[0]) : historia(i))));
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

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRangi, poWymianie, wymienione, rangaDla, wzmianka, zakonczone, kartaStatystyk };
