// 💧 Anatrade™︲PANEL SPRZEDAWCY: Twoje Statystyki, Twoje Zamówienia, Dyżur, Nierozliczone Sprzedaże, Historia Rozliczeń i Dane Płatnicze.
// Dyżur = rola „Na Dyżurze” na X h: przy nowym zamówieniu bot pinguje najpierw te osoby, a gdy nikt nie odpisuje – całą ekipę.
// Do tego #regulamin-sprzedawcy (moduł rules.js) i #procenty-i-limity – lista, ile zostaje u kogo i jaki ma limit (odświeża się sama).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const uslugi = require('../services/sellers.js');
const { ZAKUPY } = require('./tickets.js');
const { Seller, Sale, Settlement, Ticket, LegitCheck } = require('../db/models');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('seller', async (guild) => {
  const tx = config.texts.seller;
  const dyzury = await uslugi.naDyzurze(guild.id);
  return ui.staly({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'konto', dyzury.length ? ui.row('Teraz Na Dyżurze', dyzury.slice(0, 10).map((id) => `<@${id}>`).join(' '), e('online')) : null)],
    rows: [
      ui.select('sp:opt', tx.placeholder, [
        { label: 'Twoje Statystyki', value: 'stats', emoji: e('statystyki') },
        { label: 'Twoje Zamówienia', value: 'open', emoji: e('koszyk') },
        { label: 'Dyżur', value: 'duty', emoji: e('online') },
        { label: 'Nierozliczone Sprzedaże', value: 'sales', emoji: e('portfel') },
        { label: 'Historia Rozliczeń', value: 'history', emoji: e('paragon') },
        { label: 'Dane Płatnicze', value: 'data', emoji: e('karta') },
      ]),
    ],
    banner: 'seller',
    footer: 'Panel Sprzedawcy',
  });
});

// zarobek, sprzedaże, legit checki i saldo (też na karcie sprzedawcy w Panelu Admina)
async function wierszeStatow(guildId, userId) {
  const [{ shopGr }, s, lc, [w]] = await Promise.all([
    uslugi.saldo(guildId, userId),
    uslugi.aktywny(guildId, userId),
    LegitCheck.countDocuments({ guildId, sellerId: userId, ...LegitCheck.LICZY }),
    Sale.aggregate([{ $match: { guildId, sellerId: userId } }, { $group: { _id: null, n: { $sum: 1 }, zarobek: { $sum: { $subtract: ['$amountGr', '$shopGr'] } } } }]),
  ]);
  return [
    ui.row('Zarobek', ui.code(ui.zl(w?.zarobek || 0)), e('pieniadze')),
    ui.row('Zamówienia', ui.code(w?.n || 0), e('koszyk')),
    ui.row('Legit Checki', ui.code(lc), e('legit')),
    ui.row('Do Oddania', `${ui.code(ui.zl(shopGr))}${s ? ` z ${ui.code(ui.zl(s.limitGr))}` : ''}`, e('portfel')),
  ];
}
const staty = async (i) => ui.panel({ title: 'Twoje Statystyki', blocks: [{ text: (await wierszeStatow(i.guildId, i.user.id)).join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });

// zamówienia, które ta osoba ma teraz przejęte
async function zamowienia(i) {
  const lista = await Ticket.find({ guildId: i.guildId, claimedBy: i.user.id, status: 'open', realizedAt: null, type: { $in: ZAKUPY } }).sort({ createdAt: 1 }).limit(15).lean();
  if (!lista.length) return ODP('**Nie masz** teraz żadnych __zamówień__.', 'info', 'Twoje Zamówienia');
  return ui.panel({ title: 'Twoje Zamówienia', blocks: [lista.map((t) => ui.li([`<#${t.channelId}>`, t.product ? ui.code(ui.tnij(t.product, 60)) : '', t.priceGr ? ui.code(ui.zl(t.priceGr)) : ''].filter(Boolean).join(' '))).join('\n')], ephemeral: true });
}
// dyżur: drugie kliknięcie kończy go wcześniej
async function dyzur(i) {
  const s = await uslugi.aktywny(i.guildId, i.user.id);
  if (!s) return ODP(config.texts.errors.noSeller, 'err', 'Dyżur');
  const trwa = Boolean(s.dutyUntil && s.dutyUntil > new Date());
  if (!trwa && ids.maRole(i.member, ['vacation'])) return ODP('**Masz** teraz __urlop__ - dyżur weźmiesz po **powrocie**.', 'err', 'Dyżur');
  const doKiedy = trwa ? null : new Date(Date.now() + config.sellers.dutyH * 60 * 60 * 1000);
  if (!(await uslugi.dyzur(i.guild, i.member, doKiedy))) return ODP(config.texts.errors.notSetup, 'err', 'Dyżur');
  return ODP(trwa ? '**Dyżur** jest już __zakończony__.' : `**Masz dyżur** do ${ui.ts(doKiedy, 't')} - nowe zamówienia lecą najpierw do __Ciebie__!`, 'ok', 'Dyżur');
}
// za co jest kwota „Do Oddania”
async function sprzedaze(i) {
  const lista = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }).sort({ createdAt: -1 }).limit(15).lean();
  if (!lista.length) return ODP('**Wszystko** masz __rozliczone__!', 'info', 'Nierozliczone Sprzedaże');
  return ui.panel({
    title: 'Nierozliczone Sprzedaże',
    blocks: [lista.map((s) => ui.li(`${ui.code(ui.tnij(s.product || 'Zakup', 60))} ${ui.code(ui.zl(s.amountGr))} - oddajesz ${ui.code(ui.zl(s.shopGr))}`)).join('\n')],
    rows: [ui.buttons(ui.button('st:start', 'Rozlicz Się', e('paragon')))],
    ephemeral: true,
  });
}
async function historia(i) {
  const lista = await Settlement.find({ guildId: i.guildId, sellerId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP('**Nie masz** jeszcze żadnych __rozliczeń__.', 'info', 'Historia Rozliczeń');
  return ui.panel({ title: 'Historia Rozliczeń', blocks: [lista.map((s) => ui.li(`${ui.code(ui.zl(s.shopGr))} ${ui.code(s.method)} ${ui.ts(s.createdAt)}`)).join('\n')], ephemeral: true });
}

// ───────────── PROCENTY I LIMITY ─────────────
registry.register('percents', async (guild) => {
  const tx = config.texts.percents;
  const ogolny = await uslugi.udzial(guild.id);
  const lista = await Seller.find({ guildId: guild.id, active: true }).sort({ limitGr: -1, createdAt: 1 }).limit(25).lean();
  return ui.staly({
    title: tx.title,
    blocks: [
      ui.quote(tx.body, e('procent')),
      'sep',
      ui.row('Zostaje U Sprzedawcy', ui.code(`${ogolny}%`), e('pieniadze')),
      lista.length ? lista.map((s) => ui.li(`<@${s.userId}> - ${ui.code(ui.zl(s.limitGr))}${Number.isFinite(s.share) && s.share !== ogolny ? ` ${ui.code(`${s.share}%`)}` : ''}`, e('portfel'))).join('\n') : null,
    ].filter(Boolean),
    banner: 'percents',
    footer: 'Procenty I Limity',
  });
});

const WIDOKI = { stats: staty, open: zamowienia, duty: dyzur, sales: sprzedaze, history: historia, data: (i) => require('./payments.js').widokDanych(i) };
async function handle(i) {
  if (!ids.isSeller(i.member)) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  const widok = i.customId === 'sp:opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.reply(await widok(i));
  return registry.reset(i, 'seller');
}

module.exports = { name: 'panel sprzedawcy', prefix: 'sp', handle, wierszeStatow, zamowienia };
