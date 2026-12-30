// 🍂 LeafCode︲KOLEJKA PROJEKTÓW (#kolejka-projektów): ile projektów jest w realizacji, ile miejsc zostało i średni czas z ostatnich zamówień.
// Wszystko liczy się z ticketów w bazie, a panel odświeża się po każdej zmianie. „Sprawdź swój projekt” pokazuje klientowi jego miejsce w kolejce.
// Limit projektów ustawia właściciel (Panel ownera → „Kolejka projektów”). Zapełniona kolejka nie blokuje zamówień – klient dostaje tylko informację.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');
const { Ticket, Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.queue;
const Q = config.queue;
const ZAKUPY = config.tickets.types.filter((t) => t.order).map((t) => t.id);
const SREDNIA_Z = 20; // średni czas z tylu ostatnich projektów
const projekty = (n) => ui.odm(n, 'projekt', 'projekty', 'projektów');

// projekt w realizacji = otwarte zamówienie albo zaakceptowana wycena, w kolejności złożenia
const aktywne = (guildId) => Ticket.find({ guildId, status: 'open', realizedAt: null, $or: [{ type: 'zamowienie' }, { type: 'wycena', priceGr: { $gt: 0 }, method: { $ne: '' } }] }, { userId: 1, channelId: 1, product: 1, createdAt: 1 }).sort({ createdAt: 1, _id: 1 }).lean();
const limit = (guildId) => ustawienia.wez(guildId, 'queueMax');
async function sredni(guildId) {
  const lista = await Ticket.find({ guildId, type: { $in: ZAKUPY }, realizedAt: { $ne: null }, refundedAt: null }, { createdAt: 1, realizedAt: 1 }).sort({ realizedAt: -1 }).limit(SREDNIA_Z).lean();
  return lista.length < 3 ? 0 : lista.reduce((n, t) => n + (t.realizedAt - t.createdAt), 0) / lista.length; // z jednego czy dwóch projektów średnia nic nie mówi
}
const stanKolejki = (n, max, stop) => (stop ? 'closed' : max && n >= max ? 'full' : max && n >= max * Q.low ? 'low' : 'ok');
const IKONY = { ok: 'tak', low: 'zegar', full: 'nie', closed: 'klodka' };

registry.register('queue', async (guild) => {
  const [lista, czas, stop] = await Promise.all([aktywne(guild.id), sredni(guild.id), Guild.exists({ guildId: guild.id, ordersClosed: true })]);
  const max = limit(guild.id);
  const stan = stanKolejki(lista.length, max, stop);
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.zaczepka(TX, 'zegar', [
        ui.row(TX.state, ui.code(TX.states[stan]), e(IKONY[stan])),
        ui.row(TX.active, ui.code(max ? `${lista.length}/${max}` : lista.length), e('kod')),
        max && !stop ? ui.row(TX.free, ui.code(Math.max(0, max - lista.length)), e('kalendarz')) : null,
        czas ? ui.row(TX.avg, ui.code(ui.trwanie(czas)), e('zegar')) : null,
      ].filter(Boolean).join('\n')),
    ],
    rows: [ui.buttons(ui.button('kj:moje', TX.button, e('lupa')))],
    banner: 'queue',
    footer: TX.title,
  });
});
const odswiez = (guild) => registry.refreshSoon(guild, 'queue', 3000);
// informacja dla klienta po złożeniu zamówienia (null = jest miejsce)
async function dopisek(guild) {
  const max = limit(guild.id);
  return max && (await aktywne(guild.id)).length > max ? TX.full : null;
}

async function moje(i) {
  await i.deferReply({ flags: ui.EPH });
  const lista = (await aktywne(i.guildId)).map((t, n) => ({ ...t, nr: n + 1 })).filter((t) => t.userId === i.user.id);
  if (!lista.length) {
    const url = ids.channelUrl(i.guildId, 'products');
    return i.editReply(ui.forReply(ui.notice(TX.none, 'info', TX.title, url ? [ui.buttons(ui.linkButton(url, config.texts.products.title, e('koszyk')))] : [])));
  }
  return i.editReply(ui.forReply(ui.panel({
    title: TX.mine,
    icon: 'zegar',
    blocks: lista.map((t) => [ui.row('Projekt', ui.code(t.product), e('folder')), ui.row(TX.place, ui.code(t.nr), e('statystyki')), ui.row('Ticket', `<#${t.channelId}>`, e('ticket'))].join('\n')).flatMap((b, n) => (n ? ['sep', b] : [b])),
    ephemeral: true,
  })));
}

// ───────────── PANEL OWNERA ─────────────
const okienko = (guildId) => ui.modal('kj:maxM', TX.title, [{ id: 'max', label: TX.max, description: TX.maxHelp, placeholder: 'np. 12', value: String(limit(guildId)), max: 3 }]);
async function zapisz(i) {
  if (!ids.isBoss(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  const wpis = String(ui.wartosc(i, 'max')).trim();
  const n = /^\d{1,3}$/.test(wpis) ? Number(wpis) : -1;
  if (n < 0 || n > 500) return i.reply(ui.notice(TX.bad, 'err'));
  const bylo = limit(i.guildId);
  await i.deferReply({ flags: ui.EPH });
  await ustawienia.ustaw(i.guildId, 'queueMax', n);
  odswiez(i.guild);
  const txt = (x) => ui.code(x ? projekty(x) : 'Bez limitu');
  if (n !== bylo) await log(i.guild, 'serwer', TX.title, [ui.row(TX.max, `${txt(bylo)} ➜ ${txt(n)}`, e('statystyki')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return i.editReply(ui.forReply(ui.notice(ui.fill(TX.saved, { n: txt(n) }))));
}

async function handle(i) {
  if (i.customId === 'kj:moje') return moje(i);
  if (i.customId === 'kj:maxM') return zapisz(i);
  return null;
}

module.exports = { name: 'kolejka projektów', prefix: 'kj', handle, odswiez, dopisek, okienko, aktywne };
