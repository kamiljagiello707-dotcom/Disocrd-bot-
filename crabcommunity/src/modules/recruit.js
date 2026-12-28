// 🦀 CrabCommunity︲REKRUTACJA (#rekrutacja): panel ze stanowiskami i wymaganiami → formularz pod stanowisko → prywatny ticket z podaniem (czyta go tylko administracja).
// Bot sam pilnuje wymagań: wiek, wiek konta Discord, a na Media także liczba obserwujących.
// Decyzja na tickecie: „Przyjmij” (Pomocnik i Moderator → ranga na start, Media → co dostaje za filmy) albo „Odrzuć” (powód).
// Rangę, kartę na #awanse i powitanie na PV robi modules/team.js (a dla Media i Realizatora modules/media.js) – tak samo jak przy /awans i Panelu Ownera.
// Stanowiska otwiera i zmienia ich wymagania Panel Ownera → Rekrutacja. Każde podanie zostaje w bazie (Application).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const team = require('./team.js');
const media = require('./media.js');
const filmy = require('../services/filmy.js');
const ustawienia = require('../services/ustawienia.js');
const { Application, Ticket, Profile, Punishment } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.recruit;
const TX = config.texts.recruit;
const DZIEN = 24 * 60 * 60 * 1000;
const DECYZJA = { accepted: 'Przyjęte', rejected: 'Odrzucone' };
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const stanowisko = (guildId, id) => ustawienia.stanowiska(guildId).find((p) => p.id === id);
const nazwaStanowiska = (id) => R.positions.find((p) => p.id === id)?.name || id;
const lat = (n) => ui.code(`${n} lat`);
const osob = (n) => ui.code(ui.odm(n, 'osoba', 'osoby', 'osób'));
const dni = (n) => ui.code(ui.odm(n, 'dzień', 'dni', 'dni'));

// ───────────── PANEL ─────────────
// „🛟︲Pomocnik - Szukamy”, a pod spodem szare pigułki z wymaganiami
const wymagania = (p) =>
  [p.minAge && `${p.minAge}+ lat`, p.minFollow && `${p.minFollow}+ obserwujących`, p.accountDays && `konto ${p.accountDays}+ dni`, p.slots && ui.odm(p.slots, 'miejsce', 'miejsca', 'miejsc')].filter(Boolean).map((x) => ui.code(x.replace(/ /g, '\u00a0'))).join(' . '); // twarda spacja: pigułka nie łamie się w połowie
const wpis = (p, zawsze = false) => [ui.linia(e(p.icon), `**${p.name}** - **__${p.open ? TX.open : TX.closed}__**`), (p.open || zawsze) && wymagania(p) ? `> -# ${wymagania(p)}` : null].filter(Boolean).join('\n');

registry.register('recruit', async (guild) => {
  const lista = ustawienia.stanowiska(guild.id);
  const otwarte = lista.filter((p) => p.open);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(otwarte.length ? TX : { ...TX, cta: null }, 'kadra', lista.map((p) => wpis(p)).join('\n\n'))],
    rows: [otwarte.length ? ui.select('rk:pick', TX.placeholder, otwarte.map((p) => ({ label: p.name, description: p.text, value: p.id, emoji: e(p.icon) }))) : ui.buttons(ui.wynik('rk:none', TX.noneLabel, e('klodka')))],
    banner: 'recruit',
  });
});

// ───────────── KTO MOŻE ZŁOŻYĆ PODANIE ─────────────
// ta osoba ma już tę rangę (albo wyższą) → nazwa rangi
function maRange(member, p) {
  if (!team.RANGI.includes(p.role)) return ids.maRole(member, [p.role]) ? p.name : null; // Media i Realizator stoją poza drabinką ekipy
  const r = team.ranga(member);
  return r && team.RANGI.indexOf(r) <= team.RANGI.indexOf(p.role) ? team.nazwa(r) : null;
}
// → tekst odmowy albo null
async function odmowa(i, p) {
  if (!p?.open) return TX.off;
  const ma = maRange(i.member, p);
  if (ma) return ui.fill(TX.rank, { rank: ui.code(ma) });
  const moje = { guildId: i.guildId, userId: i.user.id };
  const otwarty = await Ticket.findOne({ ...moje, type: 'rekrutacja', status: 'open' }, { channelId: 1 }).lean();
  if (otwarty) return ui.fill(TX.has, { channel: `<#${otwarty.channelId}>` });
  const ost = await Application.findOne({ ...moje, status: 'rejected' }).sort({ decidedAt: -1 }).lean();
  const od = ost ? ost.decidedAt.getTime() + R.cooldownDays * DZIEN : 0;
  if (od > Date.now()) return ui.fill(TX.wait, { when: ui.ts(od / 1000) });
  return Date.now() - i.user.createdTimestamp < (p.accountDays || 0) * DZIEN ? ui.fill(TX.young, { days: dni(p.accountDays) }) : null;
}

// ───────────── FORMULARZ ─────────────
// coś źle wpisane → „Popraw Podanie” otwiera okienko z tym, co już było (po restarcie bota – puste)
const szkice = new Map(); // guildId:userId → { stanowisko, pola }
const klucz = (i) => `${i.guildId}:${i.user.id}`;
function okienko(i, p) {
  const s = szkice.get(klucz(i));
  const wpisane = s?.id === p.id ? s.pola : {};
  return ui.modal(
    `rk:form:${p.id}`,
    p.name,
    p.questions.map((q) => (q.type === 'select' ? { ...q, options: q.options.map((o) => ({ label: o, value: o, default: String(wpisane[q.id] || '').split(', ').includes(o) })) } : { ...q, value: wpisane[q.id] })),
  );
}
// „50”, „50+”, „ok. 1 200” → liczba (null = tu nie ma liczby)
const liczba = (txt) => {
  const m = /^\D*(\d[\d\s]*)\D*$/.exec(String(txt || ''));
  return m ? Number(m[1].replace(/\s/g, '')) : null;
};
const doPoprawy = (tresc, p) =>
  ui.panel({ title: 'Uwaga', blocks: [ui.quote(tresc, e('nie'))], rows: [ui.buttons(ui.button(`rk:fix:${p.id}`, 'Popraw Podanie', e('olowek')))], ephemeral: true, color: ui.KOLORY.err });

// okienko → dane podania albo { stop: dlaczego nie }
async function sprawdz(i, p) {
  const stop = await odmowa(i, p); // w trakcie pisania ktoś mógł zamknąć stanowisko
  if (stop) return { stop };
  const pola = Object.fromEntries(p.questions.map((q) => [q.id, [].concat(ui.wartosc(i, q.id) || '').join(', ').slice(0, 1000)]));
  const [age, follow, profil] = [liczba(pola.wiek), filmy.obserwujacych(pola.obserwujacy), filmy.link(pola.profil)];
  const jest = (id) => p.questions.some((q) => q.id === id);
  const zle = jest('wiek') && !(age >= 1 && age <= 99) ? TX.badAge : jest('profil') && !profil ? TX.badProfile : jest('obserwujacy') && follow === null ? TX.badFollow : null;
  if (zle) {
    szkice.set(klucz(i), { id: p.id, pola });
    return { stop: doPoprawy(zle, p) };
  }
  // za mało lat albo obserwujących: tu nie ma czego poprawiać, a administracja widzi próbę w logach
  const brak = jest('wiek') && age < (p.minAge || 0) ? ui.fill(TX.minAge, { age: lat(p.minAge) }) : jest('obserwujacy') && follow < (p.minFollow || 0) ? ui.fill(TX.minFollow, { n: ui.code(`${p.minFollow} obserwujących`) }) : null;
  if (brak) {
    await log(i.guild, 'team', 'Podanie Nie Przeszło', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Stanowisko', ui.code(p.name), e(p.icon)), ui.row('Wiek', ui.code(`${age} (min. ${p.minAge || 0})`), e('kalendarz')), jest('obserwujacy') ? ui.row('Obserwujący', ui.code(`${follow} (min. ${p.minFollow || 0})`), e('osoby')) : null], { user: i.user });
    return { stop: brak };
  }
  if (profil) pola.profil = profil.url;
  return { age: age || 0, followers: follow || 0, answers: [{ label: 'Stanowisko', value: p.name }, ...p.questions.map((q) => ({ label: q.short || q.label, value: pola[q.id] }))] };
}

async function wyslij(i, p) {
  let podanie = null;
  const w = await tickets.zalozZFormularza(i, 'rekrutacja', async () => {
    const { stop, answers, age, followers } = await sprawdz(i, p);
    if (stop) return { stop };
    podanie = await Application.create({ guildId: i.guildId, userId: i.user.id, userTag: i.user.tag || i.user.username, position: p.id, age, followers });
    return { answers, refId: String(podanie._id), cofnij: () => Application.deleteOne({ _id: podanie._id }) };
  });
  if (!w) return null;
  szkice.delete(klucz(i));
  await Application.updateOne({ _id: podanie._id }, { ticketCode: w.ticket.code });
  return w;
}
// ───────────── TICKET Z PODANIEM ─────────────
const zTicketu = (t) => (t.refId ? Application.findById(t.refId).lean().catch(() => null) : null);
tickets.rejestrujTyp('rekrutacja', {
  pokaz: (i, p) => i.showModal(okienko(i, p)),
  // link do profilu ma się dać kliknąć
  wiersze: async (t) => {
    const a = await zTicketu(t);
    return [...t.answers.map((x) => (x.label === 'Profil' && filmy.link(x.value) ? { label: x.label, value: x.value, gotowe: true } : x)), DECYZJA[a?.status] ? { label: 'Decyzja', value: DECYZJA[a.status] } : null].filter(Boolean);
  },
  // czego kandydat nie wpisuje, a bot wie sam
  dodatek: async (guild, t) => {
    const [user, member, profil, kary, odrzucone] = await Promise.all([
      guild.client.users.fetch(t.userId).catch(() => null),
      guild.members.fetch(t.userId).catch(() => null),
      Profile.findOne({ guildId: guild.id, userId: t.userId }).lean(),
      Punishment.countDocuments({ guildId: guild.id, userId: t.userId, removedBy: null }),
      Application.countDocuments({ guildId: guild.id, userId: t.userId, status: 'rejected', _id: { $ne: t.refId } }),
    ]);
    return [
      ui.sekcja(e('lupa'), 'Sprawdzone Przez Bota:'),
      user ? tickets.punkt('Konto Od', ui.ts(user.createdTimestamp / 1000)) : null,
      member?.joinedTimestamp ? tickets.punkt('Na Serwerze Od', ui.ts(member.joinedTimestamp / 1000)) : null,
      profil?.level ? tickets.punkt('Poziom', ui.code(profil.level)) : null,
      profil?.messages ? tickets.punkt('Wiadomości', ui.code(profil.messages)) : null,
      kary ? tickets.punkt('Kary', ui.code(kary)) : null,
      odrzucone ? tickets.punkt('Odrzucone Podania', ui.code(odrzucone)) : null,
    ].filter(Boolean).join('\n');
  },
  przyciski: async (t) => ((await zTicketu(t))?.status === 'open' ? ui.buttons(ui.button('rk:ok', 'Przyjmij', e('tak'), 'green'), ui.button('rk:no', 'Odrzuć', e('nie'), 'red')) : null),
  // ticket zniknął bez decyzji → podanie nie blokuje następnego
  poZamknieciu: (guild, t) => Application.updateOne({ guildId: guild.id, ticketCode: t.code, status: 'open' }, { status: 'closed' }),
});

// ───────────── DECYZJA ─────────────
function okienkoPrzyjecia(p) {
  return ui.modal('rk:okM', `Przyjmij: ${p.name}`, [
    !team.RANGI.includes(p.role)
      ? { id: 'umowa', label: 'Co Ta Osoba Dostaje? (Opcjonalnie)', description: 'Zobaczy to na tickecie i na PV', placeholder: 'np. Nitro za 3 filmy w tygodniu', required: false, max: 150 }
      : { id: 'ranga', label: 'Ranga Na Start', type: 'select', options: (p.ranks || [p.role]).map((k, n) => ({ label: team.nazwa(k), value: k, emoji: e(n ? 'zegar' : 'medal'), default: !n })) },
  ]);
}
// → { tekst, wiersze } albo { blad }
async function nadaj(i, member, p) {
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: team.NA_LISCIE };
  if (!team.RANGI.includes(p.role)) {
    const umowa = ui.clean(ui.wartosc(i, 'umowa'));
    return { ...(await media.dodaj(i.guild, member, i.user.id, { umowa, rola: p.role })), ranga: p.name, wiersze: umowa ? [ui.row('Co Dostajesz', ui.code(umowa), e('prezent'))] : [] };
  }
  const k = (p.ranks || [p.role]).find((x) => x === ui.wartosc(i, 'ranga')) || p.role;
  return { ...(await team.zmienRange(i.guild, member, k, { byId: i.user.id, awans: true })), ranga: team.nazwa(k), wiersze: [] };
}
// jedno miejsce = jedna osoba mniej; ostatnie zajęte → stanowisko się zamyka
async function zajmijMiejsce(guild, id) {
  const p = stanowisko(guild.id, id);
  if (!p?.slots) return;
  await ustawienia.zmienStanowisko(guild.id, id, p.slots > 1 ? { slots: p.slots - 1 } : { slots: 0, open: false });
  await registry.refresh(guild, 'recruit');
}
// wspólny koniec obu decyzji: karta na tickecie, log, świeże podsumowanie i zamknięcie po chwili
async function zakoncz(i, t, a, { tytul, wiersze, tresc, logi = [] }) {
  await Ticket.updateOne({ _id: t._id }, { lastStaffAt: new Date(), waitingSince: null });
  await tickets.schowajPowiadomienie(i.channel, t);
  await tickets.odswiezPodsumowanie(i.guild, t);
  await i.channel.send(ui.info([tresc, ...(wiersze.length ? ['', ...wiersze] : [])], { title: tytul, top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const user = await i.client.users.fetch(t.userId).catch(() => null);
  await log(i.guild, 'team', tytul, [ui.row('Osoba', kto(user || { id: t.userId, tag: t.userTag }), e('osoba')), ui.row('Stanowisko', ui.code(nazwaStanowiska(a.position)), e('kadra')), ...logi, a.followers ? ui.row('Obserwujący', osob(a.followers), e('osoby')) : null, ui.row('Decyduje', `<@${i.user.id}>`, e('korona')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user });
  await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: tytul, delaySec: R.closeAfterMin * 60 });
  return user;
}
// decyzję rezerwujemy w bazie – dwie osoby naraz nie przyjmą i nie odrzucą tego samego podania
const rezerwuj = (a, i, status, reason = '') => Application.findOneAndUpdate({ _id: a._id, status: 'open' }, { status, reason, decidedBy: i.user.id, decidedAt: new Date() }, { returnDocument: 'after' }).lean();

async function przyjmij(i, t, a) {
  await i.deferReply({ flags: ui.EPH });
  const STOP = (tresc) => i.editReply(ui.forReply(ODP(tresc, 'err')));
  const p = stanowisko(i.guildId, a.position);
  const member = await i.guild.members.fetch(t.userId).catch(() => null);
  if (!member) return STOP(config.texts.errors.notHere);
  if (!(await rezerwuj(a, i, 'accepted'))) return STOP(config.texts.errors.old);
  let w;
  try {
    w = await nadaj(i, member, p);
  } catch (err) {
    console.error('⚠️ Ranga z rekrutacji:', err.message);
    w = { blad: 'Bot **nie może** nadać tej rangi - przesuń __rolę bota__ wyżej.' };
  }
  // nic z tego nie wyszło → podanie dalej czeka na decyzję
  if (w.blad) {
    await Application.updateOne({ _id: a._id }, { status: 'open', decidedBy: null, decidedAt: null });
    return STOP(w.blad);
  }
  await zajmijMiejsce(i.guild, p.id);
  const dalej = { media: [TX.mediaCta, 'mediaPanel', '#panel·media'], partner: [TX.partnerCta, 'partners', '#partnerstwa'] }[p.role]; // co ta osoba ma teraz zrobić
  const cta = dalej ? ['', ui.cta(ui.fill(dalej[0], { channel: ids.channelMention(i.guildId, dalej[1], dalej[2]) }))] : [];
  await zakoncz(i, t, a, { tytul: 'Podanie Przyjęte', tresc: ui.quote(ui.fill(TX.accepted, { name: w.ranga }), e('konfetti')), wiersze: [...w.wiersze, ...cta].filter((x, n) => n || x), logi: [ui.row('Ranga', ui.code(w.ranga), e('medal')), ...w.wiersze] });
  return i.editReply(ui.forReply(ODP(w.tekst)));
}

async function odrzuc(i, t, a) {
  const powod = ui.clean(ui.wartosc(i, 'powod'));
  await i.deferReply({ flags: ui.EPH });
  const r = await rezerwuj(a, i, 'rejected', powod);
  if (!r) return i.editReply(ui.forReply(ODP(config.texts.errors.old, 'err')));
  const powodW = ui.row('Powód', ui.code(powod), e('info'));
  const wiersze = [powodW, R.cooldownDays ? ui.row('Następne Podanie', ui.ts((r.decidedAt.getTime() + R.cooldownDays * DZIEN) / 1000), e('kalendarz')) : null].filter(Boolean);
  const tresc = ui.quote(TX.rejected, e('info'));
  const user = await zakoncz(i, t, a, { tytul: 'Podanie Odrzucone', tresc, wiersze, logi: [powodW] });
  await user?.send(ui.panel({ title: 'Podanie Odrzucone', blocks: [[tresc, '', ...wiersze].join('\n')] })).catch(() => {});
  return i.editReply(ui.forReply(ODP('**Podanie** jest __odrzucone__.')));
}

// ───────────── PANEL OWNERA → REKRUTACJA ─────────────
function widokOwnera(guildId) {
  const lista = ustawienia.stanowiska(guildId);
  return ui.panel({
    title: TX.title,
    blocks: [[...lista.map((p) => wpis(p, true)), ui.cta('**Wybierz** stanowisko, które chcesz __zmienić__!')].join('\n\n')],
    rows: [ui.select('rk:edit', 'Wybierz Stanowisko Do Zmiany!', lista.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon) })))],
    ephemeral: true,
  });
}
const okienkoStanowiska = (p) =>
  ui.modal(`rk:editM:${p.id}`, p.name, [
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Szukamy', value: 'on', emoji: e('tak'), default: p.open }, { label: 'Mamy Komplet', value: 'off', emoji: e('nie'), default: !p.open }] },
    p.minFollow === undefined ? null : { id: 'minFollow', label: 'Ilu Obserwujących Trzeba Mieć?', placeholder: 'np. 100 (puste = bez wymagań)', value: p.minFollow || '', required: false, max: 7 },
    { id: 'minAge', label: 'Od Ilu Lat?', placeholder: 'np. 16 (puste = bez wymagań)', value: p.minAge || '', required: false, max: 2 },
    { id: 'accountDays', label: 'Ile Dni Ma Mieć Konto Discord?', placeholder: 'np. 30 (puste = bez wymagań)', value: p.accountDays || '', required: false, max: 4 },
    { id: 'slots', label: 'Ile Osób Szukasz?', placeholder: 'np. 2 (puste = bez limitu)', value: p.slots || '', required: false, max: 2 },
  ]);
async function zapiszStanowisko(i, p) {
  const pola = ['minFollow', 'minAge', 'accountDays', 'slots'].filter((k) => p[k] !== undefined);
  const nowe = { open: ui.wartosc(i, 'status') !== 'off' };
  for (const k of pola) {
    const txt = String(ui.wartosc(i, k) || '0');
    if (!/^\d+$/.test(txt)) return i.reply(ODP('**Wymagania** wpisz jako __liczby__.', 'err'));
    nowe[k] = Number(txt);
  }
  await i.deferUpdate();
  await ustawienia.zmienStanowisko(i.guildId, p.id, nowe);
  await i.editReply(ui.forEdit(widokOwnera(i.guildId)));
  const NAZWY = { open: ['Status', 'info', (x) => (x ? TX.open : TX.closed)], minFollow: ['Obserwujący', 'osoby'], minAge: ['Od Ilu Lat', 'kalendarz'], accountDays: ['Dni Konta', 'konto'], slots: ['Miejsca', 'osoby', (x) => x || 'Bez Limitu'] };
  const zmiany = Object.entries(NAZWY).filter(([k]) => k in nowe && nowe[k] !== p[k]).map(([k, [nazwa, ikona, opis = String]]) => ui.row(nazwa, `${ui.code(opis(p[k]))} ➜ ${ui.code(opis(nowe[k]))}`, e(ikona)));
  if (!zmiany.length) return null;
  await registry.refresh(i.guild, 'recruit');
  return log(i.guild, 'team', 'Zmiana Rekrutacji', [ui.row('Stanowisko', ui.code(p.name), e(p.icon)), ...zmiany, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'pick' || akcja === 'fix') {
    const p = stanowisko(i.guildId, akcja === 'pick' ? i.values[0] : id);
    const stop = await odmowa(i, p);
    await (stop ? i.reply(ODP(stop, 'err')) : tickets.pokazFormularz(i, 'rekrutacja', p));
    return akcja === 'pick' ? registry.reset(i, 'recruit') : null;
  }
  if (akcja === 'form') return wyslij(i, stanowisko(i.guildId, id));

  // Panel Ownera → Rekrutacja
  if (akcja === 'edit' || akcja === 'editM') {
    if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
    const p = stanowisko(i.guildId, akcja === 'edit' ? i.values[0] : id);
    if (!p) return i.reply(ODP(config.texts.errors.old, 'err'));
    return akcja === 'edit' ? i.showModal(okienkoStanowiska(p)) : zapiszStanowisko(i, p);
  }

  // decyzja na tickecie
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const t = await tickets.zKanalu(i.channelId);
  const a = t?.type === 'rekrutacja' && (await zTicketu(t));
  if (a?.status !== 'open' || !stanowisko(i.guildId, a.position)) return i.reply(ODP(config.texts.errors.old, 'err'));
  if (t.userId === i.user.id) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 'ok') return i.showModal(okienkoPrzyjecia(stanowisko(i.guildId, a.position)));
  if (akcja === 'no') return i.showModal(ui.modal('rk:noM', 'Odrzuć Podanie', [{ id: 'powod', label: 'Powód', description: 'Ta osoba go zobaczy', placeholder: 'np. za mało doświadczenia', max: 200 }]));
  if (akcja === 'okM') return przyjmij(i, t, a);
  if (akcja === 'noM') return odrzuc(i, t, a);
  return null;
}

module.exports = { name: 'rekrutacja', prefix: 'rk', handle, widokOwnera };
