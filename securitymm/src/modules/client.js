// 🛡️ SecurityMm™︲PANEL KLIENTA: Moje Statystyki, Moje Transakcje, Wystaw Ocenę, Dane Do Wypłaty, Topka Klientów
// + rangi za kwotę zabezpieczoną z nami (config.clientRanks) – bot daje je sam po każdej transakcji.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const paydata = require('../services/paydata.js');
const lc = require('./lc.js');
const { Deal } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.client;
const RANGI = config.clientRanks; // od najniższej
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const zl = (gr) => ui.code(ui.zl(gr));
const nazwaRangi = (klucz) => config.roles.find((r) => r.key === klucz)?.name || klucz;
const rangaTxt = (guildId, klucz) => ids.roleMention(guildId, klucz) || ui.code(nazwaRangi(klucz));

registry.register('client', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'osoba')],
    rows: [
      ui.select('cl:opt', TX.placeholder, [
        { label: 'Moje Statystyki', value: 'stats', emoji: e('statystyki') },
        { label: 'Moje Transakcje', value: 'deals', emoji: e('paragon') },
        { label: 'Wystaw Ocenę', value: 'rate', emoji: e('gwiazda') },
        { label: 'Dane Do Wypłaty', value: 'pay', emoji: e('karta') },
        { label: 'Topka Klientów', value: 'top', emoji: e('topka') },
      ]),
    ],
    banner: 'client',
  }),
);

// ───────────── RANGI ─────────────
// najwyższa ranga, na którą wystarcza kwota (-1 = jeszcze żadna, pierwsza wpada po pierwszej transakcji)
const zdobyta = ({ ile, gr }) => (ile ? RANGI.reduce((naj, r, n) => (gr >= r.min * 100 ? n : naj), -1) : -1);
// po transakcji: wyższa ranga zastępuje niższą. Rangi nadanej ręcznie (np. za konkurs) bot nie zabiera.
async function nadajRange(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member || member.user.bot) return null;
  const dane = await T.klient(guild.id, userId);
  const nowa = zdobyta(dane);
  const id = (n) => ids.roleId(guild.id, RANGI[n].key);
  const ma = RANGI.reduce((naj, r, n) => (id(n) && member.roles.cache.has(id(n)) ? n : naj), -1);
  if (nowa <= ma || !id(nowa)) return null;
  if (!(await member.roles.add(id(nowa), 'Ranga za transakcje').then(() => true, (err) => console.error('⚠️ Ranga klienta:', err.message)))) return null;
  const nizsze = RANGI.map((r, n) => id(n)).filter((r, n) => r && n < nowa && member.roles.cache.has(r));
  if (nizsze.length) await member.roles.remove(nizsze, 'Wyższa ranga').catch(() => {});
  await log(guild, 'transakcje', 'Nowa Ranga', [ui.row('Osoba', kto(member.user), e('osoba')), ui.row('Ranga', `<@&${id(nowa)}>`, e('medal')), ui.row('Zabezpieczone Środki', zl(dane.gr), e('depozyt'))], { user: member.user });
  if (nowa > 0) await member.send(ui.panel({ title: 'Nowa Ranga', small: true, blocks: [ui.quote(`**Gratulacje!** Twoja nowa ranga to ${ui.code(nazwaRangi(RANGI[nowa].key))}. Dziękujemy za __zaufanie__!`, e('medal'))] })).catch(() => {});
  return RANGI[nowa].key;
}

// ───────────── WIDOKI ─────────────
// zawsze 3 wiersze: ile zabezpieczone, ranga, ile brakuje do następnej
async function statystyki(guild, user, tytul = 'Twoje Statystyki') {
  const dane = await T.klient(guild.id, user.id);
  const teraz = zdobyta(dane);
  const nastepna = RANGI[teraz + 1];
  const brakuje = nastepna && (dane.ile ? zl(nastepna.min * 100 - dane.gr) : ui.code('1 transakcja'));
  const wiersze = [
    ui.row('Zabezpieczone Z Nami', zl(dane.gr), e('depozyt')),
    ui.row('Twoja Ranga', rangaTxt(guild.id, teraz < 0 ? 'member' : RANGI[teraz].key), e('medal')),
    nastepna ? ui.row('Brakuje Ci', `${brakuje} do ${rangaTxt(guild.id, nastepna.key)}`, e('wykres')) : ui.row('Brakuje Ci', `${ui.code('niczego')} - to najwyższa ranga`, e('wykres')),
  ];
  return ui.panel({ title: tytul, blocks: [{ text: wiersze.join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}

const IKONA = { done: 'tak', cancelled: 'nie', refunded: 'zwrot' };
async function transakcje(guild, userId) {
  const lista = await Deal.find({ guildId: guild.id, $or: [{ buyerId: userId }, { sellerId: userId }] }).sort({ createdAt: -1 }).limit(8).lean();
  if (!lista.length) return ODP(`**Nie masz** jeszcze żadnej __transakcji__. Pierwszą otworzysz na ${ids.channelMention(guild.id, 'tickets', '#stwórz-ticket')}.`, 'info', 'Moje Transakcje');
  const wiersze = lista.map((d) => ui.li(`${ui.code(ui.tnij(T.przedmiot(d), 60))} za ${zl(d.amountGr)} - ${T.koniec(d) ? ui.ts(d.doneAt || d.stageAt, 'd') : `<#${d.channelId}>`}`, e(IKONA[d.stage] || 'klepsydra')));
  return ui.panel({ title: 'Moje Transakcje', blocks: [wiersze.join('\n')], ephemeral: true });
}

async function danePlatnicze(guild, userId) {
  const d = await paydata.pobierz(guild.id, userId);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Dane Do Wypłaty',
    blocks: [sa ? paydata.wiersze(d) : ui.zaczepka({ body: '**Zapisz** swoje dane raz, a przy każdej __wypłacie__ wybierzesz je **jednym kliknięciem**.', cta: '**Zobaczy** je tylko middleman, który __prowadzi__ Twoją transakcję.' }, 'karta')],
    rows: [ui.buttons(ui.button('cl:pay', sa ? 'Zmień Dane' : 'Dodaj Dane', e('olowek')), sa ? ui.button('cl:payDel', 'Usuń Dane', e('kosz'), 'red') : null)],
    ephemeral: true,
  });
}

const NR = ['nr1', 'nr2', 'nr3', 'nr4', 'nr5'];
async function topka(guild, userId) {
  const lista = await Deal.aggregate([
    { $match: { guildId: guild.id, stage: 'done' } },
    { $project: { osoby: ['$buyerId', '$sellerId'], amountGr: 1 } },
    { $unwind: '$osoby' },
    { $group: { _id: '$osoby', gr: { $sum: '$amountGr' }, ile: { $sum: 1 } } },
    { $sort: { gr: -1, ile: -1, _id: 1 } },
  ]);
  if (!lista.length) return ODP('**Topka** pojawi się tu po pierwszej __transakcji__.', 'info', 'Topka Klientów');
  const wiersze = lista.slice(0, 10).map((x, n) => `> ${NR[n] ? ui.S(e(NR[n])) : `${ui.code(n + 1)} `}<@${x._id}> - ${zl(x.gr)}`);
  const moje = lista.findIndex((x) => x._id === userId);
  return ui.panel({ title: 'Topka Klientów', blocks: [[wiersze.join('\n'), moje >= 10 ? `\n${ui.cta(`**Twoje miejsce:** ${ui.code(moje + 1)} z kwotą ${zl(lista[moje].gr)}`)}` : null].filter(Boolean).join('\n')], ephemeral: true });
}

// ───────────── KLIKNIĘCIA ─────────────
async function ocena(i) {
  const lista = await lc.doOceny(i.guildId, i.user.id);
  if (!lista.length) return i.reply(ODP('**Wszystkie** Twoje transakcje są już __ocenione__.', 'info'));
  if (lista.length === 1) return i.showModal(lc.okienko(lista[0]));
  return i.reply(
    ui.panel({
      title: 'Ocena',
      blocks: [ui.zaczepka({ body: '**Którą** transakcję chcesz __ocenić__?', cta: '**Wybierz** ją z menu __**poniżej**__!' }, 'gwiazda')],
      rows: [ui.select('lc:pick', 'Wybierz transakcję...', lista.map((x) => ({ label: `${ui.tnij(T.przedmiot(x), 60)} (${ui.zl(x.amountGr)})`, value: x.dealCode })))],
      ephemeral: true,
    }),
  );
}
const OPCJE = { stats: (i) => statystyki(i.guild, i.user), deals: (i) => transakcje(i.guild, i.user.id), pay: (i) => danePlatnicze(i.guild, i.user.id), top: (i) => topka(i.guild, i.user.id) };
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'opt') {
    if (i.values[0] === 'rate') await ocena(i);
    else if (OPCJE[i.values[0]]) await i.reply(await OPCJE[i.values[0]](i));
    return registry.reset(i, 'client');
  }
  if (akcja === 'pay') return i.showModal(paydata.okienko('cl:payM', await paydata.pobierz(i.guildId, i.user.id), 'Dane Do Wypłaty'));
  if (akcja === 'payM') {
    await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
    return i.update(ui.forEdit(await danePlatnicze(i.guild, i.user.id)));
  }
  if (akcja === 'payDel') {
    await paydata.usun(i.guildId, i.user.id);
    return i.update(ui.forEdit(await danePlatnicze(i.guild, i.user.id)));
  }
  return null;
}

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRange, statystyki, zdobyta };
