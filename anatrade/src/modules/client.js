// 🧨 Anatrade™︲PANEL KLIENTA: Twoje Statystyki (zawsze 3 wiersze: ile wydane, ranga, ile brakuje), Historia Zamówień, Moje Nagrody,
// Topka Klientów i Przenieś Dane (klucz na nowe konto). Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { ZAKUPY } = require('./tickets.js');
const { Ticket, LegitCheck, Review, Sale, InviteJoin, InviteBonus, Reward, Transfer } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = [...config.clientRanks].sort((a, b) => a.min - b.min);
const nazwaRangi = (key) => config.roles.find((r) => r.key === key)?.name || key;
const wzmianka = (guildId, key) => ids.roleMention(guildId, key) || ui.code(nazwaRangi(key));
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('client', async () => {
  const tx = config.texts.client;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'konto')],
    rows: [
      ui.select('cl:opt', tx.placeholder, [
        { label: 'Twoje Statystyki', value: 'stats', emoji: e('statystyki') },
        { label: 'Historia Zamówień', value: 'history', emoji: e('koszyk') },
        { label: 'Moje Nagrody', value: 'rewards', emoji: e('prezent') },
        { label: 'Topka Klientów', value: 'top', emoji: e('topka') },
        { label: 'Przenieś Dane', value: 'move', emoji: e('klucz') },
      ]),
    ],
    banner: 'client',
    footer: 'Panel Klienta',
  });
});

// ───────────── DANE ─────────────
const zakonczone = (guildId, dalej = {}) => ({ guildId, type: { $in: ZAKUPY }, realizedAt: { $ne: null }, ...dalej });
async function wydane(guildId, userId) {
  const [r] = await Ticket.aggregate([{ $match: zakonczone(guildId, { userId }) }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0 };
}
// najwyższa zdobyta ranga i następna (progi w walucie bota)
const rangaDla = (gr) => ({ obecna: RANGI.filter((r) => gr >= r.min * 100).pop() || null, nastepna: RANGI.find((r) => r.min * 100 > gr) || null });

// po zamówieniu: najwyższa zdobyta ranga, niższe (poza zwykłym „Klient”) zdejmujemy
async function nadajRangi(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return null;
  const { gr } = await wydane(guild.id, userId);
  const { obecna } = rangaDla(gr);
  if (!obecna) return null;
  let nowa = null;
  for (const r of RANGI) {
    const rola = ids.roleId(guild.id, r.key);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    const powinien = r.key === obecna.key || r.key === RANGI[0].key;
    if (powinien && !ma) {
      const dana = await member.roles.add(rola, `Ranga klienta (${ui.zl(gr)})`).then(() => true).catch((err) => console.error(`⚠️ Ranga ${r.key}:`, err.message));
      if (dana && r.key !== RANGI[0].key) nowa = r.key;
    } else if (!powinien && ma) await member.roles.remove(rola, 'Wyższa ranga klienta').catch(() => {});
  }
  if (nowa) {
    await member.send(ui.panel({ title: 'Nowa Ranga', small: true, blocks: [ui.quote(`**Gratulacje!** Masz teraz rangę __${nazwaRangi(nowa)}__!`, e('medal'))], footer: 'Panel Klienta' })).catch(() => {});
    await log(guild, 'ogolne', 'Nowa Ranga Klienta', [ui.row('Klient', kto(member.user), e('osoba')), ui.row('Ranga', ui.code(nazwaRangi(nowa)), e('medal')), ui.row('Wydane', ui.code(ui.zl(gr)), e('pieniadze'))], { user: member.user });
  }
  return obecna;
}

// ───────────── WIDOKI ─────────────
// zawsze 3 wiersze: ile wydane • ranga • ile brakuje (używa tego też /klient)
async function kartaStatystyk(guild, user, tytul = 'Twoje Statystyki') {
  const { gr, n } = await wydane(guild.id, user.id);
  const { obecna, nastepna } = rangaDla(gr);
  // pierwszą rangę („Klient”) daje samo zamówienie, kolejne – wydana kwota
  const linie = [
    ui.row('Wydane U Nas', ui.code(ui.zl(gr)), e('portfel')),
    ui.row('Ranga', wzmianka(guild.id, n && obecna ? obecna.key : 'member'), e('medal')),
    !n
      ? ui.row('Do Kolejnej Rangi', `${wzmianka(guild.id, RANGI[0].key)} za ${ui.code('pierwsze zamówienie')}`, e('wykres'))
      : ui.row('Do Kolejnej Rangi', nastepna ? `${wzmianka(guild.id, nastepna.key)} brakuje ${ui.code(ui.zl(nastepna.min * 100 - gr))}` : ui.code('Najwyższa ranga'), e('wykres')),
  ];
  return ui.panel({ title: tytul, blocks: [{ text: linie.join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}

async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnego __zamówienia__.', 'info', 'Historia Zamówień');
  return ui.panel({ title: 'Historia Zamówień', blocks: [lista.map((t) => ui.li(`**${ui.tnij(t.product || 'Zakup', 60)}** - ${ui.code(ui.zl(t.priceGr))} ${ui.ts(t.realizedAt)}`)).join('\n')], ephemeral: true });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__.', 'info', 'Topka Klientów');
  return ui.panel({ title: 'Topka Klientów', blocks: [top.map((r, n) => ui.li(`<@${r._id}> - ${ui.code(ui.zl(r.gr))}`, n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`))).join('\n')], ephemeral: true });
}

// ───────────── PRZENIEŚ DANE (nowe konto) ─────────────
const KLUCZ_H = 24;
async function widokDanych(i) {
  const t = await Transfer.findOne({ guildId: i.guildId, userId: i.user.id, expiresAt: { $gt: new Date() } }).lean();
  return ui.panel({
    title: 'Przenieś Dane',
    blocks: t
      ? [`${ui.sekcja(e('klucz'), 'Twój Klucz:')}\n\`\`\`${t.key}\`\`\``, [ui.row('Wygasa', ui.ts(t.expiresAt), e('zegar')), '', ui.cta('**Wpisz** go na __nowym koncie__ i **nikomu** nie pokazuj!')].join('\n')]
      : [ui.zaczepka({ body: '**Zmieniasz konto?** Zabierz ze sobą __historię__, **rangę** i **nagrody**!', cta: '**Wygeneruj** klucz tutaj, a **użyj go** na __nowym koncie__!' }, 'klucz')],
    rows: [ui.buttons(t ? ui.button('cl:moveDel', 'Usuń Klucz', e('kosz')) : ui.button('cl:moveGen', 'Wygeneruj Klucz', e('klucz')), ui.button('cl:moveUse', 'Użyj Klucza', e('przelacz')))],
    ephemeral: true,
    footer: 'Panel Klienta',
  });
}
async function przeniesDane(guild, staryId, user) {
  const gid = guild.id;
  const [tickety] = await Promise.all([
    Ticket.updateMany({ guildId: gid, userId: staryId, status: 'closed' }, { userId: user.id, userTag: user.tag || user.username }),
    LegitCheck.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Review.updateMany({ guildId: gid, userId: staryId }, { userId: user.id }),
    Sale.updateMany({ guildId: gid, clientId: staryId }, { clientId: user.id }),
    InviteJoin.updateMany({ guildId: gid, inviterId: staryId }, { inviterId: user.id }),
  ]);
  const bonus = await InviteBonus.findOneAndDelete({ guildId: gid, userId: staryId });
  if (bonus?.bonus) await InviteBonus.updateOne({ guildId: gid, userId: user.id }, { $inc: { bonus: bonus.bonus } }, { upsert: true });
  // nagrody pojedynczo: próg odebrany już na obu kontach zostaje na starym (ta sama nagroda nie wpadnie dwa razy)
  let nagrody = 0;
  for (const r of await Reward.find({ guildId: gid, userId: staryId, status: { $ne: 'ticket' } }, { _id: 1 }).lean())
    nagrody += await Reward.updateOne({ _id: r._id }, { userId: user.id }).then((w) => w.modifiedCount, (err) => (err.code === 11000 ? 0 : Promise.reject(err)));
  // rangi klienta: stare konto traci, nowe dostaje wg wydanej kwoty
  const stary = await guild.members.fetch(staryId).catch(() => null);
  for (const { key } of stary ? RANGI : []) {
    const rola = ids.roleId(gid, key);
    if (rola && stary.roles.cache.has(rola)) await stary.roles.remove(rola, 'Dane przeniesione na nowe konto').catch(() => {});
  }
  if ((await wydane(gid, user.id)).n) await nadajRangi(guild, user.id);
  return { tickety: tickety.modifiedCount, nagrody };
}
async function handleDane(i, akcja) {
  const moj = { guildId: i.guildId, userId: i.user.id };
  if (akcja === 'moveGen') {
    const jest = (await Ticket.exists(zakonczone(i.guildId, { userId: i.user.id }))) || (await Review.exists(moj)) || (await Reward.exists(moj)) || (await InviteJoin.exists({ guildId: i.guildId, inviterId: i.user.id }));
    if (!jest) return i.reply(ODP('**Nie masz** jeszcze czego __przenosić__.', 'info'));
    await Transfer.findOneAndUpdate(moj, { key: ui.kodDuzy(12), expiresAt: new Date(Date.now() + KLUCZ_H * 60 * 60 * 1000) }, { upsert: true });
    return i.update(ui.forEdit(await widokDanych(i)));
  }
  if (akcja === 'moveDel') {
    await Transfer.deleteOne(moj);
    return i.update(ui.forEdit(await widokDanych(i)));
  }
  if (akcja === 'moveUse') return i.showModal(ui.modal('cl:moveM', 'Użyj Klucza', [{ id: 'key', label: 'Klucz Ze Starego Konta', placeholder: 'np. A2B3C4D5E6F7', min: 12, max: 20 }]));
  // wpisany klucz
  const key = String(ui.wartosc(i, 'key')).toUpperCase().replace(/[^A-Z0-9]/g, '');
  await i.deferReply({ flags: ui.EPH });
  const ZLY = () => i.editReply(ui.forEdit(ODP('Ten klucz **nie działa** albo __wygasł__.', 'err')));
  const t = await Transfer.findOne({ guildId: i.guildId, key, expiresAt: { $gt: new Date() } }).lean();
  if (!t) return ZLY();
  if (t.userId === i.user.id) return i.editReply(ui.forEdit(ODP('Wpisz ten klucz na __nowym koncie__, nie na **tym samym**.', 'err')));
  if (!(await Transfer.findOneAndDelete({ _id: t._id }))) return ZLY(); // jeden klucz = jedno użycie
  const w = await przeniesDane(i.guild, t.userId, i.user);
  registry.refreshSoon(i.guild, 'inviteTop');
  await log(i.guild, 'ogolne', 'Przeniesione Dane', [ui.row('Stare Konto', `<@${t.userId}> ${ui.code(t.userId)}`, e('osoba')), ui.row('Nowe Konto', kto(i.user), e('konto')), ui.row('Tickety', ui.code(w.tickety), e('ticket')), w.nagrody ? ui.row('Nagrody', ui.code(w.nagrody), e('prezent')) : null], { user: i.user });
  const url = ids.channelUrl(i.guildId, 'tickets');
  const stary = await i.client.users.fetch(t.userId).catch(() => null);
  await stary?.send(ui.panel({ title: 'Dane Przeniesione', small: true, blocks: [ui.row('Nowe Konto', `<@${i.user.id}>`, e('konto'))], rows: url ? [ui.buttons(ui.linkButton(url, 'To Nie Ja', e('uwaga')))] : [], footer: 'Panel Klienta' })).catch(() => {});
  return i.editReply(ui.forEdit(ODP('**Wszystko** jest już na __tym koncie__!')));
}

const WIDOKI = { stats: (i) => kartaStatystyk(i.guild, i.user), history: historia, rewards: (i) => require('./nagrody.js').widokMoje(i), top: topka, move: widokDanych };
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja.startsWith('move')) return handleDane(i, akcja);
  const widok = akcja === 'opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.reply(await widok(i));
  return registry.reset(i, 'client');
}

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRangi, wydane, zakonczone, kartaStatystyk };
