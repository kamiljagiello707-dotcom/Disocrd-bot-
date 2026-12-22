// 💙 kxnto™︲PANEL ADMINA: żywe liczby (dzisiaj, tickety, rozliczenia, co czeka na decyzję) + jedno menu:
// Sprzedawcy (limit w nicku „nick [Limit 40PLN]”, własny procent), Zespół, Rozliczenia, Wypłaty Realizatorów, Portfolio, Konkurs,
// Ogłoszenie, Ostrzeżenia, Black Lista / Oszuści, Otwórz / Zamknij Zlecenia, Statystyki.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const team = require('./team.js');
const pings = require('./pings.js');
const { Seller, Sale, Ticket, LegitCheck, Guild, Blacklist, Warn, Wplata, Payout, Partnership, Urlop, Project, Review } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const S = config.sellers;
const DZIEN = 24 * 60 * 60 * 1000;
const ZLECENIA = config.tickets.types.filter((t) => t.order).map((t) => t.id);
const zl_ = (n) => ui.odm(n, 'zlecenie', 'zlecenia', 'zleceń');
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Panel Admina');

// ───────────── PANEL ─────────────
async function liczby(guildId) {
  const [obrot] = await Ticket.aggregate([{ $match: { guildId, type: { $in: ZLECENIA }, realizedAt: { $gte: ui.poczatekDnia() } } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const [saldo] = await Sale.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: '$sellerId', gr: { $sum: '$shopGr' } } }, { $group: { _id: null, shop: { $sum: '$gr' }, n: { $sum: 1 } } }]);
  return {
    lc: await LegitCheck.countDocuments({ guildId, day: ui.dzien() }),
    obrot: obrot?.gr || 0,
    zlecen: obrot?.n || 0,
    tickety: await Ticket.countDocuments({ guildId, status: 'open' }),
    wolne: await Ticket.countDocuments({ guildId, status: 'open', claimedBy: null }),
    dluznicy: saldo?.n || 0,
    doOddania: saldo?.shop || 0,
    wplaty: await Wplata.countDocuments({ guildId, status: 'pending' }),
    wyplaty: await Payout.countDocuments({ guildId, status: 'pending' }),
    urlopy: await Urlop.countDocuments({ guildId, status: 'pending' }),
    zamkniete: Boolean((await Guild.findOne({ guildId }, { ordersClosed: 1 }).lean())?.ordersClosed),
  };
}

const OPCJE = [
  { label: 'Sprzedawcy', value: 'sprz', emoji: 'users' },
  { label: 'Zespół', value: 'team', emoji: 'crown' },
  { label: 'Rozliczenia', value: 'rozl', emoji: 'ltc' },
  { label: 'Wypłaty Realizatorów', value: 'wypl', emoji: 'handshake' },
  { label: 'Portfolio', value: 'port', emoji: 'folder' },
  { label: 'Konkurs', value: 'konk', emoji: 'party' },
  { label: 'Ogłoszenie', value: 'ogl', emoji: 'megaphone' },
  { label: 'Ostrzeżenia Klientów', value: 'warn', emoji: 'warn' },
  { label: 'Black Lista / Oszuści', value: 'bl', emoji: 'ban' },
  { label: 'Otwórz / Zamknij Zlecenia', value: 'zlec', emoji: 'lock' },
  { label: 'Statystyki', value: 'staty', emoji: 'chart' },
];

async function panelAdmina(guild) {
  const l = await liczby(guild.id);
  const czeka = [
    l.wplaty ? `${ui.code(ui.odm(l.wplaty, 'wpłata', 'wpłaty', 'wpłat'))} ${ids.channelMention(guild.id, 'settleAcc', '#rozliczenia-acc')}` : null,
    l.wyplaty ? `${ui.code(ui.odm(l.wyplaty, 'wypłata', 'wypłaty', 'wypłat'))} ${ids.channelMention(guild.id, 'payouts', '#wypłaty')}` : null,
    l.urlopy ? `${ui.code(ui.odm(l.urlopy, 'urlop', 'urlopy', 'urlopów'))} ${ids.channelMention(guild.id, 'vacations', '#urlopy')}` : null,
  ].filter(Boolean);
  return ui.panel({
    title: 'Panel Admina',
    blocks: [
      [
        ui.quote(`**Całe studio** w __jednym miejscu__! Sprawdź, co się dzieje w ${ui.marka()} i **ogarnij** to __kilkoma kliknięciami__!`, e('settings')),
        '',
        ui.row('Dzisiaj', `${ui.code(zl_(l.zlecen))} ${ui.code(ui.zl(l.obrot))} ${ui.code(`${l.lc} LC`)}`),
        ui.row('Otwarte Tickety', `${ui.code(l.tickety)}${l.wolne ? ` ${ui.code(`${l.wolne} nieprzejęte`)}` : ''}`),
        ui.row('Do Rozliczenia', `${ui.code(ui.zl(l.doOddania))}${l.dluznicy ? ` ${ui.code(ui.odm(l.dluznicy, 'sprzedawca', 'sprzedawców', 'sprzedawców'))}` : ''}`),
        ui.row('Czeka Na Decyzję', czeka.length ? czeka.join(' . ') : ui.code('Nic')),
        ui.row('Zlecenia', ui.code(l.zamkniete ? 'Zamknięte' : 'Otwarte')),
        '',
        ui.cta('**Wybierz** opcję z menu __**poniżej**__ i **zajmiemy się tym**!'),
      ].join('\n'),
    ],
    rows: [ui.select('ad:opt', 'Wybierz opcję, a zajmiemy się tym...', OPCJE.map((o) => ({ ...o, emoji: e(o.emoji) })))],
    banner: 'admin',
    footer: 'Panel Admina',
  });
}
registry.register('admin', panelAdmina);

// ───────────── SPRZEDAWCY ─────────────
// (używa tego też komenda /sprzedawca) → tekst odpowiedzi
async function dodajSprzedawce(guild, member, gr, byId) {
  const { seller, nowy } = await sellers.dodaj(guild, member, gr, byId);
  await team.zmiana(guild, {
    tytul: nowy ? 'Nowy Sprzedawca' : 'Zmiana Limitu', staffId: byId, osoba: member,
    wiersze: [['Limit', ui.code(ui.zl(gr)), 'money']],
    pv: nowy ? `**Witaj w zespole** ${ui.marka()}! Nick z limitem ustawia __bot__ - zajrzyj na ${ids.channelMention(guild.id, 'sellerPanel', '#panel-sprzedawcy')} i **uzupełnij dane płatności**.` : `**Zmienił się** Twój limit w ${ui.marka()}.`,
  });
  registry.refreshSoon(guild, 'admin');
  return `**${nowy ? 'Dodano' : 'Zaktualizowano'}** <@${member.id}> z limitem ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(seller))}.${member.manageable ? '' : ' **Uwaga:** przesuń rolę bota __wyżej__, żeby mógł zmieniać nicki!'}`;
}
async function zmienLimit(guild, member, gr, byId) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId: member.id, active: true }, { limitGr: gr }).lean();
  if (!stary) return null;
  const s = { ...stary, limitGr: gr };
  await sellers.wymus(member, s);
  await team.zmiana(guild, { tytul: 'Zmiana Limitu', staffId: byId, osoba: member, wiersze: [['Limit', `${ui.code(ui.zl(stary.limitGr))} ${e('next')} ${ui.code(ui.zl(gr))}`, 'money']], pv: `**Zmienił się** Twój limit w ${ui.marka()}.` });
  registry.refreshSoon(guild, 'settlements');
  return `**Limit** <@${member.id}>: ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(s))}.`;
}

async function widokSprzedawcow(guild) {
  const lista = await Seller.find({ guildId: guild.id, active: true }).sort({ createdAt: 1 }).lean();
  const linie = [];
  for (const s of lista.slice(0, 20)) {
    const { shopGr } = await sellers.saldo(guild.id, s.userId);
    linie.push(ui.li(`<@${s.userId}> ${ui.code(`${ui.zl(shopGr)} / ${ui.zl(s.limitGr)}`)}${s.commission !== null && s.commission !== undefined ? ` ${ui.code(`${s.commission}%`)}` : ''}`));
  }
  return ui.panel({
    title: 'Sprzedawcy',
    blocks: [[ui.quote(`**Dodaj** sprzedawcę i wpisz __limit__ - bot **sam** ustawi nick ${ui.code(ui.fill(S.nickFormat, { nick: 'nick', limit: config.team.defaultLimit, zostalo: config.team.defaultLimit }))} i go **przypilnuje**!`, e('users')), '', ...(linie.length ? linie : [ui.row('Sprzedawcy', ui.code('Brak'))])].join('\n')],
    rows: [
      ui.buttons(ui.button('ad:sAdd', 'Dodaj', e('plus')), ui.button('ad:sLim', 'Limit', e('money')), ui.button('ad:sNick', 'Nick', e('pencil')), ui.button('ad:sPct', 'Procent', e('chart'))),
      ui.buttons(ui.button('ad:sDel', 'Wyrzuć Sprzedawcę', e('no'))),
      lista.length ? ui.select('ad:sStat', 'Wybierz sprzedawcę, żeby zobaczyć statystyki...', lista.slice(0, 25).map((s) => ({ label: s.baseNick, value: s.userId }))) : null,
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── ROZLICZENIA, WYPŁATY, STATYSTYKI ─────────────
async function widokRozliczen(guild) {
  const { minGr } = await sellers.oplaty(guild.id);
  const lista = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: '$sellerId', shop: { $sum: '$shopGr' }, n: { $sum: 1 } } }, { $sort: { shop: -1 } }]);
  const nazwa = async (id) => (await guild.client.users.fetch(id).catch(() => null))?.username || id;
  const opcje = [];
  for (const r of lista.slice(0, 25)) opcje.push({ label: `${await nazwa(r._id)} - ${ui.zl(sellers.zMinimum(r.shop, minGr))}`, value: r._id });
  return ui.panel({
    title: 'Rozliczenia',
    blocks: [
      [
        ui.quote(`**Sprzedawcy** płacą __sami__ na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')}. Ktoś zapłacił **do ręki**? Rozlicz go __ręcznie__!`, e('ltc')),
        '',
        ...(lista.length ? lista.map((r) => ui.li(`<@${r._id}> ${ui.code(ui.zl(sellers.zMinimum(r.shop, minGr)))} ${ui.code(zl_(r.n))}`)) : [ui.quote('**Czysto!** Nikt nic __nie wisi__.', e('ok'))]),
      ].join('\n'),
    ],
    rows: lista.length ? [ui.select('ad:rozliczSel', 'Wybierz sprzedawcę, którego chcesz rozliczyć...', opcje)] : [],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function widokWyplat(guild) {
  const czekaja = await Payout.find({ guildId: guild.id, status: 'pending' }).sort({ createdAt: 1 }).limit(15).lean();
  const salda = await Partnership.aggregate([{ $match: { guildId: guild.id, paid: false } }, { $group: { _id: '$realizatorId', gr: { $sum: '$rateGr' }, n: { $sum: 1 } } }, { $sort: { gr: -1 } }, { $limit: 10 }]);
  const kanal = ids.channelId(guild.id, 'payouts');
  return ui.panel({
    title: 'Wypłaty Realizatorów',
    blocks: [
      [
        ui.quote(`**Prośby** o wypłatę klikasz na ${ids.channelMention(guild.id, 'payouts', '#wypłaty')} - realizator dostanie info __od razu__!`, e('dolar')),
        '',
        ...(czekaja.length ? czekaja.map((p) => ui.li(`<@${p.userId}> ${ui.code(ui.zl(p.amountGr))} ${ui.code(p.method)}${kanal && p.messageId ? ` https://discord.com/channels/${guild.id}/${kanal}/${p.messageId}` : ''}`)) : [ui.quote('**Nic nie czeka** na __przelew__.', e('ok'))]),
      ].join('\n'),
      'sep',
      [ui.sekcja(e('handshake'), 'Niewypłacone:'), ...(salda.length ? salda.map((r) => ui.li(`<@${r._id}> ${ui.code(ui.zl(r.gr))} ${ui.code(ui.odm(r.n, 'partnerstwo', 'partnerstwa', 'partnerstw'))}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function widokStatystyk(guild) {
  const guildId = guild.id;
  const wZakresie = async (od) => (await Ticket.aggregate([{ $match: { guildId, type: { $in: ZLECENIA }, realizedAt: od ? { $gte: od } : { $ne: null } } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]))[0] || { gr: 0, n: 0 };
  const okres = (x) => `${ui.code(zl_(x.n))} ${ui.code(ui.zl(x.gr))}`;
  const top = await Sale.aggregate([{ $match: { guildId } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { gr: -1 } }, { $limit: 3 }]);
  const uslugi = await Ticket.aggregate([{ $match: { guildId, type: { $in: ZLECENIA }, realizedAt: { $ne: null } } }, { $group: { _id: '$type', n: { $sum: 1 }, gr: { $sum: '$priceGr' } } }, { $sort: { n: -1 } }]);
  const oceny = (await Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, a: { $avg: { $avg: ['$ratings.czas', '$ratings.przebieg', '$ratings.jakosc'] } }, n: { $sum: 1 } } }]))[0];
  return ui.panel({
    title: 'Statystyki',
    blocks: [
      [
        ui.row('Ostatnie 7 Dni', okres(await wZakresie(new Date(Date.now() - 7 * DZIEN)))),
        ui.row('Ostatnie 30 Dni', okres(await wZakresie(new Date(Date.now() - 30 * DZIEN)))),
        ui.row('Łącznie', okres(await wZakresie())),
        '',
        ui.row('Legit Checki', ui.code(await LegitCheck.countDocuments({ guildId }))),
        ui.row('Opinie', oceny ? `${ui.code(oceny.n)} ${ui.code(`średnia ${oceny.a.toFixed(1)}/5`)}` : ui.code(0)),
        ui.row('Portfolio / Partnerstwa', `${ui.code(await Project.countDocuments({ guildId }))} / ${ui.code(await Partnership.countDocuments({ guildId }))}`),
        ui.row('Black Lista / Oszuści', `${ui.code(await Blacklist.countDocuments({ guildId, kind: 'blacklist' }))} / ${ui.code(await Blacklist.countDocuments({ guildId, kind: 'oszust' }))}`),
        ui.row('Aktywne Ostrzeżenia', ui.code(await Warn.countDocuments({ guildId, kind: 'serwer', active: true }))),
      ].join('\n'),
      'sep',
      [ui.sekcja(e('puzzle'), 'Co Zamawiają:'), ...(uslugi.length ? uslugi.map((u) => ui.li(`**${config.tickets.types.find((t) => t.id === u._id)?.label || u._id}** ${okres(u)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
      [ui.sekcja(e('crown'), 'Najlepsi Sprzedawcy:'), ...(top.length ? top.map((t, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${t._id}> ${okres(t)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── OTWÓRZ / ZAMKNIJ ZLECENIA ─────────────
async function przelaczZlecenia(guild, byId) {
  const g = await Guild.findOne({ guildId: guild.id }, { ordersClosed: 1 }).lean();
  const zamknij = !g?.ordersClosed;
  await Guild.updateOne({ guildId: guild.id }, { ordersClosed: zamknij }, { upsert: true });
  registry.refreshSoon(guild, 'admin', 500);
  await log(guild, 'team', zamknij ? 'Zlecenia Zamknięte' : 'Zlecenia Otwarte', [ui.row('Kto', `<@${byId}>`)]);
  // znowu bierzemy zlecenia → ogłoszenie + ping „Wolne Terminy”
  const id = !zamknij && ids.channelId(guild.id, 'news');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    await ch.send(
      ui.panel({
        title: 'Wolne Terminy',
        blocks: [[ui.quote('**Mamy wolne terminy!** Twój __bot__, **strona** albo __grafika__ może ruszyć **już dziś**!', e('rocket')), '', ui.cta(`**Opisz** swój pomysł na ${ids.channelMention(guild.id, 'tickets', '#tickety')} - kto pierwszy, ten __lepszy__!`)].join('\n')],
        banner: 'ogloszenia',
        footer: 'Wolne Terminy',
      }),
    );
    await pings.ping(ch, 'pingTerminy');
  }
  return zamknij ? '**Zlecenia zamknięte!** Nowych ticketów ze zleceniem __nie da się__ otworzyć, pomoc działa dalej.' : `**Zlecenia otwarte!**${ch ? ` Info o wolnych terminach wleciało na <#${ch.id}>.` : ''}`;
}

// ───────────── OKIENKA ─────────────
const OSOBA = { id: 'osoba', label: 'Osoba', type: 'user', maxValues: 1 };
const PINGI_OGL = [
  { label: 'Bez Pinga', value: 'nie', emoji: 'no', default: true },
  { label: 'Ogłoszenia', value: 'pingNews', emoji: 'megaphone' },
  { label: 'Promocje', value: 'pingPromo', emoji: 'dolar' },
  { label: 'Wolne Terminy', value: 'pingTerminy', emoji: 'calendar' },
  { label: 'Cały Zespół (Info Zespołu)', value: 'zespol', emoji: 'users' },
];

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'konk')
      await i.showModal(
        ui.modal('ad:konkM', 'Nowy Konkurs', [
          { id: 'nagroda', label: 'Co Jest Do Wygrania?', placeholder: 'np. Bot Discord Za Darmo', max: 120 },
          { id: 'czas', label: 'Ile Ma Trwać?', placeholder: 'np. 30m, 12h, 2d', max: 20 },
          { id: 'zwyciezcy', label: 'Ilu Zwycięzców?', value: '1', max: 2 },
        ]),
      );
    else if (v === 'ogl')
      await i.showModal(
        ui.modal('ad:oglM', 'Nowe Ogłoszenie', [
          { id: 'gdzie', label: 'Gdzie Wysłać?', type: 'select', options: [{ label: 'Ogłoszenia (Dla Wszystkich)', value: 'news', emoji: e('megaphone'), default: true }, { label: 'Info Zespołu', value: 'teamNews', emoji: e('users') }] },
          { id: 'tytul', label: 'Tytuł', placeholder: 'np. Nowa Oferta', max: 60 },
          { id: 'tresc', label: 'Treść', style: 'paragraph', max: 1500 },
          { id: 'ping', label: 'Kogo Oznaczyć?', type: 'select', options: PINGI_OGL.map((o) => ({ ...o, emoji: e(o.emoji) })) },
          { id: 'zdjecie', label: 'Zdjęcie (Opcjonalnie)', type: 'file', required: false, maxValues: 4 },
        ]),
      );
    else {
      await i.deferReply({ flags: ui.EPH });
      const widoki = {
        sprz: () => widokSprzedawcow(i.guild),
        team: () => team.widok(i.guild),
        rozl: () => widokRozliczen(i.guild),
        wypl: () => widokWyplat(i.guild),
        port: () => require('./portfolio.js').widokAdmina(i.guild),
        warn: () => {
          const progi = config.warns.punish.map((p) => ui.row(ui.odm(p.at, 'Ostrzeżenie', 'Ostrzeżenia', 'Ostrzeżeń'), ui.code(p.action === 'timeout' ? `Przerwa ${p.minutes >= 60 ? `${p.minutes / 60} h` : `${p.minutes} min`}` : { kick: 'Wyrzucenie', ban: 'Ban' }[p.action])));
          return ui.panel({ title: 'Ostrzeżenia', blocks: [[ui.quote('**Ktoś psuje** klimat na serwerze? Daj mu __ostrzeżenie__ - kary bot nadaje **sam**!', e('warn')), '', ...progi].join('\n')], rows: [ui.buttons(ui.button('ow:dodaj', 'Daj Ostrzeżenie', e('warn')), ui.button('ow:lista', 'Sprawdź Osobę', e('search')))], ephemeral: true, footer: 'Panel Admina' });
        },
        bl: () =>
          ui.panel({
            title: 'Black Lista / Oszuści',
            blocks: [[ui.quote(`**Dodaj** osobę na ${ids.channelMention(i.guildId, 'blacklist', '#blacklista')} albo ${ids.channelMention(i.guildId, 'scam', '#oszusci')} - najlepiej od razu ze __screenami__!`, e('ban')), '', ui.cta('**Kliknij** przycisk __**poniżej**__!')].join('\n')],
            rows: [ui.buttons(ui.button('ad:blAdd:blacklist', 'Dodaj Na Blacklistę', e('ban')), ui.button('ad:blAdd:oszust', 'Dodaj Oszusta', e('warn')), ui.button('ad:blDel', 'Zdejmij Z Listy', e('ok')))],
            ephemeral: true,
            footer: 'Panel Admina',
          }),
        zlec: async () => ODP(await przelaczZlecenia(i.guild, i.user.id)),
        staty: () => widokStatystyk(i.guild),
      };
      await i.editReply(ui.forEdit(await widoki[v]()));
    }
    return registry.reset(i, 'admin');
  }

  // ── sprzedawcy
  if (akcja === 'sAdd') return i.showModal(ui.modal('ad:sAddM', 'Dodaj Sprzedawcę', [OSOBA, { id: 'limit', label: 'Limit (Zł)', value: String(config.team.defaultLimit), max: 10 }]));
  if (akcja === 'sLim') return i.showModal(ui.modal('ad:sLimM', 'Zmień Limit', [OSOBA, { id: 'limit', label: 'Nowy Limit (Zł)', placeholder: 'np. 50', max: 10 }]));
  if (akcja === 'sNick') return i.showModal(ui.modal('ad:sNickM', 'Zmień Nick Sprzedawcy', [OSOBA, { id: 'nick', label: 'Nowy Nick (Bez Limitu)', placeholder: 'np. kuba.dev', max: 24 }]));
  if (akcja === 'sPct') return i.showModal(ui.modal('ad:sPctM', 'Własny Procent', [OSOBA, { id: 'pct', label: '% Dla Studia (Puste = Ogólny)', placeholder: 'np. 10', required: false, max: 5 }]));
  if (akcja === 'sDel') return i.showModal(ui.modal('ad:sDelM', 'Wyrzuć Sprzedawcę', [OSOBA, { id: 'powod', label: 'Powód', placeholder: 'np. Nieaktywność', max: 200 }]));
  if (akcja === 'sStat') return i.reply(await require('./seller.js').staty(i.guild, i.values[0]));
  if (['sAddM', 'sLimM', 'sNickM', 'sPctM', 'sDelM'].includes(akcja)) {
    const uid = ui.osoby(i, 'osoba')[0];
    const member = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (akcja === 'sDelM') {
      const blad = member ? team.mozna(i.member, member) : null;
      if (blad) return i.reply(ODP(blad, 'err'));
      await i.deferReply({ flags: ui.EPH });
      const r = await team.wyrzuc(i.guild, uid, { byId: i.user.id, powod: ui.wartosc(i, 'powod') });
      return i.editReply(ui.forEdit(r ? ODP(`**Wyrzucono** <@${uid}> - rangi zabrane, nick __przywrócony__.${r.doZaplatyGr ? ` Do rozliczenia zostało ${ui.code(ui.zl(r.doZaplatyGr))}.` : ''}`) : ODP(`<@${uid}> **nie jest** sprzedawcą.`, 'err')));
    }
    if (!member || member.user.bot) return i.reply(ODP('Wybierz **osobę z serwera** (nie bota)!', 'err'));
    if (akcja === 'sNickM') {
      const nick = ui.wartosc(i, 'nick').replace(/[[\]]/g, '').trim().slice(0, 24);
      if (!nick) return i.reply(ODP('Wpisz **nowy nick**!', 'err'));
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: uid, active: true }, { baseNick: nick }, { new: true }).lean();
      if (!s) return i.reply(ODP(`<@${uid}> **nie jest** sprzedawcą.`, 'err'));
      await sellers.wymus(member, s);
      return i.reply(ODP(`**Nowy nick** <@${uid}>: ${ui.code(sellers.nickDla(s))}`));
    }
    if (akcja === 'sPctM') {
      const txt = ui.wartosc(i, 'pct').replace(',', '.').replace('%', '').trim();
      const pct = txt === '' ? null : Math.round(Number(txt) * 10) / 10;
      if (pct !== null && !(pct >= 0 && pct <= 100)) return i.reply(ODP('Ups - procent wpisz __od 0 do 100__ (puste = ogólny).', 'err'));
      const stary = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: uid, active: true }, { commission: pct }).lean();
      if (!stary) return i.reply(ODP(`<@${uid}> **nie jest** sprzedawcą.`, 'err'));
      const ogolny = (await sellers.oplaty(i.guildId)).pct;
      const opis = (x) => (x === null || x === undefined ? `${ogolny}% (ogólny)` : `${x}%`);
      await i.deferReply({ flags: ui.EPH });
      await team.zmiana(i.guild, { tytul: 'Zmiana Procentu', staffId: i.user.id, osoba: member, wiersze: [['Opłata Studia', `${ui.code(opis(stary.commission))} ${e('next')} ${ui.code(opis(pct))}`, 'chart']], pv: `**Zmieniła się** Twoja opłata w ${ui.marka()} - liczy się od __następnego__ zlecenia.` });
      return i.editReply(ui.forEdit(ODP(`<@${uid}> oddaje teraz ${ui.code(opis(pct))} zarobku - od __następnego__ zlecenia.`)));
    }
    const gr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!gr || gr < 100) return i.reply(ODP('Ups, coś tu nie gra - limit wpisz jak __40__ (min. 1 zł).', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const odp = akcja === 'sLimM' ? await zmienLimit(i.guild, member, gr, i.user.id) : await dodajSprzedawce(i.guild, member, gr, i.user.id);
    return i.editReply(ui.forEdit(odp ? ODP(odp) : ODP(`<@${uid}> **nie jest** sprzedawcą - kliknij __Dodaj__.`, 'err')));
  }

  // ── ręczne rozliczenie
  if (akcja === 'rozliczSel') {
    await i.deferUpdate();
    const st = await sellers.rozlicz(i.guild, i.values[0], { byId: i.user.id, method: 'Ręcznie' });
    await i.editReply(ui.forEdit(await widokRozliczen(i.guild)));
    return i.followUp(st ? ODP(`**Rozliczono** <@${i.values[0]}>: ${ui.code(ui.zl(st.shopGr))} za ${ui.code(zl_(st.count))}.`) : ODP('Ta osoba **nie ma** nic do rozliczenia.', 'info'));
  }

  // ── konkurs
  if (akcja === 'konkM') {
    const ms = ui.czas(ui.wartosc(i, 'czas'));
    if (!ms) return i.reply(ODP('Zły czas - wpisz np. __30m__, __12h__ albo __2d__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    try {
      const k = await require('./konkursy.js').start(i.guild, { prize: ui.wartosc(i, 'nagroda'), ms, winners: parseInt(ui.wartosc(i, 'zwyciezcy'), 10) || 1, by: i.user.id });
      return i.editReply(ui.forEdit(ODP(`**Konkurs odpalony** na <#${k.channelId}>! Koniec ${ui.ts(k.endAt)}, kod ${ui.code(k.code)}.`)));
    } catch (err) {
      if (err.msg) return i.editReply(ui.forEdit(ODP(err.msg, 'err')));
      throw err;
    }
  }

  // ── ogłoszenie
  if (akcja === 'oglM') {
    const gdzie = ui.wartosc(i, 'gdzie') === 'teamNews' ? 'teamNews' : 'news';
    const id = ids.channelId(i.guildId, gdzie);
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const ping = ui.wartosc(i, 'ping') || 'nie';
    const zdjecia = ui.pliki(i, 'zdjecie').filter((f) => /^image\//.test(f.contentType || '') || /\.(png|jpe?g|gif|webp)$/i.test(f.name || '')).map((f, n) => ({ attachment: f.url, name: `ogloszenie-${n + 1}.${(/\.(\w+)$/.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
    const karta = ui.panel({
      title: ui.wartosc(i, 'tytul'),
      blocks: [ui.quote(ui.wartosc(i, 'tresc'), e('megaphone')), zdjecia.length ? 'sep' : null, zdjecia.length ? { gallery: zdjecia.map((f) => `attachment://${f.name}`) } : null, 'sep', ui.cta(`**Ogłosił** <@${i.user.id}> ${ui.ts(ui.now())}`)].filter(Boolean),
      banner: zdjecia.length ? null : 'ogloszenia',
      footer: gdzie === 'news' ? 'Ogłoszenia' : 'Info Zespołu',
    });
    await ch.send({ ...karta, files: [...(karta.files || []), ...zdjecia] });
    if (ping === 'zespol') for (const k of ['seller', 'seniorSeller', 'developer', 'grafik', 'support', 'mod', 'realizator']) await (gdzie === 'teamNews' ? pings.ping(ch, k) : null);
    else if (ping !== 'nie') await pings.ping(ch, ping);
    await log(i.guild, 'ogolne', 'Nowe Ogłoszenie', [ui.row('Tytuł', ui.code(ui.wartosc(i, 'tytul'))), ui.row('Kanał', `<#${ch.id}>`), ui.row('Ogłosił', `<@${i.user.id}>`)], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`**Wysłane** na <#${ch.id}>!`)));
  }

  // ── black lista / oszuści (dowody = pliki w okienku)
  if (akcja === 'blAdd')
    return i.showModal(
      ui.modal(`ad:blAddM:${a1}`, a1 === 'oszust' ? 'Dodaj Oszusta' : 'Dodaj Na Blacklistę', [
        { id: 'id', label: 'ID Osoby', placeholder: '123456789012345678', min: 17, max: 20 },
        { id: 'powod', label: 'Powód', style: 'paragraph', max: 400 },
        { id: 'dowody', label: 'Dowody (Screeny, Opcjonalnie)', type: 'file', maxValues: 10, required: false },
      ]),
    );
  if (akcja === 'blDel')
    return i.showModal(
      ui.modal('ad:blDelM', 'Zdejmij Z Listy', [
        { id: 'id', label: 'ID Osoby', placeholder: '123456789012345678', min: 17, max: 20 },
        { id: 'lista', label: 'Z Której Listy?', type: 'select', options: [{ label: 'Black Lista', value: 'blacklist', emoji: e('ban'), default: true }, { label: 'Oszuści', value: 'oszust', emoji: e('warn') }] },
      ]),
    );
  if (akcja === 'blAddM' || akcja === 'blDelM') {
    const id = ui.wartosc(i, 'id').replace(/\D/g, '');
    if (!ids.SNOWFLAKE.test(id)) return i.reply(ODP('To **nie wygląda** na ID - skopiuj je przez __PPM → Kopiuj ID__.', 'err'));
    if (id === i.user.id) return i.reply(ODP('Nie dodasz **samego siebie**!', 'err'));
    const bl = require('./blacklist.js');
    await i.deferReply({ flags: ui.EPH });
    if (akcja === 'blDelM') {
      const b = await bl.usun(i.guild, id, i.user.id, ui.wartosc(i, 'lista') || 'blacklist');
      return i.editReply(ui.forEdit(b ? ODP(`**Zdjęto** <@${id}> z listy.`) : ODP('Tej osoby **nie ma** na tej liście.', 'err')));
    }
    const kind = a1 === 'oszust' ? 'oszust' : 'blacklist';
    const user = await i.client.users.fetch(id).catch(() => null);
    await bl.dodaj(i.guild, { kind, userId: id, tag: user?.username || '', reason: ui.wartosc(i, 'powod'), pliki: ui.pliki(i, 'dowody'), addedBy: i.user.id, addedByTag: i.user.username });
    return i.editReply(ui.forEdit(ODP(`**Dodano** <@${id}> - karta wisi na ${ids.channelMention(i.guildId, kind === 'oszust' ? 'scam' : 'blacklist')}.`)));
  }
  return null;
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'admin');
}

module.exports = { name: 'admin', prefix: 'ad', handle, tick, liczby, dodajSprzedawce, zmienLimit, przelaczZlecenia };
