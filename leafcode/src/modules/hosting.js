// 🍂 LeafCode︲HOSTING
// #hosting: pakiety z cennika (oferty z ikonką config.hosting.icon) i menu: Zakup, Przedłuż, Sprawdź. Zakup idzie przez ticket (typ „hosting”) albo od razu
// przez LTC: bot sam sprawdza TXID, zapisuje zamówienie i dolicza dni. Po „Zrealizowano” w tickecie dni też doliczają się same (poRealizacji).
// Terminów pilnuje tick, zawsze od daty z bazy: przypomnienia (#hosting-wygasa) → zawieszenie (#hosting-wygasł) → po config.hosting.graceDays usunięcie (#hosting-usunięto).
// Bot nie ma dostępu do panelu hostingu, dlatego uruchomienie, zawieszenie i usunięcie serwera to zadanie dla zespołu na #hosting-zadania.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
const promocje = require('../services/promocje.js');
const ustawienia = require('../services/ustawienia.js');
const liczniki = require('../services/liczniki.js');
const ltc = require('../services/ltc.js');
const wplaty = require('../services/wplaty.js');
const tickets = require('./tickets.js');
const zam = require('./zamowienie.js');
const { adres } = require('./settlements.js');
const { Guild, Hosting, LtcPayment, Sale, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.hosting;
const TX = config.texts.hosting;
const OR = config.texts.order;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const MENU = 25; // tyle opcji mieści menu Discorda
const KIND = 'hosting';
const ODP = (tresc, rodzaj = 'ok', rows) => ui.notice(tresc, rodzaj, undefined, rows);
const tekst = (i, id) => String(ui.wartosc(i, id) || '').trim();
const nazwaZ = (i, id) => ui.clean(tekst(i, id)).slice(0, 60);
const dniTxt = (n) => ui.odm(n, 'dzień', 'dni', 'dni');
const bezSlowa = (s) => ui.duze(String(s).replace(/^hosting\s+/i, '')); // „Hosting 1 Miesiąc” → „1 Miesiąc”

// ───────────── DANE ─────────────
// pakiety z cennika z ceną po promocji → [{ …usługa, dni, gr, promo }]
async function pakiety(guildId) {
  const [lista, trwa] = await Promise.all([katalog.produkty(guildId), promocje.aktywne(guildId)]);
  return lista
    .map((p) => ({ ...p, dni: katalog.dniHostingu(p) }))
    .filter((p) => p.dni && p.priceGr)
    .map((p) => {
      const promo = promocje.dla(trwa, p);
      return { ...p, promo, gr: promocje.cena(p, promo) };
    })
    .slice(0, MENU);
}
const moje = (guildId, userId) => Hosting.find({ guildId, userId, status: { $ne: 'deleted' } }).sort({ expiresAt: 1 }).limit(MENU);
const jeden = (guildId, code) => Hosting.findOne({ guildId, code });
const koniecKarencji = (h) => new Date(h.suspendedAt.getTime() + C.graceDays * DZIEN);
// najbliższy próg przypomnienia: 6 dni do końca → 7, 20 godzin → 1, daleko → 0
const prog = (ms) => Math.min(...C.remindDays.filter((d) => ms <= d * DZIEN), Infinity) % Infinity || 0;
const nazwa = (h) => ui.row('Nazwa serwera', ui.code(h.name), e('p_bot'));
const wlasciciel = (h) => ui.row('Właściciel', `<@${h.userId}>`, e('osoba'));
const serwer = (h) => [h.serverId ? ui.row('Server ID', ui.code(h.serverId), e('p_serwer')) : null, h.uuid ? ui.row('UUID', ui.code(h.uuid), e('hashtag')) : null];
const wiersze = (...x) => x.flat().filter(Boolean).join('\n');
const szczegoly = (...x) => `${ui.sekcja(e('p_serwer'), TX.details)}\n${wiersze(...x)}`;

// ───────────── PANEL #hosting ─────────────
const cenaPakietu = (p) => `**${ui.doslownie(bezSlowa(p.name))}:** ${ui.code(ui.zl(p.gr))}${p.promo ? ` zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ''} (${dniTxt(p.dni)})`;
registry.register('hosting', async (guild) => {
  const [lista, portfel] = await Promise.all([pakiety(guild.id), adres(guild.id)]);
  return ui.panel({
    title: TX.title,
    blocks: [
      lista.length ? `${ui.sekcja(e('pieniadze'), TX.prices)}\n${lista.map((p) => ui.li(cenaPakietu(p))).join('\n')}\n\n${ui.cta(TX.cta)}` : ui.quote(TX.none, e('info')),
      ...(lista.length && ltc.czyAdres(portfel) ? ['sep', { text: `${ui.sekcja(e('ltc'), TX.ltc.title)}\n${ui.cta(TX.ltc.body)}`, button: ui.button('ho:ltc', TX.ltc.button, e('ltc')) }] : []),
    ],
    rows: [
      ui.select('ho:opt', TX.placeholder, [
        { label: 'Zakup hosting', description: 'Miejsce dla nowego bota', value: 'zakup', emoji: e('koszyk') },
        { label: 'Przedłuż hosting', description: 'Kolejne dni dla Twojego bota', value: 'przedluz', emoji: e('odswiez') },
        { label: 'Sprawdź hosting', description: 'Ile czasu zostało', value: 'sprawdz', emoji: e('zegar') },
      ]),
    ],
    banner: 'hosting',
    footer: TX.title,
  });
});

// ───────────── MOJE HOSTINGI ─────────────
const zostalo = (h) => (h.status === 'suspended' ? [ui.row('Status', ui.code(TX.suspended), e('klodka')), ui.row('Usunięcie', ui.ts(koniecKarencji(h)), e('kosz'))] : [ui.row('Pozostały czas', ui.code(ui.trwanie(h.expiresAt - Date.now())), e('zegar')), ui.row('Wygasa', ui.ts(h.expiresAt, 'D'), e('kalendarz'))]);
const NIC = () => ODP(TX.empty, 'info', [ui.buttons(ui.button('ho:zakup', TX.buy, e('koszyk')))]);
async function widokMoje(i) {
  const lista = await moje(i.guildId, i.user.id);
  if (!lista.length) return NIC();
  const bloki = lista.slice(0, 8).map((h) => `${ui.sekcja(e('p_bot'), ui.doslownie(h.name))}\n${wiersze(zostalo(h))}`);
  return ui.panel({ title: TX.mine, blocks: bloki.flatMap((b, n) => (n ? ['sep', b] : [b])), rows: [ui.buttons(ui.button('ho:przedluz', TX.extend, e('odswiez')))], ephemeral: true, footer: TX.title });
}

// ───────────── OKIENKA ─────────────
const polePakietu = (lista, wybrany) => ({ id: 'pakiet', label: TX.form.plan, type: 'select', placeholder: 'Wybierz pakiet', options: lista.map((p) => ({ label: bezSlowa(p.name), description: `${ui.zl(p.gr)}, ${dniTxt(p.dni)}`, value: p.key, emoji: e('kalendarz'), default: p.key === wybrany })) });
const poleNazwy = (value, required = true) => ({ id: 'nazwa', label: required ? TX.form.name : TX.form.newName, placeholder: 'np. PixelShop', value, required, max: 60 });
const opcjaHostingu = (h, wybrany) => ({ label: h.name, description: h.status === 'suspended' ? TX.suspended : `Do ${ui.dataTxt(h.expiresAt)}`, value: h.code, emoji: e('p_bot'), default: h.code === wybrany });
const poleKodu = (value) => ({ id: 'code', label: OR.code, placeholder: `np. ${config.drop.codePrefix}7KQ2XM`, value, required: false, max: 20 });
// pre = { key: pakiet z cennika, tryb: 'zakup' | 'przedluz', host: hosting do przedłużenia }
async function pokazOkienko(i, pre = {}) {
  const bylo = { ...zam.poprzednie(i, KIND), ...pre };
  const [lista, serwery] = await Promise.all([pakiety(i.guildId), moje(i.guildId, i.user.id)]);
  if (bylo.key && !lista.some((p) => p.key === bylo.key)) return i.reply(ODP(config.texts.products.gone, 'err'));
  const przedluza = bylo.tryb === 'przedluz';
  if (przedluza && !serwery.length) return i.reply(NIC());
  return i.showModal(
    ui.modal(`ho:form:${przedluza ? 'przedluz' : 'zakup'}`, przedluza ? TX.extend : TX.buy, [
      przedluza ? { id: 'host', label: TX.form.host, type: 'select', placeholder: 'Wybierz hosting', options: serwery.map((h) => opcjaHostingu(h, bylo.host || (serwery.length === 1 && h.code))) } : poleNazwy(bylo.nazwa),
      polePakietu(lista, bylo.key),
      zam.poleMetody(i.guildId, bylo.method),
      poleKodu(bylo.code),
    ]),
  );
}
// okienko → zamówienie na ticket albo { stop }
async function przygotuj(i, tryb) {
  const wpis = { tryb, key: tekst(i, 'pakiet'), host: tekst(i, 'host'), nazwa: nazwaZ(i, 'nazwa'), method: tekst(i, 'method'), code: tekst(i, 'code').toUpperCase().replace(/\s+/g, '') };
  zam.zapamietaj(i, KIND, wpis);
  const p = (await pakiety(i.guildId)).find((x) => x.key === wpis.key);
  if (!p) return { stop: config.texts.products.gone };
  const h = tryb === 'przedluz' ? await jeden(i.guildId, wpis.host) : null;
  if (tryb === 'przedluz' && (!h || h.userId !== i.user.id || h.status === 'deleted')) return { stop: TX.gone };
  const w = await zam.rozlicz(i, p, wpis, KIND);
  if (w.stop) return w;
  const hostName = h?.name || wpis.nazwa || i.user.username;
  return { ...w, order: { ...w.order, hostId: h?.code || '', hostName }, answers: [{ label: h ? TX.form.host : TX.form.name, value: hostName }] };
}
tickets.rejestrujTyp(KIND, {
  sprawdz: async (i) => (!ustawienia.wlaczone(i.guildId).length ? config.texts.errors.closed : (await pakiety(i.guildId)).length ? null : TX.none),
  pokaz: pokazOkienko,
  wiersze: (t) => [zam.wiersz(TX.form.plan, t.order?.name), ...t.answers, ...zam.znizki(t), zam.metodaTicketa(t)],
  poZamknieciu: zam.oddajKod,
});

// ───────────── DNI NA KONCIE ─────────────
const naKanal = async (guild, klucz, payload) => {
  const id = ids.channelId(guild.id, klucz);
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const msg = ch && (await ch.send(payload).catch((err) => console.error(`⚠️ Hosting (${klucz}):`, err.message)));
  return msg ? { channelId: ch.id, messageId: msg.id } : null;
};
const skasuj = async (guild, gdzie) => {
  const ch = gdzie && (await guild.channels.fetch(gdzie.channelId).catch(() => null));
  await (ch && (await ch.messages.fetch(gdzie.messageId).catch(() => null)))?.delete().catch(() => {});
};
const pv = async (guild, h, tytul, linie, przycisk = true) => {
  const url = przycisk && ids.channelUrl(guild.id, 'hosting');
  const user = await guild.client.users.fetch(h.userId).catch(() => null);
  await user?.send(ui.panel({ title: tytul, blocks: [wiersze(linie)], rows: url ? [ui.buttons(ui.linkButton(url, TX.extend, e('odswiez')))] : [], footer: TX.title })).catch(() => {});
};
// dolicza dni: przedłuża wskazany hosting albo zakłada nowy; ten sam ref (ID ticketa) nigdy nie doliczy się dwa razy → { h, nowy, wraca }
async function dolicz(guild, { userId, hostId, name, days, ref, dane = {} }) {
  const guildId = guild.id;
  const juz = await Hosting.findOne({ guildId, 'periods.ref': ref });
  if (juz) return { h: juz, powtorka: true };
  for (let n = 0; hostId && n < 5; n += 1) {
    const h = await jeden(guildId, hostId);
    if (!h || h.status === 'deleted') break; // usunięty, zanim ticket się skończył → klient dostaje nowy
    const expiresAt = new Date(Math.max(h.expiresAt.getTime(), Date.now()) + days * DZIEN);
    // warunek na starą datę: dwa przedłużenia naraz doliczą się oba
    const r = await Hosting.findOneAndUpdate({ _id: h._id, status: h.status, expiresAt: h.expiresAt, 'periods.ref': { $ne: ref } }, { $set: { expiresAt, status: 'active', suspendedAt: null, reminded: prog(expiresAt - Date.now()), card: null }, $push: { periods: { ref, days } } }, { returnDocument: 'after' });
    if (!r) continue;
    await skasuj(guild, h.card); // „wygasa” i „wygasł” przestają być prawdą
    return { h: r, wraca: h.status === 'suspended' };
  }
  for (let n = 0; n < 5; n += 1) {
    const h = await Hosting.create({ guildId, code: ui.kodDuzy(8), userId, name: name || 'Bot', expiresAt: new Date(Date.now() + days * DZIEN), reminded: prog(days * DZIEN), periods: [{ ref, days }], ...dane }).catch((err) => {
      if (err.code === 11000) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
    if (h) return { h, nowy: true };
  }
  throw new Error('Nie udało się wylosować ID hostingu');
}
// opłacony okres → dni, zadanie dla zespołu i wiadomość dla klienta
async function oplacony(guild, dane) {
  const w = await dolicz(guild, dane);
  if (w.powtorka) return w.h;
  const { h } = w;
  if (w.nowy) await zadanie(guild, h, 'uruchom');
  else if (w.wraca) await (h.task?.kind === 'zawies' ? bezZadania(guild, h) : zadanie(guild, h, 'wznow')); // zespół jeszcze nie zawiesił → nie ma czego wznawiać
  await pv(guild, h, w.nowy ? TX.bought.title : TX.extended.title, [ui.quote(w.nowy ? TX.bought.body : TX.extended.body, e('tak')), nazwa(h), w.nowy ? null : ui.row('Wygasa', ui.ts(h.expiresAt, 'D'), e('kalendarz'))], false);
  return h;
}
// „Zrealizowano” na tickecie z pakietem hostingu (modules/tickets.js)
const poRealizacji = async (guild, t) => (t.order?.days ? oplacony(guild, { userId: t.userId, hostId: t.order.hostId, name: t.order.hostName || t.userTag, days: t.order.days, ref: t.code }) : null);
// zwrot → dni z tego zamówienia znikają, a hosting bez żadnego opłaconego okresu się kończy
async function poZwrocie(guild, t) {
  const h = t.order?.days ? await Hosting.findOne({ guildId: guild.id, 'periods.ref': t.code, status: { $ne: 'deleted' } }) : null;
  if (!h) return;
  if (h.periods.length === 1) return void (await zakoncz(guild, h));
  const expiresAt = new Date(h.expiresAt.getTime() - t.order.days * DZIEN);
  await Hosting.updateOne({ _id: h._id }, { $set: { expiresAt, reminded: 0 }, $pull: { periods: { ref: t.code } } });
}

// ───────────── ZADANIA DLA ZESPOŁU (#hosting-zadania) ─────────────
const zespol = (member) => ids.isAdmin(member) || ids.maRole(member, C.staff);
const kartaZadania = (h, kind, zrobil) =>
  ui.info([nazwa(h), wlasciciel(h), ...serwer(h), ui.row('ID hostingu', ui.code(h.code), e('hashtag'))].filter(Boolean), {
    title: TX.tasks[kind],
    footer: TX.title,
    rows: [ui.buttons(zrobil ? ui.wynik('ho:x', `Zrobione przez ${zrobil}`, e('tak')) : ui.button(`ho:zrobione:${h.code}:${kind}`, TX.done, e('tak')))],
    ...(zrobil ? {} : { top: C.staff.map((r) => ids.roleMention(h.guildId, r)).filter(Boolean).join(' ') || undefined, mentions: { roles: C.staff.map((r) => ids.roleId(h.guildId, r)).filter(Boolean) } }),
  });
async function bezZadania(guild, h) {
  await skasuj(guild, h.task);
  h.task = null;
  await Hosting.updateOne({ _id: h._id }, { task: null });
}
// nowe zadanie zastępuje poprzednie, którego nikt nie zdążył zrobić
async function zadanie(guild, h, kind) {
  await skasuj(guild, h.task);
  const gdzie = await naKanal(guild, 'hostingTasks', kartaZadania(h, kind));
  h.task = gdzie ? { kind, ...gdzie } : null;
  await Hosting.updateOne({ _id: h._id }, { task: h.task });
}
async function zrobione(i, code, kind) {
  const h = await jeden(i.guildId, code);
  if (h?.task?.kind !== kind) return i.reply(ODP(config.texts.errors.old, 'info'));
  if (kind === 'uruchom') return i.showModal(okienkoDanych(h, `ho:startM:${code}`));
  await i.update(ui.forEdit(kartaZadania(h, kind, i.user.username)));
  await Hosting.updateOne({ _id: h._id }, { task: null });
  return log(i.guild, 'serwer', TX.tasks[kind], [nazwa(h), wlasciciel(h), ui.row('Zespół', `<@${i.user.id}>`, e('support'))], { user: i.user });
}
const okienkoDanych = (h, customId) =>
  ui.modal(customId, TX.server, [
    poleNazwy(h.name),
    { id: 'server', label: 'Server ID (opcjonalnie)', placeholder: 'np. 1a2b3c4d', value: h.serverId, required: false, max: 60 },
    { id: 'uuid', label: 'UUID (opcjonalnie)', placeholder: 'z panelu hostingu', value: h.uuid, required: false, max: 60 },
  ]);
const daneZ = (i) => ({ name: nazwaZ(i, 'nazwa') || 'Bot', serverId: ui.clean(tekst(i, 'server')).replace(/`/g, ''), uuid: ui.clean(tekst(i, 'uuid')).replace(/`/g, '') });
// serwer działa → klient dostaje wiadomość, a pierwszy okres liczy się od teraz
async function uruchomiony(i, code) {
  const h = await jeden(i.guildId, code);
  if (h?.task?.kind !== 'uruchom') return i.reply(ODP(config.texts.errors.old, 'info'));
  const pierwszy = !h.startedAt && h.periods.length === 1 ? new Date(Date.now() + h.periods[0].days * DZIEN) : null;
  const r = await Hosting.findOneAndUpdate({ _id: h._id, 'task.kind': 'uruchom' }, { ...daneZ(i), startedAt: new Date(), task: null, ...(pierwszy ? { expiresAt: pierwszy } : {}) }, { returnDocument: 'after' });
  if (!r) return i.reply(ODP(config.texts.errors.old, 'info'));
  const karta = ui.forEdit(kartaZadania(r, 'uruchom', i.user.username));
  await (i.isFromMessage?.() ? i.update(karta) : i.reply(ODP(TX.saved)));
  await pv(i.guild, r, TX.started.title, [ui.quote(TX.started.body, e('tak')), nazwa(r), ui.row('Wygasa', ui.ts(r.expiresAt, 'D'), e('kalendarz'))], false);
  return log(i.guild, 'serwer', TX.started.title, [nazwa(r), wlasciciel(r), ...serwer(r), ui.row('Zespół', `<@${i.user.id}>`, e('support'))], { user: i.user });
}

// ───────────── PILNOWANIE TERMINÓW (co minutę) ─────────────
const doKlienta = (h) => ({ top: `<@${h.userId}>`, mentions: { users: [h.userId] } });
const przedluz = (h) => [ui.buttons(ui.button(`ho:przedluz:${h.code}`, TX.extend, e('odswiez')))];
const kartaTerminu = (h, tx, bloki, rows = []) => ui.panel({ title: tx.title, blocks: bloki, rows, footer: TX.title, ...doKlienta(h) });
async function przypomnij(guild, h, ktory) {
  const r = await Hosting.findOneAndUpdate({ _id: h._id, status: 'active', expiresAt: h.expiresAt, reminded: h.reminded }, { reminded: ktory }, { returnDocument: 'after' });
  if (!r) return;
  const czas = [ui.row('Pozostały czas', ui.code(ui.trwanie(h.expiresAt - Date.now())), e('zegar')), ui.row('Wygasa', ui.ts(h.expiresAt, 'f'), e('kalendarz'))];
  await skasuj(guild, h.card); // jedna karta na hosting
  const card = await naKanal(guild, 'hostingSoon', kartaTerminu(h, TX.soon, [ui.quote(TX.soon.body, e('uwaga')), 'sep', szczegoly(nazwa(h), wlasciciel(h), czas), ui.cta(TX.soon.cta)], przedluz(h)));
  await Hosting.updateOne({ _id: h._id }, { card });
  await pv(guild, h, TX.soon.title, [ui.quote(TX.soon.body, e('uwaga')), nazwa(h), ...czas]);
}
async function zawies(guild, h) {
  const r = await Hosting.findOneAndUpdate({ _id: h._id, status: 'active', expiresAt: h.expiresAt }, { status: 'suspended', suspendedAt: new Date() }, { returnDocument: 'after' });
  if (!r) return;
  await skasuj(guild, h.card);
  const cta = ui.fill(TX.ended.cta, { when: ui.ts(koniecKarencji(r)) });
  const card = await naKanal(guild, 'hostingEnd', kartaTerminu(r, TX.ended, [ui.quote(TX.ended.body, e('klodka')), 'sep', szczegoly(nazwa(r), wlasciciel(r), ui.row('Status', ui.code(TX.suspended), e('klodka')), ui.row('Wygasł', ui.ts(r.expiresAt, 'f'), e('kalendarz'))), ui.cta(cta)], przedluz(r)));
  await Hosting.updateOne({ _id: r._id }, { card });
  // serwer jeszcze nie ruszył → nie ma czego zawieszać
  if (r.task?.kind !== 'uruchom') await zadanie(guild, r, 'zawies');
  await pv(guild, r, TX.ended.title, [ui.quote(TX.ended.body, e('klodka')), nazwa(r), ui.row('Usunięcie', ui.ts(koniecKarencji(r)), e('kosz'))]);
  await log(guild, 'serwer', TX.ended.title, [nazwa(r), wlasciciel(r), ui.row('ID hostingu', ui.code(r.code), e('hashtag'))]);
}
// koniec hostingu: ręcznie, po zwrocie albo po karencji (wtedy z kartą na #hosting-usunięto) → null = już usunięty
async function zakoncz(guild, h, zKarta = false) {
  const r = await Hosting.findOneAndUpdate({ _id: h._id, status: zKarta ? 'suspended' : { $ne: 'deleted' }, ...(zKarta ? { suspendedAt: h.suspendedAt } : {}) }, { status: 'deleted', deletedAt: new Date(), card: null }, { returnDocument: 'after' });
  if (!r) return null;
  await skasuj(guild, h.card);
  const nieRuszyl = r.task?.kind === 'uruchom';
  if (nieRuszyl) await bezZadania(guild, r);
  else await zadanie(guild, r, 'usun');
  if (zKarta) {
    await naKanal(guild, 'hostingGone', kartaTerminu(r, TX.removed, [ui.quote(TX.removed.body, e('kosz')), 'sep', szczegoly(nazwa(r), serwer(r), wlasciciel(r), ui.row('Wygasł', ui.ts(r.expiresAt, 'f'), e('kalendarz')), ui.row('Usunięty', ui.ts(r.deletedAt, 'f'), e('kosz')))]));
    await pv(guild, r, TX.removed.title, [ui.quote(TX.removed.body, e('kosz')), nazwa(r)], false);
  }
  await log(guild, 'serwer', TX.removed.title, [nazwa(r), wlasciciel(r), ui.row('ID hostingu', ui.code(r.code), e('hashtag'))], { color: ui.KOLORY.err });
  return r;
}
async function tick(guild) {
  const teraz = Date.now();
  const co = async (h, fn) => fn().catch((err) => console.error(`⚠️ Hosting ${h.code}:`, err.message));
  for (const h of await Hosting.find({ guildId: guild.id, status: 'active', expiresAt: { $lte: new Date(teraz + Math.max(0, ...C.remindDays) * DZIEN) } }))
    await co(h, async () => {
      if (h.expiresAt.getTime() <= teraz) return zawies(guild, h);
      const p = prog(h.expiresAt - teraz);
      return p && (!h.reminded || p < h.reminded) ? przypomnij(guild, h, p) : null;
    });
  for (const h of await Hosting.find({ guildId: guild.id, status: 'suspended', suspendedAt: { $lte: new Date(teraz - C.graceDays * DZIEN) } })) await co(h, () => zakoncz(guild, h, true));
  // wpłaty LTC: czekające na potwierdzenie i opłacone, przy których bot wyłączył się w połowie
  for (const p of await wplaty.doSprawdzenia(guild.id, KIND)) await co(p, () => sprawdzWplate(guild, p));
  await wplaty.przeterminuj(guild.id, KIND);
  for (const p of await LtcPayment.find({ guildId: guild.id, kind: KIND, status: 'paid', doneAt: null, paidAt: { $lte: new Date(teraz - 2 * MIN) } }).limit(10)) await co(p, () => zrealizuj(guild, p));
}

// ───────────── PŁATNOŚĆ LTC BEZ TICKETA ─────────────
const metodaLtc = (guildId) => ustawienia.metoda(guildId, 'ltc');
async function blokadaLtc(i) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return config.texts.errors.blacklisted;
  if (await Guild.exists({ guildId: i.guildId, ordersClosed: true })) return config.texts.errors.closed;
  if (!ltc.czyAdres(await adres(i.guildId))) return wplaty.POWOD.bezLtc;
  return (await LtcPayment.exists(wplaty.swieze(i.guildId, i.user.id, KIND, 'checking'))) ? wplaty.POWOD.wToku : null;
}
async function okienkoLtc(i) {
  const [lista, serwery] = await Promise.all([pakiety(i.guildId), moje(i.guildId, i.user.id)]);
  if (!lista.length) return i.reply(ODP(TX.none, 'info'));
  return i.showModal(
    ui.modal('ho:ltcM', TX.ltc.form, [
      polePakietu(lista),
      serwery.length ? { id: 'host', label: TX.form.which, type: 'select', placeholder: 'Wybierz hosting', options: [{ label: TX.form.new, value: 'nowy', emoji: e('plus') }, ...serwery.slice(0, MENU - 1).map((h) => opcjaHostingu(h))] } : null,
      poleNazwy('', !serwery.length),
    ]),
  );
}
async function zaplacLtc(i) {
  const p = (await pakiety(i.guildId)).find((x) => x.key === tekst(i, 'pakiet'));
  if (!p) return ODP(config.texts.products.gone, 'err');
  const wybor = tekst(i, 'host');
  const h = wybor && wybor !== 'nowy' ? await jeden(i.guildId, wybor) : null;
  if (wybor && wybor !== 'nowy' && (!h || h.userId !== i.user.id || h.status === 'deleted')) return ODP(TX.gone, 'err');
  const hostName = h?.name || nazwaZ(i, 'nazwa');
  if (!hostName) return ODP(TX.form.noName, 'err');
  if (!katalog.wolne(p, await katalog.zajete(i.guildId))) return ODP(OR.taken, 'err');
  const m = metodaLtc(i.guildId);
  const malo = ustawienia.zaMalo(p.gr, m);
  if (malo) return ODP(malo, 'err');
  const wplata = await wplaty.wystaw(i.guildId, i.user.id, KIND, {
    amountGr: ustawienia.zProwizja(p.gr, m), address: await adres(i.guildId), since: new Date(Date.now() - 10 * MIN), ref: i.id,
    hosting: { itemKey: p.key, name: p.name, contents: p.info, unitGr: p.gr, promo: p.promo?.name || '', promoPct: p.promo?.pct || 0, days: p.dni, hostId: h?.code || '', hostName },
  });
  return wplata ? wplaty.widok(wplata, 'ho:txid', TX.title) : ODP(wplaty.POWOD.bezKursu, 'err');
}
// wpłata jest potwierdzona → zamówienie do historii i wydatków klienta, sprzedaż, dni (każdy krok można powtórzyć bez podwójnego liczenia)
async function zrealizuj(guild, p) {
  const o = p.hosting.toObject ? p.hosting.toObject() : p.hosting;
  const user = await guild.client.users.fetch(p.sellerId).catch(() => null);
  let t = await Ticket.findOne({ channelId: p.ref });
  for (let n = 0; n < 5 && !t; n += 1)
    t = await Ticket.create({
      guildId: guild.id, channelId: p.ref, code: ui.losowyKod(10), userId: p.sellerId, userTag: user?.tag || user?.username || '', type: KIND, status: 'closed', closedAt: new Date(), closeReason: 'Płatność LTC',
      order: o, product: o.name, method: metodaLtc(guild.id)?.id || 'ltc', baseGr: o.unitGr, priceGr: p.amountGr, answers: [{ label: TX.form.name, value: o.hostName }], realizedAt: p.paidAt, lcDone: true, waitingSince: null,
    }).catch((err) => (err.code === 11000 ? Ticket.findOne({ channelId: p.ref }) : Promise.reject(err)));
  await Sale.create({ guildId: guild.id, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, method: t.method }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
  const h = await oplacony(guild, { userId: t.userId, hostId: o.hostId, name: o.hostName, days: o.days, ref: t.code });
  await LtcPayment.updateOne({ _id: p._id }, { doneAt: new Date() });
  await require('./client.js').poZakupie(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  liczniki.poSprzedazy(guild).catch(() => {});
  registry.refreshSoon(guild, 'stats');
  await log(guild, 'finanse', TX.ltc.paid, [ui.row('Klient', `<@${t.userId}>`, e('osoba')), ui.row('Usługa', ui.code(t.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(t.priceGr)), e('pieniadze')), ui.row('Wpłynęło', ui.code(ltc.ltcTxt(p.receivedLitoshi)), e('ltc')), ui.row('TXID', wplaty.linkTx(p.txid), e('lupa')), ui.row('ID zamówienia', ui.code(t.code), e('hashtag'))], { user });
  return h;
}
const opisLogu = (userId, txid, wplynelo, powod) => [ui.row('Klient', `<@${userId}>`, e('osoba')), wplynelo ? ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')) : null, ui.row('TXID', wplaty.linkTx(txid), e('lupa')), ui.row('Powód', ui.code(wplaty.goly(wplaty.POWOD[powod])), e('nie'))];
async function podanyTxid(i) {
  const txid = wplaty.txidZ(i);
  if (!txid) return ODP(wplaty.POWOD.zly, 'err');
  if (await wplaty.uzyty(txid, i.user.id)) return ODP(wplaty.POWOD.uzyty, 'err');
  await wplaty.odNowa(i.guildId, i.user.id, KIND);
  const lista = await LtcPayment.find(wplaty.swieze(i.guildId, i.user.id, KIND, 'waiting')).sort({ amountGr: -1, litoshi: 1 });
  if (!lista.length) return ODP(TX.ltc.none, 'err');
  // TXID zapisany, sprawdzanie leci dalej w tle
  const dalej = async (p, dane) => ((await wplaty.zapamietaj(p, txid, dane)) ? ODP(wplaty.POWOD.wToku, 'info') : ODP(wplaty.POWOD.uzyty, 'err'));
  let tx;
  try {
    tx = await ltc.transakcja(txid);
  } catch (err) {
    if (!err.brak) console.error('⚠️ TXID:', err.message);
    return dalej(lista[0]);
  }
  const { wynik, p, wplynelo } = await wplaty.ocen(lista, tx);
  if (wynik === 'czeka') return dalej(p, { receivedLitoshi: wplynelo, confirmations: tx.confirmations });
  if (wynik !== 'ok') {
    await log(i.guild, 'finanse', 'Wpłata LTC odrzucona', opisLogu(i.user.id, txid, wplynelo, wynik), { user: i.user, color: ui.KOLORY.err });
    return ODP(wplaty.POWOD[wynik], 'err');
  }
  const r = await wplaty.oznacz(p, tx, wplynelo);
  if (!r) return ODP(wplaty.POWOD.uzyty, 'err');
  await zrealizuj(i.guild, r);
  return ODP(p.hosting.hostId ? TX.extended.body : TX.bought.body);
}
async function sprawdzWplate(guild, p) {
  const { wynik, p: pasuje, tx, wplynelo } = await wplaty.sprawdz(p);
  if (wynik === 'czeka') return null;
  if (wynik === 'ok') {
    const r = await wplaty.oznacz(pasuje, tx, wplynelo);
    return r && zrealizuj(guild, r); // klient dostaje PV razem z doliczonymi dniami
  }
  await pv(guild, { userId: p.sellerId }, 'Wpłata LTC', ui.quote(wplaty.POWOD[wynik], e('info')));
  return log(guild, 'finanse', 'Wpłata LTC odrzucona', opisLogu(p.sellerId, p.txid, wplynelo, wynik), { color: ui.KOLORY.err });
}

// ───────────── ZARZĄDZANIE (/hosting i Panel ownera → Hosting) ─────────────
const karta = (title, blocks, rows) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title });
async function zarzadzanie(guildId, userId) {
  const filtr = { guildId, status: { $ne: 'deleted' }, ...(userId ? { userId } : {}) };
  const [lista, dzialaja, konczy, stoi] = await Promise.all([
    Hosting.find(filtr).sort({ expiresAt: 1 }).limit(MENU).lean(),
    Hosting.countDocuments({ ...filtr, status: 'active' }),
    Hosting.countDocuments({ ...filtr, status: 'active', expiresAt: { $lte: new Date(Date.now() + 7 * DZIEN) } }),
    Hosting.countDocuments({ ...filtr, status: 'suspended' }),
  ]);
  return karta(TX.manage, [wiersze(ui.row('Działające', ui.code(dzialaja), e('tak')), ui.row('Kończą się w 7 dni', ui.code(konczy), e('zegar')), ui.row('Zawieszone', ui.code(stoi), e('klodka')))], [lista.length ? ui.select('ho:zarz', 'Wybierz hosting', lista.map((h) => opcjaHostingu(h))) : null, ui.buttons(ui.button('ho:dodaj', TX.add, e('plus')))]);
}
const widokHostingu = (h) =>
  karta(h.name, [wiersze(wlasciciel(h), zostalo(h), serwer(h), ui.row('ID hostingu', ui.code(h.code), e('hashtag')))], [ui.buttons(ui.button(`ho:termin:${h.code}`, 'Zmień termin', e('kalendarz')), ui.button(`ho:dane:${h.code}`, TX.server, e('p_serwer')), ui.button(`ho:usun:${h.code}`, 'Usuń', e('kosz'), 'red')), ui.buttons(ui.button('ho:lista', config.texts.products.back, e('powrot')))]);
const dniZ = (i) => (/^[+-]?\d{1,4}$/.test(tekst(i, 'dni')) ? Number(tekst(i, 'dni')) : 0);
const poleDni = (label, placeholder) => ({ id: 'dni', label, placeholder, max: 5 });
async function zmienTermin(i, h) {
  const dni = dniZ(i);
  if (!dni) return i.reply(ODP(TX.badDays, 'err'));
  await i.deferReply({ flags: ui.EPH });
  let r;
  if (dni > 0) {
    const w = await dolicz(i.guild, { hostId: h.code, userId: h.userId, name: h.name, days: dni, ref: `reczne-${i.id}` });
    r = w.h;
    if (w.wraca) await (r.task?.kind === 'zawies' ? bezZadania(i.guild, r) : zadanie(i.guild, r, 'wznow'));
  } else r = await Hosting.findOneAndUpdate({ _id: h._id, status: 'active' }, { expiresAt: new Date(h.expiresAt.getTime() + dni * DZIEN), reminded: 0 }, { returnDocument: 'after' });
  if (!r) return i.editReply(ui.forReply(ODP(TX.gone, 'err')));
  await log(i.guild, 'serwer', TX.changed, [nazwa(r), wlasciciel(r), ui.row('Dni', ui.code(`${dni > 0 ? '+' : ''}${dni}`), e('kalendarz')), ui.row('Wygasa', ui.ts(r.expiresAt, 'f'), e('zegar')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return i.editReply(ui.forReply(widokHostingu(r)));
}
async function dodajRecznie(i) {
  const userId = ui.osoby(i, 'user')[0];
  const dni = dniZ(i);
  if (!userId || dni < 1) return i.reply(ODP(TX.badDays, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const { name, ...dane } = daneZ(i);
  const { h } = await dolicz(i.guild, { userId, name, days: dni, ref: `reczne-${i.id}`, dane: { ...dane, startedAt: new Date() } }); // dodawany ręcznie już działa
  await log(i.guild, 'serwer', TX.add, [nazwa(h), wlasciciel(h), ui.row('Wygasa', ui.ts(h.expiresAt, 'f'), e('zegar')), ui.row('Dodaje', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  return i.editReply(ui.forReply(widokHostingu(h)));
}
async function zarzadzaj(i, akcja, code) {
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const zmien = (p) => i.update(ui.forEdit(p));
  if (akcja === 'lista') return zmien(await zarzadzanie(i.guildId));
  if (akcja === 'dodaj') return i.showModal(ui.modal('ho:dodajM', TX.add, [{ id: 'user', label: 'Właściciel', type: 'user', maxValues: 1 }, poleNazwy(''), poleDni('Na ile dni?', 'np. 30'), ...okienkoDanychPola()]));
  if (akcja === 'dodajM') return dodajRecznie(i);
  const h = await jeden(i.guildId, code || i.values?.[0]);
  if (!h || h.status === 'deleted') return i.reply(ODP(TX.gone, 'err'));
  if (akcja === 'zarz') return zmien(widokHostingu(h));
  if (akcja === 'termin') return i.showModal(ui.modal(`ho:terminM:${h.code}`, 'Zmień termin', [poleDni('Ile dni dodać lub odjąć?', 'np. 30 albo -7')]));
  if (akcja === 'terminM') return zmienTermin(i, h);
  if (akcja === 'dane') return i.showModal(okienkoDanych(h, `ho:daneM:${h.code}`));
  if (akcja === 'daneM') {
    const r = await Hosting.findOneAndUpdate({ _id: h._id }, daneZ(i), { returnDocument: 'after' });
    return i.isFromMessage?.() ? zmien(widokHostingu(r)) : i.reply(ODP(TX.saved));
  }
  if (akcja === 'usun') return zmien(karta(h.name, [ui.quote(TX.sure, e('uwaga'))], [ui.buttons(ui.button(`ho:usunTak:${h.code}`, 'Usuń', e('kosz'), 'red'), ui.button('ho:lista', config.texts.products.back, e('powrot')))]));
  await i.deferUpdate();
  await zakoncz(i.guild, h);
  return i.editReply(ui.forEdit(await zarzadzanie(i.guildId)));
}
const okienkoDanychPola = () => [{ id: 'server', label: 'Server ID (opcjonalnie)', placeholder: 'np. 1a2b3c4d', required: false, max: 60 }, { id: 'uuid', label: 'UUID (opcjonalnie)', placeholder: 'z panelu hostingu', required: false, max: 60 }];

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const ZARZAD = ['lista', 'zarz', 'termin', 'terminM', 'dane', 'daneM', 'usun', 'usunTak', 'dodaj', 'dodajM'];
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (ZARZAD.includes(akcja)) return zarzadzaj(i, akcja, a1);
  if (akcja === 'opt') {
    const [co] = i.values;
    await (co === 'sprawdz' ? i.reply(await widokMoje(i)) : tickets.pokazFormularz(i, KIND, { tryb: co, key: '', host: '' }));
    return registry.reset(i, 'hosting');
  }
  if (akcja === 'zakup') return tickets.pokazFormularz(i, KIND, { tryb: 'zakup', key: '' });
  if (akcja === 'przedluz') {
    if (a1 && (await jeden(i.guildId, a1))?.userId !== i.user.id) return i.reply(ODP(TX.notYours, 'err'));
    return tickets.pokazFormularz(i, KIND, { tryb: 'przedluz', key: '', host: a1 || '' });
  }
  if (akcja === 'form') return zam.zaloz(i, KIND, KIND, () => przygotuj(i, a1));
  if (akcja === 'zrobione' || akcja === 'startM') {
    if (!zespol(i.member)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    return akcja === 'startM' ? uruchomiony(i, a1) : zrobione(i, a1, a2);
  }
  // LTC
  if (akcja === 'ltc' || akcja === 'ltcNowa') {
    const stop = await blokadaLtc(i);
    if (stop) return i.reply(ODP(stop, stop === wplaty.POWOD.wToku ? 'info' : 'err'));
    // wystawiona kwota, która jeszcze czeka na przelew, nie ginie po zamknięciu wiadomości
    const stara = akcja === 'ltc' && (await LtcPayment.findOne({ ...wplaty.swieze(i.guildId, i.user.id, KIND, 'waiting'), expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }));
    if (!stara) return okienkoLtc(i);
    return i.reply(wplaty.widok(stara, 'ho:txid', TX.title, ui.button('ho:ltcNowa', TX.ltc.other, e('odswiez'))));
  }
  if (akcja === 'txid') return i.showModal(wplaty.okienkoTxid('ho:txidM', config.texts.settlements.txid));
  if (akcja !== 'ltcM' && akcja !== 'txidM') return null;
  await i.deferReply({ flags: ui.EPH });
  const stop = await blokadaLtc(i);
  return i.editReply(ui.forReply(stop && akcja === 'ltcM' ? ODP(stop, 'err') : await (akcja === 'ltcM' ? zaplacLtc(i) : podanyTxid(i))));
}

module.exports = { name: 'hosting', prefix: 'ho', handle, tick, poRealizacji, poZwrocie, zarzadzanie };
