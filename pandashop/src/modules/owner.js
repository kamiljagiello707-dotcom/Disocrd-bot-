// 🐼 PandaShop︲PANEL OWNERA (tylko właściciel): ile zarobili sprzedawcy i ile wpadło do sklepu – dzisiaj / 7 dni / 30 dni / łącznie,
// sprzedaż per tryb (ile kasy poszło), historia wpłat (LTC z linkiem do TXID i ręczne), topka sprzedawców, ustawienia LTC.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ltc = require('../services/ltc.js');
const kasa = require('../services/kasa.js');
const { Sale, Settlement, Seller, Guild, LtcPayment } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Panel Ownera');

async function sumy(guildId, od) {
  const filtr = { guildId, ...(od ? { createdAt: { $gte: od } } : {}) };
  const [s] = await Sale.aggregate([{ $match: filtr }, { $group: { _id: null, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, prowizja: { $sum: '$shopGr' }, n: { $sum: 1 } } }]);
  const [z] = await Settlement.aggregate([{ $match: filtr }, { $group: { _id: null, kasa: { $sum: '$shopGr' } } }]);
  return { obrot: s?.obrot || 0, zarobek: s?.zarobek || 0, prowizja: s?.prowizja || 0, n: s?.n || 0, wplacone: z?.kasa || 0 };
}

async function panelOwnera(guild) {
  const dzis = await sumy(guild.id, ui.poczatekDnia());
  const [dlug] = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: null, kasa: { $sum: '$shopGr' } } }]);
  const adr = (await Guild.findOne({ guildId: guild.id }, { ltcAddress: 1 }).lean())?.ltcAddress || config.ltc.address;
  return ui.panel({
    title: 'Panel Ownera',
    blocks: [
      ui.quote(`**Ile zarobili** __sprzedawcy__, a **ile wpadło** do ${ui.marka()}? Wszystko **w jednym miejscu**!`, e('crown')),
      'sep',
      [
        ui.row('Dzisiaj', `${ui.code(`${dzis.n} zam.`)} ${ui.code(ui.zl(dzis.obrot))}`),
        ui.row('Prowizja Dzisiaj', ui.code(ui.zl(dzis.prowizja))),
        ui.row('Do Odebrania', ui.code(ui.zl(dlug?.kasa || 0))),
        ui.row('Adres LTC', ui.code(ltc.czyAdres(adr) ? `${adr.slice(0, 8)}…${adr.slice(-6)}` : 'Nie ustawiony')),
      ].join('\n'),
      'sep',
      ui.cta(`**Wybierz** opcję __**poniżej**__. Liczby odświeżają się same ${ui.ts(ui.now())}.`),
    ],
    rows: [
      ui.select('on:opt', 'Co chcesz sprawdzić?', [
        { label: 'Zarobki Sprzedawców', value: 'sprz', emoji: e('users') },
        { label: 'Zarobki Sklepu', value: 'sklep', emoji: e('chart') },
        { label: 'Sprzedaż Per Tryb', value: 'tryby', emoji: e('pickaxe') },
        { label: 'Historia Wpłat', value: 'wplaty', emoji: e('scroll') },
        { label: 'Top Sprzedawców', value: 'top', emoji: e('medal') },
        { label: 'Ustawienia LTC', value: 'ltc', emoji: e('ltc') },
      ]),
    ],
    banner: 'owner',
    footer: 'Panel Ownera',
  });
}
registry.register('owner', panelOwnera);

async function zarobkiSprzedawcow(guild) {
  const od30 = new Date(Date.now() - 30 * DZIEN);
  const lista = await Sale.aggregate([
    { $match: { guildId: guild.id } },
    { $group: { _id: '$sellerId', n: { $sum: 1 }, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, prowizja: { $sum: '$shopGr' }, dlug: { $sum: { $cond: ['$settled', 0, '$shopGr'] } }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', od30] }, '$profitGr', 0] } } } },
    { $sort: { zarobek: -1 } },
    { $limit: 15 },
  ]);
  const aktywni = new Set((await Seller.find({ guildId: guild.id, active: true }, { userId: 1 }).lean()).map((s) => s.userId));
  const bloki = lista.map((r) =>
    [
      `> ${e('person')} ${ui.sep()} <@${r._id}>${aktywni.has(r._id) ? '' : ` ${ui.code('były')}`}`,
      ui.li(`**Zarobił:** ${ui.code(ui.zl(r.zarobek))} ${ui.code(`30 dni: ${ui.zl(r.mies)}`)}`),
      ui.li(`**Sprzedaż:** ${ui.code(`${r.n} zam.`)} ${ui.code(ui.zl(r.obrot))}`),
      ui.li(`**Prowizja Sklepu:** ${ui.code(ui.zl(r.prowizja))}${r.dlug ? ` ${ui.code(`do zapłaty ${ui.zl(r.dlug)}`)}` : ` ${ui.code('zapłacone')}`}`),
    ].join('\n'),
  );
  return ui.panel({ title: 'Zarobki Sprzedawców', blocks: bloki.length ? [bloki.join('\n\n')] : [ui.quote('**Pusto!** Jeszcze nikt __nic nie sprzedał__.', e('info'))], ephemeral: true, footer: 'Panel Ownera' });
}

async function zarobkiSklepu(guild) {
  const okresy = [
    ['Dzisiaj', ui.poczatekDnia()],
    ['7 Dni', new Date(Date.now() - 7 * DZIEN)],
    ['30 Dni', new Date(Date.now() - 30 * DZIEN)],
    ['Łącznie', null],
  ];
  const bloki = [];
  for (const [nazwa, od] of okresy) {
    const s = await sumy(guild.id, od);
    bloki.push(
      [
        ui.sekcja(e('chart'), `${nazwa}:`),
        ui.row('Obrót', `${ui.code(ui.zl(s.obrot))} ${ui.code(`${s.n} zam.`)}`),
        ui.row('Zarobki Sprzedawców', ui.code(ui.zl(s.zarobek))),
        ui.row('Prowizja Sklepu', ui.code(ui.zl(s.prowizja))),
        ui.row('Wpłacone', ui.code(ui.zl(s.wplacone))),
      ].join('\n'),
    );
  }
  return ui.panel({ title: 'Zarobki Sklepu', blocks: [bloki.join('\n')], ephemeral: true, footer: 'Panel Ownera' });
}

async function sprzedazTrybow(guild) {
  const od30 = new Date(Date.now() - 30 * DZIEN);
  const lista = await Sale.aggregate([
    { $match: { guildId: guild.id } },
    { $group: { _id: '$tryb', n: { $sum: 1 }, kasa: { $sum: '$kasa' }, obrot: { $sum: '$amountGr' }, prowizja: { $sum: '$shopGr' }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', od30] }, '$amountGr', 0] } } } },
    { $sort: { obrot: -1 } },
    { $limit: 15 },
  ]);
  const bloki = lista.map((r) =>
    [ui.sekcja(e('pickaxe'), `${r._id || 'Bez Trybu'}:`), ui.row('Sprzedana Kasa', ui.code(kasa.pelna(r.kasa))), ui.row('Obrót', `${ui.code(ui.zl(r.obrot))} ${ui.code(`${r.n} zam.`)}`), ui.row('30 Dni', ui.code(ui.zl(r.mies))), ui.row('Prowizja Sklepu', ui.code(ui.zl(r.prowizja)))].join('\n'),
  );
  return ui.panel({ title: 'Sprzedaż Per Tryb', blocks: bloki.length ? [bloki.join('\n')] : [ui.quote('**Pusto!** Jeszcze nikt __nic nie kupił__.', e('info'))], ephemeral: true, footer: 'Panel Ownera' });
}

async function historiaWplat(guild) {
  const lista = await Settlement.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(15).lean();
  const linie = lista.map((s) => ui.li(`<@${s.sellerId}> ${ui.code(ui.zl(s.shopGr))} ${ui.code(s.method)}${s.txid ? ` [${ui.code('TXID')}](${config.ltc.explorer}${s.txid})` : ''} ${ui.ts(s.createdAt)}`));
  const czeka = await LtcPayment.countDocuments({ guildId: guild.id, status: 'checking' });
  return ui.panel({
    title: 'Historia Wpłat',
    blocks: [linie.length ? linie.join('\n') : ui.quote('**Brak** wpłat - __jeszcze__!', e('info')), czeka ? ui.quote(`Czeka na potwierdzenie: ${ui.code(`${czeka} przelew(y) LTC`)}`, e('time')) : null].filter(Boolean),
    ephemeral: true,
    footer: 'Panel Ownera',
  });
}

async function topka(guild) {
  const top = await Sale.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$sellerId', zarobek: { $sum: '$profitGr' }, n: { $sum: 1 } } }, { $sort: { zarobek: -1 } }, { $limit: 10 }]);
  const medale = ['🥇', '🥈', '🥉'];
  return ui.panel({
    title: 'Top Sprzedawców',
    blocks: [top.length ? top.map((t, n) => ui.li(`${medale[n] || ui.code(`${n + 1}.`)} <@${t._id}> ${ui.code(ui.zl(t.zarobek))} ${ui.code(`${t.n} zam.`)}`)).join('\n') : ui.quote('**Pusto!** Topka ruszy po __pierwszej sprzedaży__.', e('medal'))],
    ephemeral: true,
    footer: 'Panel Ownera',
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isOwner(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'ltc') {
      const adr = (await Guild.findOne({ guildId: i.guildId }, { ltcAddress: 1 }).lean())?.ltcAddress || config.ltc.address;
      await i.showModal(ui.modal('on:ltcM', 'Ustawienia LTC', [{ id: 'adres', label: 'Adres LTC Do Rozliczeń', placeholder: 'ltc1... albo L... / M...', value: adr, max: 70 }]));
    } else {
      const widoki = { sprz: zarobkiSprzedawcow, sklep: zarobkiSklepu, tryby: sprzedazTrybow, wplaty: historiaWplat, top: topka };
      await i.reply(await widoki[v](i.guild));
    }
    return registry.reset(i, 'owner');
  }
  if (akcja === 'ltcM') {
    const adr = ui.wartosc(i, 'adres').trim();
    if (!ltc.czyAdres(adr)) return i.reply(ODP('To **nie wygląda** na adres __Litecoin__ (ltc1…, L…, M…)!', 'err'));
    await Guild.updateOne({ guildId: i.guildId }, { ltcAddress: adr }, { upsert: true });
    await log(i.guild, 'zarobki', 'Nowy Adres LTC', [ui.row('Adres', ui.code(adr), e('ltc')), ui.row('Ustawił', `<@${i.user.id}>`, e('crown'))], { user: i.user });
    registry.refreshSoon(i.guild, 'owner', 500);
    return i.reply(ODP(`**Zapisano!** Sprzedawcy płacą teraz na ${ui.code(adr)}.`));
  }
  return null;
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'owner');
}

module.exports = { name: 'owner', prefix: 'on', handle, tick, sumy };
