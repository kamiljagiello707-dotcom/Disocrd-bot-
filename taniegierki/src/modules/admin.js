// 🎮 TanieGierki︲PANEL ADMINA: żywe liczby (LC, obrót, tickety, saldo sprzedawców) + menu „Co chcesz zrobić?”:
// Sprzedawcy (dodaj z limitem → bot sam ustawia nick „Nick [30]”, zmień limit / nick, usuń, statystyki), Rozliczenia,
// Ostrzeżenia, Black Lista, Cennik (Steam, edycja, nowa gra), Rekrutacja, Wypłaty, Sklep otwórz/zamknij, Statystyki.
const { ModalBuilder, LabelBuilder, UserSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const steam = require('../services/steam.js');
const gry = require('../data/gry.js');
const { Seller, Sale, Settlement, Ticket, LegitCheck, Guild, Product, Payout, Blacklist, Warn } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const S = config.sellers;

// ───────────── PANEL ─────────────
async function liczby(guildId) {
  const od = ui.poczatekDnia();
  const [obrot] = await Ticket.aggregate([{ $match: { guildId, realizedAt: { $gte: od } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const [saldo] = await Sale.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' } } }]);
  return {
    lc: await LegitCheck.countDocuments({ guildId, day: ui.dzien() }),
    obrot: obrot?.kasa || 0,
    zamowien: obrot?.n || 0,
    tickety: await Ticket.countDocuments({ guildId, status: 'open' }),
    sprzedawcy: await Seller.countDocuments({ guildId, active: true }),
    doOddania: saldo?.shop || 0,
    wyplaty: await Payout.countDocuments({ guildId, status: 'pending' }),
    sklep: (await Guild.findOne({ guildId }, { shopClosed: 1 }).lean())?.shopClosed ? 'Zamknięty' : 'Otwarty',
  };
}

const OPCJE = [
  { label: 'Sprzedawcy', value: 'sprz', emoji: 'users', description: 'Dodaj z limitem, zmień limit lub nick, usuń' },
  { label: 'Rozliczenia', value: 'rozl', emoji: 'dolar', description: 'Kto ile musi oddać - rozlicz jednym kliknięciem' },
  { label: 'Ostrzeżenia', value: 'warn', emoji: 'warn', description: 'Daj ostrzeżenie albo sprawdź osobę' },
  { label: 'Black Lista', value: 'bl', emoji: 'ban', description: 'Dodaj albo zdejmij osobę z black listy' },
  { label: 'Cennik', value: 'cennik', emoji: 'game', description: 'Ceny ze Steama, edycja i nowe gry' },
  { label: 'Rekrutacja', value: 'rek', emoji: 'pencil', description: 'Otwórz albo zamknij stanowiska' },
  { label: 'Wypłaty Realizatorów', value: 'wyp', emoji: 'money', description: 'Prośby o wypłatę za partnerstwa' },
  { label: 'Otwórz / Zamknij Sklep', value: 'sklep', emoji: 'lock', description: 'Wstrzymaj albo wznów zamówienia' },
  { label: 'Statystyki Sklepu', value: 'staty', emoji: 'chart', description: 'Obrót, LC, tickety i najlepsi sprzedawcy' },
];

async function panelAdmina(guild) {
  const l = await liczby(guild.id);
  return ui.panel({
    title: 'Panel Admina',
    blocks: [
      [
        ui.quote(`**Wszystko** do zarządzania ${ui.marka()} w __jednym miejscu__!`, e('settings')),
        '',
        ui.row('Dzisiaj', `${ui.code(`${l.zamowien} zamówień`)} ${ui.code(ui.zl(l.obrot))} ${ui.code(`${l.lc} LC`)}`),
        ui.row('Otwarte Tickety', ui.code(l.tickety)),
        ui.row('Sprzedawcy', `${ui.code(`${l.sprzedawcy} aktywnych`)} ${ui.code(`do oddania ${ui.zl(l.doOddania)}`)}`),
        ui.row('Wypłaty Do Zrobienia', ui.code(l.wyplaty)),
        ui.row('Sklep', ui.code(l.sklep)),
        '',
        ui.cta(`**Wybierz** opcję __**poniżej**__. Liczby odświeżają się same ${ui.ts(ui.now())}.`),
      ].join('\n'),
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
    linie.push(ui.li(`<@${s.userId}> ${ui.code(sellers.nickDla(s))} ${ui.code(`${ui.zl(shopGr)} / ${ui.zl(s.limitGr)}`)}`));
  }
  return ui.panel({
    title: 'Sprzedawcy',
    blocks: [
      [ui.quote(`**Dodaj** sprzedawcę i wpisz __limit__ - bot **sam** ustawi mu nick ${ui.code(ui.fill(S.nickFormat, { nick: 'Nick', limit: 30, zostalo: 30 }))} i **nie pozwoli** go zmienić.`, e('users')), '', ...(linie.length ? linie : [ui.quote('**Brak** sprzedawców - dodaj __pierwszego__!', e('plus'))])].join('\n'),
    ],
    rows: [
      ui.buttons(ui.button('ad:sAdd', 'Dodaj', e('plus')), ui.button('ad:sLim', 'Zmień Limit', e('money')), ui.button('ad:sNick', 'Zmień Nick', e('pencil')), ui.button('ad:sDel', 'Usuń', e('no'))),
      lista.length ? ui.select('ad:sStat', 'Statystyki sprzedawcy...', lista.slice(0, 25).map((s) => ({ label: s.baseNick, value: s.userId, emoji: e('chart'), plain: false }))) : null,
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function widokRozliczen(guild) {
  const lista = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: '$sellerId', shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { shop: -1 } }]);
  const linie = lista.map((r) => ui.li(`<@${r._id}> — ${ui.code(`do oddania ${ui.zl(r.shop)}`)} ${ui.code(`${r.n} zam. • ${ui.zl(r.obrot)}`)}`));
  return ui.panel({
    title: 'Rozliczenia',
    blocks: [[ui.quote(`**Kto ile** musi oddać sklepowi? Wybierz osobę __poniżej__ po **odebraniu kasy** - saldo się wyzeruje.`, e('dolar')), '', ...(linie.length ? linie : [ui.quote('**Czysto!** Nikt nic __nie wisi__.', e('ok'))])].join('\n')],
    rows: lista.length ? [ui.select('ad:rozliczSel', 'Wybierz sprzedawcę do rozliczenia...', lista.slice(0, 25).map((r) => ({ label: `${ui.zl(r.shop)} • ${r.n} zamówień`, value: r._id, emoji: e('dolar'), description: `ID ${r._id}` })))] : [],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function rozlicz(guild, sellerId, byId) {
  const sprzedaze = await Sale.find({ guildId: guild.id, sellerId, settled: false }).lean();
  if (!sprzedaze.length) return null;
  const amountGr = sprzedaze.reduce((a, x) => a + x.amountGr, 0);
  const shopGr = sprzedaze.reduce((a, x) => a + x.shopGr, 0);
  const st = await Settlement.create({ guildId: guild.id, sellerId, amountGr, shopGr, count: sprzedaze.length, byId });
  await Sale.updateMany({ _id: { $in: sprzedaze.map((x) => x._id) }, settled: false }, { settled: true, settlementId: String(st._id) });
  const member = await guild.members.fetch(sellerId).catch(() => null);
  const s = await Seller.findOne({ guildId: guild.id, userId: sellerId }).lean();
  if (member && s) await sellers.wymus(member, s);
  const blok = [ui.row('Sprzedawca', `<@${sellerId}>`), ui.row('Oddane Sklepowi', ui.code(ui.zl(shopGr))), ui.row('Obrót', ui.code(ui.zl(amountGr))), ui.row('Zamówienia', ui.code(sprzedaze.length)), ui.row('Rozliczył', `<@${byId}>`)];
  await log(guild, 'finanse', 'Rozliczenie', blok, { user: member?.user });
  if (member) await member.send(ui.panel({ title: 'Rozliczenie', small: true, blocks: [ui.quote(`**Rozliczono!** Twój limit na ${ui.marka()} jest znowu __pusty__ - **lecimy dalej**!`, e('ok')), blok.join('\n')], footer: 'Panel Sprzedawcy' })).catch(() => {});
  registry.refreshSoon(guild, 'admin');
  return st;
}

async function widokStatystyk(guild) {
  const [obrot] = await Ticket.aggregate([{ $match: { guildId: guild.id, realizedAt: { $ne: null } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const od30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [mies] = await Ticket.aggregate([{ $match: { guildId: guild.id, realizedAt: { $gte: od30 } } }, { $group: { _id: null, kasa: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  const top = await Sale.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$sellerId', kasa: { $sum: '$amountGr' }, n: { $sum: 1 } } }, { $sort: { kasa: -1 } }, { $limit: 3 }]);
  const gra = await Product.find({ guildId: guild.id, sold: { $gt: 0 } }).sort({ sold: -1 }).limit(3).lean();
  return ui.panel({
    title: 'Statystyki Sklepu',
    blocks: [
      [
        ui.row('Zamówienia Łącznie', ui.code(`${obrot?.n || 0} • ${ui.zl(obrot?.kasa || 0)}`)),
        ui.row('Ostatnie 30 Dni', ui.code(`${mies?.n || 0} • ${ui.zl(mies?.kasa || 0)}`)),
        ui.row('Legit Checki', ui.code(await LegitCheck.countDocuments({ guildId: guild.id }))),
        ui.row('Tickety Łącznie', ui.code(await Ticket.countDocuments({ guildId: guild.id }))),
        ui.row('Black Lista', ui.code(await Blacklist.countDocuments({ guildId: guild.id }))),
        ui.row('Aktywne Ostrzeżenia', ui.code(await Warn.countDocuments({ guildId: guild.id, active: true }))),
      ].join('\n'),
      [ui.sekcja(e('crown'), 'Najlepsi Sprzedawcy:'), ...(top.length ? top.map((t, n) => ui.li(`${['🥇', '🥈', '🥉'][n]} <@${t._id}> ${ui.code(`${t.n} • ${ui.zl(t.kasa)}`)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
      [ui.sekcja(e('game'), 'Najczęściej Kupowane:'), ...(gra.length ? gra.map((g) => ui.li(`${ui.code(g.name)} ${ui.code(`${g.sold} szt.`)}`)) : [ui.li(ui.code('Brak'))])].join('\n'),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

// ───────────── OKIENKA ─────────────
const modalSprzedawca = (id, tytul, pole) => {
  const m = new ModalBuilder().setCustomId(id).setTitle(tytul);
  m.addLabelComponents(new LabelBuilder().setLabel('Sprzedawca').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMaxValues(1)));
  if (pole) m.addLabelComponents(new LabelBuilder().setLabel(pole.label).setTextInputComponent(new TextInputBuilder().setCustomId(pole.id).setStyle(TextInputStyle.Short).setMaxLength(pole.max || 10).setPlaceholder(pole.placeholder)));
  return m;
};
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Panel Admina');

async function znajdzGre(guildId, nazwa) {
  const f = nazwa.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exact = await Product.findOne({ guildId, name: new RegExp(`^${f}$`, 'i') });
  if (exact) return { gra: exact };
  const lista = await Product.find({ guildId, name: new RegExp(f, 'i') }).limit(6);
  return lista.length === 1 ? { gra: lista[0] } : { lista };
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'sprz') await i.reply(await widokSprzedawcow(i.guild));
    if (v === 'rozl') await i.reply(await widokRozliczen(i.guild));
    if (v === 'warn')
      await i.reply(ui.panel({ title: 'Ostrzeżenia', blocks: [ui.quote(`**Daj** ostrzeżenie albo **sprawdź**, ile ktoś ma. Progi kar: ${config.warns.punish.map((p) => ui.code(`${p.at} = ${p.action === 'timeout' ? `przerwa ${p.minutes >= 60 ? `${p.minutes / 60} h` : `${p.minutes} min`}` : p.action}`)).join(' ')}`, e('warn'))], rows: [ui.buttons(ui.button('ow:dodaj', 'Daj Ostrzeżenie', e('warn')), ui.button('ow:lista', 'Sprawdź Osobę', e('search')))], ephemeral: true, footer: 'Panel Admina' }));
    if (v === 'bl')
      await i.reply(ui.panel({ title: 'Black Lista', blocks: [ui.quote(`**Dodaj** albo **zdejmij** osobę. Po dodaniu: ${ui.code(config.blacklist.onJoin)} + karta na ${ids.channelMention(i.guildId, 'blacklist')}.`, e('ban'))], rows: [ui.buttons(ui.button('ad:blAdd', 'Dodaj Na Listę', e('ban')), ui.button('ad:blDel', 'Zdejmij Z Listy', e('ok')))], ephemeral: true, footer: 'Panel Admina' }));
    if (v === 'cennik') {
      const g = await Guild.findOne({ guildId: i.guildId }, { lastSteamRefresh: 1 }).lean();
      await i.reply(
        ui.panel({
          title: 'Cennik',
          blocks: [[ui.quote(`**Ceny** liczą się same: ${ui.code('cena Steam × mnożnik kategorii')} - zaokrąglone do __,99__.`, e('game')), '', ui.row('Gier W Bazie', ui.code(await Product.countDocuments({ guildId: i.guildId }))), ui.row('Ostatnio Ze Steama', g?.lastSteamRefresh ? ui.ts(g.lastSteamRefresh) : ui.code('Jeszcze nie'))].join('\n')],
          rows: [ui.buttons(ui.button('ad:steam', 'Odśwież Ze Steama', e('refresh')), ui.button('ad:gEdit', 'Edytuj Grę', e('pencil')), ui.button('ad:gAdd', 'Dodaj Grę', e('plus')))],
          ephemeral: true,
          footer: 'Panel Admina',
        }),
      );
    }
    if (v === 'rek') {
      const zamkniete = (await Guild.findOne({ guildId: i.guildId }, { recruitmentClosed: 1 }).lean())?.recruitmentClosed || [];
      await i.reply(ui.panel({ title: 'Rekrutacja', blocks: [ui.quote('**Kliknij** stanowisko, żeby je __otworzyć__ albo __zamknąć__.', e('pencil'))], rows: [ui.select('ad:rekSel', 'Wybierz stanowisko...', config.recruitment.positions.map((p) => ({ label: p.name, value: p.id, emoji: e(zamkniete.includes(p.id) ? 'lock' : 'unlock'), description: zamkniete.includes(p.id) ? 'Zamknięte - kliknij, żeby otworzyć' : 'Otwarte - kliknij, żeby zamknąć' })))], ephemeral: true, footer: 'Panel Admina' }));
    }
    if (v === 'wyp') {
      const lista = await Payout.find({ guildId: i.guildId, status: 'pending' }).sort({ createdAt: 1 }).limit(25).lean();
      await i.reply(
        ui.panel({
          title: 'Wypłaty Realizatorów',
          blocks: [lista.length ? lista.map((p) => ui.li(`<@${p.userId}> ${ui.code(ui.zl(p.amountGr))} ${ui.code(p.method)} ${ui.ts(p.createdAt)}`)).join('\n') : ui.quote('**Brak** próśb o wypłatę.', e('ok'))],
          rows: lista.length ? [ui.select('pt:wypSel', 'Wybierz wypłatę...', lista.map((p) => ({ label: `${ui.zl(p.amountGr)} • ${p.method}`, value: String(p._id), emoji: e('money'), description: `ID ${p.userId}` })))] : [],
          ephemeral: true,
          footer: 'Panel Admina',
        }),
      );
    }
    if (v === 'sklep') {
      const g = await Guild.findOne({ guildId: i.guildId }, { shopClosed: 1 }).lean();
      const zamknij = !g?.shopClosed;
      await Guild.updateOne({ guildId: i.guildId }, { shopClosed: zamknij }, { upsert: true });
      registry.refreshSoon(i.guild, 'products', 500);
      registry.refreshSoon(i.guild, 'admin', 500);
      await log(i.guild, 'ogolne', zamknij ? 'Sklep Zamknięty' : 'Sklep Otwarty', [ui.row('Kto', `<@${i.user.id}>`)]);
      await i.reply(ODP(zamknij ? '**Sklep zamknięty!** Nowe tickety zakupu są __zablokowane__.' : '**Sklep otwarty!** Zamówienia __lecą dalej__.'));
    }
    if (v === 'staty') await i.reply(await widokStatystyk(i.guild));
    return registry.reset(i, 'admin');
  }

  // sprzedawcy
  if (akcja === 'sAdd') return i.showModal(modalSprzedawca('ad:sAddM', 'Dodaj Sprzedawcę', { id: 'limit', label: 'Limit (zł)', placeholder: 'np. 30' }));
  if (akcja === 'sLim') return i.showModal(modalSprzedawca('ad:sLimM', 'Zmień Limit', { id: 'limit', label: 'Nowy limit (zł)', placeholder: 'np. 50' }));
  if (akcja === 'sNick') return i.showModal(modalSprzedawca('ad:sNickM', 'Zmień Nick Sprzedawcy', { id: 'nick', label: 'Nowy nick (bez limitu)', placeholder: 'np. Kuba', max: 24 }));
  if (akcja === 'sDel') return i.showModal(modalSprzedawca('ad:sDelM', 'Usuń Sprzedawcę'));
  if (['sAddM', 'sLimM', 'sNickM', 'sDelM'].includes(akcja)) {
    const u = i.fields.getSelectedUsers('osoba')?.first();
    if (!u || u.bot) return i.reply(ODP('Wybierz **osobę** (nie bota)!', 'err'));
    if (akcja === 'sDelM') {
      const s = await sellers.usun(i.guild, u.id);
      if (!s) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą.`, 'err'));
      await log(i.guild, 'ogolne', 'Usunięty Sprzedawca', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Usunął', `<@${i.user.id}>`)], { user: u });
      registry.refreshSoon(i.guild, 'admin');
      return i.reply(ODP(`**Usunięto** sprzedawcę <@${u.id}> - ranga zabrana, nick __przywrócony__.`));
    }
    if (akcja === 'sNickM') {
      const nick = ui.wartosc(i, 'nick').replace(/[[\]]/g, '').trim().slice(0, 24);
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: u.id, active: true }, { baseNick: nick || 'Sprzedawca' }, { new: true }).lean();
      if (!s) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą.`, 'err'));
      await sellers.wymus(await i.guild.members.fetch(u.id), s);
      return i.reply(ODP(`**Nowy nick:** ${ui.code(sellers.nickDla(s))}`));
    }
    const gr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!gr || gr < 100) return i.reply(ODP('Ups, coś tu nie gra - limit wpisz jak __30__ (min. 1 zł).', 'err'));
    const member = await i.guild.members.fetch(u.id).catch(() => null);
    if (!member) return i.reply(ODP('Tej osoby **nie ma** na serwerze!', 'err'));
    if (akcja === 'sLimM') {
      const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: u.id, active: true }, { limitGr: gr }, { new: true }).lean();
      if (!s) return i.reply(ODP(`<@${u.id}> **nie jest** sprzedawcą - użyj __Dodaj__.`, 'err'));
      await sellers.wymus(member, s);
      await log(i.guild, 'finanse', 'Zmiana Limitu', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Nowy Limit', ui.code(ui.zl(gr))), ui.row('Zmienił', `<@${i.user.id}>`)], { user: u });
      registry.refreshSoon(i.guild, 'admin');
      return i.reply(ODP(`**Limit** <@${u.id}>: ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(s))}.`));
    }
    const { seller, nowy } = await sellers.dodaj(i.guild, member, gr, i.user.id);
    await log(i.guild, 'ogolne', nowy ? 'Nowy Sprzedawca' : 'Sprzedawca Zaktualizowany', [ui.row('Sprzedawca', `<@${u.id}>`), ui.row('Limit', ui.code(ui.zl(gr))), ui.row('Nick', ui.code(sellers.nickDla(seller))), ui.row('Dodał', `<@${i.user.id}>`)], { user: u });
    await member.send(ui.panel({ title: 'Witaj W Zespole', small: true, blocks: [ui.quote(`**Jesteś sprzedawcą** na ${ui.marka()}! Twój limit: ${ui.code(ui.zl(gr))}.`, e('party')), ui.cta(`Nick ${ui.code(sellers.nickDla(seller))} ustawia __bot__ - zmiany tylko przez **administrację**.`)], footer: 'Panel Sprzedawcy' })).catch(() => {});
    registry.refreshSoon(i.guild, 'admin');
    const ok = member.manageable ? '' : ' **Uwaga:** rola bota jest za nisko, żeby zmienić nick - przesuń ją __wyżej__!';
    return i.reply(ODP(`**Dodano** <@${u.id}> z limitem ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(seller))}.${ok}`));
  }
  if (akcja === 'sStat') return i.reply(await require('./seller.js').staty(i.guild, i.values[0]));

  // rozliczenia
  if (akcja === 'rozliczSel' || akcja === 'rozlicz') {
    const sellerId = akcja === 'rozlicz' ? a1 : i.values[0];
    const st = await rozlicz(i.guild, sellerId, i.user.id);
    if (!st) return i.reply(ODP(`<@${sellerId}> **nie ma** nic do rozliczenia - __już czysto__!`, 'info'));
    return i.reply(ODP(`**Rozliczono** <@${sellerId}>: ${ui.code(ui.zl(st.shopGr))} za ${ui.code(`${st.count} zamówień`)}.`));
  }

  // black lista
  if (akcja === 'blAdd')
    return i.showModal(
      ui.modal('ad:blAddM', 'Dodaj Na Black Listę', [
        { id: 'id', label: 'ID osoby', placeholder: '123456789012345678', min: 17, max: 20 },
        { id: 'powod', label: 'Powód', style: 'paragraph', max: 400 },
        { id: 'dowod', label: 'Dowód (link)', placeholder: 'https://...', required: false, max: 400 },
      ]),
    );
  if (akcja === 'blDel') return i.showModal(ui.modal('ad:blDelM', 'Zdejmij Z Black Listy', [{ id: 'id', label: 'ID osoby', placeholder: '123456789012345678', min: 17, max: 20 }]));
  if (akcja === 'blAddM' || akcja === 'blDelM') {
    const id = ui.wartosc(i, 'id').replace(/\D/g, '');
    if (!ids.SNOWFLAKE.test(id)) return i.reply(ODP('To **nie wygląda** na ID - skopiuj je przez __PPM → Kopiuj ID__.', 'err'));
    const bl = require('./blacklist.js');
    await i.deferReply({ flags: ui.EPH });
    if (akcja === 'blDelM') {
      const b = await bl.usun(i.guild, id, i.user.id);
      return i.editReply(ui.forEdit(b ? ODP(`**Zdjęto** <@${id}> z black listy.`) : ODP('Tej osoby **nie ma** na liście.', 'err')));
    }
    await bl.dodaj(i.guild, { userId: id, reason: ui.wartosc(i, 'powod'), proof: ui.wartosc(i, 'dowod'), addedBy: i.user.id });
    return i.editReply(ui.forEdit(ODP(`**Dodano** <@${id}> na black listę - karta wisi na ${ids.channelMention(i.guildId, 'blacklist')}.`)));
  }

  // cennik
  if (akcja === 'steam') {
    await i.deferReply({ flags: ui.EPH });
    const w = await require('./shop.js')
      .odswiezCeny(i.guild, i.user.id)
      .catch((err) => ({ blad: err.message }));
    if (w.blad) return i.editReply(ui.forEdit(ODP(`Steam **nie odpowiada** (${ui.code(ui.tnij(w.blad, 80))}) - spróbuj __za chwilę__.`, 'err')));
    return i.editReply(ui.forEdit(ODP(`**Ceny odświeżone!** Sprawdzone: ${ui.code(w.sprawdzone)} • zmienione: ${ui.code(w.zmienione)}${w.bezCeny.length ? ` • bez ceny: ${ui.code(w.bezCeny.length)}` : ''}.`)));
  }
  if (akcja === 'gEdit')
    return i.showModal(
      ui.modal('ad:gEditM', 'Edytuj Grę', [
        { id: 'nazwa', label: 'Nazwa gry (dokładna lub część)', placeholder: 'np. Red Dead Redemption 2', max: 90 },
        { id: 'cena', label: 'Nowa cena zł (puste = auto ze Steama)', placeholder: 'np. 49.99', required: false, max: 10 },
        { id: 'ilosc', label: 'Ilość (puste = bez limitu)', placeholder: 'np. 5', required: false, max: 5 },
        { id: 'widoczna', label: 'Widoczna w cenniku? (tak / nie)', value: 'tak', max: 3 },
      ]),
    );
  if (akcja === 'gEditM') {
    const { gra, lista } = await znajdzGre(i.guildId, ui.wartosc(i, 'nazwa'));
    if (!gra) return i.reply(ODP(lista?.length ? `Pasuje kilka gier: ${lista.map((g) => ui.code(g.name)).join(' ')} - wpisz **dokładniej**.` : 'Nie znalazłem **takiej gry**.', 'err'));
    const cenaTxt = ui.wartosc(i, 'cena');
    const iloscTxt = ui.wartosc(i, 'ilosc');
    if (cenaTxt) {
      const gr = ui.grosze(cenaTxt);
      if (!gr) return i.reply(ODP('Ups - cenę wpisz jak __49.99__.', 'err'));
      gra.set({ priceGr: gr, auto: false });
    } else if (gra.appId) gra.set({ auto: true, ...(gra.steamGr ? { priceGr: steam.naszaCena(gra.steamGr, gra.cat) } : {}) });
    gra.stock = iloscTxt === '' ? null : Math.max(0, parseInt(iloscTxt, 10) || 0);
    gra.active = !/^n/i.test(ui.wartosc(i, 'widoczna'));
    await gra.save();
    registry.refreshSoon(i.guild, 'products', 1000);
    await log(i.guild, 'ogolne', 'Edycja Gry', [ui.row('Gra', ui.code(gra.name)), ui.row('Cena', ui.code(`${ui.zl(gra.priceGr)}${gra.auto ? ' (auto)' : ''}`)), ui.row('Ilość', ui.code(gra.stock ?? 'bez limitu')), ui.row('Widoczna', ui.code(gra.active ? 'tak' : 'nie')), ui.row('Kto', `<@${i.user.id}>`)]);
    return i.reply(ODP(`**${gra.name}** - cena ${ui.code(ui.zl(gra.priceGr))}${gra.auto ? ' (auto ze Steama)' : ''}, ilość ${ui.code(gra.stock ?? 'bez limitu')}, ${gra.active ? 'widoczna' : 'ukryta'}.`));
  }
  if (akcja === 'gAdd')
    return i.showModal(
      ui.modal('ad:gAddM', 'Dodaj Grę', [
        { id: 'nazwa', label: 'Nazwa gry', placeholder: 'np. Cyberpunk 2077', max: 90 },
        { id: 'kat', label: 'Kategoria', type: 'select', options: gry.categories.map((c) => ({ label: c.name, value: c.id, emoji: e(c.emoji) })) },
        { id: 'appid', label: 'Steam AppID (opcjonalnie)', placeholder: 'z linku store.steampowered.com/app/XXXX', required: false, max: 10 },
        { id: 'cena', label: 'Cena zł (puste = auto ze Steama)', placeholder: 'np. 29.99', required: false, max: 10 },
      ]),
    );
  if (akcja === 'gAddM') {
    const nazwa = ui.wartosc(i, 'nazwa');
    const cat = ui.wartosc(i, 'kat');
    const appId = parseInt(ui.wartosc(i, 'appid'), 10) || null;
    let priceGr = ui.grosze(ui.wartosc(i, 'cena'));
    let steamGr = null;
    await i.deferReply({ flags: ui.EPH });
    if (appId) {
      const c = (await steam.pobierz([appId]).catch(() => new Map())).get(appId);
      steamGr = c?.initialGr ?? null;
      if (!priceGr && steamGr) priceGr = steam.naszaCena(steamGr, cat);
    }
    if (!priceGr) return i.editReply(ui.forEdit(ODP('Podaj **cenę** albo poprawny __AppID__ gry z ceną na Steamie.', 'err')));
    const key = `${cat}-${slug(nazwa)}`.slice(0, 60);
    const kat = require('./shop.js').kategoria(cat);
    const p = await Product.findOneAndUpdate({ guildId: i.guildId, key }, { $set: { cat, name: nazwa, type: kat.type, appId, steamGr, priceGr, auto: Boolean(appId) && !ui.wartosc(i, 'cena'), active: true } }, { upsert: true, new: true, runValidators: true });
    registry.refreshSoon(i.guild, 'products', 1000);
    await log(i.guild, 'ogolne', 'Nowa Gra', [ui.row('Gra', ui.code(p.name)), ui.row('Kategoria', ui.code(kat.name)), ui.row('Cena', ui.code(ui.zl(p.priceGr))), steamGr ? ui.row('Steam', ui.code(ui.zl(steamGr))) : null, ui.row('Kto', `<@${i.user.id}>`)]);
    return i.editReply(ui.forEdit(ODP(`**Dodano** ${ui.code(p.name)} za ${ui.code(ui.zl(p.priceGr))}${steamGr ? ` (Steam: ${ui.zl(steamGr)})` : ''}.`)));
  }

  // rekrutacja
  if (akcja === 'rekSel') {
    const id = i.values[0];
    const g = await Guild.findOne({ guildId: i.guildId }, { recruitmentClosed: 1 }).lean();
    const byla = (g?.recruitmentClosed || []).includes(id);
    await Guild.updateOne({ guildId: i.guildId }, byla ? { $pull: { recruitmentClosed: id } } : { $addToSet: { recruitmentClosed: id } }, { upsert: true });
    registry.refreshSoon(i.guild, 'recruitment', 500);
    const p = config.recruitment.positions.find((x) => x.id === id);
    return i.update(ui.forEdit(ODP(`Stanowisko **${p?.name || id}** jest teraz ${byla ? '__otwarte__' : '__zamknięte__'}.`)));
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
