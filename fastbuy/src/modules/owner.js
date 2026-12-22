// 💧 FastBuy™︲OWNER PANEL (tylko właściciel): zarobek serwera i sprzedawców, historia rozliczeń (LTC z linkiem do TXID)
// i ustawienia rozliczeń w jednym okienku: opłata w %, minimalna opłata, adres LTC.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ltc = require('../services/ltc.js');
const sellers = require('../services/sellers.js');
const settlements = require('./settlements.js');
const { Sale, Settlement, Seller, Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
// zebrane opłaty (rozliczenia) od podanej daty
const zebrane = async (guildId, od) => (await Settlement.aggregate([{ $match: { guildId, ...(od ? { createdAt: { $gte: od } } : {}) } }, { $group: { _id: null, gr: { $sum: '$shopGr' } } }]))[0]?.gr || 0;
const doZebrania = async (guildId) => [...(await settlements.salda(guildId)).values()].reduce((a, b) => a + b, 0);

registry.register('owner', async (guild) => {
  const tx = config.texts.owner;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'crown', ui.row('Collected Today', ui.code(ui.zl(await zebrane(guild.id, ui.poczatekDnia())))), ui.row('To Collect', ui.code(ui.zl(await doZebrania(guild.id)))))],
    rows: [
      ui.select('ow:opt', tx.placeholder, [
        { label: 'Server Earnings', value: 'server', emoji: e('chart') },
        { label: 'Seller Earnings', value: 'sellers', emoji: e('users') },
        { label: 'Settlement History', value: 'history', emoji: e('scroll') },
        { label: 'Settlement Settings', value: 'settings', emoji: e('settings') },
      ]),
    ],
    banner: 'owner',
    footer: 'Owner Panel',
  });
});

async function zarobekSerwera(guild) {
  const od = (dni) => new Date(Date.now() - dni * DZIEN);
  return ui.panel({
    title: 'Server Earnings',
    blocks: [
      [
        ui.row('Today', ui.code(ui.zl(await zebrane(guild.id, ui.poczatekDnia()))), e('calendar')),
        ui.row('Last 7 Days', ui.code(ui.zl(await zebrane(guild.id, od(7)))), e('calendar')),
        ui.row('Last 30 Days', ui.code(ui.zl(await zebrane(guild.id, od(30)))), e('calendar')),
        ui.row('Total', ui.code(ui.zl(await zebrane(guild.id))), e('money')),
      ].join('\n'),
    ],
    ephemeral: true,
    footer: 'Owner Panel',
  });
}
async function zarobekSprzedawcow(guild) {
  const lista = await Sale.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$sellerId', n: { $sum: 1 }, zarobek: { $sum: '$profitGr' } } }, { $sort: { zarobek: -1 } }, { $limit: 15 }]);
  if (!lista.length) return ODP('There are **no** completed purchases __yet__.', 'info', 'Seller Earnings');
  const aktywni = new Set((await Seller.find({ guildId: guild.id, active: true }, { userId: 1 }).lean()).map((s) => s.userId));
  return ui.panel({ title: 'Seller Earnings', blocks: [lista.map((r, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}> ${ui.code(ui.zl(r.zarobek))} ${ui.code(sellers.zakupy(r.n))}${aktywni.has(r._id) ? '' : ` ${ui.code('Former')}`}`)).join('\n')], ephemeral: true, footer: 'Owner Panel' });
}
async function historia(guild) {
  const lista = await Settlement.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(15).lean();
  if (!lista.length) return ODP('There are **no** settlements __yet__.', 'info', 'Settlement History');
  return ui.panel({
    title: 'Settlement History',
    blocks: [lista.map((s) => ui.li(`<@${s.sellerId}> ${ui.code(ui.zl(s.shopGr))} ${s.txid ? `[${ui.code(s.method)}](${config.ltc.explorer}${s.txid})` : ui.code(s.method)} ${ui.ts(s.createdAt)}`, e(s.txid ? 'ltc' : 'arrow'))).join('\n')],
    ephemeral: true,
    footer: 'Owner Panel',
  });
}

const WIDOKI = { server: zarobekSerwera, sellers: zarobekSprzedawcow, history: historia };
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isOwner(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'settings') {
      const { pct, minGr } = await sellers.oplaty(i.guildId);
      await i.showModal(
        ui.modal('ow:setM', 'Settlement Settings', [
          { id: 'pct', label: "Server Fee (% Of The Seller's Profit)", value: pct, placeholder: 'e.g. 20', max: 5 },
          { id: 'min', label: `Minimum Fee (${config.currency})`, value: (minGr / 100).toFixed(2), placeholder: 'e.g. 5.00', max: 10 },
          { id: 'ltc', label: 'LTC Address (Optional)', value: await settlements.adres(i.guildId), placeholder: 'ltc1... / L... / M...', required: false, max: 70 },
        ]),
      );
    } else if (WIDOKI[v]) {
      await i.deferReply({ flags: ui.EPH });
      await i.editReply(ui.forEdit(await WIDOKI[v](i.guild)));
    }
    return registry.reset(i, 'owner');
  }
  if (akcja !== 'setM') return null;
  const wpis = ui.wartosc(i, 'pct').replace(',', '.').replace('%', '').trim();
  const pct = Math.round(Number(wpis || NaN) * 10) / 10;
  const minGr = ui.grosze(ui.wartosc(i, 'min'));
  const adr = ui.wartosc(i, 'ltc').trim();
  if (!(pct >= 0 && pct <= 100)) return i.reply(ODP('Please enter a **percentage** between __0 and 100__.', 'err'));
  if (minGr === null) return i.reply(ODP('Please enter the **minimum fee** as a number, e.g. __5.00__.', 'err'));
  if (adr && !ltc.czyAdres(adr)) return i.reply(ODP('Please enter a valid **LTC address** (__ltc1..., L... or M...__).', 'err'));
  await Guild.updateOne({ guildId: i.guildId }, { feePct: pct, feeMinGr: minGr, ltcAddress: adr }, { upsert: true });
  await log(i.guild, 'finanse', 'Settlement Settings Changed', [ui.row('Server Fee', ui.code(`${pct}%`), e('dolar')), ui.row('Minimum Fee', ui.code(ui.zl(minGr)), e('money')), adr ? ui.row('LTC Address', ui.code(adr), e('ltc')) : null, ui.row('Changed By', `<@${i.user.id}>`, e('crown'))], { user: i.user });
  for (const k of ['owner', 'settlements', 'admin']) registry.refreshSoon(i.guild, k, 500);
  return i.reply(ODP('**Settlement settings** have been __saved__.', 'ok', 'Settlement Settings'));
}

// liczby na panelu odświeżają się same co 10 min
const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'owner');
}

module.exports = { name: 'panel właściciela', prefix: 'ow', handle, tick };
