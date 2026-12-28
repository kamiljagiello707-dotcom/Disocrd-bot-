// 🦀 CrabCommunity︲TICKETY: menu z kategoriami → formularz → kanał w kategorii działu → przypięte podsumowanie z awatarem i ping działu nad ramką
// → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// POWIADOMIENIA: nikt nie odpisał przez X min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”.
// 🔒 Po „Przejmij Ticketa” kanał dostaje kłódkę w nazwie i przechodzi do „Przejęte”, a pisać mogą tylko autor, osoba prowadząca, dodane osoby i administracja.
// ZAMYKANIE: administracja i role z config.tickets.closeBy (a Realizator – tickety o partnerstwo). Zwykła osoba nigdy, także na swoim tickecie.
// Zamknięcie: karta z transkryptem HTML w środku na #transkrypty i na PV autora. Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { ChannelType, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const paydata = require('../services/paydata.js');
const klodka = require('../services/klodka.js');
const { pingnij } = require('../services/ping.js');
const { Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const T = config.tickets;
const TX = config.texts.tickets;
const TP = config.texts.donate;
const ERR = config.texts.errors;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── typy ticketów ─────────────
// publiczne z configu + rozszerzane przez moduły (recruit.js, wplaty.js):
//   sprawdz(i) → powód odmowy • pokaz(i, pre) → własne okienko • wiersze(t) → dane w podsumowaniu (zamiast odpowiedzi z formularza)
//   dodatek(guild, t) → osobny blok pod danymi • przyciski(t) → własny rząd nad „Zamknij Ticketa” • poZamknieciu(guild, t) → sprzątanie
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get(T.fallback);
// kto obsługuje dany ticket = kto widzi jego kategorię (config.ticketCategories → roles) + role dopisane do samego typu
const obsluga = (member, t) => ids.isAdmin(member) || ids.maRole(member, [...(config.ticketCategories.find((k) => k.key === typ(t.type).category)?.roles || ['admin']), ...(typ(t.type).roles || [])]);
// kto może zamknąć (własny ticket – tylko administracja)
const mozeZamknac = (member, t) => ids.isAdmin(member) || (member.id !== t.userId && obsluga(member, t) && (ids.canClose(member) || ids.maRole(member, typ(t.type).roles || [])));
// ticket przejęty przez kogoś innego → klika tylko ta osoba i administracja
const cudzy = (member, t) => Boolean(T.lockOnClaim && t.claimedBy && t.claimedBy !== member.id && !ids.isAdmin(member));
// kogo pingować: przejęty → ta osoba, reszta → rola działu
const kogoPingowac = (guild, t) => (t.claimedBy ? { users: [t.claimedBy], roles: [] } : { users: [], roles: (typ(t.type).notify || ['admin']).map((k) => ids.roleId(guild.id, k)).filter(Boolean) });
const pingTekst = ({ users, roles }) => [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');
const linkKanalu = (t) => `https://discord.com/channels/${t.guildId}/${t.channelId}`;
const przejdz = (t) => [ui.buttons(ui.linkButton(linkKanalu(t), 'Przejdź Do Ticketa', e('ticket')))];
// na jaki dział można przenieść ticket (podania i wpłaty mają swój formularz, więc zostają u siebie)
const inneDzialy = (t) => (typ(t.type).own ? [] : [...TYPY.values()].filter((x) => x.id !== t.type && !x.own));

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { userId, type }
const otwarte = new Map();
const zapamietaj = (t) => otwarte.set(t.channelId, { userId: t.userId, type: t.type });
const ostatniZapis = new Map(); // channelId → { autor, at }
const zakladane = new Set(); // kto właśnie zakłada ticket (podwójne kliknięcie nie zrobi dwóch)

// ───────────── PANELE „STWÓRZ TICKETA” I „ZGŁOŚ OSOBĘ” ─────────────
registry.register('tickets', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'ticket')],
    rows: [ui.select('tk:type', TX.placeholder, T.types.filter((t) => !t.hidden).map((t) => ({ label: t.menu || t.label, description: t.text, value: t.id, emoji: e(t.emoji) })))],
    banner: 'tickets',
  }),
);
registry.register('report', async () => {
  const tx = config.texts.report;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'uwaga')], rows: [ui.buttons(ui.button('tk:new:zgloszenie', tx.button, e('uwaga')))], banner: 'report' });
});

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(i, typId) {
  if (!TYPY.has(typId)) return 'Tej kategorii **już nie ma**. Wybierz __inną__.';
  if (typId !== 'odwolanie' && ids.maRole(i.member, ['blacklisted', 'scammer'])) return ERR.blacklisted; // odwołać się może każdy
  const otw = await Ticket.find({ guildId: i.guildId, userId: i.user.id, status: 'open' }).lean();
  if (otw.length >= T.maxOpen) return `**Masz już** otwarte tickety: ${otw.map((t) => `<#${t.channelId}>`).join(' ')}`;
  if (!ids.categoryId(i.guildId, typ(typId).category)) return ERR.notSetup;
  return typ(typId).sprawdz ? typ(typId).sprawdz(i) : null; // własny warunek typu
}

// formularz pod typ (refId = z czym ticket jest powiązany, np. wpis na blackliście przy odwołaniu)
function formularz(typId, refId = '') {
  const t = typ(typId);
  return ui.modal(`tk:form:${typId}${refId ? `:${refId}` : ''}`, t.label, t.questions);
}

// otwarcie formularza (z menu ticketów i z innych paneli) – typy „own” mają swój formularz w osobnym module
async function pokazFormularz(i, typId, pre = {}) {
  const b = await blokada(i, typId);
  if (b) return i.reply(ODP(b, 'err'));
  const t = typ(typId);
  return t.pokaz ? t.pokaz(i, pre) : i.showModal(formularz(typId, pre.refId));
}

// wspólna droga każdego formularza: sprawdzenia → „myślę…” → dane → kanał → „Twój ticket czeka tutaj” (null = ticket nie powstał, osoba już wie dlaczego)
// przygotuj() → { answers, … } albo { stop: komunikat lub gotowy panel }; cofnij = gdy ticket jednak nie powstał
async function zalozZFormularza(i, typId, przygotuj) {
  const klucz = `${i.guildId}:${i.user.id}`;
  if (zakladane.has(klucz)) {
    await i.reply(ODP('**Spokojnie**, Twój ticket już się __robi__.', 'info'));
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
    const { stop, cofnij, ...dane } = await przygotuj();
    if (stop) {
      await i.editReply(ui.forReply(typeof stop === 'string' ? ODP(stop, 'err') : stop));
      return null;
    }
    const wynik = await utworz(i.guild, i.user, typId, dane).catch(async (err) => {
      await cofnij?.();
      throw err;
    });
    await i.editReply(ui.forReply(ui.panel({ title: 'Utworzono Ticketa', blocks: [ui.quote(`**Gotowe!** Twój ticket czeka tutaj: <#${wynik.channel.id}>`, e('tak'))], ephemeral: true })));
    return wynik;
  } finally {
    zakladane.delete(klucz);
  }
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, dane = {}) {
  const { answers = [], members = [], ...reszta } = dane;
  const t = typ(typId);
  const parentId = ids.categoryId(guild.id, t.category);
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) throw new Error('Brak kategorii ticketów – wpisz /setup');
  const ch = await guild.channels.create({
    name: klodka.nazwa(t, user.username),
    type: ChannelType.GuildText,
    parent: parent.id,
    permissionOverwrites: klodka.uprawnienia(guild, parent, { userId: user.id, members, roles: t.roles }),
    topic: `${t.label} • ${user.tag || user.username} (${user.id})`,
    reason: `${config.name} – ticket`,
  });
  let doc = null;
  try {
    for (let n = 0; n < 5 && !doc; n += 1)
      doc = await Ticket.create({ guildId: guild.id, channelId: ch.id, code: ui.losowyKod(10), userId: user.id, userTag: user.tag || user.username, type: t.id, answers, members, ...reszta }).catch((err) => {
        if (err.code === 11000 && /code/.test(err.message)) return null; // kod się powtórzył – losujemy jeszcze raz
        throw err;
      });
    if (!doc) throw new Error('Nie udało się wylosować kodu ticketu');
  } catch (err) {
    await ch.delete('Błąd ticketu').catch(() => {});
    throw err;
  }
  zapamietaj(doc);
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  await doc.save();
  // nikt nie odpisał przez X min → powiadomienie (po restarcie pilnuje tego tick)
  if (!t.notifyAfterMin) setTimeout(() => sprawdzCzekanie(guild, doc._id).catch((err) => console.error('⚠️ Powiadomienie:', err.message)), T.notifyAfterMin * MIN + 1000).unref?.();
  await log(guild, 'tickety', 'Ticket Otwarty', [ui.row('Osoba', kto(user), e('osoba')), ui.row('ID Ticketa', ui.code(doc.code), e('ticket')), ui.row('Kategoria', ui.code(t.label), e('folder')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag'))], { user });
  return { ticket: doc, channel: ch };
}

// ───────────── PODSUMOWANIE (przypięta wiadomość) ─────────────
const etykieta = (l) => String(l).replace(/\s*\(opcjonalnie\)\s*/i, '').replace(/[?:]\s*$/, '').trim();
const punkt = (l, wartosc) => ui.li(`**${l}:** ${wartosc}`);
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const pingi = kogoPingowac(guild, t);
  const osoba = [ui.sekcja(e('osoba'), 'Informacje O Użytkowniku:'), punkt('Ping', `<@${t.userId}>`), punkt('TAG', ui.code(t.userTag)), punkt('ID Użytkownika', ui.code(t.userId))].join('\n');
  const info = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    punkt('ID Ticketa', ui.code(t.code)),
    punkt('Kategoria Ticketa', ui.code(ty.label)),
    ...((await ty.wiersze?.(t)) || t.answers).filter((a) => a.value).map((a) => punkt(etykieta(a.label), a.gotowe ? a.value : ids.SNOWFLAKE.test(a.value) ? `<@${a.value}>` : ui.code(ui.tnij(a.value, 600)))),
  ];
  const [dodatek, przyciski] = [await ty.dodatek?.(guild, t), await ty.przyciski?.(t)];
  return ui.panel({
    title: 'Podsumowanie Ticketa',
    blocks: [{ text: osoba, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info.filter(Boolean).join('\n'), ...(dodatek ? ['sep', dodatek] : [])],
    rows: [przyciski, ...ui.stack(
      ui.button('tk:close', 'Zamknij Ticketa', e('nie')),
      ui.button('tk:set', 'Ustawienia Ticketa', e('ustawienia')),
      ui.button('tk:claim', t.claimedBy ? 'Odprzejmij Ticketa' : 'Przejmij Ticketa', e(t.claimedBy ? 'otwarta' : 'klodka')),
    )],
    banner: 'summary',
    top: [pingTekst(pingi), `<@${t.userId}>`].filter(Boolean).join(' | '),
    mentions: ping ? { users: [...new Set([t.userId, ...pingi.users])], roles: pingi.roles } : { parse: [] },
  });
}
async function odswiezPodsumowanie(guild, t) {
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.summaryId && (await ch.messages.fetch(t.summaryId).catch(() => null));
  if (msg) await ui.edytuj(msg, await podsumowanie(guild, t)).catch((err) => console.error('⚠️ Podsumowanie ticketu:', err.message));
}

// ───────────── POWIADOMIENIA „NIKT JESZCZE NIE ODPISAŁ?” ─────────────
const powiadomienie = (wyslane = false) =>
  ui.info([ui.quote('**Nikt** z naszej ekipy jeszcze Ci __nie odpisał__?', e('dzwonek')), '', ui.cta('**Kliknij** przycisk __**poniżej**__, a **damy im znać**!')], {
    title: 'Powiadomienie',
    rows: ui.stack(ui.button('tk:notify', wyslane ? 'Zespół Powiadomiony' : 'Powiadom Zespół', e('dzwonek'), 'gray', wyslane)),
  });
// ping, który znika z kanału, i PV do osoby, która prowadzi ten ticket
async function zawolajObsluge(guild, ch, t) {
  const pingi = kogoPingowac(guild, t);
  await pingnij(ch, pingi);
  for (const uid of pingi.users) {
    const u = await guild.client.users.fetch(uid).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Powiadomienie', blocks: [ui.quote(`<@${t.userId}> **czeka** na Twoją __odpowiedź__!`, e('dzwonek'))], rows: przejdz(t) })).catch(() => {});
  }
}
// autor czeka za długo → pokaż powiadomienie (jedno naraz)
async function sprawdzCzekanie(guild, ticketId, ch) {
  const t = await Ticket.findOne({ _id: ticketId, status: 'open' });
  if (!t || t.notifyMsgId || t.closeAt || !t.waitingSince) return;
  if (Date.now() - t.waitingSince.getTime() < (typ(t.type).notifyAfterMin || (t.lastStaffAt ? T.notifyAgainMin : T.notifyAfterMin)) * MIN) return;
  const kanal = ch || (await guild.channels.fetch(t.channelId).catch(() => null));
  if (!kanal) return;
  // miejsce rezerwujemy w bazie – timer i tick nie wyślą dwóch
  const r = await Ticket.updateOne({ _id: t._id, notifyMsgId: null }, { notifyMsgId: 'sending', notifyDisabled: false });
  if (!r.modifiedCount) return;
  const msg = await kanal.send(powiadomienie()).catch(() => null);
  await Ticket.updateOne({ _id: t._id }, { notifyMsgId: msg?.id || null });
}
// ekipa odpisała albo przejęła ticket → powiadomienie znika
async function schowajPowiadomienie(ch, t) {
  if (!t?.notifyMsgId) return;
  await Ticket.updateOne({ _id: t._id }, { notifyMsgId: null, notifyDisabled: false });
  const msg = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
  if (msg) await msg.delete().catch(() => {});
}

// ticket z kanału, na którym kliknięto
const zKanalu = (channelId) => Ticket.findOne({ channelId, status: 'open' });

// ───────────── ZAMYKANIE ─────────────
// cicho: bez wiadomości (ktoś już ją wysłał, np. „Dzięki Za Wsparcie”)
async function zaplanujZamkniecie(guild, t, { by, reason = '', delaySec = T.closeDelaySec, cicho = false } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', closeAt: null }, { closeAt, closedBy: by || null, closeReason: reason });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = cicho ? null : await guild.channels.fetch(t.channelId).catch(() => null);
  if (ch)
    await ch
      .send(ui.info([ui.quote(`**Zamykamy** ten ticket ${ui.ts(closeAt)}. Dzięki, że jesteś __z nami__!`, e('klodka')), reason ? ui.row('Powód', ui.code(reason), e('info')) : null], { title: 'Zamykanie Ticketa' }))
      .catch(() => {});
  if (delaySec <= 600) setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000).unref?.();
  return true;
}

// karta z transkryptem: na PV autora z podziękowaniem, na #transkrypty z osobą; plik HTML siedzi w środku ramki
function kartaTranskryptu(t, ty, plik, pv) {
  const ticket = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    punkt('ID Ticketa', ui.code(t.code)),
    pv ? null : punkt('Osoba', `<@${t.userId}> ${ui.code(t.userTag)}`),
    punkt('Zamknięto Ticketa', ui.ts(t.closedAt, 'F')),
    punkt('Kategoria Ticketa', ui.code(ty.label)),
    t.claimedBy ? punkt('Obsługa Ticketa', `<@${t.claimedBy}>`) : null,
    t.closeReason ? punkt('Powód', ui.code(t.closeReason)) : null,
    punkt('Czas Trwania', ui.code(ui.trwanie(t.closedAt - t.createdAt))),
  ];
  return ui.panel({
    title: pv ? 'Zamknięto Twojego Ticketa' : 'Transkrypt',
    blocks: [
      ...(pv ? [ui.quote(`**Hejka** <@${t.userId}>! Twój ticket został **__zamknięty__**. Coś jeszcze? __Pisz śmiało__, zawsze **pomożemy**!`, e('serce')), 'sep'] : []),
      ticket.filter(Boolean).join('\n'),
      ...(plik ? ['sep', { file: plik }] : []),
    ],
    banner: 'transcript',
  });
}

// ticketu już nie ma (zamknięty albo ktoś skasował kanał): moduły sprzątają po sobie
async function poZamknieciu(guild, t) {
  otwarte.delete(t.channelId);
  ostatniZapis.delete(t.channelId);
  await Promise.resolve(typ(t.type).poZamknieciu?.(guild, t)).catch((err) => console.error('⚠️ Po zamknięciu ticketu:', err.message));
}
async function zamknij(guild, ticketId) {
  const t = await Ticket.findOneAndUpdate({ _id: ticketId, status: 'open' }, { status: 'closed', closedAt: new Date() }, { returnDocument: 'after' });
  if (!t) return; // ktoś był szybszy
  await poZamknieciu(guild, t);
  const ty = typ(t.type);
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  let plik = null;
  let ileWiadomosci = 0;
  if (ch) {
    const wiadomosci = await fetchAllMessages(ch).catch(() => []);
    ileWiadomosci = wiadomosci.length;
    const html = await renderTranscript({ guild, channel: ch, messages: wiadomosci, t: t.toObject(), categoryLabel: ty.label });
    plik = { attachment: Buffer.from(html, 'utf8'), name: `transkrypt-${t.code}.html` };
  }
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  await log(
    guild,
    'tickety',
    'Ticket Zamknięty',
    [
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
      ui.row('Kategoria', ui.code(ty.label), e('folder')),
      ui.row('Osoba', kto(user || { id: t.userId, tag: t.userTag }), e('osoba')),
      t.claimedBy ? ui.row('Prowadzi', `<@${t.claimedBy}>`, e('support')) : null,
      ui.row('Zamyka', t.closedBy ? `<@${t.closedBy}>` : ui.code('System'), e('klodka')),
      t.closeReason ? ui.row('Powód', ui.code(t.closeReason), e('info')) : null,
      ui.row('Wiadomości', ui.code(ileWiadomosci), e('czat')),
    ],
    { user },
  );
  const kanalTr = ids.channelId(guild.id, 'transcripts');
  const tr = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (tr) await tr.send(kartaTranskryptu(t, ty, plik)).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  if (user) await user.send(kartaTranskryptu(t, ty, plik, true)).catch(() => {});
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── WPŁATA NA PROJEKT: DANE NA TICKET ─────────────
// metoda z „how” w configu ma gotową instrukcję, reszta bierze „Dane Do Wpłat” z Panelu Ownera (zapisane pod ID serwera) → { name, dane | how } albo null
async function danePlatnosci(t) {
  const m = ustawienia.metoda(t.guildId, t.method);
  if (m?.how) return { name: m.name, how: m.how };
  const pole = paydata.dlaMetody(t.method);
  const dane = pole && (await paydata.pobierz(t.guildId, t.guildId))?.[pole.id];
  return dane ? { name: m?.name || pole.nazwa, dane } : null;
}
// dane w ramce, „Kopiuj” + „Ping” i ile wysłać
const kartaPlatnosci = (t, p, ping) => {
  const czyje = ui.linia(e('karta'), TP.data);
  return ui.panel({
    title: `${TP.dataTitle} ${p.name}`,
    blocks: [
      p.how ? `${czyje}\n\n${ui.quote(p.how, e('info'))}` : `${czyje}\n\n\`\`\`\n${p.dane}\n\`\`\``,
      ui.cta(`**Wyślij** dokładnie ${ui.code(ui.zl(t.priceGr))}, a potem **kliknij** __${TP.ping}__!`),
    ],
    rows: [ui.buttons(p.how ? null : ui.button('tk:copy', TP.copy, e('kopiuj')), ui.button('tk:ping', TP.ping, e('dzwonek')))],
    ...(ping ? { top: `<@${t.userId}>`, mentions: { users: [t.userId] } } : {}),
  });
};
// → true = dane poszły na ticket
async function wyslijDane(ch, t, { ping = true } = {}) {
  const p = await danePlatnosci(t);
  if (!p) return false;
  const stara = t.payMsgId && (await ch.messages.fetch(t.payMsgId).catch(() => null));
  const msg = await ch.send(kartaPlatnosci(t, p, ping));
  if (stara) await stara.delete().catch(() => {}); // na tickecie wisi zawsze jedna karta z danymi
  const zapis = { payPingAt: null, payMsgId: msg.id };
  Object.assign(t, zapis);
  await Ticket.updateOne({ _id: t._id }, zapis);
  return true;
}

// ───────────── PRZEJMIJ / ODPRZEJMIJ ─────────────
// → false = w międzyczasie ktoś był szybszy (dwa kliknięcia naraz nie zrobią dwóch opiekunów)
async function przejmij(i, t, naKogo) {
  const bylo = t.claimedBy || null;
  const r = await Ticket.updateOne({ _id: t._id, claimedBy: bylo }, { claimedBy: naKogo });
  if (!r.modifiedCount) return false;
  t.claimedBy = naKogo;
  if (naKogo) {
    t.set({ lastStaffAt: new Date(), waitingSince: null });
    ostatniZapis.delete(t.channelId); // następna wiadomość autora liczy się od razu (nawet napisana sekundę później)
  }
  await t.save();
  if (naKogo) await schowajPowiadomienie(i.channel, t);
  await klodka.zastosuj(i.guild, i.channel, t);
  await odswiezPodsumowanie(i.guild, t);
  return true;
}
const kartaPrzejecia = (t, uid, pingi = [t.userId]) =>
  ui.info([ui.quote(`<@${uid}> **zajmie się** Twoim __ticketem__!`, e('tak'))], { title: 'Przejęcie', top: pingi.map((x) => `<@${x}>`).join(' '), mentions: { users: pingi } });

// Przejmij / Odprzejmij (przycisk i /ticket przejmij) → odpowiedź dla osoby, która kliknęła, albo null (wszystko widać na kanale)
async function zmienOpiekuna(i, t, przejmuje) {
  if (!(await przejmij(i, t, przejmuje ? i.user.id : null))) {
    const teraz = await Ticket.findById(t._id, { claimedBy: 1 }).lean();
    return ODP(teraz?.claimedBy ? `Tym ticketem **zajmuje się** <@${teraz.claimedBy}>.` : 'Ten ticket jest **już** __wolny__.', 'info');
  }
  await log(i.guild, 'tickety', przejmuje ? 'Ticket Przejęty' : 'Ticket Odprzejęty', [ui.row('Ekipa', `<@${i.user.id}>`, e('support')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Osoba', `<@${t.userId}>`, e('osoba'))], { user: i.user });
  await i.channel.send(przejmuje ? kartaPrzejecia(t, i.user.id) : ui.info([ui.quote('Ticket jest **znowu** __wolny__.', e('otwarta'))], { title: 'Odprzejęcie' }));
  return null;
}

// dodaj / usuń osobę (Ustawienia Ticketa i /ticket)
async function zmienOsoby(i, t, uid, co) {
  const ODMOWA = (tresc) => i.reply(ODP(tresc, 'err'));
  if (!uid) return ODMOWA('**Wybierz** osobę z __listy__.');
  if (uid === t.userId) return ODMOWA('To jest **autor** tego __ticketa__.');
  if (co === 'remove' && !t.members.includes(uid)) return ODMOWA('Tej osoby **nie ma** na __tickecie__.');
  if (co === 'add' && t.members.includes(uid)) return ODMOWA('Ta osoba **już jest** na __tickecie__.');
  if (co === 'add' && !(await i.guild.members.fetch(uid).catch(() => null))) return ODMOWA(ERR.notHere);
  await i.deferReply({ flags: ui.EPH });
  t.members = co === 'add' ? [...t.members, uid] : t.members.filter((x) => x !== uid);
  await t.save();
  await klodka.zastosuj(i.guild, i.channel, t);
  await i.channel.send(
    co === 'add'
      ? ui.info([ui.quote(`<@${uid}> **dołącza** do tego __ticketa__!`, e('plus'))], { title: 'Dodana Osoba', top: `<@${uid}>`, mentions: { users: [uid] } })
      : ui.info([ui.quote(`<@${uid}> **nie ma** już dostępu do tego __ticketa__.`, e('minus'))], { title: 'Usunięta Osoba' }),
  );
  return i.editReply(ui.forReply(ODP(co === 'add' ? '**Osoba** __dodana__.' : '**Osoba** __usunięta__.')));
}
// „Halo, jesteś tam?” na tickecie i na PV autora → czy PV doszło
async function wezwij(guild, ch, t) {
  await ch.send(ui.info([ui.quote('**Halo, jesteś tam?** Czekamy na Twoją __odpowiedź__!', e('dzwonek'))], { title: 'Wezwanie', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const u = await guild.client.users.fetch(t.userId).catch(() => null);
  const poszlo = u && (await u.send(ui.panel({ title: 'Wezwanie', blocks: [ui.quote('**Czekamy** na Ciebie na __tickecie__!', e('dzwonek'))], rows: przejdz(t) })).then(() => true).catch(() => false));
  return poszlo ? '**Wezwanie** poszło na ticket i na __PV__.' : '**Wezwanie** poszło na ticket (ta osoba ma __zamknięte PV__).';
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');

  if (akcja === 'type') {
    await pokazFormularz(i, i.values[0]);
    return registry.reset(i, 'tickets');
  }
  if (akcja === 'new') return pokazFormularz(i, a1, { refId: a2 || '' }); // przyciski z innych paneli: „Zgłoś Osobę”, „Mam Inne Pytanie”, „Odwołaj Się”
  if (akcja === 'form') return TYPY.get(a1)?.pokaz ? null : wyslanyFormularz(i, a1, a2);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  const ty = typ(t.type);
  const autor = i.user.id === t.userId;
  const czyObsluga = obsluga(i.member, t) && (!autor || ids.isAdmin(i.member)); // na własnym tickecie nikt (poza administracją) nie jest obsługą

  // ── zamykanie: powód w okienku
  if (akcja === 'close' || akcja === 'closeM') {
    if (!mozeZamknac(i.member, t)) return i.reply(ODP(ERR.noClose, 'err'));
    if (akcja === 'close') return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'reason', label: 'Powód (Opcjonalnie)', placeholder: 'np. wszystko ogarnięte', required: false, max: 200 }]));
    await i.reply(ODP('**Zamykamy** ten __ticket__.'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.clean(ui.wartosc(i, 'reason')) });
  }

  // ── powiadom zespół (autor ticketu)
  if (akcja === 'notify') {
    if (!autor && !t.members.includes(i.user.id)) return i.reply(ODP('To przycisk dla **autora** __ticketa__.', 'err'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ODP(ui.fill(ERR.cooldown, { when: ui.ts(kiedy / 1000) }), 'err'));
    t.set({ teamPingedAt: new Date(), notifyDisabled: true });
    await t.save();
    await i.update(ui.forEdit(powiadomienie(true)));
    await zawolajObsluge(i.guild, i.channel, t);
    await log(i.guild, 'tickety', 'Zespół Powiadomiony', [ui.row('Osoba', `<@${t.userId}>`, e('osoba')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Kanał', `<#${t.channelId}>`, e('hashtag'))], { user: i.user });
    return i.followUp(ODP('**Ekipa** już o Tobie __wie__!')).catch(() => {});
  }

  // ── pod danymi do wpłaty: „Kopiuj” (goły tekst, łatwo skopiować na telefonie) i „Ping”
  if (akcja === 'copy') {
    const p = await danePlatnosci(t);
    return p?.dane ? i.reply({ content: p.dane, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } }) : i.reply(ODP('Tych danych **już nie ma**.', 'err'));
  }
  if (akcja === 'ping' && (autor || !czyObsluga)) {
    if (!autor) return i.reply(ODP('To przycisk dla **autora** __ticketa__.', 'err'));
    // od tej chwili autor czeka: ekipa milczy za długo → wraca „Powiadom Zespół”, a ticket nie zamknie się sam
    const teraz = new Date();
    const odKiedy = new Date(teraz.getTime() - T.pingCooldownMin * MIN);
    const r = await Ticket.updateOne({ _id: t._id, $or: [{ payPingAt: null }, { payPingAt: { $lte: odKiedy } }] }, { payPingAt: teraz, lastUserAt: teraz, waitingSince: t.waitingSince || teraz });
    if (!r.modifiedCount) {
      const swiezy = await Ticket.findById(t._id, { payPingAt: 1 }).lean();
      return i.reply(ODP(ui.fill(ERR.cooldown, { when: ui.ts((swiezy?.payPingAt || teraz).getTime() / 1000 + T.pingCooldownMin * 60) }), 'err'));
    }
    await i.reply(ODP('**Ekipa** już o Tobie __wie__!'));
    return zawolajObsluge(i.guild, i.channel, t);
  }

  // od tego miejsca – tylko obsługa, a przy przejętym tickecie tylko osoba prowadząca i administracja
  if (!czyObsluga) return i.reply(ODP(ERR.noTeam, 'err'));
  if (cudzy(i.member, t)) return i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));
  if (akcja === 'ping') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(ODP(await wezwij(i.guild, i.channel, t))));
  }
  if (akcja === 'claim') {
    await i.deferUpdate();
    const odp = await zmienOpiekuna(i, t, !t.claimedBy);
    return odp && i.followUp(odp).catch(() => {});
  }

  if (akcja === 'set') {
    const opcje = [
      ...(ty.project ? [{ label: 'Wyślij Dane Do Wpłaty', description: 'Numer albo adres jeszcze raz', value: 'details', emoji: e('karta') }] : []),
      { label: 'Wezwij Osobę', description: 'Ping na tickecie i PV', value: 'call', emoji: e('dzwonek') },
      { label: 'Dodaj Osobę', description: 'Zobaczy tego ticketa', value: 'add', emoji: e('plus') },
      { label: 'Usuń Osobę', description: 'Straci dostęp do ticketa', value: 'remove', emoji: e('minus') },
      { label: 'Przekaż Ticketa', description: 'Zajmie się nim ktoś inny', value: 'transfer', emoji: e('zmiana') },
      ...(inneDzialy(t).length ? [{ label: 'Zmień Kategorię', description: 'Ticket trafi do innego działu', value: 'category', emoji: e('folder') }] : []),
    ];
    return i.reply(
      ui.panel({
        title: 'Ustawienia Ticketa',
        blocks: [ui.zaczepka({ body: '**Co** chcesz zrobić z tym __ticketem__?', cta: '**Wybierz** opcję z menu __**poniżej**__!' }, 'ustawienia')],
        rows: [ui.select('tk:opt', 'Wybierz, Co Chcesz Zrobić!', opcje)],
        ephemeral: true,
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    const ZMIEN = (tresc, rodzaj = 'err') => i.update(ui.forEdit(ODP(tresc, rodzaj)));
    if (v === 'add' || v === 'remove') return i.showModal(ui.modal(`tk:member:${v}`, v === 'add' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'user', label: 'Osoba', type: 'user', maxValues: 1 }]));
    if (v === 'transfer') return i.showModal(ui.modal('tk:transferM', 'Przekaż Ticketa', [{ id: 'user', label: 'Kto Przejmuje?', type: 'user', maxValues: 1 }]));
    if (v === 'call') {
      await i.deferUpdate();
      return i.editReply(ui.forEdit(ODP(await wezwij(i.guild, i.channel, t))));
    }
    if (v === 'details') {
      if (!ty.project) return ZMIEN(ERR.old);
      await i.deferUpdate();
      const poszlo = await wyslijDane(i.channel, t);
      return i.editReply(ui.forEdit(poszlo ? ODP('**Dane** do wpłaty __wysłane__.') : ODP(ui.fill(TP.noField, { method: ui.code(ustawienia.nazwaMetody(t.method)) }), 'err')));
    }
    if (v === 'category') {
      const lista = inneDzialy(t);
      if (!lista.length) return ZMIEN('**Nie ma** innej __kategorii__.');
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Zmień Kategorię',
            blocks: [ui.zaczepka({ body: '**Gdzie** przenieść ten __ticket__?', cta: '**Wybierz** kategorię z menu __**poniżej**__!' }, 'folder')],
            rows: [ui.select('tk:move', 'Wybierz Nową Kategorię!', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))],
            ephemeral: true,
          }),
        ),
      );
    }
    return null;
  }

  if (akcja === 'member') return zmienOsoby(i, t, ui.osoby(i, 'user')[0], a1);

  if (akcja === 'transferM') {
    const uid = ui.osoby(i, 'user')[0];
    const m = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (!m || !obsluga(m, t) || uid === t.userId) return i.reply(ODP('Ta osoba **nie obsługuje** tej __kategorii__.', 'err'));
    if (uid === t.claimedBy) return i.reply(ODP('Ta osoba **już się tym** __zajmuje__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    if (!(await przejmij(i, t, uid))) return i.editReply(ui.forReply(ODP('Ktoś **właśnie** zmienił opiekuna tego __ticketa__.', 'err')));
    await i.channel.send(kartaPrzejecia(t, uid, [t.userId, uid]));
    await log(i.guild, 'tickety', 'Ticket Przekazany', [ui.row('Przekazuje', `<@${i.user.id}>`, e('osoba')), ui.row('Przejmuje', `<@${uid}>`, e('support')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
    return i.editReply(ui.forReply(ODP(`**Ticket** przejmuje <@${uid}>.`)));
  }

  if (akcja === 'move') {
    const nowy = TYPY.get(i.values[0]);
    if (!nowy || nowy.own || ty.own || !ids.categoryId(i.guildId, nowy.category)) return i.update(ui.forEdit(ODP(ERR.notSetup, 'err')));
    await i.update(ui.forEdit(ODP(`**Nowa kategoria:** ${ui.code(nowy.label)}`)));
    t.type = nowy.id;
    await t.save();
    zapamietaj(t);
    await klodka.zastosuj(i.guild, i.channel, t); // nowy dział = nowa kategoria i nowe osoby z dostępem
    await odswiezPodsumowanie(i.guild, t);
    return i.channel.send(ui.info([ui.row('Nowa Kategoria', ui.code(nowy.label), e('folder'))], { title: 'Zmiana Kategorii' }));
  }
  return null;
}

// ───────────── /ticket (zamknij, przejmij, dodaj, usun, wezwij) – to samo co przyciski, te same zasady ─────────────
async function zKomendy(i) {
  const sub = i.options.getSubcommand();
  const STOP = (tresc) => i.reply(ODP(tresc, 'err'));
  const t = await zKanalu(i.channelId);
  if (!t) return STOP('To działa tylko na **otwartym** __tickecie__.');
  if (sub === 'zamknij') {
    if (!mozeZamknac(i.member, t)) return STOP(ERR.noClose);
    await i.reply(ODP('**Zamykamy** ten __ticket__.'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.clean(i.options.getString('powod')) });
  }
  if (!obsluga(i.member, t) || (i.user.id === t.userId && !ids.isAdmin(i.member))) return STOP(ERR.noTeam);
  if (cudzy(i.member, t)) return STOP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`);
  if (sub === 'dodaj' || sub === 'usun') return zmienOsoby(i, t, i.options.getUser('osoba').id, sub === 'dodaj' ? 'add' : 'remove');
  await i.deferReply({ flags: ui.EPH });
  if (sub === 'wezwij') return i.editReply(ui.forReply(ODP(await wezwij(i.guild, i.channel, t))));
  // przejmij: wolny ticket → Twój, Twój → znowu wolny
  const przejmuje = !t.claimedBy;
  const odp = await zmienOpiekuna(i, t, przejmuje);
  return i.editReply(ui.forReply(odp || ODP(przejmuje ? '**Ticket** jest już __Twój__.' : '**Ticket** jest znowu __wolny__.')));
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
async function wyslanyFormularz(i, typId, refId = '') {
  const pytania = typ(typId).questions || [];
  const pliki = pytania.filter((q) => q.type === 'file').flatMap((q) => ui.pliki(i, q.id));
  const w = await zalozZFormularza(i, typId, async () => ({
    refId,
    answers: pytania.filter((q) => q.type !== 'file').map((q) => ({ label: q.short || q.label, value: [].concat(ui.wartosc(i, q.id) || '').join(', ').trim().slice(0, 1000) })),
  }));
  if (w && pliki.length) await pokazPliki(i, w, pliki);
  return w;
}
// screeny z formularza: galeria na tickecie + kopia na #dowody (zostaje po zamknięciu ticketa)
async function pokazPliki(i, { ticket, channel }, pliki) {
  const proofy = require('../services/proofy.js');
  const mieszcza = pliki.filter((f) => !proofy.zaDuzy(i.guild, f) && (/^image\//.test(f.contentType || '') || /\.(png|jpe?g|gif|webp)$/i.test(f.name || ''))).map((f, n) => ({ attachment: f.url, name: `dowod-${n + 1}.${(/\.([a-z0-9]{2,5})$/i.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
  if (mieszcza.length) {
    const karta = ui.panel({ title: 'Dowody', blocks: [{ gallery: mieszcza.map((f) => `attachment://${f.name}`) }] });
    await channel.send({ ...karta, files: [...karta.files, ...mieszcza] }).catch((err) => console.error('⚠️ Dowody:', err.message));
  }
  await proofy.zapisz(i.guild, 'Dowody Ze Zgłoszenia', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('ID Ticketa', ui.code(ticket.code), e('ticket')), ...ticket.answers.slice(0, 1).map((a) => ui.row(a.label, ui.code(a.value), e('uwaga')))], pliki, { user: i.user });
}

// ───────────── ZDARZENIA ─────────────
const DZIEKI = /^\W*(dzi[eę]k|dzk|thx|thank|ok|git|super|spoko|pozdro|luz|gg)/i;
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const o = otwarte.get(msg.channelId);
  if (!o) return;
  const autor = msg.author.id === o.userId;
  const filtr = { channelId: msg.channelId, status: 'open' };
  // samo „dzięki” po odpowiedzi ekipy nie czeka na nic – ticket spokojnie idzie do zamknięcia
  if (autor && msg.content.length < 40 && DZIEKI.test(msg.content) && (await Ticket.exists({ ...filtr, lastStaffAt: { $ne: null }, waitingSince: null }))) return;
  const ost = ostatniZapis.get(msg.channelId);
  if (ost && ost.autor === autor && Date.now() - ost.at < MIN) return; // nie mielimy bazy przy każdej wiadomości
  ostatniZapis.set(msg.channelId, { autor, at: Date.now() });
  if (autor) {
    await Ticket.updateOne(filtr, { lastUserAt: new Date(), remindersSent: 0 });
    await Ticket.updateOne({ ...filtr, waitingSince: null }, { waitingSince: new Date() });
  } else if (obsluga(msg.member, o)) {
    const t = await Ticket.findOneAndUpdate(filtr, { lastStaffAt: new Date(), waitingSince: null }).lean();
    await schowajPowiadomienie(msg.channel, t);
  }
}
// kanał skasowany ręcznie → ticket znika z bazy otwartych
async function kanalZniknal(guild, channelId) {
  const t = await Ticket.findOneAndUpdate({ channelId, status: 'open' }, { status: 'closed', closedAt: new Date(), closeReason: 'Kanał usunięty' }, { returnDocument: 'after' });
  if (t) await poZamknieciu(guild, t);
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
      if (t.closeAt) {
        if (t.closeAt.getTime() <= teraz) await zamknij(guild, t._id);
        continue;
      }
      const ch = await guild.channels.fetch(t.channelId).catch((err) => (err.code === 10003 ? 'brak' : null));
      if (ch === 'brak') {
        await kanalZniknal(guild, t.channelId);
        continue;
      }
      if (!ch) continue;
      await sprawdzCzekanie(guild, t._id, ch);
      // „Zespół Powiadomiony” → po cooldownie przycisk wraca
      if (t.notifyDisabled && t.notifyMsgId && t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN <= teraz) {
        const m = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
        if (m) await m.edit(ui.forEdit(powiadomienie())).catch(() => {});
        await Ticket.updateOne({ _id: t._id }, { notifyDisabled: false });
      }
      // cisza autora (ekipa odpisała, autor nie) → przypomnienia → samo zamknięcie; po „Ping” pod danymi do wpłaty bot nie zamyka sam (kaska mogła już pójść)
      if (t.payPingAt || !t.lastStaffAt || t.lastStaffAt <= t.lastUserAt) continue;
      const cisza = teraz - t.lastStaffAt.getTime();
      // termin minął (także wtedy, gdy bot był wyłączony) → zamykamy; wcześniej jedno przypomnienie na każdy próg
      if (cisza >= T.autoCloseH * H) {
        await zaplanujZamkniecie(guild, t, { reason: 'Brak odpowiedzi' });
        continue;
      }
      const prog = (T.remindH || []).filter((h) => cisza >= h * H).length;
      if (prog > t.remindersSent) {
        const zdanie = ui.quote(`**Halo, jesteś tam?** Ticket zamknie się __sam__ ${ui.ts((t.lastStaffAt.getTime() + T.autoCloseH * H) / 1000)}.`, e('zegar'));
        await ch.send(ui.info([zdanie, '', ui.cta('**Odpisz**, żeby został __otwarty__!')], { title: 'Przypomnienie', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
        const u = await guild.client.users.fetch(t.userId).catch(() => null);
        if (u) await u.send(ui.panel({ title: 'Przypomnienie', blocks: [zdanie], rows: przejdz(t) })).catch(() => {});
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
  for (const t of await Ticket.find({ status: 'open' }, { channelId: 1, userId: 1, type: 1 }).lean()) zapamietaj(t);
}

module.exports = {
  name: 'tickety', prefix: 'tk', handle, tick, onReady, events: { messageCreate, channelDelete },
  rejestrujTyp, punkt, odswiezPodsumowanie, schowajPowiadomienie, zalozZFormularza, pokazFormularz, zaplanujZamkniecie, wyslijDane, zKanalu, zKomendy,
};
