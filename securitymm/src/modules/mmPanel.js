// 🛡️ SecurityMm™︲PANEL MIDDLEMANA (#panel-middlemana): Moje Statystyki, Aktywne Transakcje, Dane Do Wpłat, Dyżur i Rozlicz Się.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const paydata = require('../services/paydata.js');
const middlemani = require('../services/middlemani.js');
const rozliczenia = require('./settlements.js');

const { e } = ui;
const TX = config.texts.mmPanel;
const NA_LISCIE = 15;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const zl = (gr) => ui.code(ui.zl(gr));

registry.register('mmPanel', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'middleman')],
    rows: [
      ui.select('mp:opt', TX.placeholder, [
        { label: 'Moje Statystyki', value: 'stats', emoji: e('statystyki') },
        { label: 'Aktywne Transakcje', value: 'deals', emoji: e('umowa') },
        { label: 'Dane Do Wpłat', value: 'pay', emoji: e('karta') },
        { label: 'Dyżur', value: 'duty', emoji: e('dyzur') },
        { label: 'Rozlicz Się', value: 'settle', emoji: e('paragon') },
      ]),
    ],
    banner: 'mmPanel',
  }),
);

// ───────────── STATYSTYKI (widzi je też administracja: Panel Admina → Middlemani) ─────────────
async function wiersze(guild, mmId) {
  const [s, z, oceny, saldo, teraz] = await Promise.all([middlemani.aktywny(guild.id, mmId), T.zrealizowane(guild.id, null, null, { mmId }), T.srednia(guild.id, mmId), middlemani.saldo(guild.id, mmId), middlemani.trzyma(guild.id, mmId)]);
  return [
    ui.row('Zrealizowane Tickety', ui.code(z.ile), e('tak')),
    ui.row('Wydana Kaska', zl(z.kwotaGr), e('wyplata')),
    ui.row('Zarobek', zl(saldo.mojeGr), e('pieniadze')),
    oceny ? ui.row('Średnia Ocena', `${ui.code(ui.stars(Math.round(oceny.srednia)))} ${ui.code(`${oceny.srednia.toFixed(1)}/5`)}`, e('gwiazda')) : null,
    s ? ui.row('Wolny Limit', `${zl(Math.max(0, s.limitGr - teraz.gr))} z ${zl(s.limitGr)}`, e('portfel')) : null,
    saldo.oddacGr ? ui.row('Do Oddania', zl(saldo.oddacGr), e('paragon')) : null,
  ].filter(Boolean);
}
const statystyki = async (guild, user, tytul = 'Statystyki') => ui.panel({ title: tytul, blocks: [{ text: (await wiersze(guild, user.id)).join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }], ephemeral: true });

// ───────────── AKTYWNE TRANSAKCJE: najpierw te, w których czekają na middlemana ─────────────
async function aktywne(guild, mmId) {
  const lista = (await T.prowadzone(guild.id, mmId)).map((d) => ({ d, moj: Boolean(T.kolej(d).mm) })).sort((a, b) => b.moj - a.moj);
  if (!lista.length) return ODP(`**Nie prowadzisz** teraz żadnej transakcji. Wolne są na ${ids.channelMention(guild.id, 'pool', '#wolne-transakcje')}.`, 'info', 'Aktywne Transakcje');
  const linie = lista.slice(0, NA_LISCIE).map(({ d, moj }) => ui.li(`<#${d.channelId}> - ${zl(d.amountGr)}${moj ? ' - **Twój krok**' : ''}`, e(moj ? 'uwaga' : 'klepsydra')));
  if (lista.length > NA_LISCIE) linie.push(ui.li(`oraz ${ui.code(lista.length - NA_LISCIE)}`));
  return ui.panel({ title: 'Aktywne Transakcje', blocks: [linie.join('\n')], ephemeral: true });
}

// ───────────── DANE DO WPŁAT ─────────────
async function dane(guild, userId) {
  const d = await paydata.pobierz(guild.id, userId);
  const sa = paydata.zapisane(d).length > 0;
  return ui.panel({
    title: 'Dane Do Wpłat',
    blocks: [sa ? paydata.wiersze(d) : ui.zaczepka({ body: '**Podaj** dane, na które kupujący mają wysyłać __środki__. Na tickecie bot wklei je **za Ciebie**.', cta: '**Kliknij** przycisk __**poniżej**__!' }, 'karta')],
    rows: [ui.buttons(ui.button('mp:pay', sa ? 'Zmień Dane' : 'Dodaj Dane', e('olowek')), sa ? ui.button('mp:payDel', 'Usuń Dane', e('kosz'), 'red') : null)],
    ephemeral: true,
  });
}

// ───────────── DYŻUR ─────────────
async function dyzur(guild, userId) {
  const s = await middlemani.aktywny(guild.id, userId);
  if (!s) return ODP('**Dyżur** mają osoby z listy __middlemanów__.', 'info', 'Dyżur');
  const trwa = s.dutyUntil && s.dutyUntil > new Date();
  return ui.panel({
    title: 'Dyżur',
    blocks: [
      trwa
        ? ui.zaczepka({ body: `**Jesteś na dyżurze** - koniec ${ui.ts(s.dutyUntil)}.`, cta: '**Kończysz** wcześniej? Kliknij przycisk __**poniżej**__!' }, 'dyzur')
        : ui.zaczepka({ body: '**Masz czas** na nowe transakcje? Na dyżurze powiadomimy Cię o nich __w pierwszej kolejności__.', cta: `**Kliknij** przycisk __**poniżej**__ - dyżur trwa ${ui.code(`${config.middlemen.dutyH} h`)}!` }, 'dyzur'),
    ],
    rows: [ui.buttons(trwa ? ui.button('mp:duty:off', 'Zakończ Dyżur', e('stop'), 'red') : ui.button('mp:duty:on', 'Zacznij Dyżur', e('start'), 'green'))],
    ephemeral: true,
  });
}

const WIDOKI = { stats: (i) => statystyki(i.guild, i.user, 'Twoje Statystyki'), deals: (i) => aktywne(i.guild, i.user.id), pay: (i) => dane(i.guild, i.user.id), duty: (i) => dyzur(i.guild, i.user.id), settle: (i) => rozliczenia.widok(i.guild, i.user.id) };
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isMm(i.member)) return i.reply(ODP(config.texts.errors.noMm, 'err'));
  if (akcja === 'opt') {
    const w = WIDOKI[i.values[0]];
    if (!w) return null;
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forEdit(await w(i)));
    return registry.reset(i, 'mmPanel');
  }
  if (akcja === 'pay') return i.showModal(paydata.okienko('mp:payM', await paydata.pobierz(i.guildId, i.user.id), 'Dane Do Wpłat'));
  if (akcja === 'payM' || akcja === 'payDel') {
    await i.deferUpdate();
    if (akcja === 'payM') await paydata.zapisz(i.guildId, i.user.id, paydata.zOkienka(i));
    else await paydata.usun(i.guildId, i.user.id);
    await i.editReply(ui.forEdit(await dane(i.guild, i.user.id)));
    return akcja === 'payM' ? require('./deals.js').daneMiddlemana(i.guild, i.user.id) : null; // karty, które czekały na dane, dostają listę metod
  }
  if (akcja === 'duty') {
    if (!(await middlemani.aktywny(i.guildId, i.user.id))) return i.reply(await dyzur(i.guild, i.user.id));
    await i.deferUpdate();
    const member = await i.guild.members.fetch(i.user.id);
    await middlemani.dyzur(i.guild, member, a1 === 'on' ? new Date(Date.now() + config.middlemen.dutyH * 60 * 60 * 1000) : null);
    return i.editReply(ui.forEdit(await dyzur(i.guild, i.user.id)));
  }
  return null;
}

module.exports = { name: 'panel middlemana', prefix: 'mp', handle, wiersze, statystyki };
