// 🧨 Anatrade™︲KONKURSY (#konkursy): karta z przyciskiem „Biorę Udział” (drugi klik = wypisanie), licznik osób i koniec liczony od daty w bazie.
// Losowanie robi się samo, zwycięzcy dostają PV, a nagroda czeka w „Moje Nagrody” (odbiór na tickecie).
// Panel Admina → Konkurs albo /konkurs: nowy, zakończ teraz, losuj nową osobę.
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const nagrody = require('./nagrody.js');
const { naGore } = require('./pings.js');
const { Giveaway } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const G = config.giveaway;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const KONKURS = { kind: 'konkurs' };
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
const wzmianki = (lista) => lista.map((id) => `<@${id}>`).join(' ');

// ───────────── KARTA ─────────────
function karta(guild, k) {
  const koniec = k.status === 'ended';
  const wygrane = k.winnerIds.length;
  const tx = !koniec
    ? { body: '**Chcesz** to __zgarnąć__? Wystarczy **jeden** __klik__!', cta: '**Kliknij** przycisk __**poniżej**__ i **bierz udział**!' }
    : wygrane
      ? { body: '**Mamy wyniki!** Gratulacje i do __następnego razu__!', cta: '**Nagroda** czeka już w __Moje Nagrody__ w **Panelu Klienta**!' }
      : { body: '**Nikt** się tu nie __zapisał__. Następnym razem **wbijajcie**!' };
  return ui.panel({
    title: koniec ? 'Konkurs Zakończony' : 'Konkurs',
    blocks: [
      ui.zaczepka(
        tx,
        'konfetti',
        ui.row('Nagroda', ui.code(k.prize), e('prezent')),
        !koniec && k.winners > 1 ? ui.row('Zwycięzców', ui.code(k.winners), e('topka')) : null,
        k.entrants.length || !koniec ? ui.row(koniec ? 'Brało Udział' : 'Bierze Udział', ui.code(osob(k.entrants.length)), e('osoby')) : null,
        koniec ? null : ui.row('Koniec', ui.ts(k.endAt), e('zegar')),
        wygrane ? ui.row(wygrane > 1 ? 'Wygrywają' : 'Wygrywa', wzmianki(k.winnerIds), e('topka')) : null,
      ),
    ],
    rows: koniec ? [] : [ui.buttons(ui.button(`ks:join:${k.code}`, 'Biorę Udział', e('konfetti')), ui.button(`ks:info:${k.code}`, 'Moja Szansa', e('procent')))],
    banner: 'giveaway',
    footer: `Konkurs ${k.code}`,
    ...(koniec ? {} : naGore(guild.id, 'pingGiveaway')),
  });
}
const kanal = (guild, k) => guild.channels.fetch(k.channelId).catch(() => null);
async function odswiez(guild, k) {
  const ch = await kanal(guild, k);
  const msg = ch && k.messageId && (await ch.messages.fetch(k.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(karta(guild, k))).catch((err) => console.error('⚠️ Karta konkursu:', err.message));
}
// kilka zapisów pod rząd = jedna edycja karty
const czeka = new Set();
function odswiezZaChwile(guild, code) {
  if (czeka.has(code)) return;
  czeka.add(code);
  setTimeout(async () => {
    czeka.delete(code);
    const k = await Giveaway.findOne({ guildId: guild.id, code, status: 'active' }).lean().catch(() => null);
    if (k) await odswiez(guild, k);
  }, 3000).unref?.();
}

// ───────────── START ─────────────
// → { k } albo { stop: dlaczego nie }
async function start(guild, { prize, winners, czas }, byId) {
  const ms = ui.czas(czas);
  const ile = Number(winners || 1);
  if (!ms) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (ms < G.minMinutes * MIN || ms > G.maxDays * DZIEN) return { stop: `**Konkurs** może trwać od ${ui.code(`${G.minMinutes} min`)} do ${ui.code(ui.odm(G.maxDays, 'dnia', 'dni', 'dni'))}.` };
  if (!Number.isInteger(ile) || ile < 1 || ile > G.maxWinners) return { stop: `**Zwycięzców** może być od ${ui.code(1)} do ${ui.code(G.maxWinners)}.` };
  const nagroda = nagrody.zTekstu(prize);
  if (!nagroda.label) return { stop: '**Wpisz** nagrodę.' };
  const id = ids.channelId(guild.id, 'giveaways');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { stop: config.texts.errors.notSetup };
  const k = await Giveaway.create({ guildId: guild.id, code: ui.kodDuzy(6), ...KONKURS, prize: nagroda.label, kasa: nagroda.kasa, winners: ile, endAt: new Date(Date.now() + ms), channelId: ch.id, createdBy: byId });
  try {
    k.messageId = (await ch.send(karta(guild, k))).id;
    await k.save();
  } catch (err) {
    await Giveaway.deleteOne({ _id: k._id }); // bez karty nikt się nie zapisze
    throw err;
  }
  await log(guild, 'nagrody', 'Nowy Konkurs', [ui.row('Nagroda', ui.code(k.prize), e('prezent')), ui.row('Zwycięzców', ui.code(k.winners), e('topka')), ui.row('Koniec', ui.ts(k.endAt, 'f'), e('zegar')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag')), ui.row('Dodaje', `<@${byId}>`, e('korona'))]);
  return { k };
}

// ───────────── LOSOWANIE ─────────────
// wygrywa tylko osoba, która dalej jest na serwerze i nie jest na blackliście
async function losuj(guild, pula, ile) {
  const lista = [...new Set(pula)];
  const out = [];
  while (lista.length && out.length < ile) {
    const [id] = lista.splice(randomInt(lista.length), 1);
    const m = await guild.members.fetch(id).catch(() => null);
    if (m && !ids.maRole(m, ['blacklisted', 'scammer'])) out.push(id);
  }
  return out;
}
// zwycięzcy: wiadomość z pingiem, nagroda do „Moje Nagrody” i PV
async function rozdaj(guild, k, komu, tytul) {
  const ch = await kanal(guild, k);
  if (ch && komu.length)
    await ch
      .send(ui.info([ui.quote(`**Gratulacje!** Wpada __${k.prize}__!`, e('konfetti'))], { title: tytul, footer: `Konkurs ${k.code}`, top: wzmianki(komu), mentions: { users: komu } }))
      .catch((err) => console.error('⚠️ Wyniki konkursu:', err.message));
  for (const id of komu) {
    const r = await nagrody.daj(guild, { userId: id, source: 'konkurs', label: k.prize, kasa: k.kasa, ref: `konkurs:${k.code}` });
    if (r) await nagrody.napisz(guild, await guild.client.users.fetch(id).catch(() => null), r, { tytul: 'Wygrany Konkurs', zdanie: '**Gratulacje!** To Ty __zgarniasz__ nagrodę w **konkursie**!' });
  }
}
const koncze = new Set(); // tick i ręczne zakończenie naraz = jedno losowanie
async function oglos(guild, k) {
  await odswiez(guild, k);
  await rozdaj(guild, k, k.winnerIds, 'Wyniki Konkursu');
  await Giveaway.updateOne({ _id: k._id }, { announced: true });
  await log(guild, 'nagrody', 'Konkurs Zakończony', [ui.row('Nagroda', ui.code(k.prize), e('prezent')), ui.row('Brało Udział', ui.code(osob(k.entrants.length)), e('osoby')), k.winnerIds.length ? ui.row('Wygrywa', wzmianki(k.winnerIds), e('topka')) : null]);
}
async function zakoncz(guild, code) {
  if (koncze.has(code)) return null;
  koncze.add(code);
  try {
    const k = await Giveaway.findOne({ guildId: guild.id, code, ...KONKURS }).lean();
    if (!k || k.announced) return null;
    // wyniki i koniec to jeden zapis: przerwane w połowie ogłaszanie tick dokończy, ale nie wylosuje drugi raz
    const po = k.status === 'ended' ? k : await Giveaway.findOneAndUpdate({ _id: k._id, status: 'active' }, { status: 'ended', endAt: new Date(), winnerIds: await losuj(guild, k.entrants, k.winners) }, { new: true }).lean();
    if (po) await oglos(guild, po);
    return po;
  } finally {
    koncze.delete(code);
  }
}
// ktoś nie odbiera? Nowa osoba spośród tych, które jeszcze nie wygrały → { k, nowa } albo null
async function losujNowa(guild, code) {
  const k = await Giveaway.findOne({ guildId: guild.id, code, ...KONKURS, status: 'ended' }).lean();
  if (!k) return null;
  const [nowa] = await losuj(guild, k.entrants.filter((id) => !k.winnerIds.includes(id)), 1);
  if (!nowa) return { k, nowa: null };
  const po = await Giveaway.findOneAndUpdate({ _id: k._id, winnerIds: { $ne: nowa } }, { $push: { winnerIds: nowa } }, { new: true }).lean();
  if (!po) return { k, nowa: null };
  await odswiez(guild, po);
  await rozdaj(guild, po, [nowa], 'Nowa Osoba Wygrywa');
  await log(guild, 'nagrody', 'Konkurs - Nowe Losowanie', [ui.row('Nagroda', ui.code(k.prize), e('prezent')), ui.row('Wygrywa', `<@${nowa}>`, e('topka'))]);
  return { k: po, nowa };
}

// ───────────── PANEL ADMINA → KONKURS ─────────────
async function widok(guild) {
  const [trwaja, stare] = await Promise.all([Giveaway.find({ guildId: guild.id, ...KONKURS, status: 'active' }).sort({ endAt: 1 }).limit(25).lean(), Giveaway.find({ guildId: guild.id, ...KONKURS, status: 'ended' }).sort({ endAt: -1 }).limit(10).lean()]);
  const opcje = (lista) => lista.map((k) => ({ label: `${ui.tnij(k.prize, 60)} (${osob(k.entrants.length)})`, value: k.code, emoji: e('konfetti') }));
  return ui.panel({
    title: 'Konkursy',
    blocks: [trwaja.length ? trwaja.map((k) => ui.li(`**${ui.tnij(k.prize, 60)}** - ${ui.code(osob(k.entrants.length))}, koniec ${ui.ts(k.endAt)}`, e('konfetti'))).join('\n') : ui.quote('**Nie ma** teraz żadnego __konkursu__.', e('info'))],
    rows: [
      trwaja.length ? ui.select('ks:end', 'Zakończ konkurs teraz...', opcje(trwaja)) : null,
      stare.length ? ui.select('ks:los', 'Wylosuj nową osobę...', opcje(stare)) : null,
      ui.buttons(ui.button('ks:new', 'Nowy Konkurs', e('plus'))),
    ],
    ephemeral: true,
    footer: 'Konkursy',
  });
}
const okienko = () =>
  ui.modal('ks:newM', 'Nowy Konkurs', [
    { id: 'prize', label: 'Nagroda', placeholder: 'np. 500k$ albo Nitro', max: 100 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', max: 12 },
    { id: 'winners', label: 'Ilu Zwycięzców?', placeholder: 'np. 1', value: '1', max: 2 },
  ]);
const poStarcie = (w) => (w.stop ? ODP(w.stop, 'err') : ODP(`**Konkurs** jest już na <#${w.k.channelId}>. Koniec ${ui.ts(w.k.endAt)}.`));
const poLosowaniu = (w) => (!w ? ODP('**Nie ma** takiego zakończonego __konkursu__.', 'err') : w.nowa ? ODP(`**Wygrywa** teraz <@${w.nowa}>.`) : ODP('**Nie ma** już nikogo do __wylosowania__.', 'info'));

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'join' || akcja === 'info') {
    const k = await Giveaway.findOne({ guildId: i.guildId, code, ...KONKURS }).lean();
    if (!k || k.status !== 'active' || k.endAt <= new Date()) return i.reply(ODP('Ten **konkurs** już się __skończył__.', 'info'));
    if (akcja === 'info') {
      if (!k.entrants.includes(i.user.id)) return i.reply(ODP('**Nie bierzesz** jeszcze __udziału__.', 'info', 'Moja Szansa'));
      const pct = Math.min(100, (k.winners / k.entrants.length) * 100);
      return i.reply(ODP(`**Twoja szansa** to teraz ${ui.code(`${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`)}.`, 'info', 'Moja Szansa'));
    }
    if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
    const zapis = await Giveaway.updateOne({ _id: k._id, status: 'active', entrants: { $ne: i.user.id } }, { $push: { entrants: i.user.id } });
    if (!zapis.modifiedCount) await Giveaway.updateOne({ _id: k._id, status: 'active' }, { $pull: { entrants: i.user.id } });
    odswiezZaChwile(i.guild, code);
    return i.reply(zapis.modifiedCount ? ODP('**Bierzesz udział!** Trzymamy __kciuki__!', 'ok', 'Konkurs') : ODP('**Nie bierzesz** już __udziału__ w tym konkursie.', 'info', 'Konkurs'));
  }
  // reszta tylko dla administracji
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(poStarcie(await start(i.guild, { prize: ui.wartosc(i, 'prize'), czas: ui.wartosc(i, 'czas'), winners: ui.wartosc(i, 'winners') }, i.user.id))));
  }
  if (akcja === 'end' || akcja === 'los') {
    await i.deferUpdate();
    const w = akcja === 'end' ? await zakoncz(i.guild, i.values[0]) : await losujNowa(i.guild, i.values[0]);
    await i.editReply(ui.forEdit(await widok(i.guild)));
    return i.followUp(akcja === 'los' ? poLosowaniu(w) : w ? ODP('**Konkurs** jest już __zakończony__.') : ODP('Ten konkurs **już się** __skończył__.', 'info'));
  }
  return null;
}

// co minutę: konkursy po czasie (także te, które skończyły się, gdy bot był wyłączony) i niedokończone ogłoszenia
async function tick(guild) {
  const lista = await Giveaway.find({ guildId: guild.id, ...KONKURS, $or: [{ status: 'active', endAt: { $lte: new Date() } }, { status: 'ended', announced: false }] }, { code: 1 }).limit(5).lean();
  for (const k of lista) await zakoncz(guild, k.code).catch((err) => console.error('⚠️ Konkurs:', err.message));
}

module.exports = { name: 'konkursy', prefix: 'ks', handle, tick, start, zakoncz, losujNowa, widok, poStarcie, poLosowaniu };
