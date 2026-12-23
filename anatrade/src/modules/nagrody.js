// 🧨 Anatrade™︲NAGRODY: wszystko, co ktoś wygra (drop, konkurs, zaproszenia, prezent od administracji), czeka w „Moje Nagrody”.
// Odbiór na tickecie „Odbiór Nagrody” (tryb i nick w grze) → „Nagroda Wydana” → ticket zamyka się sam.
// Ticket zamknięty bez wydania = nagroda wraca do właściciela i można ją odebrać jeszcze raz.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const cennik = require('./cennik.js');
const invites = require('./invites.js');
const tickets = require('./tickets.js');
const kasa = require('../services/kasa.js');
const kody = require('../services/kody.js');
const { Reward } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const PROGI = [...config.inviteRewards].sort((a, b) => a.at - b.at);
const SKAD = { drop: 'Drop', zapro: 'Zaproszenia', konkurs: 'Konkurs', admin: 'Prezent Od Nas' };
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const zapro = (n) => ui.odm(n, 'zaproszenie', 'zaproszenia', 'zaproszeń');
const pelna = (n) => kasa.pelna(n).replace(/\u00a0/g, ' ');

// „500k$” → 500 000$ (kaska), „Nitro na miesiąc” → zwykła nagroda (sam tekst)
function zTekstu(txt) {
  const w = kasa.parsuj(txt);
  return w?.typ === 'kasa' ? { label: pelna(w.kasa), kasa: w.kasa } : { label: ui.clean(txt).slice(0, 100), kasa: 0 };
}
const niewygasla = () => ({ $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] });
const czekaja = (guildId, userId) => Reward.find({ guildId, userId, status: 'waiting', ...niewygasla() }).sort({ expiresAt: 1, createdAt: 1 }).limit(25).lean();

// nowa nagroda (null = ta sama już kiedyś wpadła, np. ten próg zaproszeń)
async function daj(guild, { userId, source, label, kasa: ile = 0, ref }) {
  const expiresAt = source === 'zapro' ? null : new Date(Date.now() + config.rewards.validDays * DZIEN); // za zaproszenia czeka bez końca
  for (let n = 0; n < 5; n += 1) {
    try {
      return await Reward.create({ guildId: guild.id, code: ui.kodDuzy(8), userId, source, label, kasa: ile, ref, expiresAt });
    } catch (err) {
      if (err.code !== 11000) throw err;
      if (/ref/.test(err.message)) return null;
    }
  }
  throw new Error('Nie udało się wylosować kodu nagrody');
}
const przyciskTicketa = (guildId) => {
  const url = ids.channelUrl(guildId, 'tickets');
  return url ? [ui.buttons(ui.linkButton(url, 'Stwórz Ticket', e('ticket')))] : [];
};
// PV: „Masz nagrodę” + ile czasu na odbiór
async function napisz(guild, user, r, { tytul = 'Nowa Nagroda', zdanie, za } = {}) {
  const linie = [ui.quote(zdanie || '**Masz nagrodę** do __odebrania__!', e('prezent')), '', ui.row('Nagroda', ui.code(r.label), e('worek')), za ? ui.row('Za Co', ui.code(za), e('info')) : null, r.expiresAt ? ui.row('Odbierz Do', ui.ts(r.expiresAt, 'f'), e('zegar')) : null];
  await user?.send(ui.panel({ title: tytul, small: true, blocks: [linie.filter((x) => x !== null).join('\n')], rows: przyciskTicketa(guild.id), footer: 'Nagrody' })).catch(() => {});
}

// ───────────── MOJE NAGRODY (panel klienta, #drop) ─────────────
const opisNagrody = (r) => ui.li(`**${r.label}** - ${SKAD[r.source]}${r.expiresAt ? `, odbierz do ${ui.ts(r.expiresAt, 'f')}` : ''}`, e('prezent'));
async function widokMoje(i) {
  const [nagrody, moje] = await Promise.all([czekaja(i.guildId, i.user.id), kody.moje(i.guildId, i.user.id)]);
  if (!nagrody.length && !moje.length) return ODP('**Nie masz** teraz żadnej __nagrody__.', 'info', 'Moje Nagrody');
  return ui.panel({
    title: 'Moje Nagrody',
    blocks: [
      [
        ...nagrody.map(opisNagrody),
        ...moje.map((k) => ui.li(`${ui.code(k.code)} - kod na ${ui.code(`-${k.pct}%`)}, ważny do ${ui.ts(k.expiresAt, 'f')}`, e('procent'))),
        ...(moje.length ? ['', ui.cta('**Kod** wpisz przy __zakupie__!')] : []),
      ].join('\n'),
    ],
    rows: nagrody.length ? [ui.buttons(ui.button('ng:odbierz', 'Odbierz Nagrodę', e('ticket')))] : [],
    ephemeral: true,
    footer: 'Nagrody',
  });
}

// ───────────── TICKET „ODBIÓR NAGRODY” ─────────────
async function pokaz(i) {
  const [lista, tryby] = await Promise.all([czekaja(i.guildId, i.user.id), cennik.dostepne(i.guildId, 'kurs')]);
  const kaska = lista.some((r) => r.kasa); // tryb i nick są potrzebne tylko przy kasce
  const musi = lista.every((r) => r.kasa);
  return i.showModal(
    ui.modal('ng:form', 'Odbiór Nagrody', [
      { id: 'reward', label: 'Nagroda', type: 'select', placeholder: 'Wybierz nagrodę...', options: lista.map((r, n) => ({ label: `${r.label} - ${SKAD[r.source]}`, value: r.code, emoji: e('prezent'), default: lista.length === 1 && !n })) },
      kaska && tryby.length ? { id: 'mode', label: 'Na Jakim Trybie?', type: 'select', placeholder: 'Wybierz tryb...', required: musi, options: tryby.map((p) => ({ label: p.name, value: p.name, emoji: e(p.icon) })) } : null,
      kaska ? { id: 'nick', label: 'Nick W Grze', placeholder: 'np. Steve', required: musi, max: 20 } : null,
    ]),
  );
}
// nagroda wraca do właściciela; mało czasu na odbiór → dokładamy dobę
async function oddaj(guildId, code) {
  const r = await Reward.findOneAndUpdate({ guildId, code, status: 'ticket' }, { status: 'waiting', ticketCode: null }, { new: true });
  const doba = new Date(Date.now() + DZIEN);
  if (r?.expiresAt && r.expiresAt < doba) await Reward.updateOne({ _id: r._id }, { expiresAt: doba });
}
async function zFormularza(i) {
  const code = String(ui.wartosc(i, 'reward'));
  const mode = String(ui.wartosc(i, 'mode') || '');
  const nick = ui.clean(ui.wartosc(i, 'nick')).slice(0, 20);
  const wynik = await tickets.zalozZFormularza(i, 'nagroda', async () => {
    const r = await Reward.findOne({ guildId: i.guildId, code, userId: i.user.id, status: 'waiting', ...niewygasla() }).lean();
    if (!r) return { stop: 'Tej nagrody **już nie ma**.' };
    if (r.kasa && (!mode || nick.length < 2)) return { stop: '**Wybierz** tryb i **wpisz** swój __nick w grze__.' };
    // rezerwacja: ta sama nagroda nie otworzy dwóch ticketów
    if (!(await Reward.updateOne({ _id: r._id, status: 'waiting' }, { status: 'ticket' })).modifiedCount) return { stop: 'Tej nagrody **już nie ma**.' };
    const answers = [{ label: 'Nagroda', value: r.label }, { label: 'Skąd', value: SKAD[r.source] }, r.kasa ? { label: 'Tryb', value: mode } : null, nick ? { label: 'Nick W Grze', value: nick } : null];
    return { answers: answers.filter(Boolean), refId: r.code, cofnij: () => oddaj(i.guildId, r.code) };
  });
  if (wynik) await Reward.updateOne({ guildId: i.guildId, code }, { ticketCode: wynik.ticket.code });
}
tickets.rejestrujTyp('nagroda', {
  sprawdz: async (i) => ((await czekaja(i.guildId, i.user.id)).length ? null : '**Nie masz** teraz żadnej __nagrody__ do odebrania.'),
  pokaz,
  przyciski: async (t) => ((await Reward.exists({ guildId: t.guildId, code: t.refId, status: 'ticket' })) ? [ui.button('ng:wydana', 'Nagroda Wydana', e('prezent'))] : []),
  poZamknieciu: (guild, t) => oddaj(guild.id, t.refId),
});
// zespół: „Nagroda Wydana” → log i zamknięcie ticketu za minutę
async function wydana(i) {
  const t = await tickets.zKanalu(i.channelId);
  if (!t || t.type !== 'nagroda') return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  if (!tickets.obsluga(i.member, t) || (i.user.id === t.userId && !ids.isAdmin(i.member))) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));
  const r = await Reward.findOneAndUpdate({ guildId: i.guildId, code: t.refId, status: 'ticket' }, { status: 'given', givenBy: i.user.id, givenAt: new Date() }, { new: true }).lean();
  if (!r) return i.reply(ODP('Ta nagroda jest **już wydana**.', 'info'));
  await i.deferUpdate();
  await tickets.odswiezPodsumowanie(i.guild, t); // przycisk znika
  const user = await i.client.users.fetch(t.userId).catch(() => null);
  await log(i.guild, 'nagrody', 'Nagroda Wydana', [ui.row('Osoba', user ? kto(user) : `<@${t.userId}>`, e('osoba')), ui.row('Nagroda', ui.code(r.label), e('prezent')), ui.row('Skąd', ui.code(SKAD[r.source]), e('info')), ui.row('Wydaje', `<@${i.user.id}>`, e('support')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user });
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Nagroda wydana', delaySec: 60 });
}

// ───────────── NAGRODY ZA ZAPROSZENIA ─────────────
registry.register('inviteRewards', async () => {
  const tx = config.texts.inviteRewards;
  const progi = PROGI.map((p) => ui.row(`Za ${p.at} ${ui.forma(p.at, 'Zaproszenie', 'Zaproszenia', 'Zaproszeń')}`, ui.code(kasa.pelna(p.kasa)), e('zaproszenie')));
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'prezent', ...progi)], rows: [ui.buttons(ui.button('ng:zapro', tx.button, e('prezent')))], banner: 'nagroda', footer: 'Nagrody Za Zaproszenia' });
});
// osiągnięty próg → nagroda wpada sama (każdy próg raz) i leci PV
async function zaProgi(guild, user, razem, pv = true) {
  for (const p of PROGI.filter((x) => razem >= x.at)) {
    const r = await daj(guild, { userId: user.id, source: 'zapro', label: pelna(p.kasa), kasa: p.kasa, ref: `zapro:${p.at}` });
    if (!r) continue;
    if (pv) await napisz(guild, user, r, { zdanie: `**Masz już** ${ui.code(zapro(razem))}, więc czeka na Ciebie __nagroda__!` });
    await log(guild, 'nagrody', 'Nagroda Za Zaproszenia', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Nagroda', ui.code(r.label), e('prezent')), ui.row('Próg', ui.code(zapro(p.at)), e('zaproszenie'))], { user });
  }
}
async function odbierzZapro(i) {
  await i.deferReply({ flags: ui.EPH });
  const { razem } = await invites.liczba(i.guildId, i.user.id);
  await zaProgi(i.guild, i.user, razem, false);
  const lista = (await czekaja(i.guildId, i.user.id)).filter((r) => r.source === 'zapro');
  const nast = PROGI.find((p) => razem < p.at);
  const linie = [ui.row('Zaproszenia', ui.code(razem), e('zaproszenie')), nast ? ui.row(`Do ${kasa.pelna(nast.kasa)}`, `brakuje ${ui.code(nast.at - razem)}`, e('wykres')) : null, ...lista.map((r) => ui.row('Do Odebrania', ui.code(r.label), e('prezent')))];
  return i.editReply(ui.forEdit(ui.panel({ title: 'Nagrody Za Zaproszenia', blocks: [linie.filter(Boolean).join('\n')], rows: lista.length ? [ui.buttons(ui.button('ng:odbierz', 'Odbierz Nagrodę', e('ticket')))] : [], ephemeral: true, footer: 'Nagrody' })));
}

// ───────────── PREZENT OD ADMINISTRACJI (Panel Admina → Daj Nagrodę) ─────────────
const okienko = (i) =>
  i.showModal(
    ui.modal('ng:dajM', 'Daj Nagrodę', [
      { id: 'user', label: 'Osoba', type: 'user', maxValues: 1 },
      { id: 'co', label: 'Nagroda', placeholder: 'np. 500k$ albo Nitro', max: 100 },
      { id: 'za', label: 'Za Co? (Opcjonalnie)', placeholder: 'np. pomoc na serwerze', required: false, max: 150 },
    ]),
  );
// (okienko i /nagroda)
async function prezent(i, { user, co: wpis, za: zaCo }) {
  const co = zTekstu(wpis);
  if (!user || user.bot || !co.label) return i.reply(ODP('**Wybierz** osobę i wpisz __nagrodę__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const za = ui.clean(zaCo).slice(0, 150);
  const r = await daj(i.guild, { userId: user.id, source: 'admin', ...co });
  await napisz(i.guild, user, r, { za });
  await log(i.guild, 'nagrody', 'Prezent Od Administracji', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Nagroda', ui.code(r.label), e('prezent')), za ? ui.row('Za Co', ui.code(za), e('info')) : null, ui.row('Daje', `<@${i.user.id}>`, e('korona'))], { user });
  return i.editReply(ui.forEdit(ODP(`**Nagroda** ${ui.code(r.label)} czeka już na <@${user.id}>.`)));
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'odbierz') return tickets.pokazFormularz(i, 'nagroda');
  if (akcja === 'form') return zFormularza(i);
  if (akcja === 'wydana') return wydana(i);
  if (akcja === 'zapro') return odbierzZapro(i);
  if (akcja === 'dajM') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const uid = ui.osoby(i, 'user')[0];
    return prezent(i, { user: uid && (await i.client.users.fetch(uid).catch(() => null)), co: ui.wartosc(i, 'co'), za: ui.wartosc(i, 'za') });
  }
  return null;
}
// nieodebrane na czas przepadają
const tick = (guild) => Reward.updateMany({ guildId: guild.id, status: 'waiting', expiresAt: { $ne: null, $lte: new Date() } }, { status: 'expired' });

module.exports = { name: 'nagrody', prefix: 'ng', handle, tick, daj, napisz, zTekstu, zaProgi, widokMoje, okienko, prezent };
