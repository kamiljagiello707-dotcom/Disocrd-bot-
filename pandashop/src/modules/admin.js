// 🐼 PandaShop︲PANEL ADMINA: żywe liczby (LC, obrót, tickety, saldo sprzedawców, wpłaty do akceptacji) + menu „Co chcesz zrobić?”:
// Sprzedawcy (limit w nicku „Nick [30]”, własny procent), Zespół, Tryby / Cenniki, Kody Rabatowe, Rozliczenia, Nagrody, Konkurs,
// Ogłoszenie Dla Sprzedawców, Ostrzeżenia, Black Lista / Oszuści, Otwórz / Zamknij Sklep, Statystyki Sklepu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const kasa = require('../services/kasa.js');
const nagrody = require('../services/nagrody.js');
const { Seller, Sale, Ticket, LegitCheck, Guild, Blacklist, Warn, Wplata, Nagroda } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const S = config.sellers;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Panel Admina');

// ───────────── PANEL ─────────────
async function liczby(guildId) {
  const od = ui.poczatekDnia();
  const [obrot] = await Ticket.aggregate([{ $match: { guildId, type: 'zakup', realizedAt: { $gte: od } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const [saldo] = await Sale.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' } } }]);
  return {
    lc: await LegitCheck.countDocuments({ guildId, day: ui.dzien() }),
    obrot: obrot?.kasa || 0,
    zamowien: obrot?.n || 0,
    tickety: await Ticket.countDocuments({ guildId, status: 'open' }),
    sprzedawcy: await Seller.countDocuments({ guildId, active: true }),
    doOddania: saldo?.shop || 0,
    wplaty: await Wplata.countDocuments({ guildId, status: 'pending' }),
    sklep: (await Guild.findOne({ guildId }, { shopClosed: 1 }).lean())?.shopClosed ? 'Zamknięty' : 'Otwarty',
  };
}

const OPCJE = [
  { label: 'Sprzedawcy', value: 'sprz', emoji: 'users' },
  { label: 'Zespół', value: 'team', emoji: 'crown' },
  { label: 'Tryby / Cenniki', value: 'tryby', emoji: 'dolar' },
  { label: 'Kody Rabatowe', value: 'kody', emoji: 'percent' },
  { label: 'Rozliczenia', value: 'rozl', emoji: 'ltc' },
  { label: 'Nagrody', value: 'nagr', emoji: 'gift' },
  { label: 'Konkurs', value: 'konk', emoji: 'party' },
  { label: 'Ogłoszenie Dla Sprzedawców', value: 'oglS', emoji: 'megaphone' },
  { label: 'Ostrzeżenia', value: 'warn', emoji: 'warn' },
  { label: 'Black Lista / Oszuści', value: 'bl', emoji: 'ban' },
  { label: 'Otwórz / Zamknij Sklep', value: 'sklep', emoji: 'lock' },
  { label: 'Statystyki Sklepu', value: 'staty', emoji: 'chart' },
];

async function panelAdmina(guild) {
  const l = await liczby(guild.id);
  return ui.panel({
    title: 'Panel Admina',
    blocks: [
      ui.quote(`**Sprzedawcy**, __cenniki__, kody i **rozliczenia** - wszystko do ogarniania ${ui.marka()} w __jednym miejscu__!`, e('settings')),
      'sep',
      [
        ui.row('Dzisiaj', `${ui.code(`${l.zamowien} zam.`)} ${ui.code(ui.zl(l.obrot))} ${ui.code(`${l.lc} LC`)}`),
        ui.row('Otwarte Tickety', ui.code(l.tickety)),
        ui.row('Sprzedawcy', `${ui.code(`${l.sprzedawcy} aktywnych`)} ${ui.code(`prowizja do zapłaty ${ui.zl(l.doOddania)}`)}`),
        ui.row('Wpłaty Do Akceptacji', l.wplaty ? `${ui.code(l.wplaty)} ${ids.channelMention(guild.id, 'settleAcc', '#rozliczenia-acc')}` : ui.code(0)),
        ui.row('Sklep', ui.code(l.sklep)),
      ].join('\n'),
      'sep',
      ui.cta(`**Wybierz** opcję którą __jesteś zainteresowany__, **poniżej**! Liczby odświeżają się same ${ui.ts(ui.now())}.`),
    ],
    rows: [ui.select('ad:opt', 'Co chcesz zrobić?', OPCJE.map((o) => ({ ...o, emoji: e(o.emoji) })))],
    banner: 'admin',
    footer: 'Panel Admina',
  });
}
registry.register('admin', panelAdmina);

// ───────────── WIDOKI ─────────────
async function widokSprzedawcow(guild) {
  const lista = await Seller.find({ guildId: guild.id, active: true }).sort({ createdAt: 1 }).lean();
  const linie = [];
  for (const s of lista.slice(0, 20)) {
    const { shopGr } = await sellers.saldo(guild.id, s.userId);
    const pct = s.commission !== null && s.commission !== undefined ? ` ${ui.code(`własny ${s.commission}%`)}` : '';
    linie.push(ui.li(`<@${s.userId}> ${ui.code(sellers.nickDla(s))} ${ui.code(`${ui.zl(shopGr)} / ${ui.zl(s.limitGr)}`)}${pct}`));
  }
  return ui.panel({
    title: 'Sprzedawcy',
    blocks: [
      [ui.quote(`**Dodaj** sprzedawcę i wpisz __limit__ - bot **sam** ustawi mu nick ${ui.code(ui.fill(S.nickFormat, { nick: 'Nick', limit: 30, zostalo: 30 }))} i **nie pozwoli** go zmienić.`, e('users')), '', ...(linie.length ? linie : [ui.quote('**Brak** sprzedawców - dodaj __pierwszego__!', e('plus'))])].join('\n'),
    ],
    rows: [
      ui.buttons(ui.button('ad:sAdd', 'Dodaj', e('plus')), ui.button('ad:sLim', 'Zmień Limit', e('money')), ui.button('ad:sNick', 'Zmień Nick', e('pencil')), ui.button('ad:sDel', 'Usuń', e('no'))),
      ui.buttons(ui.button('ad:sPct', 'Własny Procent', e('percent'))),
      lista.length ? ui.select('ad:sStat', 'Statystyki sprzedawcy...', lista.slice(0, 25).map((s) => ({ label: s.baseNick, value: s.userId, emoji: e('chart') }))) : null,
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function widokRozliczen(guild) {
  const lista = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: '$sellerId', shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { shop: -1 } }]);
  const linie = lista.map((r) => ui.li(`<@${r._id}> ${ui.code(`Do Zapłaty: ${ui.zl(r.shop)}`)} ${ui.code(`${r.n} zam.`)}`));
  return ui.panel({
    title: 'Rozliczenia',
    blocks: [
      ui.quote(`**Sprzedawcy** płacą __sami__ na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')} (LTC albo **Zgłoś Wpłatę** ze screenem). Zapłacił do ręki? Rozlicz go __ręcznie__ poniżej!`, e('ltc')),
      'sep',
      linie.length ? linie.join('\n') : ui.quote('**Czysto!** Nikt nic __nie wisi__.', e('ok')),
    ],
    rows: lista.length ? [ui.select('ad:rozliczSel', 'Rozlicz sprzedawcę ręcznie...', lista.slice(0, 25).map((r) => ({ label: `${ui.zl(r.shop)} • ${r.n} zamówień`, value: r._id, emoji: e('dolar'), description: `ID ${r._id}` })))] : [],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

const rozlicz = (guild, sellerId, byId) => sellers.rozlicz(guild, sellerId, { byId, method: 'Ręcznie' });

async function widokNagrod(guild) {
  const czeka = await Nagroda.aggregate([{ $match: { guildId: guild.id, status: { $in: ['czeka', 'w_tickecie'] } } }, { $group: { _id: '$source', n: { $sum: 1 }, kasa: { $sum: '$kasa' } } }]);
  const wydane = await Nagroda.countDocuments({ guildId: guild.id, status: 'wydana', givenAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });
  return ui.panel({
    title: 'Nagrody',
    blocks: [
      [
        ui.quote('**Nagrody** z dropa, zapro i konkursów **czekają** na tickecie __Odbierz Nagrodę__. Chcesz komuś **dać** kaskę __od siebie__? Kliknij poniżej!', e('gift')),
        '',
        ...(czeka.length ? czeka.map((c) => ui.row(nagrody.ZRODLO[c._id] || c._id, `${ui.code(`${c.n} do wydania`)} ${ui.code(kasa.pelna(c.kasa))}`)) : [ui.row('Do Wydania', ui.code(0))]),
        ui.row('Wydane (7 Dni)', ui.code(wydane)),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('ad:nDaj', 'Daj Nagrodę', e('gift')))],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function widokStatystyk(guild) {
  const [obrot] = await Ticket.aggregate([{ $match: { guildId: guild.id, type: 'zakup', realizedAt: { $ne: null } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 }, ile: { $sum: '$kasa' } } }]);
  const od30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [mies] = await Ticket.aggregate([{ $match: { guildId: guild.id, type: 'zakup', realizedAt: { $gte: od30 } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const top = await Sale.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$sellerId', kasa: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { kasa: -1 } }, { $limit: 3 }]);
  const tryby = await Ticket.aggregate([{ $match: { guildId: guild.id, type: 'zakup', realizedAt: { $ne: null } } }, { $group: { _id: '$trybName', n: { $sum: 1 }, kasa: { $sum: '$kasa' } } }, { $sort: { n: -1 } }, { $limit: 3 }]);
  const [skup] = await Ticket.aggregate([{ $match: { guildId: guild.id, type: 'skup', realizedAt: { $ne: null } } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  return ui.panel({
    title: 'Statystyki Sklepu',
    blocks: [
      [
        ui.row('Zamówienia Łącznie', ui.code(`${obrot?.n || 0} • ${ui.zl(obrot?.kasa || 0)}`)),
        ui.row('Sprzedana Kasa', ui.code(kasa.pelna(obrot?.ile || 0))),
        ui.row('Ostatnie 30 Dni', ui.code(`${mies?.n || 0} • ${ui.zl(mies?.kasa || 0)}`)),
        ui.row('Skup Itemów', ui.code(`${skup?.n || 0} • ${ui.zl(skup?.gr || 0)}`)),
        ui.row('Legit Checki', ui.code(await LegitCheck.countDocuments({ guildId: guild.id }))),
        ui.row('Black Lista / Oszuści', ui.code(`${await Blacklist.countDocuments({ guildId: guild.id, kind: 'blacklist' })} / ${await Blacklist.countDocuments({ guildId: guild.id, kind: 'oszust' })}`)),
        ui.row('Aktywne Ostrzeżenia', ui.code(await Warn.countDocuments({ guildId: guild.id, active: true }))),
      ].join('\n'),
      [ui.sekcja(e('crown'), 'Najlepsi Sprzedawcy:'), ...(top.length ? top.map((t, n) => ui.li(`${['🥇', '🥈', '🥉'][n]} <@${t._id}> ${ui.code(`${t.n} • ${ui.zl(t.kasa)}`)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
      [ui.sekcja(e('pickaxe'), 'Najczęściej Kupowane Tryby:'), ...(tryby.length ? tryby.map((t) => ui.li(`${ui.code(t._id || '—')} ${ui.code(`${t.n} zam. • ${kasa.krotka(t.kasa)}`)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── OKIENKA ─────────────
const OSOBA = (label = 'Sprzedawca') => ({ id: 'osoba', label, type: 'user' });
const modalSprzedawca = (id, tytul, pole) => ui.modal(id, tytul, [OSOBA(), pole].filter(Boolean));

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'sprz') await i.reply(await widokSprzedawcow(i.guild));
    if (v === 'team') await i.reply(await require('./team.js').widok(i.guild));
    if (v === 'tryby') await require('./cennik.js').widokTrybow(i);
    if (v === 'kody') await i.reply(await require('./rabaty.js').widok(i.guild));
    if (v === 'rozl') await i.reply(await widokRozliczen(i.guild));
    if (v === 'nagr') await i.reply(await widokNagrod(i.guild));
    if (v === 'konk')
      await i.showModal(
        ui.modal('ad:konkM', 'Nowy Konkurs', [
          { id: 'nagroda', label: 'Co jest do wygrania?', placeholder: 'np. 500k$ Na Lifesteal', max: 120 },
          { id: 'czas', label: 'Ile ma trwać?', placeholder: 'np. 30m, 12h, 2d', max: 20 },
          { id: 'zwyciezcy', label: 'Ilu zwycięzców?', value: '1', max: 2 },
          { id: 'kasa', label: 'Kasa dla zwycięzcy (opcjonalnie)', placeholder: 'np. 500k - odbiór na tickecie', required: false, max: 20 },
        ]),
      );
    if (v === 'oglS')
      await i.showModal(
        ui.modal('ad:oglM', 'Ogłoszenie Dla Sprzedawców', [
          { id: 'tytul', label: 'Tytuł', placeholder: 'np. Nowe Procenty', max: 60 },
          { id: 'tresc', label: 'Treść', style: 'paragraph', max: 1500 },
          { id: 'ping', label: 'Oznaczyć sprzedawców?', type: 'select', options: [{ label: 'Tak, Z Pingiem', value: 'tak', emoji: e('bell'), default: true }, { label: 'Nie', value: 'nie', emoji: e('no') }] },
        ]),
      );
    if (v === 'warn')
      await i.reply(ui.panel({ title: 'Ostrzeżenia', blocks: [ui.quote(`**Daj** ostrzeżenie albo **sprawdź**, ile ktoś ma. Progi kar: ${config.warns.punish.map((p) => ui.code(`${p.at} = ${p.action === 'timeout' ? `przerwa ${p.minutes >= 60 ? `${p.minutes / 60} h` : `${p.minutes} min`}` : p.action}`)).join(' ')}`, e('warn'))], rows: [ui.buttons(ui.button('ow:dodaj', 'Daj Ostrzeżenie', e('warn')), ui.button('ow:lista', 'Sprawdź Osobę', e('search')))], ephemeral: true, footer: 'Panel Admina' }));
    if (v === 'bl')
      await i.reply(
        ui.panel({
          title: 'Black Lista / Oszuści',
          blocks: [ui.quote(`**Dodaj** osobę na ${ids.channelMention(i.guildId, 'blacklist', '#blacklista')} albo do ${ids.channelMention(i.guildId, 'scam', '#oszusci')} - ze **screenami**. To samo zrobisz komendą __/blacklista__ i __/dodaj-oszusta__.`, e('ban'))],
          rows: [ui.buttons(ui.button('ad:blAdd:blacklist', 'Dodaj Na Blacklistę', e('ban')), ui.button('ad:blAdd:oszust', 'Dodaj Oszusta', e('warn')), ui.button('ad:blDel', 'Zdejmij Z Listy', e('ok')))],
          ephemeral: true,
          footer: 'Panel Admina',
        }),
      );
    if (v === 'sklep') {
      const g = await Guild.findOne({ guildId: i.guildId }, { shopClosed: 1 }).lean();
      const zamknij = !g?.shopClosed;
      await Guild.updateOne({ guildId: i.guildId }, { shopClosed: zamknij }, { upsert: true });
      await i.reply(ODP(zamknij ? '**Sklep zamknięty!** Nowe tickety zakupu i skupu są __zablokowane__.' : '**Sklep otwarty!** Zamówienia __lecą dalej__.'));
      registry.refreshSoon(i.guild, 'admin', 500);
      require('./cennik.js').odswiezWszystkie(i.guild).catch(() => {});
      await log(i.guild, 'zmiany', zamknij ? 'Sklep Zamknięty' : 'Sklep Otwarty', [ui.row('Kto', `<@${i.user.id}>`)]);
    }
    if (v === 'staty') await i.reply(await widokStatystyk(i.guild));
    return registry.reset(i, 'admin');
  }

  // ── sprzedawcy
  if (akcja === 'sAdd') return i.showModal(modalSprzedawca('ad:sAddM', 'Dodaj Sprzedawcę', { id: 'limit', label: 'Limit (zł)', placeholder: `np. ${config.team.defaultLimit}`, max: 10 }));
  if (akcja === 'sLim') return i.showModal(modalSprzedawca('ad:sLimM', 'Zmień Limit', { id: 'limit', label: 'Nowy limit (zł)', placeholder: 'np. 50', max: 10 }));
  if (akcja === 'sNick') return i.showModal(modalSprzedawca('ad:sNickM', 'Zmień Nick Sprzedawcy', { id: 'nick', label: 'Nowy nick (bez limitu)', placeholder: 'np. Kuba', max: 24 }));
  if (akcja === 'sDel') return i.showModal(modalSprzedawca('ad:sDelM', 'Usuń Sprzedawcę'));
  if (akcja === 'sPct') return i.showModal(modalSprzedawca('ad:sPctM', 'Własny Procent', { id: 'pct', label: '% dla sklepu (puste = wg rangi)', placeholder: 'np. 10', required: false, max: 5 }));
  if (['sAddM', 'sLimM', 'sNickM', 'sDelM', 'sPctM'].includes(akcja)) {
    const uid = ui.osoby(i, 'osoba')[0];
    const u = uid && (await i.client.users.fetch(uid).catch(() => null));
    if (!u || u.bot) return i.reply(ODP('Wybierz **osobę** (nie bota)!', 'err'));
    if (akcja === 'sDelM') {
      const s = await sellers.usun(i.guild, u.id);
      if (!s) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą.`, 'err'));
      await log(i.guild, 'sprzedawcy', 'Usunięty Sprzedawca', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Usunął', `<@${i.user.id}>`)], { user: u });
      registry.refreshSoon(i.guild, 'admin');
      return i.reply(ODP(`**Usunięto** sprzedawcę <@${u.id}> - ranga zabrana, nick __przywrócony__.`));
    }
    if (akcja === 'sNickM') {
      const nick = ui.wartosc(i, 'nick').replace(/[[\]]/g, '').trim().slice(0, 24);
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: u.id, active: true }, { baseNick: nick || 'Sprzedawca' }, { new: true }).lean();
      if (!s) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą.`, 'err'));
      const member = await i.guild.members.fetch(u.id).catch(() => null);
      if (member) await sellers.wymus(member, s);
      registry.refreshSoon(i.guild, 'kadra');
      return i.reply(ODP(`**Nowy nick:** ${ui.code(sellers.nickDla(s))}`));
    }
    if (akcja === 'sPctM') {
      const txt = ui.wartosc(i, 'pct').replace(',', '.').replace('%', '').trim();
      const pct = txt === '' ? null : Number(txt);
      if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 100)) return i.reply(ODP('Ups - procent wpisz __od 0 do 100__ (puste = wg rangi).', 'err'));
      const stary = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: u.id, active: true }, { commission: pct === null ? null : Math.round(pct * 10) / 10 }).lean();
      if (!stary) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą.`, 'err'));
      const teraz = await sellers.procentDla(i.guild, u.id);
      await log(i.guild, 'zmiany', 'Własny Procent Sprzedawcy', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Było', ui.code(stary.commission ?? 'wg rangi')), ui.row('Jest', ui.code(pct === null ? `wg rangi (${teraz}%)` : `${teraz}%`)), ui.row('Zmienił', `<@${i.user.id}>`)], { user: u });
      registry.refreshSoon(i.guild, 'percents', 500);
      return i.reply(ODP(`<@${u.id}> oddaje teraz ${ui.code(`${teraz}%`)} zarobku${pct === null ? ' (wg rangi)' : ''} - od __następnej__ sprzedaży.`));
    }
    const gr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!gr || gr < 100) return i.reply(ODP('Ups, coś tu nie gra - limit wpisz jak __30__ (min. 1 zł).', 'err'));
    const member = await i.guild.members.fetch(u.id).catch(() => null);
    if (!member) return i.reply(ODP('Tej osoby **nie ma** na serwerze!', 'err'));
    if (akcja === 'sLimM') {
      const stary = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: u.id, active: true }, { limitGr: gr }).lean();
      if (!stary) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą - użyj __Dodaj__.`, 'err'));
      const s = { ...stary, limitGr: gr };
      await sellers.wymus(member, s);
      await log(i.guild, 'zmiany', 'Zmiana Limitu', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Było', ui.code(ui.zl(stary.limitGr))), ui.row('Jest', ui.code(ui.zl(gr))), ui.row('Zmienił', `<@${i.user.id}>`)], { user: u });
      registry.refreshSoon(i.guild, 'admin');
      return i.reply(ODP(`**Limit** <@${u.id}>: ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(s))}.`));
    }
    const { seller, nowy } = await sellers.dodaj(i.guild, member, gr, i.user.id);
    await log(i.guild, 'sprzedawcy', nowy ? 'Nowy Sprzedawca' : 'Sprzedawca Zaktualizowany', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Limit', ui.code(ui.zl(gr))), ui.row('Nick', ui.code(sellers.nickDla(seller))), ui.row('Dodał', `<@${i.user.id}>`)], { user: u });
    await member
      .send(ui.panel({ title: 'Witaj W Zespole', small: true, blocks: [ui.quote(`**Jesteś sprzedawcą** na ${ui.marka()}! Twój limit: ${ui.code(ui.zl(gr))}.`, e('party')), ui.cta(`Nick ${ui.code(sellers.nickDla(seller))} ustawia __bot__. Zajrzyj na ${ids.channelMention(i.guildId, 'sellerRules', '#regulamin-sprzedawca')}!`)], footer: 'Panel Sprzedawcy' }))
      .catch(() => {});
    registry.refreshSoon(i.guild, 'admin');
    const ok = member.manageable ? '' : ' **Uwaga:** rola bota jest za nisko, żeby zmienić nick - przesuń ją __wyżej__!';
    return i.reply(ODP(`**Dodano** <@${u.id}> z limitem ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(seller))}.${ok}`));
  }
  if (akcja === 'sStat') return i.reply(await require('./seller.js').staty(i.guild, i.values[0]));

  // ── rozliczenia
  if (akcja === 'rozliczSel') {
    const sellerId = i.values[0];
    const st = await rozlicz(i.guild, sellerId, i.user.id);
    if (!st) return i.reply(ODP(`<@${sellerId}> **nie ma** nic do rozliczenia - __już czysto__!`, 'info'));
    return i.reply(ODP(`**Rozliczono** <@${sellerId}>: ${ui.code(ui.zl(st.shopGr))} za ${ui.code(`${st.count} zamówień`)}.`));
  }

  // ── nagrody
  if (akcja === 'nDaj')
    return i.showModal(
      ui.modal('ad:nDajM', 'Daj Nagrodę', [
        OSOBA('Komu?'),
        { id: 'opis', label: 'Za co / co to za nagroda?', placeholder: 'np. Event na DC', max: 80 },
        { id: 'kasa', label: 'Ile kasy? (odbiór na tickecie)', placeholder: 'np. 250k albo 1.5kk', max: 20 },
      ]),
    );
  if (akcja === 'nDajM') {
    const uid = ui.osoby(i, 'osoba')[0];
    const ile = kasa.liczba(ui.wartosc(i, 'kasa'));
    if (!uid) return i.reply(ODP('Wybierz **osobę**!', 'err'));
    if (!ile) return i.reply(ODP('Kasę wpisz jak __250k__ albo __1.5kk__.', 'err'));
    const n = await nagrody.daj(i.guild, { userId: uid, source: 'admin', label: `${kasa.krotka(ile)} - ${ui.wartosc(i, 'opis')}`, kasa: ile, by: i.user.id });
    const user = await i.client.users.fetch(uid).catch(() => null);
    if (user) await user.send(ui.panel({ title: 'Masz Nagrodę', small: true, blocks: [[ui.quote(`**Niespodzianka!** Administracja ${ui.marka()} dała Ci __nagrodę__!`, e('gift')), '', nagrody.jakOdebrac(i.guildId, n)].join('\n')], footer: 'Nagrody' })).catch(() => {});
    return i.reply(ODP(`**Dano** <@${uid}> nagrodę ${ui.code(n.label)} (kod ${ui.code(n.code)}) - odbierze ją na __tickecie__.`));
  }

  // ── konkurs
  if (akcja === 'konkM') {
    const ms = require('./rabaty.js').czas(ui.wartosc(i, 'czas'));
    if (!ms) return i.reply(ODP('Zły czas - wpisz np. __30m__, __12h__ albo __2d__.', 'err'));
    const kasaTxt = ui.wartosc(i, 'kasa');
    const kasaIle = kasaTxt ? kasa.liczba(kasaTxt) : 0;
    if (kasaTxt && !kasaIle) return i.reply(ODP('Kasę wpisz jak __500k__ albo __1.5kk__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    try {
      const k = await require('./konkursy.js').start(i.guild, { prize: ui.wartosc(i, 'nagroda'), ms, winners: parseInt(ui.wartosc(i, 'zwyciezcy'), 10) || 1, kasaIle, by: i.user.id });
      return i.editReply(ui.forEdit(ODP(`**Konkurs odpalony!** Kod ${ui.code(k.code)} • koniec ${ui.ts(k.endAt)} na <#${k.channelId}>.`)));
    } catch (err) {
      if (err.msg) return i.editReply(ui.forEdit(ODP(err.msg, 'err')));
      throw err;
    }
  }

  // ── ogłoszenie dla sprzedawców (#ogloszenia-sprzedawca)
  if (akcja === 'oglM') {
    const id = ids.channelId(i.guildId, 'sellerNews');
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
    const ping = ui.wartosc(i, 'ping') !== 'nie';
    const role = config.team.sellerRanks.map((r) => ids.roleId(i.guildId, r)).filter(Boolean);
    await ch.send(
      ui.panel({
        title: ui.wartosc(i, 'tytul'),
        top: ping && role.length ? role.map((r) => `<@&${r}>`).join(' ') : undefined,
        blocks: [[ui.quote(ui.wartosc(i, 'tresc'), e('megaphone')), '', ui.cta(`Ogłosił <@${i.user.id}> ${ui.ts(ui.now())}`)].join('\n')],
        banner: 'ogloszenia',
        footer: 'Ogłoszenia Sprzedawców',
        mentions: { roles: ping ? role : [], users: [] },
      }),
    );
    return i.reply(ODP(`**Wysłane** na <#${ch.id}>${ping ? ' z pingiem' : ''}.`));
  }

  // ── black lista / oszuści (dowody = pliki w okienku)
  if (akcja === 'blAdd')
    return i.showModal(
      ui.modal(`ad:blAddM:${a1}`, a1 === 'oszust' ? 'Dodaj Oszusta' : 'Dodaj Na Blacklistę', [
        { id: 'id', label: 'ID osoby', placeholder: '123456789012345678', min: 17, max: 20 },
        { id: 'powod', label: 'Powód', style: 'paragraph', max: 400 },
        { id: 'dowody', label: 'Dowody (screeny, opcjonalnie)', type: 'file', maxValues: 10, required: false },
      ]),
    );
  if (akcja === 'blDel')
    return i.showModal(
      ui.modal('ad:blDelM', 'Zdejmij Z Listy', [
        { id: 'id', label: 'ID osoby', placeholder: '123456789012345678', min: 17, max: 20 },
        { id: 'lista', label: 'Z której listy?', type: 'select', options: [{ label: 'Black Lista', value: 'blacklist', emoji: e('ban'), default: true }, { label: 'Oszuści', value: 'oszust', emoji: e('warn') }] },
      ]),
    );
  if (akcja === 'blAddM' || akcja === 'blDelM') {
    const id = ui.wartosc(i, 'id').replace(/\D/g, '');
    if (!ids.SNOWFLAKE.test(id)) return i.reply(ODP('To **nie wygląda** na ID - skopiuj je przez __PPM → Kopiuj ID__.', 'err'));
    if (id === i.user.id) return i.reply(ODP('Nie dodasz **samego siebie**!', 'err'));
    const bl = require('./blacklist.js');
    await i.deferReply({ flags: ui.EPH });
    if (akcja === 'blDelM') {
      const kind = ui.wartosc(i, 'lista') || 'blacklist';
      const b = await bl.usun(i.guild, id, i.user.id, kind);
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

module.exports = { name: 'admin', prefix: 'ad', handle, tick, rozlicz, liczby };
