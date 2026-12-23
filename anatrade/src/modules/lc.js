// 💧 Anatrade™︲LEGIT CHECKI: po „Kaska Wydana” (i po wypłacie za itemy) bot sam wystawia kartę na #legit-checki, a klient ją potwierdza albo nie.
//   potwierdzony = zakup ma gwarancję, ticket zamyka się sam
//   minal        = klient nic nie kliknął przez X h (Panel Ownera → Ustawienia) → „bez gwarancji”, ticket zamyka się sam
//   problem      = „Coś Nie Gra”: ticket zostaje otwarty, zespół dostaje ping, a karta nie liczy się do licznika.
//                  „Sprawa Wyjaśniona” daje klientowi nowy czas na potwierdzenie, „Usuń Legit Check” usuwa kartę
// Potwierdzić można na karcie, na tickecie i w Panelu Klienta – zawsze tylko klient z tej karty. Czas liczy się od dat w bazie, więc działa też po restarcie.
const { Types } = require('mongoose');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const liczniki = require('../services/liczniki.js');
const proofy = require('../services/proofy.js');
const klodka = require('../services/klodka.js');
const ustawienia = require('../services/ustawienia.js');
const { LegitCheck, Counter, Guild, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.lc;
const H = 60 * 60 * 1000;
const { LICZY } = LegitCheck;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const lcTxt = (n) => ui.odm(n, 'legit check', 'legit checki', 'legit checków');
const tickety = () => require('./tickets.js');
const skup = (lc) => lc.kind === 'skup'; // u nas sprzedawał klient, więc role na karcie są odwrócone
const opis = (lc) => (lc.qty ? `${/^\d+$/.test(lc.qty) ? `x${lc.qty}` : lc.qty} ${lc.product}` : lc.product); // „525k$ Anarchia Lifesteal”, „x2 CFG Lifesteal, CFG BoxPvP”
const linkKarty = (lc) => (lc.messageId && lc.channelId ? `https://discord.com/channels/${lc.guildId}/${lc.channelId}/${lc.messageId}` : null);

// ───────────── KARTA NA #legit-checki ─────────────
const wierszeZakupu = (lc) => [ui.row('Produkt', ui.code(lc.product), e('paczka')), lc.qty ? ui.row('Ilość', ui.code(lc.qty), e('strzalka')) : null, ui.row('Cena', ui.code(ui.zl(lc.amountGr)), e('metki')), ui.row('Metoda Płatności', ui.code(lc.method || '—'), e('portfel'))].filter(Boolean).join('\n');
const DOPISEK = { potwierdzony: [TX.ok, 'gwarancja'], minal: [TX.end, 'uwaga'], problem: [TX.bad, 'uwaga'] };
const przyciskTak = (lc, zPanelu = '') => ui.button(`lc:ok:${lc._id}${zPanelu}`, skup(lc) ? TX.confirmSkup : TX.confirm, e('dzwonek'));
function karta(lc) {
  const klient = `<@${lc.userId}>`;
  const my = lc.sellerId ? `<@${lc.sellerId}>` : '—';
  const [dopisek, ikona] = DOPISEK[lc.status] || [];
  const osoby = [ui.row('Kupujący', skup(lc) ? my : klient, e('osoba')), ui.row('Sprzedający', skup(lc) ? klient : my, e('folder')), dopisek ? `-# ${ui.S(e(ikona))}${dopisek}` : null].filter(Boolean).join('\n');
  const gotowe = { potwierdzony: [skup(lc) ? TX.confirmedSkup : TX.confirmed, 'tak'], minal: [TX.ended, 'nie'] }[lc.status];
  return ui.panel({
    title: TX.title,
    blocks: [wierszeZakupu(lc), 'sep', osoby],
    rows: ui.stack(gotowe ? ui.button('lc:koniec', gotowe[0], e(gotowe[1]), 'gray', true) : przyciskTak(lc)),
    banner: 'lc',
    footer: TX.title,
  });
}

// ───────────── „POTWIERDŹ ZAKUP” NA TICKECIE ─────────────
const KONIEC = { potwierdzony: [TX.thanks, 'gwarancja'], minal: [TX.late, 'klepsydra'], usuniety: [TX.removed, 'kosz'] };
function prosba(lc, zdanie = '') {
  const koniec = KONIEC[lc.status];
  const czas = ui.fill(skup(lc) ? TX.askCtaSkup : TX.askCta, { when: ui.ts(lc.expiresAt || new Date()) });
  return ui.panel({
    title: TX.title,
    blocks: [koniec ? ui.quote(skup(lc) && lc.status === 'potwierdzony' ? TX.thanksSkup : koniec[0], e(koniec[1])) : ui.zaczepka({ body: `${zdanie || TX.wait} ${TX.ask}`, cta: czas }, 'legit')],
    rows: koniec ? [] : ui.stack(przyciskTak(lc), ui.button(`lc:bad:${lc._id}`, lc.status === 'problem' ? TX.reported : TX.problem, e('nie'), 'gray', lc.status === 'problem')),
    banner: 'lc',
    footer: TX.title,
    ...(koniec ? {} : { top: `<@${lc.userId}>`, mentions: { users: [lc.userId] } }),
  });
}
// nowa prośba na kanale (stara znika – dwie obok siebie tylko by mieszały)
async function wyslijProsbe(guild, ch, lc, zdanie) {
  const stara = lc.askMessageId && (await wiadomosc(guild, lc.askChannelId, lc.askMessageId));
  const msg = await ch.send(prosba(lc, zdanie)).catch((err) => console.error('⚠️ Prośba o potwierdzenie:', err.message));
  if (!msg) return;
  if (stara) await stara.delete().catch(() => {});
  Object.assign(lc, { askChannelId: ch.id, askMessageId: msg.id });
  await LegitCheck.updateOne({ _id: lc._id }, { askChannelId: ch.id, askMessageId: msg.id });
}
async function wiadomosc(guild, channelId, messageId) {
  const ch = channelId && (await guild.channels.fetch(channelId).catch(() => null));
  return ch && messageId ? ch.messages.fetch(messageId).catch(() => null) : null;
}
// zmienił się stan → karta na kanale i wiadomość na tickecie pokazują to samo
async function odswiez(guild, lc) {
  const [pub, tk] = await Promise.all([wiadomosc(guild, lc.channelId, lc.messageId), wiadomosc(guild, lc.askChannelId, lc.askMessageId)]);
  if (pub && lc.status !== 'usuniety') await pub.edit(ui.forEdit(karta(lc))).catch((err) => console.error('⚠️ Karta LC:', err.message));
  if (tk) await tk.edit(ui.forEdit(prosba(lc))).catch(() => {});
}
// otwarty ticket tego zakupu
const ticketZ = (lc) => (lc.ticketCode ? Ticket.findOne({ guildId: lc.guildId, code: lc.ticketCode, status: 'open' }) : null);
async function zamknijTicket(guild, lc, reason, delaySec) {
  const t = await ticketZ(lc);
  if (!t) return;
  await Ticket.updateOne({ _id: t._id }, { lcDone: true, problemAt: null });
  await tickety().zaplanujZamkniecie(guild, t, { reason, delaySec });
}
async function naPv(guild, userId, panel) {
  const user = userId && (await guild.client.users.fetch(userId).catch(() => null));
  return user ? user.send(panel).then(() => true).catch(() => false) : false;
}
const wierszeLogu = (lc) => [
  ui.row('Klient', `<@${lc.userId}>`, e('osoba')),
  lc.sellerId ? ui.row('Sprzedawca', `<@${lc.sellerId}>`, e('support')) : null,
  ui.row(skup(lc) ? 'Kupione Od Klienta' : 'Kupione', ui.code(opis(lc)), e('koszyk')),
  ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')),
  ui.row('Metoda', ui.code(lc.method || '—'), e('karta')),
  lc.ticketCode ? ui.row('ID Ticketa', ui.code(lc.ticketCode), e('ticket')) : null,
  linkKarty(lc) ? ui.row('Karta', linkKarty(lc), e('link')) : null,
];

// ───────────── REKORD DNIA ─────────────
async function rekord(guild) {
  const dzien = ui.dzien();
  const n = await LegitCheck.countDocuments({ guildId: guild.id, day: dzien, ...LICZY });
  const rek = (await Guild.findOne({ guildId: guild.id }, { records: 1 }).lean())?.records?.lc || { count: 0, day: '' };
  if (n <= rek.count) return;
  await Guild.updateOne({ guildId: guild.id }, { $set: { 'records.lc': { count: n, day: dzien } } });
  // ogłoszenie raz dziennie – przy pierwszym pobiciu rekordu (dalej rekord rośnie po cichu)
  if (rek.day === dzien || rek.count < 3) return;
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  await ch?.send(ui.info([ui.quote(`**Mamy nowy rekord!** Dzisiaj wpadło już ${ui.code(lcTxt(n))}.`, e('medal'))], { title: 'Nowy Rekord', footer: TX.title })).catch(() => {});
}

// ───────────── NOWA KARTA (po wydaniu) ─────────────
// t = zrealizowany ticket; co jest na karcie, mówi typ ticketu: lcKarta(t) → { product, qty, kind }
async function wystaw(guild, t) {
  const ty = tickety().typ(t.type);
  const { product, qty = '', kind = 'zakup' } = ty.lcKarta?.(t) || { product: t.product || ty.label };
  const _id = new Types.ObjectId();
  // rezerwacja na tickecie: jeden zakup = jedna karta, nawet gdy bot robi to dwa razy naraz
  const r = await Ticket.updateOne({ _id: t._id, lcId: null }, { lcId: String(_id) });
  if (!r.modifiedCount) return null;
  const expiresAt = new Date(Date.now() + ustawienia.wez(guild.id, 'lcHours') * H);
  let lc;
  try {
    lc = await LegitCheck.create({
      _id, guildId: guild.id, number: await Counter.nastepny(`${guild.id}:lc`), day: ui.dzien(), status: 'czeka', kind, userId: t.userId, sellerId: t.realizedBy, expiresAt,
      product: ui.tnij(product || 'Zakup', 200), qty: ui.tnij(qty, 60), amountGr: t.priceGr, method: ustawienia.nazwaMetody(t.method), ticketCode: t.code,
    });
  } catch (err) {
    await Ticket.updateOne({ _id: t._id }, { lcId: null }); // za minutę bot spróbuje jeszcze raz
    throw err;
  }
  await Ticket.updateOne({ _id: t._id }, { lcDueAt: expiresAt });
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const msg = ch && (await ch.send(karta(lc)).catch((err) => console.error('⚠️ Karta LC:', err.message)));
  if (msg) {
    lc.set({ channelId: ch.id, messageId: msg.id });
    await lc.save();
  }
  const kanal = await guild.channels.fetch(t.channelId).catch(() => null);
  if (kanal) await wyslijProsbe(guild, kanal, lc, ty.zdanie);
  await naPv(guild, lc.userId, kartaPv(lc, { body: `${ty.zdanie || TX.wait} ${TX.ask}`, cta: ui.fill(skup(lc) ? TX.askCtaSkup : TX.askCta, { when: ui.ts(expiresAt) }) }, t));
  await liczniki.odswiez(guild, 'lc');
  await rekord(guild);
  await log(guild, 'lc', `Legit Check #${lc.number}`, wierszeLogu(lc), { user: await guild.client.users.fetch(lc.userId).catch(() => null) });
  return lc;
}
// na PV działają tylko linki, więc przyciski prowadzą na kartę i na ticket
const kartaPv = (lc, tx, t) =>
  ui.panel({
    title: TX.title,
    small: true,
    blocks: [ui.zaczepka(tx, 'legit')],
    rows: [ui.buttons(linkKarty(lc) ? ui.linkButton(linkKarty(lc), skup(lc) ? 'Potwierdź Wypłatę' : 'Potwierdź Zakup', e('dzwonek')) : null, t ? ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź Do Ticketa', e('ticket')) : null)].filter((r) => r.components.length),
    footer: TX.title,
  });

// ───────────── KLIENT: POTWIERDZAM ─────────────
async function potwierdz(i, lc, zPanelu) {
  const teraz = await LegitCheck.findOneAndUpdate({ _id: lc._id, status: { $in: ['czeka', 'problem'] } }, { status: 'potwierdzony', decidedAt: new Date() }, { new: true });
  if (!teraz) return i.reply(ODP(TX.already, 'info'));
  const opinia = ids.channelId(i.guildId, 'reviews') && !skup(teraz) ? [ui.buttons(ui.button('rv:new', 'Wystaw Opinię', e('opinie')))] : [];
  const dzieki = ui.panel({ title: 'Gotowe', blocks: [ui.quote(skup(teraz) ? TX.thanksSkup : TX.thanks, e('tak'))], rows: opinia, ephemeral: true, color: ui.KOLORY.ok });
  if (zPanelu) await i.update(ui.forEdit(dzieki));
  else await i.reply(dzieki);
  await odswiez(i.guild, teraz);
  if (lc.status === 'problem') await liczniki.odswiez(i.guild, 'lc'); // karta z problemem się nie liczyła
  await zamknijTicket(i.guild, teraz, skup(teraz) ? 'Wypłata potwierdzona' : 'Zakup potwierdzony', 15);
  await log(i.guild, 'lc', `Potwierdzony Legit Check #${teraz.number}`, wierszeLogu(teraz), { user: i.user, color: ui.KOLORY.ok });
  if (config.lc.notifySeller === false || !teraz.sellerId) return null;
  const ile = await LegitCheck.countDocuments({ guildId: i.guildId, sellerId: teraz.sellerId, ...LICZY });
  return naPv(i.guild, teraz.sellerId, ui.panel({ title: 'Zakup Potwierdzony', small: true, blocks: [[ui.row('Klient', `<@${teraz.userId}>`, e('osoba')), ui.row('Kupione', ui.code(opis(teraz)), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(teraz.amountGr)), e('pieniadze')), ui.row('Masz Już', ui.code(lcTxt(ile)), e('legit'))].join('\n')], footer: TX.title }));
}

// ───────────── KLIENT: COŚ NIE GRA ─────────────
const okienko = (lc) =>
  ui.modal(`lc:badM:${lc._id}`, TX.problem, [
    { id: 'co', label: 'Co Się Nie Zgadza?', style: 'paragraph', placeholder: 'np. dostałem 400k$ zamiast 525k$', min: 5, max: 500 },
    { id: 'dowody', label: 'Screen (Opcjonalnie)', type: 'file', required: false, maxValues: 5 },
  ]);
async function zglos(i, lc) {
  const co = ui.clean(ui.wartosc(i, 'co'));
  await i.deferReply({ flags: ui.EPH });
  const teraz = await LegitCheck.findOneAndUpdate({ _id: lc._id, status: 'czeka' }, { status: 'problem', problem: co }, { new: true });
  if (!teraz) return i.editReply(ui.forEdit(ODP(TX.known, 'info')));
  // rozmowa idzie na tickecie z zakupu, a jak jest już zamknięty – na nowym
  let t = await ticketZ(teraz);
  if (!t) {
    const nowy = await tickety().utworz(i.guild, i.user, 'pomoc', { answers: [{ label: 'Treść Pomocy', value: co }, { label: 'ID Ticketa Z Zakupu', value: teraz.ticketCode || '' }] }).catch((err) => console.error('⚠️ Ticket ze zgłoszenia:', err.message));
    if (!nowy) {
      await LegitCheck.updateOne({ _id: teraz._id, status: 'problem' }, { status: 'czeka', problem: '' }); // nie ma gdzie rozmawiać – klient może spróbować jeszcze raz
      return i.editReply(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    }
    t = nowy.ticket;
  }
  const czas = new Date();
  await Ticket.updateOne({ _id: t._id }, { problemAt: czas, waitingSince: czas, lastUserAt: czas });
  await i.editReply(ui.forEdit(ODP(ui.fill(TX.sent, { channel: `<#${t.channelId}>` }))));
  const wiersze = [ui.row('Klient', `<@${teraz.userId}>`, e('osoba')), ui.row('Kupione', ui.code(opis(teraz)), e('koszyk')), ui.row('Co Nie Gra', ui.code(co), e('info'))];
  const proofs = await proofy.zapisz(i.guild, 'Zgłoszony Problem', wiersze, ui.pliki(i, 'dowody'), { user: i.user });
  if (proofs.length) await LegitCheck.updateOne({ _id: teraz._id }, { proofs });
  const kanal = await i.guild.channels.fetch(t.channelId).catch(() => null);
  if (kanal && t.claimedBy) await klodka.zastosuj(i.guild, kanal, Object.assign(t, { problemAt: czas })); // przejęty ticket: od teraz pisze na nim też moderacja
  const kogo = [...new Set([t.claimedBy || teraz.sellerId].filter(Boolean))];
  const mod = ids.roleId(i.guildId, 'mod');
  await kanal
    ?.send(
      ui.info([ui.row('Kupione', ui.code(opis(teraz)), e('koszyk')), ui.row('Co Nie Gra', ui.code(co), e('info')), proofs.length ? ui.row('Screen', proofy.linki(proofs), e('obraz')) : null], {
        title: 'Zgłoszony Problem',
        rows: [ui.buttons(ui.button(`lc:fix:${teraz._id}`, 'Sprawa Wyjaśniona', e('tak')), ui.button(`lc:del:${teraz._id}`, 'Usuń Legit Check', e('kosz')))],
        footer: TX.title,
        top: [mod ? `<@&${mod}>` : null, ...kogo.map((u) => `<@${u}>`)].filter(Boolean).join(' ') || undefined,
        mentions: { users: kogo, roles: mod ? [mod] : [] },
      }),
    )
    .catch(() => {});
  await odswiez(i.guild, teraz);
  await liczniki.odswiez(i.guild, 'lc');
  await log(i.guild, 'lc', `Problem Z Legit Checkiem #${teraz.number}`, [...wierszeLogu(teraz), ui.row('Co Nie Gra', ui.code(co), e('info')), proofs.length ? ui.row('Dowód', proofy.linki(proofs), e('obraz')) : null], { user: i.user, color: ui.KOLORY.err });
  if (config.lc.notifySeller !== false) await naPv(i.guild, teraz.sellerId, ui.panel({ title: 'Zgłoszony Problem', small: true, blocks: [wiersze.join('\n')], rows: [ui.buttons(ui.linkButton(`https://discord.com/channels/${i.guildId}/${t.channelId}`, 'Przejdź Do Ticketa', e('ticket')))], footer: TX.title }));
  return null;
}

// ───────────── ZESPÓŁ: WYJAŚNIONE / USUŃ ─────────────
async function wyjasnione(i, lc) {
  const expiresAt = new Date(Date.now() + ustawienia.wez(i.guildId, 'lcHours') * H);
  const teraz = await LegitCheck.findOneAndUpdate({ _id: lc._id, status: 'problem' }, { status: 'czeka', expiresAt, remindedAt: null }, { new: true });
  if (!teraz) return i.reply(ODP('Ta sprawa jest **już** __zamknięta__.', 'info'));
  await i.update(ui.forEdit(ui.info([ui.row('Kupione', ui.code(opis(teraz)), e('koszyk')), ui.row('Co Nie Grało', ui.code(teraz.problem), e('info')), ui.row('Wyjaśnia', `<@${i.user.id}>`, e('support'))], { title: 'Sprawa Wyjaśniona', footer: TX.title })));
  await Ticket.updateMany({ guildId: i.guildId, $or: [{ code: teraz.ticketCode }, { channelId: i.channelId }] }, { problemAt: null, lastStaffAt: new Date(), waitingSince: null });
  await wyslijProsbe(i.guild, i.channel, teraz);
  await odswiez(i.guild, teraz);
  await liczniki.odswiez(i.guild, 'lc');
  return log(i.guild, 'lc', `Wyjaśniony Legit Check #${teraz.number}`, [...wierszeLogu(teraz), ui.row('Wyjaśnia', `<@${i.user.id}>`, e('support'))], { user: i.user });
}
// karta znika z kanału, z licznika i ze statystyk (przycisk na tickecie, zwrot, ręcznie skasowana wiadomość)
async function usun(guild, lc, { byId, reason = '' } = {}) {
  const stary = await LegitCheck.findOneAndDelete({ _id: lc._id });
  if (!stary) return false;
  const pub = await wiadomosc(guild, stary.channelId, stary.messageId);
  if (pub) await pub.delete().catch(() => {});
  stary.status = 'usuniety'; // tylko w pamięci – wiadomość na tickecie traci przyciski
  await odswiez(guild, stary);
  if (stary.ticketCode) await Ticket.updateMany({ guildId: guild.id, code: stary.ticketCode }, { lcDone: true, problemAt: null });
  await liczniki.odswiez(guild, 'lc');
  await log(guild, 'lc', `Usunięty Legit Check #${stary.number}`, [...wierszeLogu({ ...stary.toObject(), messageId: null }), reason ? ui.row('Powód', ui.code(reason), e('info')) : null, byId ? ui.row('Usuwa', `<@${byId}>`, e('tarcza')) : null]);
  return true;
}

// ───────────── PANEL KLIENTA → POTWIERDŹ ZAKUP ─────────────
const oczekujace = (guildId, userId) => LegitCheck.find({ guildId, userId, status: { $in: ['czeka', 'problem'] } }).sort({ createdAt: 1 }).limit(25).lean();
const kartaKlienta = (lc) =>
  ui.panel({
    title: 'Potwierdź Zakup',
    blocks: [wierszeZakupu(lc), 'sep', ui.cta(ui.fill(skup(lc) ? TX.askCtaSkup : TX.askCta, { when: ui.ts(lc.expiresAt || new Date()) }), e('zegar'))],
    rows: ui.stack(przyciskTak(lc, ':p'), ui.button(`lc:bad:${lc._id}`, lc.status === 'problem' ? TX.reported : TX.problem, e('nie'), 'gray', lc.status === 'problem')),
    ephemeral: true,
    footer: 'Panel Klienta',
  });
async function widokOczekujacych(i) {
  const lista = await oczekujace(i.guildId, i.user.id);
  if (!lista.length) return ui.notice(TX.none, 'info', 'Potwierdź Zakup');
  if (lista.length === 1) return kartaKlienta(lista[0]);
  return ui.panel({
    title: 'Potwierdź Zakup',
    blocks: [ui.quote(TX.pick, e('legit'))],
    rows: [ui.select('lc:pick', 'Wybierz zakup z listy...', lista.map((x) => ({ label: `${opis(x)} - ${ui.zl(x.amountGr)}`, value: String(x._id), plain: true })))],
    ephemeral: true,
    footer: 'Panel Klienta',
  });
}

async function handle(i) {
  const [, akcja, idz, zPanelu] = i.customId.split(':');
  const id = akcja === 'pick' ? i.values[0] : idz;
  const lc = Types.ObjectId.isValid(id) && (await LegitCheck.findOne({ _id: id, guildId: i.guildId }));
  if (!lc) return i.reply(ODP('Tego legit checka **już** __nie ma__.', 'err'));
  if (akcja === 'pick') return lc.userId === i.user.id ? i.update(ui.forEdit(kartaKlienta(lc))) : null;

  if (['ok', 'bad', 'badM'].includes(akcja)) {
    if (i.user.id !== lc.userId) return i.reply(ODP(TX.notBuyer, 'err'));
    if (lc.status === 'potwierdzony') return i.reply(ODP(TX.already, 'info'));
    if (lc.status === 'minal') return i.reply(ODP(TX.late, 'info'));
    if (akcja === 'ok') return potwierdz(i, lc, zPanelu === 'p');
    if (lc.status === 'problem') return i.reply(ODP(TX.known, 'info'));
    return akcja === 'bad' ? i.showModal(okienko(lc)) : zglos(i, lc);
  }
  // przyciski zespołu pod zgłoszonym problemem (nikt nie wyjaśnia ani nie usuwa własnego zakupu)
  const administracja = ids.isAdmin(i.member);
  if (i.user.id === lc.userId && !administracja) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (akcja === 'fix') return ids.isStaff(i.member) || i.user.id === lc.sellerId ? wyjasnione(i, lc) : i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (akcja === 'del' || akcja === 'delM') {
    if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
    if (akcja === 'del') return i.showModal(ui.modal(`lc:delM:${lc._id}`, 'Usuń Legit Check', [{ id: 'reason', label: 'Powód', placeholder: 'np. pieniądze wróciły do klienta', max: 200 }]));
    const reason = ui.clean(ui.wartosc(i, 'reason'));
    await i.update(ui.forEdit(ui.info([ui.row('Kupione', ui.code(opis(lc)), e('koszyk')), ui.row('Powód', ui.code(reason), e('info')), ui.row('Usuwa', `<@${i.user.id}>`, e('tarcza'))], { title: 'Legit Check Usunięty', footer: TX.title })));
    return usun(i.guild, lc, { byId: i.user.id, reason });
  }
  return null;
}

// ktoś z administracji skasował kartę na kanale → znika też z bazy (licznik wraca); to samo dotyczy starszych wpisów +rep
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  const lc = await LegitCheck.findOne({ guildId: msg.guild.id, messageId: msg.id });
  if (lc) await usun(msg.guild, lc);
}

// ───────────── AUTOMATY (co minutę) ─────────────
async function czasMinal(guild, lc) {
  const teraz = await LegitCheck.findOneAndUpdate({ _id: lc._id, status: 'czeka' }, { status: 'minal', decidedAt: new Date() }, { new: true });
  if (!teraz) return;
  await odswiez(guild, teraz);
  await zamknijTicket(guild, teraz, 'Czas na potwierdzenie minął', 30);
  await log(guild, 'lc', `Niepotwierdzony Legit Check #${teraz.number}`, wierszeLogu(teraz));
}
async function przypomnij(guild, lc) {
  const r = await LegitCheck.updateOne({ _id: lc._id, status: 'czeka', remindedAt: null }, { remindedAt: new Date() });
  if (!r.modifiedCount) return;
  const zdanie = ui.fill(skup(lc) ? TX.remindSkup : TX.remind, { when: ui.ts(lc.expiresAt) });
  const t = await ticketZ(lc);
  const ch = t && (await guild.channels.fetch(t.channelId).catch(() => null));
  await ch?.send(ui.info([ui.quote(zdanie, e('zegar'))], { title: 'Przypomnienie', rows: ui.stack(przyciskTak(lc)), top: `<@${lc.userId}>`, mentions: { users: [lc.userId] }, footer: TX.title })).catch(() => {});
  await naPv(guild, lc.userId, kartaPv(lc, { body: zdanie }, t));
}
async function tick(guild) {
  const teraz = Date.now();
  const proba = async (lista, co) => {
    for (const x of lista) await co(x).catch((err) => console.error(`⚠️ Legit check ${x.number || x.code}:`, err.message));
  };
  await proba(await LegitCheck.find({ guildId: guild.id, status: 'czeka', expiresAt: { $lte: new Date(teraz) } }).limit(50), (lc) => czasMinal(guild, lc));
  // przypomnienie X h przed końcem (przy krótkim czasie – w połowie)
  const przed = Math.min(config.lc.remindH || 0, ustawienia.wez(guild.id, 'lcHours') / 2) * H;
  if (przed) await proba(await LegitCheck.find({ guildId: guild.id, status: 'czeka', remindedAt: null, expiresAt: { $gt: new Date(teraz), $lte: new Date(teraz + przed) } }).limit(50), (lc) => przypomnij(guild, lc));
  // wydane, a karty nie ma (bot padł w połowie albo ticket jest jeszcze z poprzedniej wersji) → bot ją dorabia
  await proba(await Ticket.find({ guildId: guild.id, status: 'open', realizedAt: { $lte: new Date(teraz - 2 * 60 * 1000) }, lcDone: false, closeAt: null }), async (t) => {
    if (t.lcId && (await LegitCheck.exists({ _id: t.lcId }))) return;
    if (t.lcId) await Ticket.updateOne({ _id: t._id, lcId: t.lcId }, { lcId: null });
    await wystaw(guild, t);
  });
}

module.exports = { name: 'legit checki', prefix: 'lc', handle, tick, events: { messageDelete }, wystaw, usun, widokOczekujacych, oczekujace, opis, lcTxt, LICZY };
