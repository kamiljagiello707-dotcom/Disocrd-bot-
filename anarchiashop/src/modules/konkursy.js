// ⚔️ AnarchiaShop︲KONKURSY (#konkursy): karta z przyciskiem „Biorę Udział” (drugi klik = wypisanie), licznik osób i koniec liczony od daty w bazie.
// Losowanie robi się samo: ping zwycięzców na kanale, PV i przycisk „Odbierz Nagrodę” (ticket), a na tickecie ekipa widzi, że wygrana się zgadza.
// /konkurs (administracja): nowy, zakończ teraz, nowa osoba w miejsce tej, która nie odebrała nagrody.
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const tickets = require('./tickets.js');
const { naGore } = require('./pings.js');
const { Giveaway, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const G = config.giveaway;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
const wzmianki = (lista) => lista.map((id) => `<@${id}>`).join(' ');
const nagroda = (k) => ui.row('Nagroda', ui.code(k.prize), e('prezent'));

// ───────────── KARTA ─────────────
function karta(guild, k) {
  const koniec = k.status === 'ended';
  const tx = !koniec
    ? { body: '**Chcesz** to __zgarnąć__? Wystarczy **jeden** __klik__!', cta: '**Kliknij** przycisk **__poniżej__** i **bierz udział**!' }
    : { body: k.winnerIds.length ? '**Mamy wyniki!** Gratulacje i do __następnego razu__!' : '**Nikt** się tu nie __zapisał__. Następnym razem **wbijajcie**!' };
  return ui.panel({
    title: koniec ? 'Konkurs Zakończony' : 'Konkurs',
    blocks: [
      ui.zaczepka(
        tx,
        'konfetti',
        nagroda(k),
        !koniec && k.winners > 1 ? ui.row('Zwycięzców', ui.code(k.winners), e('topka')) : null,
        k.entrants.length ? ui.row(koniec ? 'Brało Udział' : 'Bierze Udział', ui.code(osob(k.entrants.length)), e('osoby')) : null,
        koniec ? null : ui.row('Koniec', ui.ts(k.endAt), e('zegar')),
        k.winnerIds.length ? ui.row(k.winnerIds.length > 1 ? 'Wygrywają' : 'Wygrywa', wzmianki(k.winnerIds), e('topka')) : null,
      ),
    ],
    rows: koniec ? [] : [ui.buttons(ui.button(`ks:join:${k.code}`, 'Biorę Udział', e('konkurs')))],
    banner: 'giveaway',
    footer: `Konkurs ${k.code}`,
    ...(koniec ? {} : naGore(guild.id, 'pingGiveaway')),
  });
}
const kanal = (guild, k) => guild.channels.fetch(k.channelId).catch(() => null);
async function odswiez(guild, k) {
  const ch = await kanal(guild, k);
  const msg = ch && k.messageId && (await ch.messages.fetch(k.messageId).catch(() => null));
  if (msg) await ui.edytuj(msg, karta(guild, k)).catch((err) => console.error('⚠️ Karta konkursu:', err.message));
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
  const co = ui.clean(prize);
  if (!co) return { stop: '**Wpisz** nagrodę.' };
  if (!ms) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (ms < G.minMinutes * MIN || ms > G.maxDays * DZIEN) return { stop: `**Konkurs** może trwać od ${ui.code(`${G.minMinutes} min`)} do ${ui.code(ui.odm(G.maxDays, 'dnia', 'dni', 'dni'))}.` };
  if (!Number.isInteger(ile) || ile < 1 || ile > G.maxWinners) return { stop: `**Zwycięzców** może być od ${ui.code(1)} do ${ui.code(G.maxWinners)}.` };
  const id = ids.channelId(guild.id, 'giveaways');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { stop: config.texts.errors.notSetup };
  const k = await Giveaway.create({ guildId: guild.id, code: ui.kodDuzy(6), prize: co, winners: ile, endAt: new Date(Date.now() + ms), channelId: ch.id, createdBy: byId });
  try {
    k.messageId = (await ch.send(karta(guild, k))).id;
    await k.save();
  } catch (err) {
    await Giveaway.deleteOne({ _id: k._id }); // bez karty nikt się nie zapisze
    throw err;
  }
  await log(guild, 'serwer', 'Nowy Konkurs', [nagroda(k), ui.row('Zwycięzców', ui.code(k.winners), e('topka')), ui.row('Koniec', ui.ts(k.endAt, 'f'), e('zegar')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag')), ui.row('Dodaje', `<@${byId}>`, e('korona'))]);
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
// zwycięzcy: wiadomość z pingiem i przyciskiem na kanale + PV z linkiem do niej
async function rozdaj(guild, k, komu) {
  if (!komu.length) return;
  const ch = await kanal(guild, k);
  const msg =
    ch &&
    (await ch
      .send(
        ui.info([ui.zaczepka({ body: `**Gratulacje!** Wpada __${k.prize}__!`, cta: '**Kliknij** przycisk **__poniżej__** i **odbierz** nagrodę!' }, 'konfetti')], {
          title: 'Wyniki Konkursu',
          footer: `Konkurs ${k.code}`,
          top: wzmianki(komu),
          mentions: { users: komu },
          rows: [ui.buttons(ui.button(`ks:odbierz:${k.code}`, 'Odbierz Nagrodę', e('prezent')))],
        }),
      )
      .catch((err) => console.error('⚠️ Wyniki konkursu:', err.message)));
  const pv = ui.panel({ title: 'Wygrany Konkurs', small: true, blocks: [ui.quote(`**Gratulacje!** To Ty __zgarniasz__ **${k.prize}**!`, e('konfetti'))], rows: msg ? [ui.buttons(ui.linkButton(msg.url, 'Odbierz Nagrodę', e('prezent')))] : [], footer: `Konkurs ${k.code}` });
  for (const id of komu) await (await guild.client.users.fetch(id).catch(() => null))?.send(pv).catch(() => {});
}
const koncze = new Set(); // tick i ręczne zakończenie naraz = jedno losowanie
async function zakoncz(guild, code) {
  if (koncze.has(code)) return null;
  koncze.add(code);
  try {
    const k = await Giveaway.findOne({ guildId: guild.id, code }).lean();
    if (!k || k.announced) return null;
    // wyniki i koniec to jeden zapis: przerwane w połowie ogłaszanie tick dokończy, ale nie wylosuje drugi raz
    const po = k.status === 'ended' ? k : await Giveaway.findOneAndUpdate({ _id: k._id, status: 'active' }, { status: 'ended', endAt: new Date(), winnerIds: await losuj(guild, k.entrants, k.winners) }, { new: true }).lean();
    if (!po) return null;
    await odswiez(guild, po);
    await rozdaj(guild, po, po.winnerIds);
    await Giveaway.updateOne({ _id: po._id }, { announced: true });
    await log(guild, 'serwer', 'Konkurs Zakończony', [nagroda(po), ui.row('Brało Udział', ui.code(osob(po.entrants.length)), e('osoby')), po.winnerIds.length ? ui.row('Wygrywa', wzmianki(po.winnerIds), e('topka')) : null]);
    return po;
  } finally {
    koncze.delete(code);
  }
}
// ktoś nie odebrał nagrody → w to miejsce losujemy nową osobę (jedną na raz) → komunikat dla administracji
async function losujNowa(guild, code) {
  const k = await Giveaway.findOne({ guildId: guild.id, code, status: 'ended' }).lean();
  if (!k) return ODP('**Nie ma** takiego zakończonego __konkursu__.', 'err');
  const odebrane = await Ticket.distinct('userId', { guildId: guild.id, type: 'nagroda', refId: code });
  const zamiast = k.winnerIds.find((id) => !odebrane.includes(id));
  if (k.winnerIds.length && !zamiast) return ODP('**Nagroda** z tego konkursu jest już __odebrana__.', 'info');
  const [nowa] = await losuj(guild, k.entrants.filter((id) => !k.winnerIds.includes(id) && !k.droppedIds.includes(id)), 1);
  if (!zamiast || !nowa) return ODP('**Nie ma** już nikogo do __wylosowania__.', 'info');
  const po = await Giveaway.findOneAndUpdate({ _id: k._id, winnerIds: zamiast }, { $set: { 'winnerIds.$': nowa }, $push: { droppedIds: zamiast } }, { new: true }).lean();
  if (!po) return ODP('**Nie ma** już nikogo do __wylosowania__.', 'info');
  await odswiez(guild, po);
  await rozdaj(guild, po, [nowa]);
  await log(guild, 'serwer', 'Konkurs', [nagroda(k), ui.row('Wygrywa', `<@${nowa}>`, e('topka')), ui.row('Zamiast', `<@${zamiast}>`, e('zmiana'))]);
  return ODP(`**Wygrywa** teraz <@${nowa}>.`);
}

// ───────────── ODBIÓR (ticket) ─────────────
// na tickecie „Odbiór Nagrody” ekipa od razu widzi, czy ta osoba naprawdę wygrała
tickets.rejestrujTyp('nagroda', {
  wiersze: async (t) => {
    const lista = await Giveaway.find({ guildId: t.guildId, status: 'ended', winnerIds: t.userId, ...(t.refId ? { code: t.refId } : { endAt: { $gte: new Date(t.createdAt.getTime() - 30 * DZIEN) } }) }).sort({ endAt: -1 }).limit(3).lean();
    return [...t.answers, { label: 'Wygrana W Konkursie', value: lista.map((k) => `${k.prize} (${k.code})`).join(', ') || 'Bot jej nie widzi' }];
  },
});
async function odbierz(i, code) {
  const k = await Giveaway.findOne({ guildId: i.guildId, code, status: 'ended', winnerIds: i.user.id }).lean();
  if (!k) return i.reply(ODP('Ta **nagroda** nie jest __dla Ciebie__.', 'err'));
  const t = await Ticket.findOne({ guildId: i.guildId, type: 'nagroda', userId: i.user.id, refId: code }).sort({ createdAt: -1 }).lean();
  if (t) return i.reply(ODP(t.status === 'open' ? `**Twój ticket** już czeka: <#${t.channelId}>` : 'Ta **nagroda** jest już __odebrana__.', 'info'));
  return tickets.pokazFormularz(i, 'nagroda', { refId: code });
}

// ───────────── /konkurs ─────────────
async function widok(guild) {
  const [trwaja, stare] = await Promise.all([Giveaway.find({ guildId: guild.id, status: 'active' }).sort({ endAt: 1 }).limit(10).lean(), Giveaway.find({ guildId: guild.id, status: 'ended', 'winnerIds.0': { $exists: true } }).sort({ endAt: -1 }).limit(10).lean()]);
  const opcje = (lista) => lista.map((k) => ({ label: `${ui.tnij(k.prize, 60)} (${osob(k.entrants.length)})`, value: k.code }));
  return ui.panel({
    title: 'Konkurs',
    blocks: [trwaja.length ? trwaja.map((k) => ui.quote(`**${ui.tnij(k.prize, 60)}** - ${ui.code(osob(k.entrants.length))}, koniec ${ui.ts(k.endAt)}`)).join('\n') : ui.quote('**Nie ma** teraz żadnego __konkursu__.', e('info'))],
    rows: [
      trwaja.length ? ui.select('ks:end', 'Zakończ konkurs teraz...', opcje(trwaja)) : null,
      stare.length ? ui.select('ks:los', 'Wylosuj nową osobę...', opcje(stare)) : null,
      ui.buttons(ui.button('ks:new', 'Nowy Konkurs', e('plus'))),
    ],
    ephemeral: true,
  });
}
const okienko = () =>
  ui.modal('ks:newM', 'Nowy Konkurs', [
    { id: 'prize', label: 'Nagroda', placeholder: 'np. 500 000$ na Lifesteal', max: 100 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', max: 12 },
    { id: 'winners', label: 'Ilu Zwycięzców?', placeholder: 'np. 1', value: '1', max: 2 },
  ]);

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'odbierz') return odbierz(i, code);
  if (akcja === 'join') {
    if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
    const trwa = { guildId: i.guildId, code, status: 'active', endAt: { $gt: new Date() } };
    const zapis = await Giveaway.updateOne({ ...trwa, entrants: { $ne: i.user.id } }, { $push: { entrants: i.user.id } });
    const wypis = zapis.modifiedCount ? null : await Giveaway.updateOne({ ...trwa, entrants: i.user.id }, { $pull: { entrants: i.user.id } });
    if (wypis && !wypis.modifiedCount) return i.reply(ODP('Ten **konkurs** już się __skończył__.', 'info'));
    odswiezZaChwile(i.guild, code);
    return i.reply(wypis ? ODP('**Nie bierzesz** już __udziału__ w tym konkursie.', 'info') : ODP('**Bierzesz udział!** Trzymamy __kciuki__!'));
  }
  // reszta tylko dla administracji
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    const w = await start(i.guild, { prize: ui.wartosc(i, 'prize'), czas: ui.wartosc(i, 'czas'), winners: ui.wartosc(i, 'winners') }, i.user.id);
    return i.editReply(ui.forReply(w.stop ? ODP(w.stop, 'err') : ODP(`**Konkurs** jest już na <#${w.k.channelId}>.`)));
  }
  if (akcja === 'end' || akcja === 'los') {
    await i.deferUpdate();
    const odp = akcja === 'los' ? await losujNowa(i.guild, i.values[0]) : (await zakoncz(i.guild, i.values[0])) ? ODP('**Konkurs** jest już __zakończony__.') : ODP('Ten **konkurs** już się __skończył__.', 'info');
    await i.editReply(ui.forEdit(await widok(i.guild)));
    return i.followUp(odp);
  }
  return null;
}

// co minutę: konkursy po czasie (także te, które skończyły się, gdy bot był wyłączony) i niedokończone ogłoszenia
async function tick(guild) {
  const lista = await Giveaway.find({ guildId: guild.id, $or: [{ status: 'active', endAt: { $lte: new Date() } }, { status: 'ended', announced: false }] }, { code: 1 }).limit(5).lean();
  for (const k of lista) await zakoncz(guild, k.code).catch((err) => console.error('⚠️ Konkurs:', err.message));
}

module.exports = { name: 'konkursy', prefix: 'ks', handle, tick, widok };
