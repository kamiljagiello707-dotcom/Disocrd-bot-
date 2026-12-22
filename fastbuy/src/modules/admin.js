// 💧 FastBuy™︲ADMIN PANEL: żywe liczby (dzisiaj, tickety, salda, co czeka na decyzję) + jedno menu:
// Sellers And Balances (dodaj z limitem → nick „Colaq [LIMIT 20]”, limit, opłata, nick, rozlicz, usuń), Team, Member Warnings,
// Blacklist And Scammers, Announcement, Giveaway, Pause / Resume Purchases, Statistics.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const uslugi = require('../services/sellers.js');
const sprzedawcy = require('./sellers.js');
const team = require('./team.js');
const { ZAKUPY } = require('./tickets.js');
const { Seller, Sale, Ticket, LegitCheck, Guild, SettleRequest, TimeOff, Review, SellerCheck } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const NA_STRONIE = 15; // sprzedawców na jednej stronie listy
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── PANEL ─────────────
const obrot = async (guildId, od) => (await Ticket.aggregate([{ $match: { guildId, type: { $in: ZAKUPY }, realizedAt: od ? { $gte: od } : { $ne: null } } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]))[0] || { gr: 0, n: 0 };
const zakupyTxt = (x) => `${ui.code(uslugi.zakupy(x.n))} ${ui.code(ui.zl(x.gr))}`;

registry.register('admin', async (guild) => {
  const tx = config.texts.admin;
  const guildId = guild.id;
  const [dzis, sprawdzone, tickety, bezWerdyktu, wplaty, urlopy, dlugi, g] = await Promise.all([
    obrot(guildId, ui.poczatekDnia()),
    SellerCheck.countDocuments({ guildId, decidedAt: { $gte: ui.poczatekDnia() } }),
    Ticket.countDocuments({ guildId, status: 'open' }),
    Ticket.find({ guildId, status: 'open', type: 'check' }, { refId: 1 }).lean().then((l) => SellerCheck.countDocuments({ _id: { $in: l.map((t) => t.refId).filter(Boolean) }, verdict: null })),
    SettleRequest.countDocuments({ guildId, status: 'pending' }),
    TimeOff.countDocuments({ guildId, status: 'pending' }),
    require('./settlements.js').salda(guildId),
    Guild.findOne({ guildId }, { ordersClosed: 1 }).lean(),
  ]);
  const suma = [...dlugi.values()].reduce((a, b) => a + b, 0);
  const czeka = [
    bezWerdyktu ? ui.code(ui.odm(bezWerdyktu, 'seller check')) : null,
    wplaty ? `${ui.code(ui.odm(wplaty, 'payment'))} ${ids.channelMention(guildId, 'settleAcc')}` : null,
    urlopy ? `${ui.code(ui.odm(urlopy, 'time off request'))} ${ids.channelMention(guildId, 'vacations')}` : null,
  ].filter(Boolean);
  return ui.panel({
    title: tx.title,
    blocks: [
      ui.zaczepka(
        tx,
        'settings',
        ui.row('Today', `${zakupyTxt(dzis)}${sprawdzone ? ` ${ui.code(ui.odm(sprawdzone, 'seller check'))}` : ''}`),
        tickety ? ui.row('Open Tickets', ui.code(tickety)) : null,
        suma ? ui.row('Outstanding Balances', ui.code(ui.zl(suma))) : null,
        czeka.length ? ui.row('Awaiting Decision', czeka.join(' . ')) : null,
        g?.ordersClosed ? ui.row('Purchases', ui.code('Paused')) : null,
      ),
    ],
    rows: [
      ui.select('ad:opt', tx.placeholder, [
        { label: 'Sellers And Balances', value: 'sellers', emoji: e('handshake') },
        { label: 'Team', value: 'team', emoji: e('crown') },
        { label: 'Member Warnings', value: 'warns', emoji: e('warn') },
        { label: 'Blacklist And Scammers', value: 'lists', emoji: e('ban') },
        { label: 'Announcement', value: 'news', emoji: e('megaphone') },
        { label: 'Giveaway', value: 'giveaway', emoji: e('gift') },
        { label: g?.ordersClosed ? 'Resume Purchases' : 'Pause Purchases', value: 'pause', emoji: e(g?.ordersClosed ? 'unlock' : 'lock') },
        { label: 'Statistics', value: 'stats', emoji: e('chart') },
      ]),
    ],
    banner: 'admin',
    footer: 'Admin Panel',
  });
});

// ───────────── SPRZEDAWCY: LISTA ─────────────
async function widokSprzedawcow(guild, strona = 0) {
  const dlugi = await require('./settlements.js').salda(guild.id);
  const aktywni = await Seller.find({ guildId: guild.id, active: true }).lean();
  const byli = [...dlugi.keys()].filter((id) => !aktywni.some((s) => s.userId === id));
  const nazwy = new Map((await Seller.find({ guildId: guild.id, userId: { $in: byli } }).lean()).map((s) => [s.userId, s.baseNick]));
  const lista = [...aktywni.map((s) => ({ id: s.userId, nazwa: uslugi.nickDla(s) })), ...byli.map((id) => ({ id, nazwa: nazwy.get(id) || id, byly: true }))].map((s) => ({ ...s, gr: dlugi.get(s.id) || 0 }));
  lista.sort((a, b) => b.gr - a.gr || a.nazwa.localeCompare(b.nazwa)); // najpierw ci, którzy mają coś do zapłaty
  const stron = Math.max(1, Math.ceil(lista.length / NA_STRONIE));
  const nr = Math.min(Math.max(0, strona), stron - 1);
  const teraz = lista.slice(nr * NA_STRONIE, (nr + 1) * NA_STRONIE);
  return ui.panel({
    title: 'Sellers And Balances',
    blocks: [teraz.length ? teraz.map((s) => ui.li(`<@${s.id}> ${ui.code(s.gr ? ui.zl(s.gr) : 'Settled')}${s.byly ? ` ${ui.code('Former')}` : ''}`)).join('\n') : ui.quote(config.texts.sellers.empty, e('info'))],
    rows: [
      teraz.length ? ui.select('ad:sel', 'Select a seller to manage...', teraz.map((s) => ({ label: s.nazwa, value: s.id }))) : null,
      ui.buttons(
        ui.button('ad:add', 'Add Seller', e('plus')),
        nr > 0 ? ui.button(`ad:page:${nr - 1}`, 'Previous Page', e('refresh')) : null,
        nr < stron - 1 ? ui.button(`ad:page:${nr + 1}`, 'Next Page', e('next')) : null,
      ),
    ],
    ephemeral: true,
    footer: 'Admin Panel',
  });
}

// ───────────── SPRZEDAWCY: KARTA JEDNEJ OSOBY ─────────────
async function karta(guild, userId) {
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  const user = await guild.client.users.fetch(userId).catch(() => null);
  const { doZaplatyGr } = await uslugi.saldo(guild.id, userId);
  const b = (akcja, label, ikona) => ui.button(`ad:s:${akcja}:${userId}`, label, e(ikona));
  return ui.panel({
    title: s?.active ? 'Seller' : 'Former Seller',
    blocks: [
      {
        text: [
          ui.row('Seller', `<@${userId}>`, e('person')),
          s?.active ? ui.row('Limit', ui.code(ui.zl(s.limitGr)), e('shield')) : null,
          s?.active && Number.isFinite(s.commission) ? ui.row('Individual Fee', ui.code(`${s.commission}%`), e('dolar')) : null,
          ...(await require('./seller.js').wierszeStatow(guild.id, userId)),
        ].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: [
      s?.active ? ui.buttons(b('limit', 'Change Limit', 'shield'), b('fee', 'Change Fee', 'dolar'), b('nick', 'Change Nickname', 'pencil')) : null,
      ui.buttons(doZaplatyGr ? b('settle', 'Settle Balance', 'money') : null, s?.active ? b('remove', 'Remove Seller', 'ban') : null, ui.button('ad:page:0', 'All Sellers', e('list'))),
    ],
    ephemeral: true,
    footer: 'Admin Panel',
  });
}

const PCT = (txt) => Math.round(Number(String(txt).replace(',', '.').replace('%', '').trim()) * 10) / 10;
const pole = (id, label, dane) => [{ id, label, ...dane }];
// okienka karty: tytuł + pola (wartości z bazy)
async function okienko(i, akcja, userId) {
  const s = await uslugi.aktywny(i.guildId, userId);
  if (!s) return i.reply(ODP(`<@${userId}> **is not** a verified seller.`, 'err'));
  const OKNA = {
    limit: ['Change Limit', () => pole('v', `New Limit (${config.currency})`, { placeholder: 'e.g. 50', value: sprzedawcy.kwotaPole(s.limitGr), max: 10 })],
    fee: ['Change Fee', () => pole('v', 'Individual Fee In % (Empty = General)', { placeholder: 'e.g. 10', value: s.commission ?? '', required: false, max: 5 })],
    nick: ['Change Nickname', () => pole('v', 'New Nickname (Without The Limit)', { placeholder: 'e.g. Colaq', value: s.baseNick, max: 24 })],
    remove: ['Remove Seller', () => pole('v', 'Reason', { placeholder: 'e.g. Inactivity', max: 200 })],
  };
  const [tytul, pola] = OKNA[akcja];
  return i.showModal(ui.modal(`ad:sM:${akcja}:${userId}`, tytul, pola()));
}

async function zmianaSprzedawcy(i, akcja, userId) {
  const wpis = ui.wartosc(i, 'v');
  const member = await i.guild.members.fetch(userId).catch(() => null);
  // sprawdzenie tego, co wpisano – zanim cokolwiek ruszymy
  const limitGr = akcja === 'limit' ? ui.grosze(wpis) : null;
  const pct = akcja === 'fee' && wpis !== '' ? PCT(wpis) : null;
  const nick = akcja === 'nick' ? uslugi.czysty(wpis.replace(/[[\]`]/g, '')).slice(0, 24) : '';
  if (akcja === 'limit' && !(limitGr >= 100)) return i.reply(ODP('Please enter the **limit** as a number, e.g. __50__.', 'err'));
  if (akcja === 'fee' && pct !== null && !(pct >= 0 && pct <= 100)) return i.reply(ODP('Please enter a **percentage** between __0 and 100__.', 'err'));
  if (akcja === 'remove') {
    const odmowa = member ? team.mozna(i.member, member) : null;
    if (odmowa) return i.reply(ODP(odmowa, 'err'));
  } else if (!member) return i.reply(ODP('This person **is not** on the __server__.', 'err'));

  await i.deferUpdate();
  const RUCHY = {
    limit: () => sprzedawcy.zmienLimit(i.guild, member, limitGr, i.user.id),
    fee: async () => {
      const stary = await Seller.findOneAndUpdate({ guildId: i.guildId, userId, active: true }, { commission: pct }).lean();
      const opis = (x) => (x === null || x === undefined ? 'General' : `${x}%`);
      if (stary) await log(i.guild, 'finanse', 'Fee Changed', [ui.row('Seller', `<@${userId}>`, e('person')), ui.row('Fee', `${ui.code(opis(stary.commission))} ${e('next')} ${ui.code(opis(pct))}`, e('dolar')), ui.row('Staff', `<@${i.user.id}>`, e('shield'))], { user: member.user });
      return stary && `**Individual fee** of <@${userId}>: ${ui.code(opis(pct))}`;
    },
    nick: async () => {
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId, active: true }, { baseNick: nick }, { new: true, runValidators: true }).lean();
      if (!s) return null;
      const ok = await uslugi.wymus(member, s);
      return `<@${userId}> is now ${ui.code(uslugi.nickDla(s))}.${sprzedawcy.uwagaNick(member, ok)}`;
    },
    remove: async () => {
      const r = await team.wyrzuc(i.guild, userId, { byId: i.user.id, powod: ui.clean(wpis) });
      return r && `<@${userId}> is **no longer** a __verified seller__.${r.doZaplatyGr ? ` Outstanding balance: ${ui.code(ui.zl(r.doZaplatyGr))}` : ''}`;
    },
  };
  const wynik = await RUCHY[akcja]();
  await i.editReply(ui.forEdit(akcja === 'remove' ? await widokSprzedawcow(i.guild) : await karta(i.guild, userId)));
  return i.followUp(wynik ? ODP(wynik) : ODP(`<@${userId}> **is not** a verified seller.`, 'err'));
}

// ───────────── STATYSTYKI ─────────────
async function widokStatystyk(guild) {
  const guildId = guild.id;
  const od = (dni) => new Date(Date.now() - dni * DZIEN);
  const werdykty = new Map((await SellerCheck.aggregate([{ $match: { guildId, verdict: { $ne: null } } }, { $group: { _id: '$verdict', n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
  const [oceny] = await Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, a: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } }, n: { $sum: 1 } } }]);
  const top = await Sale.aggregate([{ $match: { guildId } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { gr: -1 } }, { $limit: 3 }]);
  const lc = await LegitCheck.countDocuments({ guildId });
  const checki = Object.entries(config.checks.verdicts).filter(([k]) => werdykty.get(k)).map(([k, w]) => ui.row(w.label, ui.code(ui.odm(werdykty.get(k), 'seller check')), e(w.emoji)));
  return ui.panel({
    title: 'Statistics',
    blocks: [
      [
        ui.row('Last 7 Days', zakupyTxt(await obrot(guildId, od(7))), e('calendar')),
        ui.row('Last 30 Days', zakupyTxt(await obrot(guildId, od(30))), e('calendar')),
        ui.row('Total', zakupyTxt(await obrot(guildId)), e('chart')),
        lc ? ui.row('Legit Checks', ui.code(lc), e('legit')) : null,
        oceny ? ui.row('Reviews', `${ui.code(oceny.n)} ${ui.code(`${oceny.a.toFixed(1)}/5`)}`, e('star')) : null,
      ].filter(Boolean).join('\n'),
      ...(checki.length ? ['sep', [ui.sekcja(e('search'), 'Seller Checks:'), ...checki].join('\n')] : []),
      ...(top.length ? ['sep', [ui.sekcja(e('crown'), 'Top Sellers:'), ...top.map((t, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${t._id}> ${ui.code(ui.zl(t.gr))}`))].join('\n')] : []),
    ],
    ephemeral: true,
    footer: 'Admin Panel',
  });
}

// ───────────── WSTRZYMAJ / WZNÓW ZAKUPY ─────────────
async function przelaczZakupy(i) {
  const g = await Guild.findOne({ guildId: i.guildId }, { ordersClosed: 1 }).lean();
  const stop = !g?.ordersClosed;
  await Guild.updateOne({ guildId: i.guildId }, { ordersClosed: stop }, { upsert: true });
  await log(i.guild, 'team', stop ? 'Purchases Paused' : 'Purchases Resumed', [ui.row('Staff', `<@${i.user.id}>`)], { user: i.user });
  return ODP(stop ? '**New purchases** have been __paused__. Seller checks remain **available**.' : '**New purchases** have been __resumed__.', 'ok', 'Purchases');
}

// ───────────── OGŁOSZENIE ─────────────
const okienkoOgloszenia = () =>
  ui.modal('ad:newsM', 'Announcement', [
    { id: 'where', label: 'Channel', type: 'select', options: [{ label: 'Announcements', value: 'news', emoji: e('megaphone'), default: true }, { label: 'Team News', value: 'teamNews', emoji: e('users') }] },
    { id: 'title', label: 'Title', placeholder: 'e.g. New Payment Method', max: 60 },
    { id: 'text', label: 'Content', style: 'paragraph', placeholder: 'e.g. PayPal is now available for all purchases.', max: 2000 },
    { id: 'ping', label: 'Mention', type: 'select', options: [{ label: 'No Mention', value: 'none', emoji: e('no'), default: true }, ...config.pings.map((p) => ({ label: p.label, value: p.role, emoji: e(p.emoji) })), { label: 'Entire Team', value: 'team', emoji: e('crown') }, { label: 'Everyone', value: 'everyone', emoji: e('users') }] },
    { id: 'images', label: 'Images (Optional)', type: 'file', required: false, maxValues: 4 },
  ]);
// akapity zostają akapitami, a ikonka jest tylko przy pierwszej linii (dalej strzałki)
const akapity = (txt) => txt.split(/\n\s*\n/).filter((p) => p.trim()).map((p, a) => p.split('\n').filter((l) => l.trim()).map((l, n) => ui.quote(l, e(a || n ? 'arrow' : 'megaphone'))).join('\n')).join('\n\n');
async function ogloszenie(i) {
  const gdzie = ui.wartosc(i, 'where') === 'teamNews' ? 'teamNews' : 'news';
  const ping = ui.wartosc(i, 'ping') || 'none';
  const tytul = ui.clean(ui.wartosc(i, 'title'));
  const id = ids.channelId(i.guildId, gdzie);
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const zdjecia = ui.pliki(i, 'images').filter((f) => /^image\//.test(f.contentType || '') || /\.(png|jpe?g|gif|webp)$/i.test(f.name || '')).map((f, n) => ({ attachment: f.url, name: `announcement-${n + 1}.${(/\.(\w+)$/.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
  const role = (ping === 'team' ? config.team.ladders.flat() : [ping]).map((k) => (['none', 'everyone'].includes(k) ? '' : ids.roleId(i.guildId, k))).filter(Boolean);
  const p = ui.panel({
    title: tytul,
    blocks: [akapity(ui.wartosc(i, 'text')), zdjecia.length ? { gallery: zdjecia.map((f) => `attachment://${f.name}`) } : null],
    banner: zdjecia.length ? null : 'announcement',
    footer: gdzie === 'news' ? 'Announcements' : 'Team News',
    top: ping === 'everyone' ? '@everyone' : role.map((r) => `<@&${r}>`).join(' ') || undefined,
    mentions: ping === 'everyone' ? { parse: ['everyone'] } : { roles: role },
  });
  const msg = await ch.send({ ...p, files: [...p.files, ...zdjecia] });
  await log(i.guild, 'ogolne', 'Announcement Published', [ui.row('Title', ui.code(tytul)), ui.row('Channel', `<#${ch.id}>`), ui.row('Published By', `<@${i.user.id}>`), ui.row('Message', msg.url)], { user: i.user });
  return i.editReply(ui.forEdit(ODP(`**Announcement published** on <#${ch.id}>.`, 'ok', 'Announcement')));
}

// ───────────── OBSŁUGA ─────────────
const widokList = () =>
  ui.panel({
    title: 'Blacklist And Scammers',
    blocks: [ui.zaczepka({ body: '**Who would you like** to __add__ or **remove**?', cta: '**Click** a button __**below**__ to **continue**.' }, 'ban')],
    rows: [ui.buttons(ui.button('ad:listAdd', 'Add To A List', e('plus')), ui.button('ad:listDel', 'Remove From A List', e('no')))],
    ephemeral: true,
    footer: 'Admin Panel',
  });
const WIDOKI = {
  sellers: (i) => widokSprzedawcow(i.guild),
  team: () => team.widok(),
  warns: () => require('./warns.js').menu(),
  lists: () => widokList(),
  pause: (i) => przelaczZakupy(i),
  stats: (i) => widokStatystyk(i.guild),
};

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'news') await i.showModal(okienkoOgloszenia());
    else if (v === 'giveaway') await i.showModal(require('./giveaways.js').okno());
    else if (WIDOKI[v]) {
      await i.deferReply({ flags: ui.EPH });
      await i.editReply(ui.forEdit(await WIDOKI[v](i)));
    }
    return registry.reset(i, 'admin');
  }
  if (akcja === 'newsM') return ogloszenie(i);
  if (akcja === 'listAdd') return i.showModal(require('./lists.js').oknoDodaj());
  if (akcja === 'listDel') return i.showModal(require('./lists.js').oknoUsun());

  // sprzedawcy
  if (akcja === 'page' || akcja === 'sel') {
    await i.deferUpdate();
    return i.editReply(ui.forEdit(akcja === 'sel' ? await karta(i.guild, i.values[0]) : await widokSprzedawcow(i.guild, Number(a1) || 0)));
  }
  if (akcja === 'add')
    return i.showModal(
      ui.modal('ad:addM', 'Add Seller', [
        { id: 'user', label: 'Member', type: 'user', maxValues: 1 },
        { id: 'limit', label: `Limit (${config.currency})`, placeholder: 'e.g. 20', value: config.team.defaultLimit, max: 10 },
        { id: 'offer', label: 'Offer (Public, Optional)', placeholder: 'e.g. Discord Nitro, game keys', required: false, max: 100 },
      ]),
    );
  if (akcja === 'addM') {
    const limitGr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!(limitGr >= 100)) return i.reply(ODP('Please enter the **limit** as a number, e.g. __20__.', 'err'));
    const uid = ui.osoby(i, 'user')[0];
    const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
    const zakaz = await sprzedawcy.nieWolno(i.guild, member);
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    await i.deferUpdate();
    const wynik = await sprzedawcy.dodaj(i.guild, member, { limitGr, offer: ui.wartosc(i, 'offer'), byId: i.user.id });
    await i.editReply(ui.forEdit(await widokSprzedawcow(i.guild)));
    return i.followUp(ODP(wynik));
  }
  if (akcja === 's' && a1 === 'settle') {
    await i.deferUpdate();
    const st = await uslugi.rozlicz(i.guild, a2, { byId: i.user.id, method: 'Manual' });
    await i.editReply(ui.forEdit(await karta(i.guild, a2)));
    return i.followUp(st ? ODP(`**Balance settled:** <@${a2}> ${ui.code(ui.zl(st.shopGr))}`) : ODP('This person has **no** outstanding __balance__.', 'info'));
  }
  if (akcja === 's') return okienko(i, a1, a2);
  if (akcja === 'sM') return zmianaSprzedawcy(i, a1, a2);
  return null;
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'admin');
}

module.exports = { name: 'panel administracji', prefix: 'ad', handle, tick };
