// 🛡️ SecurityMm™︲ROZLICZENIA (#rozliczenia): ile z prowizji middleman ma oddać serwerowi. „Rozlicz Się” → dane do wpłaty i potwierdzenie →
// karta na #rozliczenia-zespołu (Przyjmij / Odrzuć / Pokaż Screeny). Wysłane rozliczenie blokuje te transakcje, więc nikt nie zapłaci za nie dwa razy,
// a odrzucone wracają na listę. Raz w tygodniu bot przypomina na PV każdemu, kto ma coś do oddania.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const middlemani = require('../services/middlemani.js');
const ustawienia = require('../services/ustawienia.js');
const { Earning, Settlement, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.settlements;
const M = config.middlemen;
const TYTUL = 'Rozliczenie';
const NA_LISCIE = 25;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const zl = (gr) => ui.code(ui.zl(gr));
const ileTr = (n) => ui.code(ui.odm(n, 'transakcja', 'transakcje', 'transakcji'));
const suma = async (filtr) => {
  const [w] = await Earning.aggregate([{ $match: filtr }, { $group: { _id: null, gr: { $sum: '$serverGr' }, ile: { $sum: 1 } } }]);
  return { gr: w?.gr || 0, ile: w?.ile || 0 };
};
// do oddania teraz (bez tego, co już czeka na sprawdzenie)
const doOddania = (guildId, mmId, doKiedy = new Date()) => suma({ guildId, mmId, settled: false, settleCode: null, createdAt: { $lte: doKiedy } });
const odswiezPanele = (guild) => {
  for (const k of ['settlements', 'admin']) registry.refreshSoon(guild, k, 1500);
};

// ───────────── PANEL ─────────────
registry.register('settlements', async (guild) => {
  const [dlugi, czekaja] = await Promise.all([middlemani.dlugi(guild.id), Settlement.find({ guildId: guild.id, status: 'pending' }, { mmId: 1, amountGr: 1 }).lean()]);
  const sprawdzane = (id) => czekaja.filter((s) => s.mmId === id).reduce((n, s) => n + s.amountGr, 0);
  const lista = dlugi.slice(0, NA_LISCIE).map((d) => {
    const w = sprawdzane(d.mmId);
    return `> - ${[`<@${d.mmId}>`, d.gr > w ? zl(d.gr - w) : null, w ? `${zl(w)} do sprawdzenia` : null].filter(Boolean).join(' - ')}`;
  });
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'paragon', lista.length ? lista.join('\n') : ui.quote(TX.empty, e('tak')))],
    rows: [ui.buttons(ui.button('st:start', TX.button, e('portfel')))],
    banner: 'settlements',
  });
});

// ───────────── ROZLICZ SIĘ ─────────────
async function widok(guild, userId) {
  const teraz = new Date();
  const { gr, ile } = await doOddania(guild.id, userId, teraz);
  if (!gr) {
    const s = await Settlement.findOne({ guildId: guild.id, mmId: userId, status: 'pending' }).lean();
    return s ? ODP(`**Twoje rozliczenie** ${zl(s.amountGr)} sprawdza teraz __administracja__.`, 'info', TYTUL) : ODP('**Nie masz** teraz nic do __oddania__.', 'ok', TYTUL);
  }
  const dane = ustawienia.wez(guild.id, 'settleInfo');
  return ui.panel({
    title: TYTUL,
    blocks: [
      [
        ui.row('Do Oddania', zl(gr), e('portfel')),
        ui.row('Za', ileTr(ile), e('umowa')),
        dane ? ui.row('Wpłać Na', ui.code(dane), e('karta')) : null,
        '',
        ui.cta(dane ? '**Po wpłacie** kliknij przycisk __**poniżej**__ i dodaj __potwierdzenie__!' : '**Dane** do wpłaty poda __administracja__. Po wpłacie **kliknij** przycisk __**poniżej**__!'),
      ].filter((x) => x !== null).join('\n'),
    ],
    rows: [ui.buttons(ui.button(`st:send:${teraz.getTime()}`, 'Wysłano Wpłatę', e('tak'), 'green'))],
    ephemeral: true,
  });
}
const wierszeKarty = (s) => [
  ui.row('Middleman', `<@${s.mmId}>`, e('middleman')),
  ui.row('Kwota', zl(s.amountGr), e('pieniadze')),
  ui.row('Za', ileTr(s.deals), e('umowa')),
  s.note ? ui.row('Wiadomość', ui.code(s.note), e('czat')) : null,
];
const TYTULY = { pending: 'Rozliczenie Do Sprawdzenia', accepted: 'Rozliczenie Przyjęte', rejected: 'Rozliczenie Odrzucone' };
function karta(guild, s, powod) {
  const czeka = s.status === 'pending';
  const admin = czeka && ids.roleId(guild.id, 'admin');
  const guziki = [czeka ? ui.button(`st:ok:${s.code}`, 'Przyjmij', e('tak'), 'green') : null, czeka ? ui.button(`st:no:${s.code}`, 'Odrzuć', e('nie'), 'red') : null, s.proofs.length ? ui.button(`st:img:${s.code}`, 'Pokaż Screeny', e('aparat')) : null].filter(Boolean);
  return ui.panel({
    title: TYTULY[s.status],
    blocks: [[...wierszeKarty(s), s.decidedBy ? ui.row(s.status === 'accepted' ? 'Przyjmuje' : 'Odrzuca', `<@${s.decidedBy}>`, e('korona')) : null, powod ? ui.row('Powód', ui.code(powod), e('info')) : null].filter(Boolean).join('\n')],
    rows: guziki.length ? [ui.buttons(...guziki)] : [],
    color: { accepted: ui.KOLORY.ok, rejected: ui.KOLORY.err }[s.status],
    ...(admin ? { top: `<@&${admin}>`, mentions: { roles: [admin] } } : {}),
  });
}

// doKiedy = kiedy middleman zobaczył kwotę: transakcja zakończona chwilę później wejdzie dopiero do następnego rozliczenia
async function wyslij(i, doKiedy) {
  await i.deferUpdate();
  const { guild } = i;
  const id = ids.channelId(guild.id, 'settleAcc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.editReply(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
  const code = ui.kodDuzy(8);
  const { modifiedCount } = await Earning.updateMany({ guildId: guild.id, mmId: i.user.id, settled: false, settleCode: null, createdAt: { $lte: doKiedy } }, { settleCode: code });
  if (!modifiedCount) return i.editReply(ui.forEdit(await widok(guild, i.user.id)));
  let s = null;
  try {
    const { gr, ile } = await suma({ guildId: guild.id, settleCode: code });
    const proofs = await proofy.zapisz(guild, 'Potwierdzenie Rozliczenia', [ui.row('Middleman', kto(i.user), e('middleman')), ui.row('Kwota', zl(gr), e('pieniadze'))], ui.pliki(i, 'file'), { user: i.user });
    s = await Settlement.create({ guildId: guild.id, code, mmId: i.user.id, amountGr: gr, deals: ile, note: ui.clean(ui.wartosc(i, 'note')).slice(0, 200), proofs });
    const msg = await ch.send(karta(guild, s));
    await Settlement.updateOne({ _id: s._id }, { channelId: ch.id, messageId: msg.id });
  } catch (err) {
    // nie doszło na kanał administracji → nic się nie blokuje, można wysłać jeszcze raz
    await Earning.updateMany({ guildId: guild.id, settleCode: code }, { settleCode: null });
    if (s) await Settlement.deleteOne({ _id: s._id });
    throw err;
  }
  odswiezPanele(guild);
  await log(guild, 'finanse', 'Nowe Rozliczenie', [ui.row('Middleman', kto(i.user), e('middleman')), ui.row('Kwota', zl(s.amountGr), e('pieniadze')), ui.row('Za', ileTr(s.deals), e('umowa')), s.proofs.length ? ui.row('Dowody', proofy.linki(s.proofs), e('aparat')) : null], { user: i.user });
  return i.editReply(ui.forEdit(ODP(`**Rozliczenie** ${zl(s.amountGr)} trafiło do __administracji__.`, 'ok', TYTUL)));
}

// ───────────── DECYZJA ADMINISTRACJI ─────────────
const zPv = async (guild, userId, tytul, wiersze, rows = []) => {
  const user = await guild.client.users.fetch(userId).catch(() => null);
  await user?.send(ui.panel({ title: tytul, small: true, blocks: [wiersze.filter(Boolean).join('\n')], rows })).catch(() => {});
};
async function decyzja(i, code, przyjete, powod = '') {
  const s = await Settlement.findOneAndUpdate({ guildId: i.guildId, code, status: 'pending' }, { status: przyjete ? 'accepted' : 'rejected', decidedBy: i.user.id, decidedAt: new Date() }, { new: true }).lean();
  if (!s) return i.reply(ODP('To rozliczenie jest **już** __sprawdzone__.', 'info'));
  await i.deferUpdate();
  await Earning.updateMany({ guildId: i.guildId, settleCode: code }, przyjete ? { settled: true } : { settleCode: null });
  await i.editReply(ui.forEdit(karta(i.guild, s, powod)));
  odswiezPanele(i.guild);
  const wPowod = powod ? ui.row('Powód', ui.code(powod), e('info')) : null;
  await zPv(i.guild, s.mmId, TYTULY[s.status], [ui.row('Kwota', zl(s.amountGr), e('pieniadze')), wPowod], przyjete ? [] : doPanelu(i.guildId));
  return log(i.guild, 'finanse', TYTULY[s.status], [ui.row('Middleman', `<@${s.mmId}>`, e('middleman')), ui.row('Kwota', zl(s.amountGr), e('pieniadze')), ui.row('Za', ileTr(s.deals), e('umowa')), wPowod, ui.row('Decyzja', `<@${i.user.id}>`, e('korona'))], { user: i.user, color: przyjete ? ui.KOLORY.ok : ui.KOLORY.err });
}
// rozliczenie „od ręki” w Panelu Admina (np. gotówka) → { gr, ile } albo null, gdy nie ma czego rozliczać
async function rozlicz(guild, mmId, byId) {
  const code = ui.kodDuzy(8);
  const { modifiedCount } = await Earning.updateMany({ guildId: guild.id, mmId, settled: false, settleCode: null }, { settleCode: code });
  if (!modifiedCount) return null;
  const { gr, ile } = await suma({ guildId: guild.id, settleCode: code });
  await Settlement.create({ guildId: guild.id, code, mmId, amountGr: gr, deals: ile, status: 'accepted', decidedBy: byId, decidedAt: new Date() });
  await Earning.updateMany({ guildId: guild.id, settleCode: code }, { settled: true });
  odswiezPanele(guild);
  await zPv(guild, mmId, TYTULY.accepted, [ui.row('Kwota', zl(gr), e('pieniadze'))]);
  await log(guild, 'finanse', TYTULY.accepted, [ui.row('Middleman', `<@${mmId}>`, e('middleman')), ui.row('Kwota', zl(gr), e('pieniadze')), ui.row('Za', ileTr(ile), e('umowa')), ui.row('Rozlicza', `<@${byId}>`, e('korona'))], { color: ui.KOLORY.ok });
  return { gr, ile };
}

async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (['start', 'send', 'sendM'].includes(akcja)) {
    if (akcja === 'start') {
      await i.deferReply({ flags: ui.EPH });
      return i.editReply(ui.forEdit(await widok(i.guild, i.user.id)));
    }
    if (akcja === 'send')
      return i.showModal(
        ui.modal(`st:sendM:${a1}`, TYTUL, [
          { id: 'file', label: 'Potwierdzenie Przelewu', type: 'file', maxValues: 3 },
          { id: 'note', label: 'Wiadomość (Opcjonalnie)', placeholder: 'np. przelew z konta firmowego', required: false, max: 150 },
        ]),
      );
    return wyslij(i, new Date(Number(a1) || Date.now()));
  }
  const s = await Settlement.findOne({ guildId: i.guildId, code: a1 }).lean();
  if (!s) return null;
  if (akcja === 'img') {
    if (!ids.isAdmin(i.member) && i.user.id !== s.mmId) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit((await proofy.widok(i.guild, s.proofs)) || ODP('Tych plików **już nie ma**.', 'err')));
  }
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (ids.swojeKonto(i.member, s.mmId)) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 'ok') return decyzja(i, a1, true);
  if (akcja === 'no') return i.showModal(ui.modal(`st:noM:${a1}`, 'Odrzuć Rozliczenie', [{ id: 'reason', label: 'Powód', placeholder: 'np. wpłata nie dotarła', max: 150 }]));
  if (akcja === 'noM') return decyzja(i, a1, false, ui.clean(ui.wartosc(i, 'reason')));
  return null;
}

// ───────────── AUTOMATY ─────────────
const doPanelu = (guildId) => {
  const url = ids.channelUrl(guildId, 'settlements');
  return url ? [ui.buttons(ui.linkButton(url, TX.button, e('portfel')))] : [];
};
// raz w tygodniu: PV do każdego, kto ma coś do oddania. W bazie jest dzień, za który poszło, więc restart nie wyśle go dwa razy,
// a gdy bot był wtedy wyłączony, przypomnienie idzie najbliższego dnia o tej samej porze.
const godzina = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', hourCycle: 'h23' });
async function tick(guild) {
  const teraz = new Date();
  if (Number(godzina.format(teraz)) < M.remindHour) return;
  const dzis = ui.dzien(teraz);
  const ostatni = ui.plusDni(dzis, -((ui.naDate(dzis).getUTCDay() - M.remindDay + 7) % 7)); // ostatni dzień przypomnienia (dziś albo wcześniej)
  const przed = await Guild.findOneAndUpdate({ guildId: guild.id, remindedWeek: { $ne: ostatni } }, { remindedWeek: ostatni }).lean(); // zapis sprzed zmiany
  if (!przed?.remindedWeek) return; // to już poszło albo to pierwszy start (wtedy liczymy od następnego razu)
  for (const { mmId } of await middlemani.dlugi(guild.id)) {
    const { gr } = await doOddania(guild.id, mmId);
    if (gr) await zPv(guild, mmId, TYTUL, [ui.row('Do Oddania', zl(gr), e('portfel'))], doPanelu(guild.id));
  }
}
// bot padł między decyzją a zapisem przy transakcjach → przy starcie wszystko wraca na swoje miejsce
async function onReady() {
  for (const { _id } of await Earning.aggregate([{ $match: { settled: false, settleCode: { $ne: null } } }, { $group: { _id: { guildId: '$guildId', code: '$settleCode' } } }])) {
    const s = await Settlement.findOne(_id, { status: 1 }).lean();
    if (s?.status !== 'pending') await Earning.updateMany({ guildId: _id.guildId, settleCode: _id.code }, s?.status === 'accepted' ? { settled: true } : { settleCode: null });
  }
}

module.exports = { name: 'rozliczenia', prefix: 'st', handle, tick, onReady, widok, rozlicz, doOddania };
