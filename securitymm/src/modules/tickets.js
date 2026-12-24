// 🛡️ SecurityMm™︲TICKETY: menu z kategoriami → formularz → kanał w kategorii działu → przypięta karta z awatarem i ping działu nad ramką
// → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// POWIADOMIENIA: nikt nie odpisał przez X min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”.
// 🔒 Po „Przejmij Ticketa” kanał dostaje kłódkę w nazwie, a pisać mogą tylko strony, osoba prowadząca, dodane osoby i administracja.
// ZAMYKANIE: tylko administracja i role z config.tickets.closeBy – klient nie zamknie ticketu, a gdy w depozycie są środki, zamknie go wyłącznie administracja.
// Zamknięcie: transkrypt HTML na #transkrypty i PV stron. Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
// Transakcje (modules/deals.js), zgłoszenia i podania podpinają się przez rejestrujTyp() – ten plik zna tylko sam ticket.
const { ChannelType, FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const klodka = require('../services/klodka.js');
const { Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');

const { e } = ui;
const T = config.tickets;
const MIN = 60 * 1000;
const H = 60 * MIN;
const MAX_KANALOW = 50; // tyle kanałów mieści jedna kategoria na Discordzie
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── typy ticketów ─────────────
// publiczne z configu + to, co dokładają moduły (każda funkcja jest opcjonalna):
//   sprawdz(i) → powód odmowy przed otwarciem • pokaz(i) → własny formularz
//   karta(guild, t) → { title, blocks } własna karta na górze ticketu • wiersze(t) → dane w zwykłej karcie • przyciski(t) → dodatkowe przyciski (max 2)
//   przejecie(guild, member, t) → powód odmowy • poPrzejeciu(guild, ch, t, userId | null, by) • oddanie(member, t, naKogo) → powód odmowy
//   zamkniecie(member, t) → null | { stop } | { uwaga, przycisk } (pytanie przed zamknięciem) • przedZamknieciem(guild, t, { by, reason }) • poZamknieciu(guild, t) → sprzątanie
//   opcje(member, t) → dodatkowe opcje w Ustawieniach • opcja(i, t, wartosc) → ich obsługa • wezwanie(t) → kogo wezwać • transkrypt(t) → { blok, wiersze, dane }
//   wlasneTerminy: true = przypomnień i zamykania pilnuje moduł (transakcje)
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get(T.fallback);
// kto obsługuje dany typ = kto widzi jego kategorię (config.ticketCategories → roles)
const obsluga = (member, t) => ids.isAdmin(member) || ids.maRole(member, config.ticketCategories.find((k) => k.key === typ(t.type).category)?.roles || ['admin']);
// strony ticketu: autor, a w transakcji także druga strona
const klienci = (t) => [t.userId, t.partnerId].filter(Boolean);
// kto może zamknąć: administracja i role z config.tickets.closeBy; własny ticket – tylko administracja
const mozeZamknac = (member, t) => ids.canClose(member) && (!klienci(t).includes(member.id) || ids.isAdmin(member));
// ticket przejęty przez kogoś innego → klika tylko ta osoba i administracja
const cudzy = (member, t) => Boolean(T.lockOnClaim && t.claimedBy && t.claimedBy !== member.id && !ids.isAdmin(member));
// kogo pingować: przejęty → ta osoba, transakcja → najpierw middlemani na dyżurze, reszta → role działu
// wszyscy: true = cały dział (klient kliknął „Powiadom Zespół”, więc dyżur nie odpisał)
function kogoPingowac(guild, t, { wszyscy = false } = {}) {
  if (t.claimedBy) return { users: [t.claimedBy], roles: [] };
  const ty = typ(t.type);
  const dyzur = !wszyscy && ty.deal && ids.roleId(guild.id, 'duty');
  if (dyzur && guild.members.cache.some((m) => m.roles.cache.has(dyzur))) return { users: [], roles: [dyzur] };
  return { users: [], roles: (ty.notify || ['admin']).map((k) => ids.roleId(guild.id, k)).filter(Boolean) };
}
const pingTekst = ({ users = [], roles = [] }) => [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');
const linkKanalu = (t) => `https://discord.com/channels/${t.guildId}/${t.channelId}`;
const przejdz = (t) => [ui.buttons(ui.linkButton(linkKanalu(t), 'Przejdź Do Ticketa', e('ticket')))];
// wiadomość na PV (zamknięte PV = false, nic się nie psuje)
async function pv(guild, userId, panel) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  return Boolean(u && (await u.send(panel).then(() => true, () => false)));
}
// na jaki dział można przenieść ticket (transakcje, zgłoszenia i podania mają swój formularz, więc zostają u siebie)
const inneDzialy = (t) => (typ(t.type).own ? [] : [...TYPY.values()].filter((x) => x.id !== t.type && !x.own));

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { userId, type, klienci }
const otwarte = new Map();
const zapamietaj = (t) => otwarte.set(t.channelId, { userId: t.userId, type: t.type, klienci: [...klienci(t), ...t.members] });
const ostatniZapis = new Map(); // channelId → { klient, at }
const zakladane = new Set(); // kto właśnie zakłada ticket (podwójne kliknięcie nie zrobi dwóch)

// ───────────── PANEL „STWÓRZ TICKET” ─────────────
registry.register('tickets', async () => {
  const tx = config.texts.tickets;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'ticket')],
    rows: [ui.select('tk:type', tx.placeholder, T.types.filter((t) => !t.hidden).map((t) => ({ label: t.label, value: t.id, emoji: e(t.emoji) })))],
    banner: 'tickets',
  });
});

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(i, typId) {
  if (!TYPY.has(typId)) return 'Tej kategorii **już nie ma**. Wybierz __inną__.';
  if (ids.maRole(i.member, ['scammer']) && typId !== 'pomoc') return config.texts.errors.scammer;
  const otw = await Ticket.find({ guildId: i.guildId, userId: i.user.id, status: 'open' }).lean();
  if (otw.length >= T.maxOpen) return `**Masz już** otwarte tickety: ${otw.map((t) => `<#${t.channelId}>`).join(' ')}`;
  const parentId = ids.categoryId(i.guildId, typ(typId).category);
  if (!parentId) return config.texts.errors.notSetup;
  if (i.guild.channels.cache.filter((c) => c.parentId === parentId).size >= MAX_KANALOW) return 'Mamy teraz **komplet** otwartych __ticketów__. Spróbuj ponownie **za chwilę**.';
  return typ(typId).sprawdz ? typ(typId).sprawdz(i) : null;
}

// formularz pod typ
function formularz(typId) {
  const t = typ(typId);
  const pola = (t.questions || []).map((q) => {
    if (q.type === 'select') return { id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz z listy...', required: q.required, options: q.options.map((o) => ({ label: o, value: o })) };
    return { id: q.id, label: q.label, style: q.style, placeholder: q.placeholder, required: q.required, max: q.max };
  });
  return ui.modal(`tk:form:${typId}`, t.label, pola);
}

// otwarcie formularza (z menu ticketów i z innych paneli) – typy „own” mają swój formularz w osobnym module
async function pokazFormularz(i, typId, dane) {
  const b = await blokada(i, typId);
  if (b) return i.reply(ODP(b, 'err'));
  const t = typ(typId);
  return t.pokaz ? t.pokaz(i, dane) : i.showModal(formularz(typId));
}

// wspólna droga każdego formularza: sprawdzenia → „myślę…” → dane → kanał → „Twój ticket: #kanał” (null = ticket nie powstał, osoba już wie dlaczego)
// przygotuj() → { answers, partnerId, przedKarta(ticket, kanał), poKarcie(ticket, kanał) … } albo { stop: komunikat lub gotowy panel }
async function zalozZFormularza(i, typId, przygotuj) {
  const klucz = `${i.guildId}:${i.user.id}`;
  if (zakladane.has(klucz)) {
    await i.reply(ODP('**Twój ticket** właśnie się __tworzy__.', 'info'));
    return null;
  }
  zakladane.add(klucz); // od razu, przed pierwszym await – inaczej dwa kliknięcia naraz zrobiłyby dwa tickety
  try {
    const b = await blokada(i, typId);
    if (b) {
      await i.reply(ODP(b, 'err'));
      return null;
    }
    await i.deferReply({ flags: ui.EPH });
    const { stop, ...dane } = await przygotuj();
    if (stop) {
      await i.editReply(ui.forEdit(typeof stop === 'string' ? ODP(stop, 'err') : stop));
      return null;
    }
    const wynik = await utworz(i.guild, i.user, typId, dane);
    await i.editReply(ui.forEdit(ODP(`**Twój ticket:** <#${wynik.channel.id}>`, 'ok', 'Ticket Stworzony')));
    return wynik;
  } finally {
    zakladane.delete(klucz);
  }
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, dane = {}) {
  const { answers = [], partnerId = null, partnerTag = '', przedKarta, poKarcie, ...reszta } = dane;
  const t = typ(typId);
  const parentId = ids.categoryId(guild.id, t.category);
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) throw new Error('Brak kategorii ticketów – wpisz /setup');
  const userTag = user.tag || user.username;
  const ch = await guild.channels.create({
    name: klodka.nazwa({ userTag: user.username, partnerTag }, t.chEmoji),
    type: ChannelType.GuildText,
    parent: parent.id,
    permissionOverwrites: klodka.uprawnienia(guild, parent, { userId: user.id, partnerId }),
    topic: `${t.label} • ${userTag} (${user.id})`,
    reason: `${config.name} – ticket`,
  });
  let doc = null;
  try {
    for (let n = 0; n < 5 && !doc; n += 1)
      doc = await Ticket.create({ guildId: guild.id, channelId: ch.id, code: ui.kodDuzy(8), userId: user.id, userTag, partnerId, partnerTag, type: t.id, answers, ...reszta }).catch((err) => {
        if (err.code === 11000 && /code/.test(err.message)) return null; // kod się powtórzył – losujemy jeszcze raz
        throw err;
      });
    if (!doc) throw new Error('Nie udało się wylosować kodu ticketu');
    await przedKarta?.(doc, ch); // np. zapis transakcji – karta bierze dane już z niej
  } catch (err) {
    if (doc) await Ticket.deleteOne({ _id: doc._id }).catch(() => {});
    await ch.delete('Błąd ticketu').catch(() => {});
    throw err;
  }
  zapamietaj(doc);
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  await doc.save();
  await log(guild, 'tickety', 'Ticket Otwarty', [ui.row('Klient', kto(user), e('osoba')), ui.row('ID Ticketa', ui.code(doc.code), e('ticket')), ui.row('Kategoria', ui.code(t.short || t.label), e('folder')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag'))], { user });
  await poKarcie?.(doc, ch)?.catch?.((err) => console.error(`⚠️ Ticket ${doc.code}:`, err.message)); // ticket już jest, resztę dokończy tick
  pilnujCzekania(guild, doc._id, T.notifyAfterMin);
  return { ticket: doc, channel: ch };
}
// nikt nie odpisał przez X min → powiadomienie (po restarcie pilnuje tego tick)
const pilnujCzekania = (guild, ticketId, min) => setTimeout(() => sprawdzCzekanie(guild, ticketId).catch((err) => console.error('⚠️ Powiadomienie:', err.message)), min * MIN + 1000).unref?.();

// ───────────── KARTA (przypięta wiadomość) ─────────────
const etykieta = (l) => String(l).replace(/\s*\(opcjonalnie\)\s*/i, '').replace(/[?:]\s*$/, '').trim();
const przyciskiKarty = (t) => [
  ui.button('tk:close', 'Zamknij Ticketa', e('nie')),
  ui.button('tk:set', 'Ustawienia Ticketa', e('ustawienia')),
  t.claimedBy ? ui.button('tk:claim', 'Odprzejmij Ticketa', e('otwarta')) : ui.button('tk:claim', 'Przejmij Ticketa', e('klodka')),
];
// sekcja z osobą („Klient”, „Kupujący”…): Ping, TAG, ID i awatar po prawej
async function blokOsoby(guild, userId, tytul, dodatkowe = []) {
  const user = await guild.client.users.fetch(userId).catch(() => null);
  const linie = [ui.sekcja(e('osoba'), `${tytul}:`), ui.row('Ping', `<@${userId}>`, e('dzwonek')), ui.row('TAG', ui.code(user?.tag || user?.username || userId), e('konto')), ui.row('ID', ui.code(userId), e('hashtag')), ...dodatkowe];
  return { text: linie.filter(Boolean).join('\n'), thumbnail: user?.displayAvatarURL?.({ size: 256 }) || undefined };
}
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const pingi = kogoPingowac(guild, t);
  const wlasna = await ty.karta?.(guild, t);
  const info = () => [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ui.row('Kategoria Ticketa', ui.code(ty.label), e('folder')),
    ...(ty.wiersze ? ty.wiersze(t) : t.answers).filter((a) => a.value).map((a) => ui.row(etykieta(a.label), ui.code(ui.tnij(a.value, 600)), e(a.icon || 'lista'))),
    t.claimedBy ? ui.row('Prowadzi', `<@${t.claimedBy}>`, e('kadra')) : null,
  ];
  const strony = klienci(t);
  const dodatkowe = (await ty.przyciski?.(t)) || [];
  return ui.panel({
    title: wlasna?.title || 'Ticket',
    blocks: wlasna?.blocks || [await blokOsoby(guild, t.userId, 'Klient'), 'sep', info().filter(Boolean).join('\n')],
    rows: ui.stack(...przyciskiKarty(t), ...dodatkowe.slice(0, 2)),
    banner: ty.banner || 'ticket',
    top: [ty.deal ? '' : pingTekst(pingi), strony.map((x) => `<@${x}>`).join(' ')].filter(Boolean).join(' | '),
    mentions: ping ? { users: [...new Set([...strony, ...(ty.deal ? [] : pingi.users)])], roles: ty.deal ? [] : pingi.roles } : { parse: [] },
  });
}
// nowyBaner: inny dział ma inny baner, więc plik leci od nowa (przy zwykłym odświeżeniu zostaje ten z wiadomości)
async function odswiezPodsumowanie(guild, t, { nowyBaner = false } = {}) {
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.summaryId && (await ch.messages.fetch(t.summaryId).catch(() => null));
  if (!msg) return;
  const p = await podsumowanie(guild, t);
  await (nowyBaner ? msg.edit({ ...p, attachments: [] }) : ui.edytuj(msg, p)).catch((err) => console.error('⚠️ Karta ticketu:', err.message));
}

// ───────────── POWIADOMIENIA „NIKT JESZCZE NIE ODPISAŁ?” ─────────────
const powiadomienie = (wyslane = false) =>
  ui.info([ui.quote('**Nikt** z naszego zespołu jeszcze Ci __nie odpisał__?', e('dzwonek')), '', ui.cta('**Kliknij** przycisk __**poniżej**__, a **damy im znać**!')], {
    title: 'Powiadomienie',
    rows: ui.stack(ui.button('tk:notify', wyslane ? 'Zespół Powiadomiony' : 'Powiadom Zespół', e('dzwonek'), 'gray', wyslane)),
  });
// po jakim czasie: pierwsza odpowiedź • krok middlemana w transakcji • klient czeka na osobę, która już prowadzi ticket
const czasCzekania = (t) => (t.claimedBy ? (typ(t.type).deal ? T.notifyMmMin : T.notifyAgainMin) : t.lastStaffAt && !typ(t.type).deal ? T.notifyAgainMin : T.notifyAfterMin) * MIN;
// klient czeka za długo → pokaż powiadomienie (jedno naraz)
async function sprawdzCzekanie(guild, ticketId, ch) {
  const t = await Ticket.findOne({ _id: ticketId, status: 'open' });
  if (!t || t.notifyMsgId || t.closeAt || !t.waitingSince) return;
  if (Date.now() - t.waitingSince.getTime() < czasCzekania(t)) return;
  const kanal = ch || (await guild.channels.fetch(t.channelId).catch(() => null));
  if (!kanal) return;
  // miejsce rezerwujemy w bazie – timer i tick nie wyślą dwóch
  const r = await Ticket.updateOne({ _id: t._id, notifyMsgId: null, waitingSince: { $ne: null } }, { notifyMsgId: 'sending', notifyDisabled: false });
  if (!r.modifiedCount) return;
  const msg = await kanal.send(powiadomienie()).catch(() => null);
  await Ticket.updateOne({ _id: t._id }, { notifyMsgId: msg?.id || null });
}
// obsługa odpisała albo przejęła ticket → powiadomienie znika
async function schowajPowiadomienie(ch, t) {
  if (!t?.notifyMsgId) return;
  await Ticket.updateOne({ _id: t._id }, { notifyMsgId: null, notifyDisabled: false });
  const msg = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
  if (msg) await msg.delete().catch(() => {});
}
// transakcja: od teraz strony czekają na zespół (true) albo już nie (false)
async function czekaNaZespol(guild, ticketId, czeka) {
  if (czeka) {
    const r = await Ticket.updateOne({ _id: ticketId, status: 'open', waitingSince: null }, { waitingSince: new Date() });
    if (r.modifiedCount) pilnujCzekania(guild, ticketId, T.notifyAfterMin);
    return;
  }
  const t = await Ticket.findOneAndUpdate({ _id: ticketId }, { waitingSince: null }, { new: true }).lean();
  const ch = t?.notifyMsgId && (await guild.channels.fetch(t.channelId).catch(() => null));
  if (ch) await schowajPowiadomienie(ch, t);
}

// ticket z kanału, na którym kliknięto
const zKanalu = (channelId) => Ticket.findOne({ channelId, status: 'open' });

// ───────────── ZAMYKANIE ─────────────
// cicho: true = bez osobnej wiadomości (karta na tickecie już mówi, kiedy się zamknie)
async function zaplanujZamkniecie(guild, t, { by, reason = '', delaySec = T.closeDelaySec, cicho = false } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  // ręczne zamknięcie może wyprzedzić to zaplanowane na później
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', $or: [{ closeAt: null }, { closeAt: { $gt: closeAt } }] }, { closeAt, closedBy: by || null, ...(reason ? { closeReason: reason } : {}) });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = !cicho && (await guild.channels.fetch(t.channelId).catch(() => null));
  if (ch)
    await ch
      .send(ui.info([ui.quote(`**Zamykamy** ten ticket ${ui.ts(closeAt)}. Dziękujemy za __zaufanie__!`, e('klodka')), reason ? `\n${ui.row('Powód', ui.code(reason), e('info'))}` : null], { title: 'Zamykanie Ticketa' }))
      .catch(() => {});
  if (delaySec <= 3600) setTimeout(() => zamknij(guild, t._id, closeAt).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000).unref?.();
  return true;
}

// #transkrypty: wszystko o tickecie (+ blok z transakcją)
function daneTranskryptu(t, ty, tr) {
  const ticket = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ui.row('Kategoria', ui.code(ty.short || ty.label), e('folder')),
    ui.row('Otwiera', `<@${t.userId}> ${ui.code(t.userTag)}`, e('osoba')),
    ui.row('Zamknięto', ui.ts(t.closedAt, 'f'), e('kalendarz')),
    t.claimedBy ? ui.row('Prowadzi', `<@${t.claimedBy}>`, e('kadra')) : null,
    t.closeReason ? ui.row('Powód', ui.code(t.closeReason), e('info')) : null,
  ];
  return [ticket.filter(Boolean).join('\n'), ...(tr?.blok ? ['sep', tr.blok] : [])];
}
// PV: 1 zdanie + kilka wierszy
const danePv = (t, tr) =>
  [ui.quote('**Twój ticket** został __zamknięty__. Dziękujemy za **zaufanie**!', e('reka')), '', ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ...(tr?.wiersze || []), t.closeReason ? ui.row('Powód', ui.code(t.closeReason), e('info')) : null]
    .filter((x) => x !== null)
    .join('\n');

// ticket zniknął (zamknięty albo skasowany kanał) → moduł porządkuje swoje dane
const posprzataj = async (guild, t) => typ(t.type).poZamknieciu?.(guild, t)?.catch?.((err) => console.error(`⚠️ Sprzątanie po tickecie ${t.code}:`, err.message));

// plan = na kiedy było zaplanowane to zamknięcie (ktoś w międzyczasie przyspieszył albo cofnął → ten timer już nic nie robi)
async function zamknij(guild, ticketId, plan) {
  const t = await Ticket.findOneAndUpdate({ _id: ticketId, status: 'open', ...(plan ? { closeAt: plan } : {}) }, { status: 'closed', closedAt: new Date() }, { new: true });
  if (!t) return; // ktoś był szybszy
  otwarte.delete(t.channelId);
  ostatniZapis.delete(t.channelId);
  const ty = typ(t.type);
  await posprzataj(guild, t);
  const tr = await ty.transkrypt?.(t);
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  let plik = null;
  let ileWiadomosci = 0;
  const nazwaPliku = `transkrypt-${t.code}.html`;
  if (ch) {
    const wiadomosci = await fetchAllMessages(ch).catch(() => []);
    ileWiadomosci = wiadomosci.length;
    const html = await renderTranscript({ guild, channel: ch, messages: wiadomosci, t: t.toObject(), categoryLabel: ty.label, dane: tr?.dane, klienci: klienci(t) });
    plik = () => ({ attachment: Buffer.from(html, 'utf8'), name: nazwaPliku });
  }
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  await log(
    guild,
    'tickety',
    'Ticket Zamknięty',
    [
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
      ui.row('Kategoria', ui.code(ty.short || ty.label), e('folder')),
      ui.row('Klient', kto(user || { id: t.userId, tag: t.userTag }), e('osoba')),
      t.claimedBy ? ui.row('Prowadzi', `<@${t.claimedBy}>`, e('middleman')) : null,
      ui.row('Zamyka', t.closedBy ? `<@${t.closedBy}>` : ui.code('System'), e('klodka')),
      t.closeReason ? ui.row('Powód', ui.code(t.closeReason), e('info')) : null,
      ui.row('Wiadomości', ui.code(ileWiadomosci), e('czat')),
    ],
    { user },
  );
  const karta = (opcje) => {
    const p = ui.panel({ ...opcje, after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript' });
    if (plik) p.files = [...(p.files || []), plik()];
    return p;
  };
  // #transkrypty: karta + plik HTML pod ramką
  const kanalTr = ids.channelId(guild.id, 'transcripts');
  const dokad = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (dokad) await dokad.send(karta({ title: 'Transkrypt', blocks: daneTranskryptu(t, ty, tr) })).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  for (const uid of klienci(t)) await pv(guild, uid, karta({ title: 'Ticket Zamknięty', blocks: [danePv(t, tr)] }));
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── PRZEJMIJ / ODPRZEJMIJ ─────────────
// → false = w międzyczasie ktoś był szybszy (dwa kliknięcia naraz nie zrobią dwóch opiekunów)
async function przejmij(guild, ch, t, naKogo, by) {
  const bylo = t.claimedBy || null;
  const r = await Ticket.updateOne({ _id: t._id, claimedBy: bylo, status: 'open' }, { claimedBy: naKogo });
  if (!r.modifiedCount) return false;
  t.claimedBy = naKogo;
  if (naKogo) {
    t.set({ lastStaffAt: new Date(), waitingSince: null });
    ostatniZapis.delete(t.channelId); // następna wiadomość klienta liczy się od razu (nawet napisana sekundę później)
    await t.save();
    await schowajPowiadomienie(ch, t);
  }
  await klodka.zastosuj(guild, ch, t, typ(t.type).chEmoji);
  await typ(t.type).poPrzejeciu?.(guild, ch, t, naKogo, by, bylo);
  await odswiezPodsumowanie(guild, t);
  return true;
}
const kartaPrzejecia = (t, uid, pingi) => ui.info([ui.quote(`<@${uid}> **poprowadzi** od teraz __ten ticket__.`, e('tarcza'))], { title: 'Ticket Przejęty', top: pingi.map((x) => `<@${x}>`).join(' '), mentions: { users: pingi } });

// Przejmij / Odprzejmij (przycisk i /ticket przejmij) → odpowiedź dla osoby, która kliknęła, albo null (wszystko widać na kanale)
async function zmienOpiekuna(i, t, przejmuje, ch = i.channel) {
  if (!(await przejmij(i.guild, ch, t, przejmuje ? i.user.id : null, i.user.id))) {
    const teraz = await Ticket.findById(t._id, { claimedBy: 1 }).lean();
    return ODP(teraz?.claimedBy ? `Ten ticket **prowadzi** już <@${teraz.claimedBy}>.` : 'Ten ticket jest **już** __wolny__.', 'info');
  }
  await log(i.guild, 'tickety', przejmuje ? 'Ticket Przejęty' : 'Ticket Wolny', [ui.row('Zespół', `<@${i.user.id}>`, e('middleman')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Klient', `<@${t.userId}>`, e('osoba'))], { user: i.user });
  // transakcja ma swoje karty kroków („Wpłata”, „Szukamy Middlemana”) – druga wiadomość byłaby powtórką
  if (!typ(t.type).deal) await ch.send(przejmuje ? kartaPrzejecia(t, i.user.id, klienci(t)) : ui.info([ui.quote('**Ten ticket** znowu czeka na __osobę z zespołu__.', e('otwarta'))], { title: 'Ticket Wolny' }));
  return null;
}
// czemu ta osoba nie przejmie / nie odda ticketu → tekst albo null
const odmowaPrzejecia = async (guild, member, t) => (klienci(t).includes(member.id) ? 'Nie możesz **prowadzić** własnego __ticketa__.' : (await typ(t.type).przejecie?.(guild, member, t)) || null);
const odmowaOddania = async (member, t, naKogo) => (await typ(t.type).oddanie?.(member, t, naKogo)) || null;

// dodaj / usuń osobę (Ustawienia Ticketa i /ticket)
async function zmienOsoby(i, t, uid, co) {
  const ODMOWA = (tresc) => i.reply(ODP(tresc, 'err'));
  if (!uid) return ODMOWA('**Wybierz** osobę z __listy__.');
  if (klienci(t).includes(uid)) return ODMOWA('Ta osoba jest **stroną** tego __ticketa__.');
  if (co === 'remove' && !t.members.includes(uid)) return ODMOWA('Tej osoby **nie ma** na __tickecie__.');
  if (co === 'add' && t.members.includes(uid)) return ODMOWA('Ta osoba **już jest** na __tickecie__.');
  if (co === 'add' && !(await i.guild.members.fetch(uid).catch(() => null))) return ODMOWA('Tej osoby **nie ma** na __serwerze__.');
  await i.deferReply({ flags: ui.EPH });
  t.members = co === 'add' ? [...t.members, uid] : t.members.filter((x) => x !== uid);
  await t.save();
  zapamietaj(t);
  await klodka.zastosuj(i.guild, i.channel, t, typ(t.type).chEmoji);
  await i.channel.send(
    co === 'add'
      ? ui.info([ui.quote(`<@${uid}> **dołącza** do __ticketa__.`, e('dodajOsobe'))], { title: 'Dodana Osoba', top: `<@${uid}>`, mentions: { users: [uid] } })
      : ui.info([ui.quote(`<@${uid}> **nie ma** już dostępu do __ticketa__.`, e('usunOsobe'))], { title: 'Usunięta Osoba' }),
  );
  return i.editReply(ui.forEdit(ODP(co === 'add' ? '**Osoba** została __dodana__.' : '**Osoba** została __usunięta__.')));
}
// wezwanie na tickecie i na PV (transakcja: osoby, które mają teraz ruch) → ile PV doszło
async function wezwij(guild, ch, t) {
  const kogo = (await typ(t.type).wezwanie?.(t)) || klienci(t);
  await ch.send(ui.info([ui.quote('**Czekamy** na Twoją __odpowiedź__!', e('dzwonek'))], { title: 'Wezwanie', top: kogo.map((x) => `<@${x}>`).join(' '), mentions: { users: kogo } }));
  let n = 0;
  for (const uid of kogo) if (await pv(guild, uid, ui.panel({ title: 'Wezwanie', small: true, blocks: [ui.quote('**Czekamy** na Ciebie na __tickecie__!', e('dzwonek'))], rows: przejdz(t) }))) n += 1;
  return n === kogo.length ? '**Wezwanie** poszło na ticket i na __PV__.' : '**Wezwanie** jest na tickecie (ktoś ma __zamknięte PV__).';
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const okienkoZamkniecia = (wymagany) => ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'reason', label: wymagany ? 'Powód' : 'Powód (Opcjonalnie)', placeholder: wymagany ? 'np. strony się rozmyśliły' : 'np. sprawa rozwiązana', required: Boolean(wymagany), max: 200 }]);
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');

  // menu „Stwórz Ticket”
  if (akcja === 'type') {
    await pokazFormularz(i, i.values[0]);
    return registry.reset(i, 'tickets');
  }
  if (akcja === 'open') return pokazFormularz(i, a1); // przyciski z innych paneli
  if (akcja === 'form') return typ(a1).own ? i.reply(ODP(config.texts.errors.old, 'info')) : wyslanyFormularz(i, a1);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  const ty = typ(t.type);
  const strona = klienci(t).includes(i.user.id);
  const czyObsluga = obsluga(i.member, t) && (!strona || ids.isAdmin(i.member)); // na własnym tickecie nikt (poza administracją) nie jest obsługą

  // ── zamykanie: tylko zespół (config.tickets.closeBy); moduł może zapytać albo odmówić (środki w depozycie)
  if (['close', 'closeNo', 'closeM'].includes(akcja) && !mozeZamknac(i.member, t)) return i.reply(ODP(config.texts.errors.noClose, 'err'));
  if (akcja === 'close') {
    const z = (await ty.zamkniecie?.(i.member, t)) || {};
    if (z.stop) return i.reply(ODP(z.stop, 'err'));
    if (z.uwaga)
      return i.reply(ui.panel({ title: 'Zamykanie Ticketa', blocks: [ui.quote(z.uwaga, e('uwaga'))], rows: [ui.buttons(ui.button('tk:closeNo', z.przycisk || 'Zamknij Ticketa', e('nie'), 'red'))], ephemeral: true }));
    return i.showModal(okienkoZamkniecia(false));
  }
  if (akcja === 'closeNo') return i.showModal(okienkoZamkniecia(true));
  if (akcja === 'closeM') {
    const z = (await ty.zamkniecie?.(i.member, t)) || {};
    if (z.stop) return i.reply(ODP(z.stop, 'err')); // sytuacja mogła się zmienić, gdy okienko było otwarte
    const reason = ui.clean(ui.wartosc(i, 'reason'));
    await i.reply(ODP('**Ticket** zaraz się __zamknie__.'));
    await ty.przedZamknieciem?.(i.guild, t, { by: i.user.id, reason });
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason });
  }

  // ── powiadom zespół (strony ticketu)
  if (akcja === 'notify') {
    if (!strona && !t.members.includes(i.user.id)) return i.reply(ODP('Ten przycisk jest dla **stron** __ticketa__.', 'err'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(kiedy / 1000) }), 'err'));
    t.set({ teamPingedAt: new Date(), notifyDisabled: true });
    await t.save();
    await i.update(ui.forEdit(powiadomienie(true)));
    const pingi = kogoPingowac(i.guild, t, { wszyscy: true });
    const ping = pingTekst(pingi) && (await i.channel.send({ content: pingTekst(pingi), allowedMentions: pingi }).catch(() => null));
    if (ping) setTimeout(() => ping.delete().catch(() => {}), 5000).unref?.(); // ping robi swoje i znika
    for (const uid of pingi.users) await pv(i.guild, uid, ui.panel({ title: 'Klient Czeka', small: true, blocks: [ui.quote(`<@${i.user.id}> **czeka** na Twoją __odpowiedź__!`, e('dzwonek'))], rows: przejdz(t) }));
    await log(i.guild, 'tickety', 'Zespół Powiadomiony', [ui.row('Klient', `<@${i.user.id}>`, e('osoba')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Kanał', `<#${t.channelId}>`, e('hashtag'))], { user: i.user });
    return i.followUp(ODP('**Zespół** dostał __powiadomienie__!')).catch(() => {});
  }

  // od tego miejsca – tylko obsługa, a przy przejętym tickecie tylko osoba prowadząca i administracja
  if (!czyObsluga) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (cudzy(i.member, t)) return i.reply(ODP(`Ten ticket **prowadzi** <@${t.claimedBy}>.`, 'err'));

  if (akcja === 'claim') {
    const przejmuje = !t.claimedBy;
    const stop = przejmuje ? await odmowaPrzejecia(i.guild, i.member, t) : await odmowaOddania(i.member, t, null);
    if (stop) return i.reply(ODP(stop, 'err'));
    await i.deferUpdate();
    const odp = await zmienOpiekuna(i, t, przejmuje);
    return odp && i.followUp(odp).catch(() => {});
  }

  if (akcja === 'set') {
    const opcje = [
      ...((await ty.opcje?.(i.member, t)) || []),
      { label: ty.deal ? 'Wezwij Strony' : 'Wezwij Klienta', value: 'call', emoji: e('dzwonek') },
      { label: 'Dodaj Osobę', value: 'add', emoji: e('dodajOsobe') },
      { label: 'Usuń Osobę', value: 'remove', emoji: e('usunOsobe') },
      { label: 'Przekaż Ticketa', value: 'transfer', emoji: e('przelacz') },
      ...(inneDzialy(t).length ? [{ label: 'Zmień Kategorię', value: 'category', emoji: e('folder') }] : []),
    ];
    return i.reply(
      ui.panel({
        title: 'Ustawienia Ticketa',
        blocks: [ui.zaczepka({ body: '**Co** chcesz zrobić z tym __ticketem__?', cta: '**Wybierz** opcję z menu __**poniżej**__!' }, 'ustawienia')],
        rows: [ui.select('tk:opt', 'Wybierz opcję...', opcje)],
        ephemeral: true,
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'add' || v === 'remove') return i.showModal(ui.modal(`tk:member:${v}`, v === 'add' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'user', label: 'Osoba', type: 'user', maxValues: 1 }]));
    if (v === 'transfer') return i.showModal(ui.modal('tk:transferM', 'Przekaż Ticketa', [{ id: 'user', label: 'Kto Przejmuje?', type: 'user', maxValues: 1 }]));
    if (v === 'call') {
      await i.deferUpdate();
      return i.editReply(ui.forEdit(ODP(await wezwij(i.guild, i.channel, t))));
    }
    if (v === 'category') {
      const lista = inneDzialy(t);
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Zmień Kategorię',
            blocks: [ui.zaczepka({ body: '**Gdzie** przenieść ten __ticket__?', cta: '**Wybierz** kategorię z menu __**poniżej**__!' }, 'folder')],
            rows: [ui.select('tk:move', 'Wybierz kategorię...', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))],
            ephemeral: true,
          }),
        ),
      );
    }
    return ty.opcja?.(i, t, v) ?? null;
  }

  if (akcja === 'member') return zmienOsoby(i, t, ui.osoby(i, 'user')[0], a1);

  if (akcja === 'transferM') {
    const uid = ui.osoby(i, 'user')[0];
    const m = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (!m || !obsluga(m, t)) return i.reply(ODP('Ta osoba **nie obsługuje** tej __kategorii__.', 'err'));
    if (uid === t.claimedBy) return i.reply(ODP('Ta osoba **już prowadzi** ten __ticket__.', 'err'));
    const stop = (t.claimedBy && (await odmowaOddania(i.member, t, uid))) || (await odmowaPrzejecia(i.guild, m, t));
    if (stop) return i.reply(ODP(stop, 'err'));
    await i.deferReply({ flags: ui.EPH });
    if (!(await przejmij(i.guild, i.channel, t, uid, i.user.id))) return i.editReply(ui.forEdit(ODP('Ktoś **właśnie** zmienił osobę prowadzącą ten __ticket__.', 'err')));
    await i.channel.send(kartaPrzejecia(t, uid, [...klienci(t), uid]));
    await log(i.guild, 'tickety', 'Ticket Przekazany', [ui.row('Przekazuje', `<@${i.user.id}>`, e('osoba')), ui.row('Przejmuje', `<@${uid}>`, e('middleman')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`**Ticket** prowadzi teraz <@${uid}>.`)));
  }

  if (akcja === 'move') {
    const nowy = TYPY.get(i.values[0]);
    if (!nowy || nowy.own || ty.own || !ids.categoryId(i.guildId, nowy.category)) return i.update(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    await i.update(ui.forEdit(ODP(`**Nowa kategoria:** ${ui.code(nowy.label)}`)));
    t.type = nowy.id;
    await t.save();
    zapamietaj(t);
    await i.channel.setParent(ids.categoryId(i.guildId, nowy.category), { lockPermissions: false }).catch(() => {});
    await klodka.zastosuj(i.guild, i.channel, t, nowy.chEmoji); // nowy dział = nowe osoby z dostępem
    await odswiezPodsumowanie(i.guild, t, { nowyBaner: true });
    const pingi = kogoPingowac(i.guild, t);
    return i.channel.send(ui.info([ui.row('Nowa Kategoria', ui.code(nowy.label), e('folder'))], { title: 'Zmiana Kategorii', top: pingTekst(pingi) || undefined, mentions: pingi }));
  }
  return null;
}

// ───────────── /ticket (zamknij, przejmij, dodaj, usun, wezwij) – to samo co przyciski, te same zasady ─────────────
async function zKomendy(i) {
  const sub = i.options.getSubcommand();
  const STOP = (tresc) => i.reply(ODP(tresc, 'err'));
  const t = await zKanalu(i.channelId);
  if (!t) return STOP('Ta komenda działa tylko na **otwartym** __tickecie__.');
  const ty = typ(t.type);
  if (sub === 'zamknij') {
    if (!mozeZamknac(i.member, t)) return STOP(config.texts.errors.noClose);
    const reason = ui.clean(i.options.getString('powod'));
    const z = (await ty.zamkniecie?.(i.member, t)) || {};
    if (z.stop) return STOP(z.stop);
    if (z.uwaga && !reason) return STOP(`${z.uwaga} Podaj __powód__ w komendzie.`);
    await i.reply(ODP('**Ticket** zaraz się __zamknie__.'));
    await ty.przedZamknieciem?.(i.guild, t, { by: i.user.id, reason });
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason });
  }
  if (!obsluga(i.member, t) || (klienci(t).includes(i.user.id) && !ids.isAdmin(i.member))) return STOP(config.texts.errors.noStaff);
  if (cudzy(i.member, t)) return STOP(`Ten ticket **prowadzi** <@${t.claimedBy}>.`);
  if (sub === 'dodaj' || sub === 'usun') return zmienOsoby(i, t, i.options.getUser('osoba').id, sub === 'dodaj' ? 'add' : 'remove');
  if (sub === 'wezwij') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(ODP(await wezwij(i.guild, i.channel, t))));
  }
  // przejmij: wolny ticket → Twój, Twój → znowu wolny
  const przejmuje = !t.claimedBy;
  const stop = przejmuje ? await odmowaPrzejecia(i.guild, i.member, t) : await odmowaOddania(i.member, t, null);
  if (stop) return STOP(stop);
  await i.deferReply({ flags: ui.EPH });
  const odp = await zmienOpiekuna(i, t, przejmuje);
  return i.editReply(ui.forEdit(odp || ODP(przejmuje ? '**Prowadzisz** teraz ten __ticket__.' : '**Ticket** jest znowu __wolny__.')));
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
async function wyslanyFormularz(i, typId) {
  const ty = typ(typId);
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  return zalozZFormularza(i, typId, async () => ({ answers: (ty.questions || []).map((q) => ({ label: q.short || q.label, value: v(q.id).slice(0, 1000), icon: q.icon })), waitingSince: new Date() }));
}

// ───────────── ZDARZENIA ─────────────
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const o = otwarte.get(msg.channelId);
  if (!o) return;
  const klient = o.klienci.includes(msg.author.id);
  const ost = ostatniZapis.get(msg.channelId);
  if (ost && ost.klient === klient && Date.now() - ost.at < MIN) return; // nie mielimy bazy przy każdej wiadomości
  ostatniZapis.set(msg.channelId, { klient, at: Date.now() });
  const filtr = { channelId: msg.channelId, status: 'open' };
  if (klient) {
    await Ticket.updateOne(filtr, { lastUserAt: new Date(), remindersSent: 0 });
    // w transakcji strony rozmawiają też ze sobą – tam „czekamy na zespół” ustawia krok, a nie zwykła wiadomość
    if (!typ(o.type).deal) await Ticket.updateOne({ ...filtr, waitingSince: null }, { waitingSince: new Date() });
  } else if (obsluga(msg.member, { type: o.type })) {
    const t = await Ticket.findOneAndUpdate(filtr, { lastStaffAt: new Date(), waitingSince: null }).lean();
    await schowajPowiadomienie(msg.channel, t);
  }
}
// kanał skasowany ręcznie → ticket znika z bazy otwartych
async function kanalZniknal(guild, channelId) {
  otwarte.delete(channelId);
  const t = await Ticket.findOneAndUpdate({ channelId, status: 'open' }, { status: 'closed', closedAt: new Date(), closeReason: 'Kanał usunięty' }, { new: true });
  if (t) await posprzataj(guild, t);
}
async function channelDelete(ch) {
  if (otwarte.has(ch.id)) await kanalZniknal(ch.guild, ch.id);
}

// ───────────── AUTOMATY (co minutę) ─────────────
async function tick(guild) {
  const teraz = Date.now();
  for (const t of await Ticket.find({ guildId: guild.id, status: 'open' })) {
    try {
      // zaplanowane zamknięcie (np. po restarcie w trakcie odliczania)
      if (t.closeAt && t.closeAt.getTime() <= teraz) {
        await zamknij(guild, t._id);
        continue;
      }
      const ch = await guild.channels.fetch(t.channelId).catch((err) => (err.code === 10003 ? 'brak' : null));
      if (ch === 'brak') {
        await kanalZniknal(guild, t.channelId);
        continue;
      }
      if (!ch || t.closeAt) continue;
      await sprawdzCzekanie(guild, t._id, ch);
      // „Zespół Powiadomiony” → po cooldownie przycisk wraca
      if (t.notifyDisabled && t.notifyMsgId && t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN <= teraz) {
        const m = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
        if (m) await m.edit(ui.forEdit(powiadomienie())).catch(() => {});
        await Ticket.updateOne({ _id: t._id }, { notifyDisabled: false });
      }
      // cisza klienta (zespół odpisał, klient nie) → przypomnienia → samo zamknięcie; transakcje mają swoje terminy (modules/deals.js)
      if (typ(t.type).wlasneTerminy || !t.lastStaffAt || t.lastStaffAt <= t.lastUserAt) continue;
      const cisza = teraz - t.lastStaffAt.getTime();
      // termin minął (także wtedy, gdy bot był wyłączony) → zamykamy; wcześniej jedno przypomnienie na każdy próg
      if (cisza >= T.autoCloseH * H) {
        await zaplanujZamkniecie(guild, t, { reason: 'Brak odpowiedzi klienta' });
        continue;
      }
      const prog = (T.clientRemindH || []).filter((h) => cisza >= h * H).length;
      if (prog > t.remindersSent) {
        const zdanie = ui.quote(`**Czekamy** na Twoją odpowiedź. Bez niej ticket zamknie się __sam__ ${ui.ts((t.lastStaffAt.getTime() + T.autoCloseH * H) / 1000)}.`, e('zegar'));
        await ch.send(ui.info([zdanie], { title: 'Przypomnienie', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
        await pv(guild, t.userId, ui.panel({ title: 'Przypomnienie', small: true, blocks: [zdanie], rows: przejdz(t) }));
        await Ticket.updateOne({ _id: t._id }, { remindersSent: prog });
      }
    } catch (err) {
      console.error(`⚠️ Ticket ${t.code}:`, err.message);
    }
  }
}

// start: lista otwartych ticketów do pamięci
async function onReady() {
  // powiadomienie przerwane w połowie wysyłania (restart) – tick wyśle je jeszcze raz
  await Ticket.updateMany({ status: 'open', notifyMsgId: 'sending' }, { notifyMsgId: null });
  for (const t of await Ticket.find({ status: 'open' }).lean()) zapamietaj(t);
}

module.exports = {
  name: 'tickety', prefix: 'tk', handle, tick, onReady, events: { messageCreate, channelDelete },
  typ, rejestrujTyp, zalozZFormularza, pokazFormularz, utworz, blokOsoby, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, zapamietaj, otwarte, zKanalu, cudzy, klienci,
  przejdz, pv, zKomendy, zmienOpiekuna, przejmij, odmowaPrzejecia, czekaNaZespol,
};
