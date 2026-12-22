// 💧 FastBuy™︲SELLER PANEL: Payment Details (bot wkleja je na tickecie jednym kliknięciem), My Statistics, Open Purchases,
// My Offer (widać ją na #verified-sellers), Time Off i Request Time Off.
// Nicku „Colaq [LIMIT 20]” pilnuje guildMemberUpdate (services/sellers.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const paydata = require('../services/paydata.js');
const vacations = require('./vacations.js');
const { ZAKUPY } = require('./tickets.js');
const { Sale, Seller, Ticket } = require('../db/models');

const { e } = ui;
const MIESIAC = 30 * 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('seller', async () => {
  const tx = config.texts.seller;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'person')],
    rows: [
      ui.select('sp:opt', tx.placeholder, [
        { label: 'Payment Details', value: 'data', emoji: e('card') },
        { label: 'My Statistics', value: 'stats', emoji: e('chart') },
        { label: 'Open Purchases', value: 'open', emoji: e('bag') },
        { label: 'My Offer', value: 'offer', emoji: e('pencil') },
        { label: 'Time Off', value: 'off', emoji: e('calendar') },
        { label: 'Request Time Off', value: 'offNew', emoji: e('palm') },
      ]),
    ],
    banner: 'seller',
    footer: 'Seller Panel',
  });
});

// dane do płatności: podgląd + zmiana
async function widokDanych(i) {
  const d = await paydata.pobierz(i.guildId, i.user.id);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Payment Details',
    blocks: [ui.zaczepka({ body: sa ? '**Clients** will receive the following __payment details__.' : 'You have **no saved** payment details __yet__.' }, 'card', sa ? paydata.wiersze(d) : null)],
    rows: [ui.buttons(ui.button('sp:data', sa ? 'Edit Details' : 'Add Details', e('pencil')))],
    ephemeral: true,
  });
}

// zarobek, ostatnie 30 dni, liczba zakupów i saldo (też na karcie sprzedawcy w Admin Panel)
async function wierszeStatow(guildId, userId) {
  const { doZaplatyGr } = await sellers.saldo(guildId, userId);
  const [w] = await Sale.aggregate([
    { $match: { guildId, sellerId: userId } },
    { $group: { _id: null, n: { $sum: 1 }, zarobek: { $sum: '$profitGr' }, mies: { $sum: { $cond: [{ $gte: ['$createdAt', new Date(Date.now() - MIESIAC)] }, '$profitGr', 0] } } } },
  ]);
  return [
    ui.row('Total Earned', ui.code(ui.zl(w?.zarobek)), e('money')),
    ui.row('Last 30 Days', ui.code(ui.zl(w?.mies)), e('calendar')),
    ui.row('Completed Purchases', ui.code(w?.n || 0), e('bag')),
    doZaplatyGr ? ui.row('Outstanding Balance', ui.code(ui.zl(doZaplatyGr)), e('dolar')) : null,
  ].filter(Boolean);
}
const staty = async (i) => ui.panel({ title: 'My Statistics', blocks: [{ text: (await wierszeStatow(i.guildId, i.user.id)).join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });

// zakupy, które sprzedawca ma teraz przejęte
async function otwarte(i) {
  const lista = await Ticket.find({ guildId: i.guildId, claimedBy: i.user.id, status: 'open', type: { $in: ZAKUPY } }).sort({ createdAt: 1 }).limit(15).lean();
  if (!lista.length) return ODP('You have **no** open __purchases__.', 'info', 'Open Purchases');
  return ui.panel({ title: 'Open Purchases', blocks: [lista.map((t) => ui.li([`<#${t.channelId}>`, ui.code(ui.tnij(t.product || 'Purchase', 50)), t.priceGr ? ui.code(ui.zl(t.priceGr)) : ''].filter(Boolean).join(' '))).join('\n')], ephemeral: true });
}

const WIDOKI = { data: widokDanych, stats: staty, open: otwarte, off: (i) => vacations.widok(i.guild, i.user) };
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  // dane do płatności zapisuje też obsługa, która przejmuje zakupy
  if (!ids.isSeller(i.member) && !(['data', 'dataM'].includes(akcja) && ids.isStaff(i.member))) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  if (akcja === 'data') return i.showModal(paydata.okienko('sp:dataM', await paydata.pobierz(i.guildId, i.user.id)));
  if (akcja === 'dataM') {
    await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
    return i.reply(ODP('**Your payment details** have been __saved__.', 'ok', 'Payment Details'));
  }
  if (akcja === 'offerM') {
    const s = await Seller.findOneAndUpdate({ guildId: i.guildId, userId: i.user.id, active: true }, { offer: ui.tnij(ui.clean(ui.wartosc(i, 'offer')), 100) }, { new: true }).lean();
    if (!s) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
    registry.refreshSoon(i.guild, 'sellers', 1000);
    return i.reply(ODP('**Your offer** has been __updated__.', 'ok', 'My Offer'));
  }
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  if (v === 'offNew') await i.showModal(vacations.okienko());
  else if (v === 'offer') {
    const s = await sellers.aktywny(i.guildId, i.user.id);
    if (s) await i.showModal(ui.modal('sp:offerM', 'My Offer', [{ id: 'offer', label: 'What Do You Sell? (Public)', placeholder: 'e.g. Discord Nitro, game keys', value: s.offer, max: 100, required: false }]));
    else await i.reply(ODP(config.texts.errors.noSeller, 'err'));
  } else if (WIDOKI[v]) {
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forEdit(await WIDOKI[v](i)));
  }
  return registry.reset(i, 'seller');
}

module.exports = { name: 'panel sprzedawcy', prefix: 'sp', handle, wierszeStatow, onReady: sellers.onReady, events: { guildMemberUpdate: sellers.guildMemberUpdate } };
