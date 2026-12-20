// 🐼 PandaShop︲PANEL SPRZEDAWCY: limit i prowizja do zapłaty, historia sprzedaży (tryb, kasa, zarobek), Zapłać Prowizję
// (LTC + TXID albo Zgłoś Wpłatę ze screenem), ranking. Pilnowanie nicku „Nick [30]” – zdarzenie guildMemberUpdate (services/sellers.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const kasa = require('../services/kasa.js');
const { Seller, Sale, Settlement, LegitCheck } = require('../db/models');

const { e } = ui;

async function panelSprzedawcy() {
  return ui.panel({
    title: 'Panel Sprzedawcy',
    blocks: [
      [
        ui.quote(`**Ile już** zarobiłeś na __kasce__? **Sprawdź** swój limit, sprzedaż i __prowizję__ do zapłaty!`, e('money')),
        '',
        ui.cta('**Wybierz** opcję którą __jesteś zainteresowany__, **poniżej**!'),
      ].join('\n'),
    ],
    rows: [
      ui.select('sp:opt', 'Wybierz opcję którą jesteś zainteresowany...', [
        { label: 'Moje Statystyki', value: 'staty', emoji: e('chart') },
        { label: 'Historia Sprzedaży', value: 'historia', emoji: e('scroll') },
        { label: 'Zapłać Prowizję', value: 'zaplac', emoji: e('ltc') },
        { label: 'Ranking Sprzedawców', value: 'ranking', emoji: e('crown') },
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
  const [wszystko] = await Sale.aggregate([{ $match: { guildId: guild.id, sellerId: userId } }, { $group: { _id: null, n: { $sum: 1 }, kasa: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' } } }]);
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
          ui.row('Twój Procent', ui.code(`${await sellers.procentDla(guild, userId)}% dla sklepu`)),
          ui.row('Prowizja Do Zapłaty', `${ui.code(ui.zl(shopGr))} ${ui.code(ui.pasek(s?.limitGr ? shopGr / s.limitGr : 0))}`),
          ui.row('Nierozliczone Zamówienia', `${ui.code(ile)} ${ui.code(ui.zl(obrotGr))}`),
        ].join('\n'),
        thumbnail: member?.displayAvatarURL({ size: 256 }),
      },
      [
        ui.row('Sprzedaż Dzisiaj', ui.code(dzis)),
        ui.row('Sprzedaż Łącznie', ui.code(`${wszystko?.n || 0} • ${ui.zl(wszystko?.kasa || 0)}`)),
        ui.row('Twój Zarobek Łącznie', ui.code(ui.zl(wszystko?.zarobek || 0))),
        ui.row('Legit Checki', ui.code(lc)),
        ui.row('Ostatnia Wpłata', ost ? `${ui.code(ui.zl(ost.shopGr))} ${ui.code(ost.method || 'Ręcznie')} ${ui.ts(ost.createdAt)}` : ui.code('Jeszcze nie było')),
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
    const linie = lista.map((x) => ui.li(`${ui.code(x.kasa ? `${kasa.krotka(x.kasa)} ${x.tryb}` : x.product)} ${ui.code(ui.zl(x.amountGr))} ${ui.code(`zarobek ${ui.zl(x.profitGr)}`)} ${x.settled ? ui.code('zapłacone') : ui.code(`prowizja ${ui.zl(x.shopGr)}`)} ${ui.ts(x.createdAt)}`));
    await i.reply(ui.panel({ title: 'Historia Sprzedaży', blocks: [linie.length ? linie.join('\n') : ui.quote('**Pusto!** Przejmij pierwszy __ticket zakupu__ i lecimy!', e('scroll'))], ephemeral: true, footer: 'Panel Sprzedawcy' }));
  }
  if (v === 'zaplac') {
    const { shopGr, ile } = await sellers.saldo(i.guildId, i.user.id);
    if (!ile) await i.reply(ui.notice('**Nie masz nic** do zapłaty - __czysto__!', 'info', 'Zapłać Prowizję'));
    else
      await i.reply(
        ui.panel({
          title: 'Zapłać Prowizję',
          blocks: [ui.quote(`**Do zapłaty:** ${ui.code(ui.zl(shopGr))} za ${ui.code(`${ile} zam.`)} - **zapłać** i lecimy dalej!`, e('ltc')), 'sep', ui.cta('**LTC:** najpierw **Zapłać LTC**, potem __Podaj TXID__. **Inna metoda:** __Zgłoś Wpłatę__ ze screenem!')],
          rows: ui.stack(ui.button('st:ltc', 'Zapłać LTC', e('ltc')), ui.button('st:txid', 'Podaj TXID', e('search')), ui.button('st:wplata', 'Zgłoś Wpłatę', e('money'))),
          ephemeral: true,
          footer: 'Rozliczenia',
        }),
      );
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
