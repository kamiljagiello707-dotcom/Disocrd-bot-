// 💙 kxnto™︲PANEL OWNERA (tylko właściciel): zarobki sprzedawców i studia (dzisiaj / 7 dni / 30 dni / łącznie), zarobki per usługa,
// historia wpłat (LTC z linkiem do TXID i ręczne) + ustawienia bez grzebania w plikach: adres LTC, opłaty sprzedawców, Nasza Strona.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ltc = require('../services/ltc.js');
const sellers = require('../services/sellers.js');
const site = require('./site.js');
const { Sale, Settlement, Seller, Guild, LtcPayment, Payout } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const zl_ = (n) => ui.odm(n, 'zlecenie', 'zlecenia', 'zleceń');
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Panel Ownera');
const adresLtc = async (guildId) => (await Guild.findOne({ guildId }, { ltcAddress: 1 }).lean())?.ltcAddress || config.ltc.address || '';

async function sumy(guildId, od) {
  const filtr = { guildId, ...(od ? { createdAt: { $gte: od } } : {}) };
  const [s] = await Sale.aggregate([{ $match: filtr }, { $group: { _id: null, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, oplata: { $sum: '$shopGr' }, n: { $sum: 1 } } }]);
  const [z] = await Settlement.aggregate([{ $match: filtr }, { $group: { _id: null, gr: { $sum: '$shopGr' } } }]);
  const [w] = await Payout.aggregate([{ $match: { guildId, status: 'paid', ...(od ? { updatedAt: { $gte: od } } : {}) } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]);
  return { obrot: s?.obrot || 0, zarobek: s?.zarobek || 0, oplata: s?.oplata || 0, n: s?.n || 0, wplacone: z?.gr || 0, realizatorzy: w?.gr || 0 };
}

async function panelOwnera(guild) {
  const dzis = await sumy(guild.id, ui.poczatekDnia());
  const [dlug] = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: null, gr: { $sum: '$shopGr' } } }]);
  const { pct, minGr } = await sellers.oplaty(guild.id);
  const adr = await adresLtc(guild.id);
  return ui.panel({
    title: 'Panel Ownera',
    blocks: [
      [
        ui.quote(`**Ciekawi Cię** ile __zarobiło studio__, a ile **sprzedawcy**? Albo chcesz **zmienić** ustawienia ${ui.marka()} bez __grzebania w kodzie__?`, e('crown')),
        '',
        ui.row('Dzisiaj', `${ui.code(zl_(dzis.n))} ${ui.code(ui.zl(dzis.obrot))}`),
        ui.row('Do Odebrania', ui.code(ui.zl(dlug?.gr || 0))),
        ui.row('Opłata Sprzedawców', ui.code(`${pct}% (min. ${ui.zl(minGr)})`)),
        ui.row('Adres LTC', ui.code(ltc.czyAdres(adr) ? `${adr.slice(0, 8)}…${adr.slice(-6)}` : 'Nie Ustawiony')),
        '',
        ui.cta('**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!'),
      ].join('\n'),
    ],
    rows: [
      ui.select('on:opt', 'Wybierz opcję którą jesteś zainteresowany...', [
        { label: 'Zarobki Studia', value: 'studio', emoji: e('chart') },
        { label: 'Zarobki Sprzedawców', value: 'sprz', emoji: e('users') },
        { label: 'Zarobki Per Usługa', value: 'uslugi', emoji: e('puzzle') },
        { label: 'Historia Wpłat', value: 'wplaty', emoji: e('scroll') },
        { label: 'Ustawienia Rozliczeń', value: 'oplaty', emoji: e('settings') },
        { label: 'Adres LTC', value: 'ltc', emoji: e('ltc') },
        { label: 'Nasza Strona', value: 'strona', emoji: e('site') },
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
    { $group: { _id: '$sellerId', n: { $sum: 1 }, zarobek: { $sum: '$profitGr' }, dlug: { $sum: { $cond: ['$settled', 0, '$shopGr'] } }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', od30] }, '$profitGr', 0] } } } },
    { $sort: { zarobek: -1 } },
    { $limit: 12 },
  ]);
  if (!lista.length) return ODP('**Pusto!** Jeszcze nikt __nie oddał__ projektu.', 'info');
  const aktywni = new Set((await Seller.find({ guildId: guild.id, active: true }, { userId: 1 }).lean()).map((s) => s.userId));
  const linie = lista.map((r, n) => `${ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}>${aktywni.has(r._id) ? '' : ` ${ui.code('były')}`} - ${ui.code(ui.zl(r.zarobek))} ${ui.code(zl_(r.n))}`)}\n> -# ${ui.S('ㅤ')}30 dni: ${ui.code(ui.zl(r.mies))} . do zapłaty: ${ui.code(ui.zl(r.dlug))}`);
  return ui.panel({ title: 'Zarobki Sprzedawców', blocks: [linie.join('\n')], ephemeral: true, footer: 'Panel Ownera' });
}

async function zarobkiStudia(guild) {
  const okresy = [['Dzisiaj', ui.poczatekDnia()], ['7 Dni', new Date(Date.now() - 7 * DZIEN)], ['30 Dni', new Date(Date.now() - 30 * DZIEN)], ['Łącznie', null]];
  const bloki = [];
  for (const [nazwa, od] of okresy) {
    const s = await sumy(guild.id, od);
    if (bloki.length) bloki.push('sep');
    bloki.push([ui.sekcja(e('chart'), `${nazwa}:`), ui.row('Obrót', `${ui.code(ui.zl(s.obrot))} ${ui.code(zl_(s.n))}`), ui.row('Zarobek Sprzedawców', ui.code(ui.zl(s.zarobek))), ui.row('Opłaty Dla Studia', `${ui.code(ui.zl(s.oplata))} ${ui.code(`wpłacone ${ui.zl(s.wplacone)}`)}`), s.realizatorzy ? ui.row('Wypłaty Realizatorów', ui.code(ui.zl(s.realizatorzy))) : null].filter(Boolean).join('\n'));
  }
  return ui.panel({ title: 'Zarobki Studia', blocks: bloki, ephemeral: true, footer: 'Panel Ownera' });
}

async function perUsluga(guild) {
  const od30 = new Date(Date.now() - 30 * DZIEN);
  const lista = await Sale.aggregate([
    { $match: { guildId: guild.id } },
    { $group: { _id: '$kind', n: { $sum: 1 }, obrot: { $sum: '$amountGr' }, oplata: { $sum: '$shopGr' }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', od30] }, '$amountGr', 0] } } } },
    { $sort: { obrot: -1 } },
  ]);
  if (!lista.length) return ODP('**Pusto!** Pierwsze zlecenie __dopiero przed nami__.', 'info');
  const bloki = [];
  lista.forEach((r, n) => {
    const t = config.tickets.types.find((x) => x.id === r._id);
    if (n) bloki.push('sep');
    bloki.push([ui.sekcja(e(t?.emoji || 'puzzle'), `${t?.label || 'Inne'}:`), ui.row('Obrót', `${ui.code(ui.zl(r.obrot))} ${ui.code(zl_(r.n))}`), ui.row('Ostatnie 30 Dni', ui.code(ui.zl(r.mies))), ui.row('Dla Studia', ui.code(ui.zl(r.oplata)))].join('\n'));
  });
  return ui.panel({ title: 'Zarobki Per Usługa', blocks: bloki, ephemeral: true, footer: 'Panel Ownera' });
}

async function historiaWplat(guild) {
  const lista = await Settlement.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(15).lean();
  const czeka = await LtcPayment.countDocuments({ guildId: guild.id, status: 'checking' });
  if (!lista.length && !czeka) return ODP('**Brak wpłat** - __jeszcze__!', 'info');
  const linie = lista.map((s) => ui.li(`<@${s.sellerId}> - ${ui.code(ui.zl(s.shopGr))} ${ui.code(s.method)}${s.txid ? ` [${ui.code('TXID')}](${config.ltc.explorer}${s.txid})` : ''} ${ui.ts(s.createdAt)}`));
  return ui.panel({ title: 'Historia Wpłat', blocks: [linie.join('\n'), czeka ? ui.cta(`Czeka na **potwierdzenie** w blockchainie: ${ui.code(ui.odm(czeka, 'przelew', 'przelewy', 'przelewów'))}`) : null].filter(Boolean), ephemeral: true, footer: 'Panel Ownera' });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isOwner(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'ltc') await i.showModal(ui.modal('on:ltcM', 'Adres LTC', [{ id: 'adres', label: 'Adres LTC Do Rozliczeń', placeholder: 'ltc1... albo L... / M...', value: await adresLtc(i.guildId), max: 70 }]));
    else if (v === 'oplaty') {
      const { pct, minGr } = await sellers.oplaty(i.guildId);
      await i.showModal(ui.modal('on:oplatyM', 'Ustawienia Rozliczeń', [{ id: 'pct', label: 'Opłata Sprzedawców (% Zarobku)', value: String(pct), max: 5 }, { id: 'min', label: 'Minimalna Opłata (Zł)', value: (minGr / 100).toFixed(2), max: 8 }]));
    } else if (v === 'strona') await i.showModal(ui.modal('on:stronaM', 'Nasza Strona', [{ id: 'url', label: 'Adres Strony (Puste = Brak)', placeholder: 'https://...', value: (await site.url(i.guildId)) || '', required: false, max: 300 }]));
    else {
      await i.deferReply({ flags: ui.EPH });
      const widoki = { studio: zarobkiStudia, sprz: zarobkiSprzedawcow, uslugi: perUsluga, wplaty: historiaWplat };
      await i.editReply(ui.forEdit(await widoki[v](i.guild)));
    }
    return registry.reset(i, 'owner');
  }
  if (akcja === 'ltcM') {
    const adr = ui.wartosc(i, 'adres').trim();
    if (!ltc.czyAdres(adr)) return i.reply(ODP('To **nie wygląda** na adres __Litecoin__ (ltc1…, L…, M…)!', 'err'));
    await Guild.updateOne({ guildId: i.guildId }, { ltcAddress: adr }, { upsert: true });
    await log(i.guild, 'finanse', 'Nowy Adres LTC', [ui.row('Adres', ui.code(adr)), ui.row('Ustawił', `<@${i.user.id}>`)], { user: i.user });
    registry.refreshSoon(i.guild, 'owner', 500);
    return i.reply(ODP(`**Zapisane!** Sprzedawcy płacą teraz na ${ui.code(adr)}.`));
  }
  if (akcja === 'oplatyM') {
    const pct = Math.round(Number(ui.wartosc(i, 'pct').replace(',', '.').replace('%', '').trim() || NaN) * 10) / 10;
    const minGr = ui.grosze(ui.wartosc(i, 'min'));
    if (!(pct >= 0 && pct <= 100)) return i.reply(ODP('Ups - procent wpisz __od 0 do 100__.', 'err'));
    if (minGr === null) return i.reply(ODP('Ups - minimum wpisz jak __5.00__.', 'err'));
    await Guild.updateOne({ guildId: i.guildId }, { feePct: pct, feeMinGr: minGr }, { upsert: true });
    await log(i.guild, 'finanse', 'Nowe Opłaty Sprzedawców', [ui.row('Opłata', ui.code(`${pct}%`)), ui.row('Minimum', ui.code(ui.zl(minGr))), ui.row('Ustawił', `<@${i.user.id}>`)], { user: i.user });
    registry.refreshSoon(i.guild, 'owner', 500);
    registry.refreshSoon(i.guild, 'settlements', 500);
    return i.reply(ODP(`**Zapisane!** Opłata ${ui.code(`${pct}%`)} zarobku, minimum ${ui.code(ui.zl(minGr))} - od __następnego__ zlecenia.`));
  }
  if (akcja === 'stronaM') {
    const txt = ui.wartosc(i, 'url');
    const url = txt ? site.adres(txt) : '';
    if (url === null) return i.reply(ODP('To **nie wygląda** na adres strony - wpisz np. __https://twojastrona.pl__.', 'err'));
    await Guild.updateOne({ guildId: i.guildId }, { siteUrl: url }, { upsert: true });
    registry.refreshSoon(i.guild, 'site', 500);
    await log(i.guild, 'ogolne', 'Nasza Strona', [ui.row('Adres', url || ui.code('Brak')), ui.row('Ustawił', `<@${i.user.id}>`)], { user: i.user });
    return i.reply(ODP(url ? `**Zapisane!** Przycisk na ${ids.channelMention(i.guildId, 'site', '#nasza-strona')} prowadzi teraz na ${url}` : '**Zapisane!** Przycisk pokazuje teraz __Strona już niedługo!__'));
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
