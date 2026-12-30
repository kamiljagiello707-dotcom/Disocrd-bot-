// 🍂 LeafCode︲REKRUTACJA (#rekrutacja): panel ze stanowiskami i wymaganiami → formularz pod stanowisko → prywatny ticket z podaniem (czyta go tylko administracja).
// Bot sam pilnuje wymagań: wiek, wiek konta Discord, a gdy stanowisko o to pyta – także liczba legit checków (przesłane prace lądują w tickecie i na #dowody).
// Decyzja w tickecie: „Przyjmij” (Support → ranga, Developer i Grafik → limit zamówienia) albo „Odrzuć” (powód).
// Rangę, kartę na #awanse albo #zmiany i powitanie na PV robi modules/team.js – tak samo jak przy /awans i Panelu ownera.
// Stanowiska otwiera i zmienia ich wymagania Panel ownera → Rekrutacja. Każde podanie zostaje w bazie (Application).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const team = require('./team.js');
const proofy = require('../services/proofy.js');
const ustawienia = require('../services/ustawienia.js');
const { wydane } = require('./client.js');
const { Application, Ticket, LegitCheck } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.recruit;
const TX = config.texts.recruit;
const DZIEN = 24 * 60 * 60 * 1000;
const MAX_LC = 100000;
const DECYZJA = { accepted: 'Przyjęte', rejected: 'Odrzucone' };
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const stanowisko = (guildId, id) => ustawienia.stanowiska(guildId).find((p) => p.id === id);
const nazwaStanowiska = (id) => R.positions.find((p) => p.id === id)?.name || id;
const lat = (n) => ui.code(`${n} lat`);
const dni = (n) => ui.code(ui.odm(n, 'dzień', 'dni', 'dni'));

// ───────────── PANEL ─────────────
// „🛟︲Support”, a pod spodem szare pigułki z wymaganiami (Panel ownera → Rekrutacja); na #rekrutacja wymagania są w opisie opcji menu
const lista = (p) =>
  [p.minAge && `${p.minAge}+ lat`, p.minLc && `${p.minLc}+ LC`, p.accountDays && `konto ${p.accountDays}+ dni`, p.slots && ui.odm(p.slots, 'miejsce', 'miejsca', 'miejsc')].filter(Boolean);
const wymagania = (p) => lista(p).map((x) => ui.code(x.replace(/ /g, '\u00a0'))).join(' . '); // twarda spacja: pigułka nie łamie się w połowie
const wpis = (p, zStatusem) => [ui.linia(e(p.icon), `**${p.name}**${zStatusem ? ` - ${p.open ? TX.open : TX.closed}` : ''}`), wymagania(p) ? `> -# ${wymagania(p)}` : null].filter(Boolean).join('\n');

registry.register('recruit', async (guild) => {
  const otwarte = ustawienia.stanowiska(guild.id).filter((p) => p.open);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(otwarte.length ? TX : { body: TX.body }, 'kadra')],
    rows: [otwarte.length ? ui.select('rk:pick', TX.placeholder, otwarte.map((p) => ({ label: p.name, description: lista(p).join(', ') || p.text, value: p.id, emoji: e(p.icon) }))) : ui.buttons(ui.wynik('rk:none', TX.noneLabel, e('klodka')))],
    banner: 'recruit',
    footer: TX.title,
  });
});

// ───────────── KTO MOŻE ZŁOŻYĆ PODANIE ─────────────
// ta osoba ma już tę rangę (albo wyższą) → nazwa rangi
function maRange(member, p) {
  if (!team.RANGI.includes(p.role)) return [p.role, ...(p.extra || [])].every((k) => ids.maRole(member, [k])) ? p.name : null; // Developer i Grafik stoją poza drabinką zespołu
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
// coś źle wpisane → „Popraw podanie” otwiera okienko z tym, co już było (po restarcie bota – puste)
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
  ui.panel({ title: 'Uwaga', blocks: [ui.quote(tresc, e('nie'))], rows: [ui.buttons(ui.button(`rk:fix:${p.id}`, 'Popraw podanie', e('olowek')))], ephemeral: true, color: ui.KOLORY.err, footer: TX.title });

// okienko → dane podania albo { stop: dlaczego nie }
async function sprawdz(i, p, pliki) {
  const stop = await odmowa(i, p); // w trakcie pisania ktoś mógł zamknąć stanowisko
  if (stop) return { stop };
  const pola = Object.fromEntries(p.questions.filter((q) => q.type !== 'file').map((q) => [q.id, [].concat(ui.wartosc(i, q.id) || '').join(', ').slice(0, 1000)]));
  const [age, lc] = [liczba(pola.wiek), liczba(pola.lc)];
  const jest = (id) => p.questions.some((q) => q.id === id);
  const zle = jest('wiek') && !(age >= 1 && age <= 99) ? TX.badAge : jest('lc') && !(lc >= 0 && lc <= MAX_LC && lc !== null) ? TX.badLc : pliki.some((f) => !/^image\//.test(f.contentType || '')) ? TX.badFile : null;
  if (zle) {
    szkice.set(klucz(i), { id: p.id, pola });
    return { stop: doPoprawy(zle, p) };
  }
  // za mało lat albo legit checków: tu nie ma czego poprawiać, a administracja widzi próbę w logach
  const brak = jest('wiek') && age < (p.minAge || 0) ? ui.fill(TX.minAge, { age: lat(p.minAge) }) : jest('lc') && lc < (p.minLc || 0) ? ui.fill(TX.minLc, { lc: ui.code(`${p.minLc} LC`) }) : null;
  if (brak) {
    await log(i.guild, 'team', 'Podanie nie spełnia wymagań', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Stanowisko', ui.code(p.name), e(p.icon)), ui.row('Wiek', ui.code(`${age} (min. ${p.minAge || 0})`), e('kalendarz')), jest('lc') ? ui.row('Legit checki', ui.code(`${lc} (min. ${p.minLc || 0})`), e('legit')) : null], { user: i.user });
    return { stop: brak };
  }
  return { age: age || 0, lc: lc || 0, answers: [{ label: 'Stanowisko', value: p.name }, ...p.questions.filter((q) => q.type !== 'file' && pola[q.id]).map((q) => ({ label: q.short || q.label, value: pola[q.id] }))] };
}

async function wyslij(i, p) {
  const pliki = p ? p.questions.filter((q) => q.type === 'file').flatMap((q) => ui.pliki(i, q.id)) : [];
  let podanie = null;
  const w = await tickets.zalozZFormularza(i, 'rekrutacja', async () => {
    const { stop, answers, age, lc } = await sprawdz(i, p, pliki);
    if (stop) return { stop };
    podanie = await Application.create({ guildId: i.guildId, userId: i.user.id, userTag: i.user.tag || i.user.username, position: p.id, age, lc });
    return { answers, refId: String(podanie._id), cofnij: () => Application.deleteOne({ _id: podanie._id }) };
  });
  if (!w) return null;
  szkice.delete(klucz(i));
  await Application.updateOne({ _id: podanie._id }, { ticketCode: w.ticket.code });
  if (pliki.length) await pokazScreeny(i, w, podanie, pliki);
  return w;
}
// przesłane prace: galeria w tickecie + kopia na #dowody (zostaje po zamknięciu ticketa)
async function pokazScreeny(i, { ticket, channel }, podanie, pliki) {
  const mieszcza = pliki.filter((f) => !proofy.zaDuzy(i.guild, f)).map((f, n) => ({ attachment: f.url, name: `realizacja-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
  if (mieszcza.length) {
    const karta = ui.panel({ title: 'Realizacje kandydata', blocks: [{ gallery: mieszcza.map((f) => `attachment://${f.name}`) }], footer: TX.title });
    await channel.send({ ...karta, files: [...karta.files, ...mieszcza] }).catch((err) => console.error('⚠️ Realizacje kandydata:', err.message));
  }
  const proofs = await proofy.zapisz(i.guild, 'Realizacje kandydata', [ui.row('Osoba', kto(i.user), e('osoba')), podanie.lc ? ui.row('Legit checki', ui.code(podanie.lc), e('legit')) : null, ui.row('ID ticketa', ui.code(ticket.code), e('ticket'))], pliki, { user: i.user });
  await Application.updateOne({ _id: podanie._id }, { proofs });
}

// ───────────── TICKET Z PODANIEM ─────────────
const zTicketu = (t) => (t.refId ? Application.findById(t.refId).lean().catch(() => null) : null);
const LINK = /^(?:https?:\/\/)?((?:[\w-]+\.)+[a-z]{2,}(?:[/?#][^\s<>()[\]]*)?)$/i;
tickets.rejestrujTyp('rekrutacja', {
  pokaz: (i, p) => i.showModal(okienko(i, p)),
  // link do portfolio ma się dać kliknąć
  wiersze: async (t) => {
    const a = await zTicketu(t);
    return [...t.answers.map((x) => (LINK.test(x.value) ? { label: x.label, value: `https://${LINK.exec(x.value)[1]}`, gotowe: true } : x)), DECYZJA[a?.status] ? { label: 'Decyzja', value: DECYZJA[a.status] } : null].filter(Boolean);
  },
  // czego kandydat nie wpisuje, a bot wie sam
  dodatek: async (guild, t) => {
    const [user, member, lcSprzedaz, klient, odrzucone] = await Promise.all([
      guild.client.users.fetch(t.userId).catch(() => null),
      guild.members.fetch(t.userId).catch(() => null),
      LegitCheck.countDocuments({ guildId: guild.id, sellerId: t.userId }),
      wydane(guild.id, t.userId),
      Application.countDocuments({ guildId: guild.id, userId: t.userId, status: 'rejected', _id: { $ne: t.refId } }),
    ]);
    return [
      ui.sekcja(e('lupa'), 'Dane z serwera:'),
      user ? tickets.punkt('Konto od', ui.ts(user.createdTimestamp / 1000)) : null,
      member?.joinedTimestamp ? tickets.punkt('Na serwerze od', ui.ts(member.joinedTimestamp / 1000)) : null,
      lcSprzedaz ? tickets.punkt('Legit checki', ui.code(lcSprzedaz)) : null,
      klient.gr ? tickets.punkt('Wartość zamówień', ui.code(ui.zl(klient.gr))) : null,
      odrzucone ? tickets.punkt('Odrzucone podania', ui.code(odrzucone)) : null,
    ].filter(Boolean).join('\n');
  },
  przyciski: async (t) => ((await zTicketu(t))?.status === 'open' ? ui.buttons(ui.button('rk:ok', 'Przyjmij', e('tak'), 'green'), ui.button('rk:no', 'Odrzuć', e('nie'), 'red')) : null),
  // ticket zniknął bez decyzji → podanie nie blokuje następnego
  poZamknieciu: (guild, t) => Application.updateOne({ guildId: guild.id, ticketCode: t.code, status: 'open' }, { status: 'closed' }),
});

// ───────────── DECYZJA ─────────────
// limit na start z liczby legit checków (config.recruit.limits), w groszach
const limitZLc = (lc) => Math.round(([...R.limits].sort((a, b) => b.lc - a.lc).find((x) => lc >= x.lc)?.limit || 0) * 100);
function okienkoPrzyjecia(p, a) {
  const gr = limitZLc(a.lc);
  return ui.modal('rk:okM', `Przyjmij: ${p.name}`, [
    p.role === 'seller'
      ? { id: 'limit', label: `Limit zamówienia (${config.currency})`, description: 'Puste = bez limitu', placeholder: 'np. 500', value: gr ? String(gr / 100) : '', required: false, max: 12 }
      : { id: 'ranga', label: 'Ranga na start', type: 'select', options: (p.ranks || [p.role]).map((k, n) => ({ label: team.nazwa(k), value: k, emoji: e(n ? 'zegar' : 'medal'), default: !n })) },
  ]);
}
// → { tekst, wiersze } albo { blad }
async function nadaj(i, member, p) {
  if (ids.maRole(member, ['blacklisted', 'scammer'])) return { blad: team.NA_LISCIE };
  if (p.role === 'seller') {
    const limitGr = team.czytajLimit(ui.wartosc(i, 'limit'));
    if (limitGr === null) return { blad: team.ZLY_LIMIT };
    const w = await team.dodaj(i.guild, member, i.user.id, limitGr, p);
    return { ...w, ranga: p.name, wiersze: [ui.row('Limit', team.limitOpis(limitGr), e('statystyki'))] };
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
// wspólny koniec obu decyzji: karta w tickecie, log, świeże podsumowanie i zamknięcie po chwili
async function zakoncz(i, t, a, { tytul, wiersze, tresc, logi = [] }) {
  await Ticket.updateOne({ _id: t._id }, { lastStaffAt: new Date(), waitingSince: null });
  await tickets.schowajPowiadomienie(i.channel, t);
  await tickets.odswiezPodsumowanie(i.guild, t);
  await i.channel.send(ui.info([tresc, ...(wiersze.length ? ['', ...wiersze] : [])], { title: tytul, footer: TX.title, top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const user = await i.client.users.fetch(t.userId).catch(() => null);
  await log(i.guild, 'team', tytul, [ui.row('Osoba', kto(user || { id: t.userId, tag: t.userTag }), e('osoba')), ui.row('Stanowisko', ui.code(nazwaStanowiska(a.position)), e('kadra')), ...logi, a.lc ? ui.row('Legit checki', ui.code(a.lc), e('legit')) : null, ui.row('Decyduje', `<@${i.user.id}>`, e('korona')), ui.row('ID ticketa', ui.code(t.code), e('ticket'))], { user });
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
  if (!member) return STOP('**Tej osoby** nie ma na __serwerze__.');
  if (!(await rezerwuj(a, i, 'accepted'))) return STOP(config.texts.errors.old);
  let w;
  try {
    w = await nadaj(i, member, p);
  } catch (err) {
    console.error('⚠️ Ranga z rekrutacji:', err.message);
    w = { blad: '**Bot** nie może dać tej rangi. Przeciągnij jego rolę __wyżej__ na liście ról.' };
  }
  // nic z tego nie wyszło → podanie dalej czeka na decyzję
  if (w.blad) {
    await Application.updateOne({ _id: a._id }, { status: 'open', decidedBy: null, decidedAt: null });
    return STOP(w.blad);
  }
  await zajmijMiejsce(i.guild, p.id);
  const cta = p.role === 'seller' ? ['', ui.cta(ui.fill(TX.sellerCta, { channel: ids.channelMention(i.guildId, 'sellerPanel', '#panel-developera') }))] : []; // co ta osoba ma teraz zrobić
  await zakoncz(i, t, a, { tytul: 'Podanie przyjęte', tresc: ui.quote(ui.fill(TX.accepted, { name: w.ranga }), e('konfetti')), wiersze: [...w.wiersze, ...cta].filter((x, n) => n || x), logi: [ui.row('Ranga', ui.code(w.ranga), e('medal')), ...w.wiersze] });
  return i.editReply(ui.forReply(ODP(w.tekst)));
}

async function odrzuc(i, t, a) {
  const powod = ui.clean(ui.wartosc(i, 'powod'));
  await i.deferReply({ flags: ui.EPH });
  const r = await rezerwuj(a, i, 'rejected', powod);
  if (!r) return i.editReply(ui.forReply(ODP(config.texts.errors.old, 'err')));
  const powodW = ui.row('Powód', ui.code(powod), e('info'));
  const wiersze = [powodW, R.cooldownDays ? ui.row('Następne podanie', ui.ts((r.decidedAt.getTime() + R.cooldownDays * DZIEN) / 1000), e('kalendarz')) : null].filter(Boolean);
  const tresc = ui.quote(TX.rejected, e('nie'));
  const user = await zakoncz(i, t, a, { tytul: 'Podanie odrzucone', tresc, wiersze, logi: [powodW] });
  await user?.send(ui.panel({ title: 'Podanie odrzucone', blocks: [[tresc, '', ...wiersze].join('\n')], footer: TX.title })).catch(() => {});
  return i.editReply(ui.forReply(ODP('**Gotowe!** Podanie jest __odrzucone__.')));
}

// ───────────── PANEL OWNERA → REKRUTACJA ─────────────
function widokOwnera(guildId) {
  const lista = ustawienia.stanowiska(guildId);
  return ui.panel({
    title: TX.title,
    blocks: [[...lista.map((p) => wpis(p, true)), ui.cta('**Wybierz** stanowisko i zmień __wymagania__ albo **status**!')].join('\n\n')],
    rows: [ui.select('rk:edit', 'Wybierz stanowisko', lista.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon) })))],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
const okienkoStanowiska = (p) =>
  ui.modal(`rk:editM:${p.id}`, p.name, [
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Rekrutacja otwarta', value: 'on', emoji: e('tak'), default: p.open }, { label: 'Rekrutacja zamknięta', value: 'off', emoji: e('nie'), default: !p.open }] },
    p.minLc === undefined ? null : { id: 'minLc', label: 'Minimalna liczba legit checków', placeholder: 'np. 50 (puste = bez wymagań)', value: p.minLc || '', required: false, max: 6 },
    { id: 'minAge', label: 'Minimalny wiek', placeholder: 'np. 16 (puste = bez wymagań)', value: p.minAge || '', required: false, max: 2 },
    { id: 'accountDays', label: 'Minimalny wiek konta Discord (dni)', placeholder: 'np. 30 (puste = bez wymagań)', value: p.accountDays || '', required: false, max: 4 },
    { id: 'slots', label: 'Liczba miejsc', placeholder: 'np. 2 (puste = bez limitu)', value: p.slots || '', required: false, max: 2 },
  ]);
async function zapiszStanowisko(i, p) {
  const pola = ['minLc', 'minAge', 'accountDays', 'slots'].filter((k) => p[k] !== undefined);
  const nowe = { open: ui.wartosc(i, 'status') !== 'off' };
  for (const k of pola) {
    const txt = String(ui.wartosc(i, k) || '0');
    if (!/^\d+$/.test(txt)) return i.reply(ODP('**Wymagania** wpisz jako __liczby__.', 'err'));
    nowe[k] = Number(txt);
  }
  await i.deferUpdate();
  await ustawienia.zmienStanowisko(i.guildId, p.id, nowe);
  await i.editReply(ui.forEdit(widokOwnera(i.guildId)));
  const NAZWY = { open: ['Status', 'info', (x) => (x ? TX.open : TX.closed)], minLc: ['Legit checki', 'legit'], minAge: ['Minimalny wiek', 'kalendarz'], accountDays: ['Wiek konta (dni)', 'konto'], slots: ['Miejsca', 'osoby', (x) => x || 'Bez limitu'] };
  const zmiany = Object.entries(NAZWY).filter(([k]) => k in nowe && nowe[k] !== p[k]).map(([k, [nazwa, ikona, opis = String]]) => ui.row(nazwa, `${ui.code(opis(p[k]))} ➜ ${ui.code(opis(nowe[k]))}`, e(ikona)));
  if (!zmiany.length) return null;
  await registry.refresh(i.guild, 'recruit');
  return log(i.guild, 'team', 'Zmiana rekrutacji', [ui.row('Stanowisko', ui.code(p.name), e(p.icon)), ...zmiany, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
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

  // Panel ownera → Rekrutacja
  if (akcja === 'edit' || akcja === 'editM') {
    if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
    const p = stanowisko(i.guildId, akcja === 'edit' ? i.values[0] : id);
    if (!p) return i.reply(ODP(config.texts.errors.old, 'err'));
    return akcja === 'edit' ? i.showModal(okienkoStanowiska(p)) : zapiszStanowisko(i, p);
  }

  // decyzja w tickecie
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const t = await tickets.zKanalu(i.channelId);
  const a = t?.type === 'rekrutacja' && (await zTicketu(t));
  if (a?.status !== 'open' || !stanowisko(i.guildId, a.position)) return i.reply(ODP(config.texts.errors.old, 'err'));
  if (t.userId === i.user.id) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 'ok') return i.showModal(okienkoPrzyjecia(stanowisko(i.guildId, a.position), a));
  if (akcja === 'no') return i.showModal(ui.modal('rk:noM', 'Odrzuć podanie', [{ id: 'powod', label: 'Powód', description: 'Widoczny dla kandydata', placeholder: 'np. zbyt małe doświadczenie', max: 200 }]));
  if (akcja === 'okM') return przyjmij(i, t, a);
  if (akcja === 'noM') return odrzuc(i, t, a);
  return null;
}

module.exports = { name: 'rekrutacja', prefix: 'rk', handle, widokOwnera };
