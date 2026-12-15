// 🎮 TanieGierki︲PANEL SPRZEDAWCY: limit i saldo („do oddania”), historia sprzedaży, prośba o rozliczenie (leci do administracji
// z przyciskiem „Rozlicz”), ranking. Pilnowanie nicku „Nick [30]” – zdarzenie guildMemberUpdate (services/sellers.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Seller, Sale, Settlement, LegitCheck } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const S = config.sellers;
const prosby = new Map(); // userId → czas ostatniej prośby (anty-spam)

async function panelSprzedawcy() {
  return ui.panel({
    title: 'Panel Sprzedawcy',
    blocks: [
      [
        ui.quote(`**Sprawdź** swój __limit__, **sprzedaż** i rozlicz się z nami **w jednym miejscu**!`, e('money')),
        '',
        ui.row('Twoja Prowizja', ui.code(`${S.sellerCut}% od zamówienia`)),
        ui.row('Nick Z Limitem', ui.code(ui.fill(S.nickFormat, { nick: 'Nick', limit: 30, zostalo: 30 }))),
        ui.row('Przy Pełnym Limicie', ui.code(S.blockOverLimit ? 'Brak nowych zakupów do rozliczenia' : 'Tylko przypomnienie')),
        '',
        ui.cta('**Wybierz** opcję __poniżej__ - widzisz tylko **swoje** dane!'),
      ].join('\n'),
    ],
    rows: [
      ui.select('sp:opt', 'Wybierz, co chcesz sprawdzić...', [
        { label: 'Moje Statystyki', value: 'staty', emoji: e('chart'), description: 'Limit, saldo, sprzedaż i LC' },
        { label: 'Historia Sprzedaży', value: 'historia', emoji: e('scroll'), description: 'Ostatnie zrealizowane zamówienia' },
        { label: 'Poproś O Rozliczenie', value: 'rozlicz', emoji: e('dolar'), description: 'Administracja rozliczy Twoje saldo' },
        { label: 'Ranking Sprzedawców', value: 'ranking', emoji: e('crown'), description: 'Kto sprzedał najwięcej?' },
      ]),
    ],
    banner: 'sprzedawcy',
    footer: 'Panel Sprzedawcy',
  });
}
registry.register('seller', panelSprzedawcy);

// statystyki sprzedawcy (też dla administracji)
async function staty(guild, userId) {
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  const { shopGr, obrotGr, ile } = await sellers.saldo(guild.id, userId);
  const [wszystko] = await Sale.aggregate([{ $match: { guildId: guild.id, sellerId: userId } }, { $group: { _id: null, n: { $sum: 1 }, kasa: { $sum: '$amountGr' } } }]);
  const dzis = await Sale.countDocuments({ guildId: guild.id, sellerId: userId, createdAt: { $gte: ui.poczatekDnia() } });
  const lc = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: userId });
  const ost = await Settlement.findOne({ guildId: guild.id, sellerId: userId }).sort({ createdAt: -1 }).lean();
  const member = await guild.members.fetch(userId).catch(() => null);
  return ui.panel({
    title: 'Statystyki Sprzedawcy',
    blocks: [
      {
        text: [
          ui.row('Sprzedawca', `<@${userId}>`),
          ui.row('Status', ui.code(s?.active ? 'Aktywny' : 'Nieaktywny')),
          ui.row('Limit', ui.code(ui.zl(s?.limitGr || 0))),
          ui.row('Do Oddania', `${ui.code(ui.zl(shopGr))} ${ui.code(ui.pasek(s?.limitGr ? shopGr / s.limitGr : 0))}`),
          ui.row('Twój Zarobek (Nierozliczone)', ui.code(ui.zl(obrotGr - shopGr))),
          ui.row('Nierozliczone Zamówienia', ui.code(ile)),
        ].join('\n'),
        thumbnail: member?.displayAvatarURL({ size: 256 }),
      },
      [
        ui.row('Sprzedaż Dzisiaj', ui.code(dzis)),
        ui.row('Sprzedaż Łącznie', ui.code(`${wszystko?.n || 0} • ${ui.zl(wszystko?.kasa || 0)}`)),
        ui.row('Legit Checki', ui.code(lc)),
        ui.row('Ostatnie Rozliczenie', ost ? `${ui.code(ui.zl(ost.shopGr))} ${ui.ts(ost.createdAt)}` : ui.code('Jeszcze nie było')),
      ].join('\n'),
    ],
    ephemeral: true,
    footer: 'Panel Sprzedawcy',
  });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  const s = await Seller.findOne({ guildId: i.guildId, userId: i.user.id, active: true }).lean();
  if (v !== 'ranking' && !s) {
    await i.reply(ui.notice('Nie jesteś **sprzedawcą** - limit nadaje __administracja__ w panelu admina.', 'err'));
    return registry.reset(i, 'seller');
  }
  if (v === 'staty') await i.reply(await staty(i.guild, i.user.id));
  if (v === 'historia') {
    const lista = await Sale.find({ guildId: i.guildId, sellerId: i.user.id }).sort({ createdAt: -1 }).limit(12).lean();
    const linie = lista.map((x) => ui.li(`${ui.code(x.product)} ${ui.code(ui.zl(x.amountGr))} - ${x.settled ? ui.code('rozliczone') : ui.code(`do oddania ${ui.zl(x.shopGr)}`)} ${ui.ts(x.createdAt)}`));
    await i.reply(ui.panel({ title: 'Historia Sprzedaży', blocks: [linie.length ? linie.join('\n') : ui.quote('**Pusto!** Przejmij pierwszy __ticket zakupu__ i lecimy!', e('scroll'))], ephemeral: true, footer: 'Panel Sprzedawcy' }));
  }
  if (v === 'rozlicz') {
    const { shopGr, ile } = await sellers.saldo(i.guildId, i.user.id);
    const ost = prosby.get(i.user.id) || 0;
    if (!ile) await i.reply(ui.notice('**Nie masz nic** do rozliczenia - __czysto__!', 'info', 'Rozliczenie'));
    else if (Date.now() - ost < 30 * 60 * 1000) await i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts((ost + 30 * 60 * 1000) / 1000) }), 'err'));
    else {
      prosby.set(i.user.id, Date.now());
      await log(i.guild, 'finanse', 'Prośba O Rozliczenie', [ui.row('Sprzedawca', `<@${i.user.id}>`), ui.row('Do Oddania', ui.code(ui.zl(shopGr))), ui.row('Zamówienia', ui.code(ile)), ui.row('Limit', ui.code(ui.zl(s.limitGr)))], { user: i.user, rows: [ui.buttons(ui.button(`ad:rozlicz:${i.user.id}`, 'Rozlicz Sprzedawcę', e('ok')))] });
      await i.reply(ui.notice(`**Prośba wysłana!** Do oddania: ${ui.code(ui.zl(shopGr))}. __Administracja__ odezwie się na PV albo czacie zespołu.`, 'ok', 'Rozliczenie'));
    }
  }
  if (v === 'ranking') {
    const top = await Sale.aggregate([{ $match: { guildId: i.guildId } }, { $group: { _id: '$sellerId', n: { $sum: 1 }, kasa: { $sum: '$amountGr' } } }, { $sort: { kasa: -1 } }, { $limit: 10 }]);
    const medale = ['🥇', '🥈', '🥉'];
    const linie = top.map((t, n) => ui.li(`${medale[n] || ui.code(`${n + 1}.`)} <@${t._id}> — ${ui.code(`${t.n} zamówień`)} ${ui.code(ui.zl(t.kasa))}`));
    await i.reply(ui.panel({ title: 'Ranking Sprzedawców', blocks: [linie.length ? linie.join('\n') : ui.quote('**Pusto!** Ranking ruszy po pierwszej sprzedaży.', e('crown'))], ephemeral: true, footer: 'Panel Sprzedawcy' }));
  }
  return registry.reset(i, 'seller');
}

module.exports = { name: 'sprzedawcy', prefix: 'sp', handle, staty, onReady: sellers.onReady, events: { guildMemberUpdate: sellers.guildMemberUpdate } };
