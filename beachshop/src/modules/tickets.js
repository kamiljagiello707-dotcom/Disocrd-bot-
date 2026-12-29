// 🌴 BeachShop︲TICKETY: menu z kategoriami → formularz → kanał w kategorii działu → przypięte podsumowanie z awatarem i ping działu nad ramką
// → Zamknij / Ustawienia / Przejmij albo „Dodaj Sprzedawców” (jeden pod drugim).
// POWIADOMIENIA: nikt nie odpisał przez X min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”.
// 🔒 Po „Przejmij Ticketa” kanał dostaje kłódkę w nazwie i przechodzi do kategorii tego sprzedawcy (reszta ekipy: „Przejęte”), a pisać mogą tylko klient, osoba przejmująca, dodane osoby i administracja.
// ZAMÓWIENIA (modules/zamowienie.js): po przejęciu bot sam wysyła dane sprzedawcy („Kopiuj” i „Ping”) → Ustawienia Ticketa → „Zrealizowano”.
// Wpłatę sprawdza sprzedawca u siebie – bot niczego o niej nie pisze.
// Sprzedaż idzie na konto sprzedawcy, a klient dostaje rangę za wydaną kwotę i „Potwierdź Odbiór”; po kliknięciu leci legit check, a ticket zamyka się sam (modules/lc.js).
// ZAMYKANIE: administracja i role z config.tickets.closeBy, a sprzedawca tylko swój ticket po „Zrealizowano” (wpisuje wtedy zarobek, modules/zarobki.js). Klient i Zweryfikowany nigdy.
// ZWROT (Ustawienia Ticketa i /zwrot, moderacja): zakup przestaje się liczyć – znika ze sprzedaży, legit checków i rang klienta.
// Zamknięcie: karta z transkryptem HTML w środku na #transkrypty-zamówień albo #transkrypty-pomocy i PV klienta. Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { ChannelType, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const paydata = require('../services/paydata.js');
const klodka = require('../services/klodka.js');
const liczniki = require('../services/liczniki.js');
const katalog = require('../services/katalog.js');
const liczby = require('../services/liczby.js');
const autoping = require('./autoping.js');
const sellers = require('../services/sellers.js');
const { pingnij } = require('../services/ping.js');
const lc = require('./lc.js');
const zarobki = require('./zarobki.js');
const { Ticket, Guild, Sale } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const T = config.tickets;
const TP = config.texts.payments;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── typy ticketów ─────────────
// publiczne z configu + rozszerzane przez moduły (zamowienie.js, recruit.js):
//   sprawdz(i) → powód odmowy • pokaz(i, pre) → własne okienko • wiersze(t) → dane w podsumowaniu (zamiast odpowiedzi z formularza)
//   dodatek(guild, t) → osobny blok pod danymi • przyciski(t) → własny rząd nad „Zamknij Ticketa”
//   policz(t, tekst) → nowa ilość • poZamknieciu(guild, t) → sprzątanie, np. oddanie niewykorzystanej zniżki
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get(T.fallback);
// kto obsługuje dany ticket = kto widzi jego kategorię (config.ticketCategories → roles) + sprzedawcy, gdy ktoś ich dodał
const obsluga = (member, t) => ids.isAdmin(member) || ids.maRole(member, [...(config.ticketCategories.find((k) => k.key === typ(t.type).category)?.roles || ['admin']), ...(t.sellersIn ? ['seller'] : [])]);
// kto może zamknąć: administracja i role z config.tickets.closeBy (własny ticket – tylko administracja) oraz sprzedawca po swoim „Zrealizowano”
const zamykaKazdy = (member, t) => ids.canClose(member) && (member.id !== t.userId || ids.isAdmin(member));
const mozeZamknac = (member, t) => zamykaKazdy(member, t) || zarobki.moj(t, member.id);
// ticket przejęty przez kogoś innego → klika tylko ta osoba i administracja, a po wydaniu zamówienia też moderacja (np. zwrot)
const cudzy = (member, t) => Boolean(T.lockOnClaim && t.claimedBy && t.claimedBy !== member.id && !ids.isAdmin(member) && !(t.realizedAt && ids.isMod(member)));
// kogo pingować: przejęty → ta osoba, reszta → rola działu
const kogoPingowac = (guild, t) => (t.claimedBy ? { users: [t.claimedBy], roles: [] } : { users: [], roles: (typ(t.type).notify || ['admin']).map((k) => ids.roleId(guild.id, k)).filter(Boolean) });
const pingTekst = ({ users, roles }) => [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');
const linkKanalu = (t) => `https://discord.com/channels/${t.guildId}/${t.channelId}`;
const przejdz = (t) => [ui.buttons(ui.linkButton(linkKanalu(t), 'Przejdź Do Ticketa', e('ticket')))];
const WYDANA = 'Zrealizowano';
// zamówienia, które liczą się do wydatków klienta i zarobków sprzedawcy
const ZAKUPY = T.types.filter((t) => t.order).map((t) => t.id);
// na jaki dział można przenieść ticket (zamówienia mają swój formularz, więc zostają u siebie)
const inneDzialy = (t) => (typ(t.type).own ? [] : [...TYPY.values()].filter((x) => x.id !== t.type && !x.own));

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { userId, type, sellersIn }
const otwarte = new Map();
const zapamietaj = (t) => otwarte.set(t.channelId, { userId: t.userId, type: t.type, sellersIn: t.sellersIn });
const ostatniZapis = new Map(); // channelId → { klient, at }
const zakladane = new Set(); // kto właśnie zakłada ticket (podwójne kliknięcie nie zrobi dwóch)

// ───────────── PANEL „STWÓRZ TICKETA” ─────────────
registry.register('tickets', async (guild) => {
  const tx = config.texts.tickets;
  const [odpis, zrobione] = await Promise.all([liczby.odpisujemy(guild.id), Ticket.countDocuments({ guildId: guild.id, status: 'closed' })]);
  return ui.panel({
    title: tx.title,
    blocks: ui.uklad(tx, 'ticket', {
      tytul: tx.info, znak: 'support', wiersze: [
        odpis ? ui.row('Zwykle Odpisujemy Po', ui.code(odpis), e('zegar')) : null,
        zrobione ? ui.row('Załatwione Tickety', ui.code(zrobione), e('tak')) : null,
        ui.row('Naraz Możesz Mieć', ui.code(ui.odm(T.maxOpen, 'ticket', 'tickety', 'ticketów')), e('info')),
      ],
    }),
    rows: [ui.select('tk:type', tx.placeholder, T.types.filter((t) => !t.hidden).map((t) => ({ label: t.menu || t.label, description: t.text, value: t.id, emoji: e(t.emoji) })))],
    banner: 'tickets',
    footer: 'Panel Ticketów',
  });
});

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(i, typId) {
  if (!TYPY.has(typId)) return 'Tej kategorii **już nie ma**. Wybierz __inną__.';
  if (typId !== 'odwolanie' && ids.maRole(i.member, ['blacklisted', 'scammer'])) return config.texts.errors.blacklisted; // odwołać się może każdy
  if (typ(typId).order && (await Guild.exists({ guildId: i.guildId, ordersClosed: true }))) return config.texts.errors.closed;
  const otw = await Ticket.find({ guildId: i.guildId, userId: i.user.id, status: 'open' }).lean();
  if (otw.length >= T.maxOpen) return `**Masz już** otwarte tickety: ${otw.map((t) => `<#${t.channelId}>`).join(' ')}`;
  if (!ids.categoryId(i.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return typ(typId).sprawdz ? typ(typId).sprawdz(i) : null; // własny warunek typu (np. „nie ma jeszcze żadnych produktów”)
}

// formularz pod typ (refId = z czym ticket jest powiązany, np. wpis na blackliście przy odwołaniu)
function formularz(typId, refId = '') {
  const t = typ(typId);
  return ui.modal(`tk:form:${typId}${refId ? `:${refId}` : ''}`, t.label, t.questions.map(({ id, label, style, placeholder, max }) => ({ id, label, style, placeholder, max })));
}

// otwarcie formularza (z menu ticketów i z innych paneli) – typy „own” mają swój formularz w osobnym module
async function pokazFormularz(i, typId, pre = {}) {
  const b = await blokada(i, typId);
  if (b) return i.reply(ODP(b, 'err'));
  const t = typ(typId);
  return t.pokaz ? t.pokaz(i, pre) : i.showModal(formularz(typId, pre.refId));
}

// wspólna droga każdego formularza: sprawdzenia → „myślę…” → dane → kanał → „Twój ticket czeka tutaj” (null = ticket nie powstał, osoba już wie dlaczego)
// przygotuj() → { answers, order, … } albo { stop: komunikat lub gotowy panel }; zwolnij = puszcza sztuki trzymane na czas zakładania kanału, cofnij = gdy ticket jednak nie powstał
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
    const { stop, zwolnij, cofnij, ...dane } = await przygotuj();
    if (stop) {
      await i.editReply(ui.forReply(typeof stop === 'string' ? ODP(stop, 'err') : stop));
      return null;
    }
    const wynik = await utworz(i.guild, i.user, typId, dane)
      .catch(async (err) => {
        await cofnij?.();
        throw err;
      })
      .finally(() => zwolnij?.());
    await i.editReply(ui.forReply(ui.panel({ title: 'Utworzono Ticketa', blocks: [ui.quote(`Utworzono ticket <#${wynik.channel.id}>.`, e('tak'))], ephemeral: true, footer: 'Tickety' })));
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
    permissionOverwrites: klodka.uprawnienia(guild, parent, { userId: user.id, members }),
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
  await log(guild, 'tickety', 'Ticket Otwarty', [ui.row('Klient', kto(user), e('osoba')), ui.row('ID Ticketa', ui.code(doc.code), e('ticket')), ui.row('Kategoria', ui.code(t.label), e('folder')), doc.product ? ui.row(t.label, ui.code(doc.product), e(t.emoji)) : null, doc.priceGr ? ui.row('Do Zapłaty', ui.code(ui.zl(doc.priceGr)), e('pieniadze')) : null, ui.row('Kanał', `<#${ch.id}>`, e('hashtag'))], { user });
  return { ticket: doc, channel: ch };
}

// ───────────── PODSUMOWANIE (przypięta wiadomość) ─────────────
const etykieta = (l) => String(l).replace(/\s*\(opcjonalnie\)\s*/i, '').replace(/[?:]\s*$/, '').trim();
const punkt = (l, wartosc) => ui.li(`**${l}:** ${wartosc}`);
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const pingi = kogoPingowac(guild, t);
  const klient = [ui.sekcja(e('osoba'), 'Informacje O Użytkowniku:'), punkt('Ping', `<@${t.userId}>`), punkt('TAG', ui.code(t.userTag)), punkt('ID Użytkownika', ui.code(t.userId))].join('\n');
  const info = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    punkt('ID Ticketa', ui.code(t.code)),
    punkt('Kategoria Ticketa', ui.code(ty.label)),
    ...((await ty.wiersze?.(t)) || t.answers).filter((a) => a.value).map((a) => punkt(etykieta(a.label), a.gotowe ? a.value : ui.code(ui.tnij(a.value, 600)))),
    ty.order && t.priceGr ? punkt(t.refundedAt ? 'Zwrócone' : t.realizedAt ? 'Kwota' : 'Do Zapłaty', ui.code(ui.zl(t.priceGr))) : null,
  ];
  const [dodatek, przyciski] = [await ty.dodatek?.(guild, t), await ty.przyciski?.(t)];
  return ui.panel({
    title: 'Podsumowanie Ticketa',
    blocks: [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info.filter(Boolean).join('\n'), ...(dodatek ? ['sep', dodatek] : [])],
    rows: [przyciski, ...ui.stack(
      ui.button('tk:close', 'Zamknij Ticketa', e('nie')),
      ui.button('tk:set', 'Ustawienia Ticketa', e('ustawienia')),
      // na tickecie, którego sprzedawcy nie widzą, trzeci przycisk ich woła (przejmowanie jest wtedy w Ustawieniach)
      ty.sellers === false
        ? ui.button('tk:sellers', t.sellersIn ? 'Zabierz Sprzedawców' : 'Dodaj Sprzedawców', e(t.sellersIn ? 'usun_osobe' : 'osoba'))
        : ui.button('tk:claim', t.claimedBy ? 'Odprzejmij Ticketa' : 'Przejmij Ticketa', e(t.claimedBy ? 'otwarta' : 'klodka')),
    )],
    banner: 'summary',
    footer: 'Podsumowanie Ticketa',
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
  ui.info([ui.quote('**Nikt** z naszego zespołu jeszcze Ci __nie odpisał__?', e('dzwonek')), '', ui.cta('**Kliknij** przycisk __**poniżej**__, a **damy im znać**!')], {
    title: 'Powiadomienie',
    rows: ui.stack(ui.button('tk:notify', wyslane ? 'Zespół Powiadomiony' : 'Powiadom Zespół', e('dzwonek'), 'gray', wyslane)),
  });
// ping, który znika z kanału, i PV do osoby, która prowadzi ten ticket
async function zawolajObsluge(guild, ch, t) {
  const pingi = kogoPingowac(guild, t);
  await pingnij(ch, pingi);
  for (const uid of pingi.users) {
    const u = await guild.client.users.fetch(uid).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Klient Czeka', blocks: [ui.quote(`<@${t.userId}> **czeka** na Twoją __odpowiedź__!`, e('dzwonek'))], rows: przejdz(t), footer: 'Powiadomienie' })).catch(() => {});
  }
}
// klient czeka za długo → pokaż powiadomienie (jedno naraz)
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
// obsługa odpisała albo przejęła ticket → powiadomienie znika
async function schowajPowiadomienie(ch, t) {
  if (!t?.notifyMsgId) return;
  await Ticket.updateOne({ _id: t._id }, { notifyMsgId: null, notifyDisabled: false });
  const msg = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
  if (msg) await msg.delete().catch(() => {});
}

// ticket z kanału, na którym kliknięto
const zKanalu = (channelId) => Ticket.findOne({ channelId, status: 'open' });

// ───────────── ZAMYKANIE ─────────────
// cicho: bez wiadomości (ktoś już ją wysłał, np. „Odbiór Potwierdzony”)
async function zaplanujZamkniecie(guild, t, { by, reason = '', delaySec = T.closeDelaySec, cicho = false } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', closeAt: null }, { closeAt, closedBy: by || null, closeReason: reason });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = cicho ? null : await guild.channels.fetch(t.channelId).catch(() => null);
  if (ch)
    await ch
      .send(ui.info([ui.quote(`**Zamykamy** ten ticket ${ui.ts(closeAt)}. Dzięki, że jesteś __z nami__!`, e('klodka')), reason && !t.realizedAt ? ui.row('Powód', ui.code(reason), e('info')) : null], { title: 'Zamykanie Ticketa', footer: 'Ticket' }))
      .catch(() => {});
  if (delaySec <= 600) setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000).unref?.();
  return true;
}

// karta z transkryptem: na PV klienta z podziękowaniem, na #transkrypty z klientem; plik HTML siedzi w środku ramki
function kartaTranskryptu(t, ty, plik, pv) {
  const ticket = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    punkt('ID Ticketa', ui.code(t.code)),
    pv ? null : punkt('Klient', `<@${t.userId}> ${ui.code(t.userTag)}`),
    punkt('Zamknięto Ticketa', ui.ts(t.closedAt, 'F')),
    punkt('Kategoria Ticketa', ui.code(ty.label)),
    t.claimedBy ? punkt('Obsługa Ticketa', `<@${t.claimedBy}>`) : null,
    t.closeReason && !t.realizedAt ? punkt('Powód', ui.code(t.closeReason)) : null, // po udanym zakupie powód jest oczywisty
    punkt('Czas Trwania', ui.code(ui.trwanie(t.closedAt - t.createdAt))),
  ];
  const zakup = [
    ui.sekcja(e('koszyk'), 'Informacje O Transakcji:'),
    punkt('Kupione', ui.code(t.product || ty.label)),
    punkt(t.refundedAt ? 'Zwrócone' : 'Wydano', ui.code(ui.zl(t.priceGr))),
    punkt('Metoda Płatności', ui.code(ustawienia.nazwaMetody(t.method))),
  ];
  const nazwa = pv ? 'Zamknięto Twojego Ticketa' : 'Transkrypt';
  return ui.panel({
    title: nazwa,
    blocks: [
      ...(pv ? [ui.quote(`**Hejka** <@${t.userId}>! Twój ticket został **__zamknięty__**. Dzięki za __zaufanie__ i **do następnego razu**!`, e('serce')), 'sep'] : []),
      ticket.filter(Boolean).join('\n'),
      ...(t.realizedAt && ty.order ? ['sep', zakup.join('\n')] : []),
      ...(plik ? ['sep', { file: plik }] : []),
    ],
    banner: 'transcript',
    footer: pv ? nazwa : 'Transkrypty',
  });
}

// ticketu już nie ma (zamknięty albo ktoś skasował kanał): legitka, na którą klient nie kliknął, i tak leci, a moduły sprzątają po sobie
async function poZamknieciu(guild, t) {
  otwarte.delete(t.channelId);
  ostatniZapis.delete(t.channelId);
  await Promise.resolve(lc.przyZamknieciu(guild, t)).catch((err) => console.error('⚠️ Legit check:', err.message));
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
      ui.row('Klient', kto(user || { id: t.userId, tag: t.userTag }), e('osoba')),
      t.claimedBy ? ui.row('Zajmuje Się', `<@${t.claimedBy}>`, e('support')) : null,
      ui.row('Zamyka', t.closedBy ? `<@${t.closedBy}>` : ui.code('System'), e('klodka')),
      t.closeReason ? ui.row('Powód', ui.code(t.closeReason), e('info')) : null,
      ui.row('Wiadomości', ui.code(ileWiadomosci), e('czat')),
    ],
    { user },
  );
  const kanalTr = ids.channelId(guild.id, ty.order ? 'trOrder' : 'transcripts');
  const tr = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (tr) await tr.send(kartaTranskryptu(t, ty, plik)).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  if (user) await user.send(kartaTranskryptu(t, ty, plik, true)).catch(() => {});
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).then(() => klodka.pusta(guild, ch.parentId)).catch(() => {});
}

// ───────────── PŁATNOŚĆ ─────────────
// dane pasujące do metody wybranej przez klienta podpisujemy jej nazwą z configu
const metodaPola = (t, pole) => (pole.payments.includes(t.method) && ustawienia.metoda(t.guildId, t.method)) || { name: pole.nazwa, emoji: pole.emoji };
// co klient dostaje na karcie: instrukcja z configu (metoda z „how”, np. Kod Blik) albo dane osoby z obsługi → { id, name, dane | how } albo null
async function danePlatnosci(t, sellerId, id) {
  const m = ustawienia.metoda(t.guildId, t.method);
  if (m?.how && (!id || id === m.id)) return { id: m.id, name: m.name, how: m.how };
  const pole = id ? paydata.pole(id) : paydata.dlaMetody(t.method);
  const dane = pole && (await paydata.pobierz(t.guildId, sellerId))?.[pole.id];
  return dane ? { id: pole.id, name: metodaPola(t, pole).name, dane } : null;
}
// „Dane płatności sprzedawcy: @osoba”, dane w ramce i „Kopiuj” + „Ping” oraz ile wysłać
const kartaPlatnosci = (t, sellerId, p, ping) => {
  const czyje = ui.linia(e('karta'), typ(t.type).project ? config.texts.donate.data : ui.fill(TP.seller, { seller: `<@${sellerId}>` }));
  return ui.panel({
    title: `${TP.data} ${p.name}`,
    blocks: [
      p.how ? `${czyje}\n\n${ui.quote(p.how, e('info'))}` : `${czyje}\n\n\`\`\`\n${p.dane}\n\`\`\``,
      ui.cta(`**Wyślij** dokładnie ${ui.code(ui.zl(t.priceGr))}, a potem **kliknij** __${TP.ping}__!`),
    ],
    rows: [ui.buttons(p.how ? null : ui.button('tk:copy', TP.copy, e('kopiuj')), ui.button('tk:ping', TP.ping, e('dzwonek')))],
    footer: TP.data,
    ...(ping ? { top: `<@${t.userId}>`, mentions: { users: [t.userId] } } : {}),
  });
};
// dane osoby z obsługi pasujące do metody klienta → prosto na ticket (true = poszło); ping: zaraz po przejęciu klient i tak dostał już powiadomienie
async function wyslijDane(ch, t, sellerId, { pole, ping = true } = {}) {
  const p = await danePlatnosci(t, sellerId, pole);
  if (!p) return false;
  const stara = t.payMsgId && (await ch.messages.fetch(t.payMsgId).catch(() => null));
  const msg = await ch.send(kartaPlatnosci(t, sellerId, p, ping));
  if (stara) await stara.delete().catch(() => {}); // na tickecie wisi zawsze jedna karta z danymi
  const zapis = { payPingAt: null, payMsgId: msg.id, payField: p.id, payBy: sellerId };
  Object.assign(t, zapis);
  await Ticket.updateOne({ _id: t._id }, zapis);
  return true;
}
// zmieniła się kwota → podsumowanie i karta z danymi mają od razu nową, a klient dostaje krótką wiadomość z pingiem
async function nowaKwota(guild, ch, t, tytul) {
  await odswiezPodsumowanie(guild, t);
  const p = t.payBy && (await danePlatnosci(t, t.payBy, t.payField));
  const karta = p && t.payMsgId && (await ch.messages.fetch(t.payMsgId).catch(() => null));
  if (karta) await ui.edytuj(karta, kartaPlatnosci(t, t.payBy, p, false)).catch((err) => console.error('⚠️ Dane do płatności:', err.message));
  return ch.send(ui.info([typ(t.type).policz ? ui.row('Zamówienie', ui.code(t.product), e('koszyk')) : null, t.priceGr ? ui.row('Do Zapłaty', ui.code(ui.zl(t.priceGr)), e('pieniadze')) : null], { title: tytul, footer: 'Ticket', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
}
// po „Ping” klienta wpłata mogła już pójść – drugie dane same nie wpadną (ręcznie: Ustawienia Ticketa)
const czekaNaDane = (t) => Boolean(typ(t.type).order && t.priceGr && !t.payPingAt && !t.realizedAt);
// dane uzupełnione dopiero na tickecie, który ktoś prowadzi → klient dostaje je od razu
async function dosylijDane(i) {
  const t = await zKanalu(i.channelId);
  if (!t || t.claimedBy !== i.user.id || !czekaNaDane(t)) return false;
  return wyslijDane(i.channel, t, i.user.id);
}
// klient wpisał produkt spoza oferty → zanim polecą dane do płatności, sprzedawca podaje cenę
const bezCeny = (t) => Boolean(typ(t.type).order && !t.priceGr && !t.realizedAt);
const okienkoCeny = (t) => {
  const kwota = t.order?.itemKey ? t.baseGr : t.order?.fullGr || t.baseGr;
  const znizka = t.order && !t.order.itemKey && t.order.codePct ? `Zniżka klienta (-${t.order.codePct}%) odejdzie sama` : '';
  return ui.modal('tk:priceM', kwota ? 'Zmień Cenę' : 'Ustaw Cenę', [{ id: 'amount', label: `Cena Za Całość (${config.currency})`, description: znizka, placeholder: 'np. 50.00', value: kwota ? (kwota / 100).toFixed(2) : '', max: 12 }]);
};
const brakCeny = () =>
  ui.panel({
    title: 'Cena Zamówienia',
    blocks: [ui.zaczepka({ body: '**Klient** chce coś __spoza oferty__. **Ile** ma zapłacić?', cta: '**Kliknij** przycisk __**poniżej**__ i **ustaw** cenę!' }, 'metka')],
    rows: [ui.buttons(ui.button('tk:price', 'Ustaw Cenę', e('metka')))],
    ephemeral: true,
    footer: 'Ustawienia Ticketa',
  });
const brakDanych = () =>
  ui.panel({
    title: 'Dane Do Płatności',
    blocks: [ui.zaczepka({ body: '**Nie masz** jeszcze zapisanych __danych do płatności__.', cta: '**Kliknij** przycisk __**poniżej**__ i **uzupełnij** je!' }, 'karta')],
    rows: [ui.buttons(ui.button('pd:data', 'Uzupełnij Dane', e('olowek')))],
    ephemeral: true,
    footer: 'Dane Do Płatności',
  });

// czyje dane idą na ticket: wpłata na projekt = „Dane Do Wpłat” z Panelu Ownera (zapisane pod ID serwera), zamówienie = osoba, która je prowadzi
const czyjeDane = (t, userId) => (typ(t.type).project ? t.guildId : sprzedawcaTicketu(t, userId));

// ───────────── KONIEC ZAMÓWIENIA („ZREALIZOWANO”) ─────────────
// sprzedawca = osoba, która zajmuje się ticketem (administracja może kliknąć za nią, ale sprzedaż i LC zostają u sprzedawcy)
const sprzedawcaTicketu = (t, userId) => t.claimedBy || userId;
const okienkoZakonczenia = (t) =>
  ui.modal('tk:doneM', WYDANA, [
    { id: 'amount', label: `Kwota Od Klienta (${config.currency})`, placeholder: 'np. 50.00', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 12 },
    { id: 'method', label: 'Metoda Płatności', type: 'select', options: ustawienia.metody(t.guildId).filter((p) => p.on || p.id === t.method).map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === t.method })) },
    { id: 'proof', label: T.proofRequired ? 'Screen Wpłaty' : 'Screen Wpłaty (Opcjonalnie)', type: 'file', required: T.proofRequired === true, maxValues: 5 },
  ]);
// zrealizowane → dowód wpłaty, sprzedaż na konto sprzedawcy, ranga klienta i „Potwierdź Odbiór” (modules/lc.js)
async function zakoncz(i, t, { priceGr, method, pliki }) {
  const guild = i.guild;
  const sellerId = sprzedawcaTicketu(t, i.user.id);
  const sprzedawca = sellerId === i.user.id ? i.user : (await guild.client.users.fetch(sellerId).catch(() => null)) || i.user;
  // rezerwacja w bazie: dwa kliknięcia naraz nie skończą zamówienia dwa razy
  const r = await Ticket.updateOne({ _id: t._id, realizedAt: null }, { realizedAt: new Date(), realizedBy: sellerId });
  if (!r.modifiedCount) return false;
  t.set({ priceGr, method, realizedAt: new Date(), realizedBy: sellerId, waitingSince: null });
  await t.save();
  if (!t.claimedBy) await przejmij(i, t, i.user.id);
  const proofs = await proofy.zapisz(guild, 'Dowód Wpłaty', [ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')), ui.row('Klient', `<@${t.userId}>`, e('konto')), ui.row('Kupione', ui.code(t.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(priceGr)), e('pieniadze'))], pliki, { user: sprzedawca });
  await katalog.sprzedane(guild, t.order).catch((err) => console.error('⚠️ Stan produktu:', err.message));
  await sellers.zapiszSprzedaz(guild.id, sellerId, t).catch((err) => console.error('⚠️ Sprzedaż:', err.message)); // klient i tak dostaje „Potwierdź Odbiór”
  await require('./client.js').poZakupie(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  await i.channel.send(zarobki.karta(t)).catch((err) => console.error('⚠️ Ticket Rozliczony:', err.message));
  await lc.popros(guild, i.channel, t);
  autoping.poZakupie(guild, t.userId).catch((err) => console.error('⚠️ Auto Ping:', err.message)); // na bok – nie wstrzymuje reszty
  await log(guild, 'finanse', 'Nowa Sprzedaż', [ui.row('Kupione', ui.code(t.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(priceGr)), e('pieniadze')), ui.row('Metoda', ui.code(ustawienia.nazwaMetody(method)), e('karta')), ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')), ui.row('Klient', `<@${t.userId}>`, e('konto')), sellerId === i.user.id ? null : ui.row('Klika', `<@${i.user.id}>`, e('tarcza')), proofs.length ? ui.row('Screen', proofy.linki(proofs), e('obraz')) : null, ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: sprzedawca });
  await odswiezPodsumowanie(guild, t);
  liczniki.poSprzedazy(guild).catch(() => {});
  return true;
}

// ───────────── ZWROT ─────────────
// pieniądze oddaje osoba, która je dostała – bot cofa resztę: sprzedaż, legit check, rangę za wydaną kwotę i statystyki
// → false = to zamówienie jest już zwrócone
async function zwrot(guild, t, { by, powod, pliki = [] }) {
  const r = await Ticket.findOneAndUpdate({ _id: t._id, realizedAt: { $ne: null }, refundedAt: null }, { refundedAt: new Date(), refundedBy: by.id, waitingSince: null }, { returnDocument: 'after' });
  if (!r) return false;
  await Sale.deleteOne({ guildId: guild.id, ticketCode: r.code });
  await lc.usunPoZwrocie(guild, r);
  await require('./client.js').nadajRangi(guild, r.userId);
  const wiersze = [ui.row('Zamówienie', ui.code(r.product), e('koszyk')), ui.row('Zwrócone', ui.code(ui.zl(r.priceGr)), e('zwrot')), ui.row('Powód', ui.code(powod), e('info'))];
  const klient = await guild.client.users.fetch(r.userId).catch(() => null);
  const proofs = await proofy.zapisz(guild, 'Dowód Zwrotu', [ui.row('Klient', `<@${r.userId}>`, e('osoba')), ...wiersze, ui.row('ID Ticketa', ui.code(r.code), e('ticket'))], pliki, { user: by });
  const ch = r.status === 'open' && (await guild.channels.fetch(r.channelId).catch(() => null));
  if (ch) {
    await ch.send(ui.info(wiersze, { title: 'Zwrot', footer: 'Ticket', top: `<@${r.userId}>`, mentions: { users: [r.userId] } })).catch(() => {});
    await odswiezPodsumowanie(guild, r);
  }
  await klient?.send(ui.panel({ title: 'Zwrot', blocks: [wiersze.join('\n')], rows: ch ? przejdz(r) : [], footer: 'Zwrot' })).catch(() => {});
  liczniki.poSprzedazy(guild).catch(() => {});
  registry.refreshSoon(guild, 'stats');
  await log(guild, 'finanse', 'Zwrot', [
    ui.row('Klient', klient ? kto(klient) : `<@${r.userId}>`, e('osoba')),
    r.realizedBy ? ui.row('Sprzedawca', `<@${r.realizedBy}>`, e('support')) : null,
    ...wiersze,
    proofs.length ? ui.row('Screen', proofy.linki(proofs), e('obraz')) : null,
    ui.row('Zwraca', `<@${by.id}>`, e('tarcza')),
    ui.row('ID Ticketa', ui.code(r.code), e('ticket')),
  ], { user: klient, color: ui.KOLORY.err });
  return true;
}
// czemu tego zamówienia nie da się zwrócić → tekst albo null
const bezZwrotu = (t) => (!t || !typ(t.type).order ? 'To działa tylko przy **zamówieniach**.' : !t.realizedAt ? 'To zamówienie **nie było** jeszcze __wydane__ - po prostu zamknij ticket.' : t.refundedAt ? 'To zamówienie jest **już** __zwrócone__.' : null);
const okienkoZwrotu = () =>
  ui.modal('tk:refundM', 'Zwrot', [
    { id: 'powod', label: 'Powód', placeholder: 'np. produkt przestał działać', max: 200 },
    { id: 'proof', label: 'Screen Zwrotu (Opcjonalnie)', type: 'file', required: false, maxValues: 5 },
  ]);

// ───────────── PRZEJMIJ / ODPRZEJMIJ ─────────────
// → false = w międzyczasie ktoś był szybszy (dwa kliknięcia naraz nie zrobią dwóch opiekunów i dwóch danych do płatności)
async function przejmij(i, t, naKogo) {
  const bylo = t.claimedBy || null;
  const r = await Ticket.updateOne({ _id: t._id, claimedBy: bylo }, { claimedBy: naKogo });
  if (!r.modifiedCount) return false;
  t.claimedBy = naKogo;
  if (naKogo) {
    t.set({ lastStaffAt: new Date(), firstStaffAt: t.firstStaffAt || new Date(), waitingSince: null });
    ostatniZapis.delete(t.channelId); // następna wiadomość klienta liczy się od razu (nawet napisana sekundę później)
  }
  await t.save();
  if (naKogo) await schowajPowiadomienie(i.channel, t);
  await klodka.zastosuj(i.guild, i.channel, t);
  await odswiezPodsumowanie(i.guild, t);
  return true;
}
const kartaPrzejecia = (t, uid, pingi = [t.userId]) =>
  ui.info([ui.quote(`Ticket **przejęty** przez <@${uid}>.`, e('tak'))], { title: 'Przejęcie', footer: ui.MARKA, top: pingi.map((x) => `<@${x}>`).join(' '), mentions: { users: pingi } });

// czemu ta osoba nie może wziąć ticketa sprzedawców (zawieszenie, za duża kwota) → tekst albo null; administracji to nie dotyczy
async function blokadaSprzedawcy(member, t, ja = true) {
  if (ids.isAdmin(member) || !typ(t.type).notify?.includes('seller')) return null;
  const s = await sellers.aktywny(t.guildId, member.id);
  if (s?.suspendedAt) return ja ? '**Masz** teraz __zawieszenie__.' : 'Ta osoba ma teraz **__zawieszenie__**.';
  return ponadLimit(s, t.priceGr, ja);
}
const ponadLimit = (s, gr, ja = true) => (s?.limitGr && gr > s.limitGr ? `${ja ? '**Twój limit**' : '**Limit** tej osoby'} to ${ui.code(ui.zl(s.limitGr))}.` : null);

const nieDaSie = (t) => (!typ(t.type).order ? 'To działa tylko przy **zamówieniach**.' : 'To zamówienie jest **już zrealizowane**.');
// Przejmij / Odprzejmij (przycisk i /ticket przejmij) → odpowiedź dla osoby, która kliknęła, albo null (wszystko widać na kanale)
async function zmienOpiekuna(i, t, przejmuje) {
  if (!(await przejmij(i, t, przejmuje ? i.user.id : null))) {
    const teraz = await Ticket.findById(t._id, { claimedBy: 1 }).lean();
    return ODP(teraz?.claimedBy ? `Tym ticketem **zajmuje się** <@${teraz.claimedBy}>.` : 'Ten ticket jest **już** __wolny__.', 'info');
  }
  await log(i.guild, 'tickety', przejmuje ? 'Ticket Przejęty' : 'Ticket Odprzejęty', [ui.row('Zespół', `<@${i.user.id}>`, e('support')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Klient', `<@${t.userId}>`, e('osoba'))], { user: i.user });
  await i.channel.send(przejmuje ? kartaPrzejecia(t, i.user.id) : ui.info([ui.quote('Ticket jest **znowu** wolny.', e('otwarta'))], { title: 'Odprzejęcie', footer: ui.MARKA }));
  // zamówienie: dane do płatności lecą same, sprzedawca nic nie klika (chyba że trzeba najpierw podać cenę)
  if (przejmuje && bezCeny(t)) return brakCeny();
  return przejmuje && czekaNaDane(t) && !(await wyslijDane(i.channel, t, i.user.id, { ping: false })) ? brakDanych() : null;
}
const ZA_DUZO = `**Największe** zamówienie to ${ui.code(ui.kwota(config.katalog.maxOrder))}.`;
// nowa cena zamówienia (Ustawienia Ticketa i /ticket cena)
async function zmienCene(i, t, gr) {
  if (!typ(t.type).order || t.realizedAt) return i.reply(ODP(nieDaSie(t), 'err'));
  if (!gr) return i.reply(ODP('Wpisz **cenę** jako liczbę, np. __50.00__.', 'err'));
  if (gr > config.katalog.maxOrder * 100) return i.reply(ODP(ZA_DUZO, 'err'));
  const pierwsza = bezCeny(t);
  const baseGr = typ(t.type).cena?.(t, gr) ?? gr;
  const priceGr = ustawienia.zProwizja(baseGr, ustawienia.metoda(i.guildId, t.method));
  const stop = ids.isAdmin(i.member) ? null : ponadLimit(await sellers.aktywny(i.guildId, i.user.id), priceGr);
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  t.set({ baseGr, priceGr });
  await t.save();
  // pierwsza cena na przejętym tickecie → klient od razu dostaje dane do wpłaty z kwotą
  const dane = pierwsza && t.claimedBy && (await wyslijDane(i.channel, t, t.claimedBy));
  if (dane) await odswiezPodsumowanie(i.guild, t);
  else await nowaKwota(i.guild, i.channel, t, pierwsza ? 'Cena Zamówienia' : 'Nowa Cena');
  if (!dane && pierwsza && t.claimedBy === i.user.id) return i.editReply(ui.forReply(brakDanych()));
  return i.editReply(ui.forReply(ODP(`**Nowa cena:** ${ui.code(ui.zl(t.priceGr))}`)));
}

// dodaj / usuń osobę (Ustawienia Ticketa i /ticket)
async function zmienOsoby(i, t, uid, co) {
  const ODMOWA = (tresc) => i.reply(ODP(tresc, 'err'));
  if (!uid) return ODMOWA('**Wybierz** osobę z __listy__.');
  if (uid === t.userId) return ODMOWA('To jest **autor** tego __ticketa__.');
  if (co === 'remove' && !t.members.includes(uid)) return ODMOWA('Tej osoby **nie ma** na __tickecie__.');
  if (co === 'add' && t.members.includes(uid)) return ODMOWA('Ta osoba **już jest** na __tickecie__.');
  if (co === 'add' && !(await i.guild.members.fetch(uid).catch(() => null))) return ODMOWA('Tej osoby **nie ma** na __serwerze__.');
  await i.deferReply({ flags: ui.EPH });
  t.members = co === 'add' ? [...t.members, uid] : t.members.filter((x) => x !== uid);
  await t.save();
  await klodka.zastosuj(i.guild, i.channel, t);
  await i.channel.send(
    co === 'add'
      ? ui.info([ui.quote(`<@${uid}> **dołącza** do tego __ticketa__!`, e('plus'))], { title: 'Dodana Osoba', top: `<@${uid}>`, mentions: { users: [uid] }, footer: 'Ticket' })
      : ui.info([ui.quote(`<@${uid}> **nie ma** już dostępu do tego __ticketa__.`, e('minus'))], { title: 'Usunięta Osoba', footer: 'Ticket' }),
  );
  return i.editReply(ui.forReply(ODP(co === 'add' ? '**Osoba** __dodana__.' : '**Osoba** __usunięta__.')));
}
// „Halo, jesteś tam?” na tickecie i na PV klienta → czy PV doszło
async function wezwij(guild, ch, t) {
  await ch.send(ui.info([ui.quote('**Halo, jesteś tam?** Czekamy na Twoją __odpowiedź__!', e('dzwonek'))], { title: 'Wezwanie', footer: 'Ticket', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const u = await guild.client.users.fetch(t.userId).catch(() => null);
  const poszlo = u && (await u.send(ui.panel({ title: 'Wezwanie', blocks: [ui.quote('**Czekamy** na Ciebie na __tickecie__!', e('dzwonek'))], rows: przejdz(t), footer: 'Ticket' })).then(() => true).catch(() => false));
  return poszlo ? '**Klient** dostał wezwanie na tickecie i na __PV__.' : '**Klient** dostał wezwanie na tickecie (ma __zamknięte PV__).';
}

// zamykanie zrealizowanego zamówienia: sprzedawca wpisuje zarobek, a ticket czeka na „Potwierdź Odbiór” (inaczej legitka poszłaby jako niepotwierdzona)
async function zamknijRozliczony(i, t) {
  const musi = zarobki.moj(t, i.user.id);
  const wpis = ui.wartosc(i, 'profit');
  const gr = wpis ? ui.grosze(wpis) : null;
  const stop = wpis || musi ? zarobki.blad(t, gr) : null;
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  await zarobki.zapisz(i.guild, t, gr, i.user);
  const teraz = await Ticket.findById(t._id, { lcDone: 1, waitingSince: 1, closeAt: 1 }).lean(); // klient mógł właśnie potwierdzić
  const kazdy = zamykaKazdy(i.member, t);
  const kwotaTxt = ui.code(ui.zl(t.profitGr || 0));
  if (musi && !teraz.lcDone && !teraz.closeAt)
    return i.editReply(ui.forReply(ui.notice(ui.fill(config.texts.settled.saved, { amount: kwotaTxt }), 'ok', undefined, kazdy ? [ui.buttons(ui.button('tk:closeNow', 'Zamknij Od Razu', e('klodka')))] : [])));
  if (musi && teraz.waitingSince && !kazdy) return i.editReply(ui.forReply(ODP(ui.fill(config.texts.settled.waiting, { amount: kwotaTxt }), 'info')));
  await i.editReply(ui.forReply(ODP('**Zamykamy** ten __ticket__.')));
  return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Ticket rozliczony' });
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');

  // menu „Stwórz Ticketa”
  if (akcja === 'type') {
    await pokazFormularz(i, i.values[0]);
    return registry.reset(i, 'tickets');
  }
  if (akcja === 'form') return TYPY.get(a1)?.pokaz ? null : wyslanyFormularz(i, a1, a2); // zamówienie ma swoje okienko (modules/zamowienie.js)

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty**.', 'err'));
  const ty = typ(t.type);
  const autor = i.user.id === t.userId;
  const czyObsluga = obsluga(i.member, t) && (!autor || ids.isAdmin(i.member)); // na własnym tickecie nikt (poza administracją) nie jest obsługą
  const BRAK = () => i.reply(ODP(config.texts.errors.noStaff, 'err'));
  const zajety = () => i.reply(ODP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`, 'err'));

  // ── zamykanie: nieskończone zamówienie → pytanie, zrealizowane → zarobek sprzedawcy, reszta → powód
  if (['close', 'closeNo', 'closeM', 'closeNow'].includes(akcja) && !mozeZamknac(i.member, t)) {
    if (akcja !== 'close' || !ty.order || autor || t.claimedBy !== i.user.id) return i.reply(ODP(config.texts.errors.noClose, 'err'));
    return i.reply(ui.panel({ title: 'Zamykanie Ticketa', blocks: [ui.quote(config.texts.settled.first, e('koszyk'))], rows: [ui.buttons(ui.button('tk:done', WYDANA, e('koszyk')))], ephemeral: true, footer: 'Ticket' }));
  }
  if (akcja === 'close') {
    if (ty.order && !t.realizedAt)
      return i.reply(
        ui.panel({
          title: 'Zamykanie Ticketa',
          blocks: [ui.quote('**Zamówienie** nie jest jeszcze __zrealizowane__. Co robimy?', e('pytajnik'))],
          rows: [ui.buttons(cudzy(i.member, t) ? null : ui.button('tk:done', WYDANA, e('koszyk')), ui.button('tk:closeNo', 'Zamknij Ticketa', e('nie')))],
          ephemeral: true,
          footer: 'Ticket',
        }),
      );
    if (zarobki.rozliczany(t)) return i.showModal(zarobki.okienko(t, zarobki.moj(t, i.user.id)));
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'reason', label: 'Powód (Opcjonalnie)', placeholder: 'np. wszystko ogarnięte', required: false, max: 200 }]));
  }
  if (akcja === 'closeNo') return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'reason', label: 'Powód', placeholder: 'np. klient zrezygnował', max: 200 }]));
  if (akcja === 'closeM' && zarobki.rozliczany(t)) return zamknijRozliczony(i, t);
  if (akcja === 'closeNow' && !zamykaKazdy(i.member, t)) return i.reply(ODP(config.texts.errors.noClose, 'err'));
  if (akcja === 'closeM' || akcja === 'closeNow') {
    await i.reply(ODP('**Zamykamy** ten __ticket__.'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.wartosc(i, 'reason') });
  }

  // ── powiadom zespół (autor ticketu)
  if (akcja === 'notify') {
    if (!autor && !t.members.includes(i.user.id)) return i.reply(ODP('To przycisk dla **autora** __ticketa__.', 'err'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(kiedy / 1000) }), 'err'));
    t.set({ teamPingedAt: new Date(), notifyDisabled: true });
    await t.save();
    await i.update(ui.forEdit(powiadomienie(true)));
    await zawolajObsluge(i.guild, i.channel, t);
    await log(i.guild, 'tickety', 'Zespół Powiadomiony', [ui.row('Klient', `<@${t.userId}>`, e('osoba')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')), ui.row('Kanał', `<#${t.channelId}>`, e('hashtag'))], { user: i.user });
    return i.followUp(ODP('**Zespół** już o Tobie __wie__!')).catch(() => {});
  }

  // ── pod danymi do płatności: „Kopiuj” (goły tekst, łatwo skopiować na telefonie) i „Ping”
  if (akcja === 'copy') {
    const p = t.payBy && (await danePlatnosci(t, t.payBy, t.payField));
    return p?.dane ? i.reply({ content: p.dane, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } }) : i.reply(ODP('Tych danych **już nie ma**.', 'err'));
  }
  // „Ping”: klient woła sprzedawcę (np. po wysłaniu kaski), a obsługa – klienta. Na kanale nic nie zostaje
  if (akcja === 'ping' && (autor || !czyObsluga)) {
    if (!autor) return i.reply(ODP('To przycisk dla **klienta**.', 'err'));
    // od tej chwili klient czeka: sprzedawca milczy za długo → wraca przycisk „Powiadom Zespół”, a ticket nie zamknie się sam
    const teraz = new Date();
    const odKiedy = new Date(teraz.getTime() - T.pingCooldownMin * MIN);
    const r = await Ticket.updateOne({ _id: t._id, $or: [{ payPingAt: null }, { payPingAt: { $lte: odKiedy } }] }, { payPingAt: teraz, lastUserAt: teraz, waitingSince: t.waitingSince || teraz });
    if (!r.modifiedCount) {
      const swiezy = await Ticket.findById(t._id, { payPingAt: 1 }).lean();
      return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts((swiezy?.payPingAt || teraz).getTime() / 1000 + T.pingCooldownMin * 60) }), 'err'));
    }
    await i.reply(ODP(ty.order ? '**Sprzedawca** już o Tobie __wie__!' : '**Zespół** już o Tobie __wie__!'));
    return zawolajObsluge(i.guild, i.channel, t);
  }

  // od tego miejsca – tylko obsługa, a przy przejętym tickecie tylko osoba przejmująca i administracja
  if (!czyObsluga) return BRAK();
  if (cudzy(i.member, t)) return zajety();
  if (!t.claimedBy) {
    const stop = await blokadaSprzedawcy(i.member, t);
    if (stop) return i.reply(ODP(stop, 'err'));
  }
  if (akcja === 'ping') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(ODP(await wezwij(i.guild, i.channel, t))));
  }

  if (akcja === 'claim') {
    await i.deferUpdate();
    const odp = await zmienOpiekuna(i, t, !t.claimedBy);
    return odp && i.followUp(odp).catch(() => {});
  }
  // „Dodaj Sprzedawców” ↔ „Zabierz Sprzedawców”
  if (akcja === 'sellers') {
    if (ty.sellers !== false) return i.reply(ODP(config.texts.errors.old, 'info'));
    await i.deferUpdate();
    const rola = ids.roleId(i.guildId, 'seller');
    t.sellersIn = !t.sellersIn;
    await t.save();
    zapamietaj(t);
    await klodka.zastosuj(i.guild, i.channel, t);
    await odswiezPodsumowanie(i.guild, t);
    if (!t.sellersIn) return i.channel.send(ui.info([ui.quote('**Sprzedawcy** nie widzą już tego __ticketa__.', e('minus'))], { title: 'Usunięta Osoba', footer: 'Ticket' }));
    return i.channel.send(ui.info([ui.quote('**Sprzedawcy** dołączają do tego __ticketa__!', e('plus'))], { title: 'Dodani Sprzedawcy', footer: 'Ticket', top: rola ? `<@&${rola}>` : undefined, mentions: { roles: rola ? [rola] : [] } }));
  }

  if (akcja === 'set') {
    const opcje = [
      ...(ty.order && !t.realizedAt
        ? [{ label: WYDANA, description: 'Produkt jest już u klienta', value: 'done', emoji: e('koszyk') }, { label: 'Wyślij Dane Do Płatności', description: 'Numer albo adres do wpłaty', value: 'details', emoji: e('karta') }, ...(ty.policz ? [{ label: 'Zmień Ilość', description: 'Cena przeliczy się sama', value: 'amount', emoji: e('pieniadze') }] : []), { label: t.priceGr ? 'Zmień Cenę' : 'Ustaw Cenę', description: t.priceGr ? 'Nowa kwota za zamówienie' : 'Ile klient ma zapłacić', value: 'price', emoji: e('metka') }]
        : []),
      ...(ty.project ? [{ label: 'Wyślij Dane Do Płatności', description: 'Numer albo adres do wpłaty', value: 'details', emoji: e('karta') }] : []),
      ...(ty.sellers === false ? [{ label: t.claimedBy ? 'Odprzejmij Ticketa' : 'Przejmij Ticketa', description: t.claimedBy ? 'Wróci do całej ekipy' : 'Zajmiesz się tą sprawą', value: 'claim', emoji: e(t.claimedBy ? 'otwarta' : 'klodka') }] : []),
      { label: 'Wezwij Klienta', description: 'Ping na tickecie i PV', value: 'call', emoji: e('dzwonek') },
      { label: 'Dodaj Osobę', description: 'Zobaczy tego ticketa', value: 'add', emoji: e('plus') },
      { label: 'Usuń Osobę', description: 'Straci dostęp do ticketa', value: 'remove', emoji: e('minus') },
      { label: 'Przekaż Ticketa', description: 'Zajmie się nim ktoś inny', value: 'transfer', emoji: e('zmiana') },
      ...(inneDzialy(t).length ? [{ label: 'Zmień Kategorię', description: 'Ticket trafi do innego działu', value: 'category', emoji: e('folder') }] : []),
      ...(!bezZwrotu(t) && ids.isMod(i.member) ? [{ label: 'Zwrot Dla Klienta', description: 'Kasa wróciła do klienta', value: 'refund', emoji: e('zwrot') }] : []),
    ];
    return i.reply(
      ui.panel({
        title: 'Ustawienia Ticketa',
        blocks: [ui.zaczepka({ body: '**Co** chcesz zrobić z tym __ticketem__?', cta: '**Wybierz** opcję z menu __**poniżej**__!' }, 'ustawienia')],
        rows: [ui.select('tk:opt', 'Wybierz, Co Chcesz Zrobić!', opcje)],
        ephemeral: true,
        footer: 'Ustawienia Ticketa',
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    const ZMIEN = (tresc, rodzaj = 'err') => i.update(ui.forEdit(ODP(tresc, rodzaj)));
    if (v === 'add' || v === 'remove') return i.showModal(ui.modal(`tk:member:${v}`, v === 'add' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'user', label: 'Osoba', type: 'user', maxValues: 1 }]));
    if (v === 'transfer') return i.showModal(ui.modal('tk:transferM', 'Przekaż Ticketa', [{ id: 'user', label: 'Kto Przejmuje?', type: 'user', maxValues: 1 }]));
    if (v === 'claim') {
      const przejmuje = !t.claimedBy;
      await i.deferUpdate();
      const odp = await zmienOpiekuna(i, t, przejmuje);
      return i.editReply(ui.forEdit(odp || ODP(przejmuje ? '**Ticket** jest już __Twój__.' : '**Ticket** jest znowu __wolny__.')));
    }
    if (v === 'call') {
      await i.deferUpdate();
      return i.editReply(ui.forEdit(ODP(await wezwij(i.guild, i.channel, t))));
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
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    }
    if (v === 'refund') return bezZwrotu(t) ? ZMIEN(bezZwrotu(t)) : i.showModal(okienkoZwrotu());
    if (!(ty.order || (ty.project && v === 'details')) || t.realizedAt) return ZMIEN(nieDaSie(t));
    if (v === 'amount' && ty.policz) return i.showModal(ui.modal('tk:amountM', 'Zmień Ilość', [{ id: 'amount', label: 'Ilość', placeholder: 'np. 2', value: String(t.order?.qty || 1), max: 4 }]));
    if (v === 'price') return i.showModal(okienkoCeny(t));
    if (v === 'done') return i.showModal(okienkoZakonczenia(t));
    if (v === 'details') {
      if (!t.priceGr) return i.update(ui.forEdit(brakCeny()));
      const sellerId = czyjeDane(t, i.user.id);
      const zapisane = paydata.zapisane(await paydata.pobierz(i.guildId, sellerId));
      const m = ustawienia.metoda(i.guildId, t.method);
      if (!zapisane.length && !m?.how && ty.project) return ZMIEN(ui.fill(config.texts.donate.noField, { method: ui.code(ustawienia.nazwaMetody(t.method)) }));
      if (!zapisane.length && !m?.how && sellerId !== i.user.id) return ZMIEN(`<@${sellerId}> **nie ma** jeszcze zapisanych __danych do płatności__.`);
      if (!zapisane.length && !m?.how) return i.update(ui.forEdit(brakDanych()));
      const pasuje = paydata.dlaMetody(t.method);
      const wybor = (nazwa, value, emoji, klienta) => ({ label: klienta ? `${nazwa} (Wybór Klienta)` : nazwa, value, emoji: e(emoji) });
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Dane Do Płatności',
            blocks: [ui.zaczepka({ body: `**Klient** chce zapłacić przez ${ui.code(ustawienia.nazwaMetody(t.method))}.`, cta: '**Wybierz** dane z menu __**poniżej**__!' }, 'karta')],
            rows: [ui.select('tk:details', 'Wybierz Dane Do Płatności!', [...(m?.how ? [wybor(m.name, m.id, m.emoji, true)] : []), ...zapisane.filter((p) => !m?.how || p.id !== m.id).map((p) => wybor(metodaPola(t, p).name, p.id, metodaPola(t, p).emoji, p.id === pasuje?.id))])],
            ephemeral: true,
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    }
    return null;
  }

  if (akcja === 'price') return !ty.order || t.realizedAt ? i.reply(ODP(nieDaSie(t), 'err')) : i.showModal(okienkoCeny(t));
  if (akcja === 'done') return !ty.order || t.realizedAt ? i.reply(ODP(nieDaSie(t), 'err')) : i.showModal(okienkoZakonczenia(t));

  if (akcja === 'details') {
    const poszlo = await wyslijDane(i.channel, t, czyjeDane(t, i.user.id), { pole: i.values[0] });
    return i.update(ui.forEdit(poszlo ? ODP('**Dane** do płatności __wysłane__.') : ODP('Tych danych **już nie ma**.', 'err')));
  }

  if (akcja === 'member') return zmienOsoby(i, t, ui.osoby(i, 'user')[0], a1);

  if (akcja === 'transferM') {
    const uid = ui.osoby(i, 'user')[0];
    const m = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (!m || !obsluga(m, t) || uid === t.userId) return i.reply(ODP('Ta osoba **nie obsługuje** tej __kategorii__.', 'err'));
    if (uid === t.claimedBy) return i.reply(ODP('Ta osoba **już się tym** __zajmuje__.', 'err'));
    const stop = await blokadaSprzedawcy(m, t, false);
    if (stop) return i.reply(ODP(stop, 'err'));
    await i.deferReply({ flags: ui.EPH });
    if (!(await przejmij(i, t, uid))) return i.editReply(ui.forReply(ODP('Ktoś **właśnie** zmienił opiekuna tego __ticketa__.', 'err')));
    await i.channel.send(kartaPrzejecia(t, uid, [t.userId, uid]));
    if (czekaNaDane(t)) await wyslijDane(i.channel, t, uid, { ping: false });
    await log(i.guild, 'tickety', 'Ticket Przekazany', [ui.row('Przekazuje', `<@${i.user.id}>`, e('osoba')), ui.row('Przejmuje', `<@${uid}>`, e('support')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
    return i.editReply(ui.forReply(ODP(`**Ticket** przejmuje <@${uid}>.`)));
  }

  // klient zmienił zdanie → nowa ilość po cenie z chwili zakupu (tylko tyle, ile zostało)
  if (akcja === 'amountM') {
    if (!ty.policz || t.realizedAt) return i.reply(ODP(nieDaSie(t), 'err'));
    const w = await ty.policz(t, ui.wartosc(i, 'amount'));
    const stop = w.stop || (w.baseGr ? ustawienia.zaMalo(w.baseGr, ustawienia.metoda(i.guildId, t.method)) : null);
    if (stop) return i.reply(ODP(stop, 'err'));
    await i.deferReply({ flags: ui.EPH });
    t.order.qty = w.qty;
    if (w.fullGr) t.order.fullGr = w.fullGr;
    t.set({ product: w.product, baseGr: w.baseGr, priceGr: ustawienia.zProwizja(w.baseGr, ustawienia.metoda(i.guildId, t.method)) });
    await t.save();
    await nowaKwota(i.guild, i.channel, t, 'Nowa Ilość');
    return i.editReply(ui.forReply(ODP(`**Nowe zamówienie:** ${ui.code(t.product)}`)));
  }

  if (akcja === 'refundM') {
    const stop = !ids.isMod(i.member) ? config.texts.errors.noMod : bezZwrotu(t);
    if (stop) return i.reply(ODP(stop, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const ok = await zwrot(i.guild, t, { by: i.user, powod: ui.clean(ui.wartosc(i, 'powod')), pliki: ui.pliki(i, 'proof') });
    return i.editReply(ui.forReply(ok ? ODP('**Zwrot** jest już __zapisany__.') : ODP(bezZwrotu({ ...t.toObject(), refundedAt: true }), 'err')));
  }

  if (akcja === 'priceM') return zmienCene(i, t, ui.grosze(ui.wartosc(i, 'amount')));

  if (akcja === 'doneM') {
    if (!ty.order || t.realizedAt) return i.reply(ODP(nieDaSie(t), 'err'));
    const gr = ui.grosze(ui.wartosc(i, 'amount'));
    if (!gr) return i.reply(ODP('Wpisz **kwotę** jako liczbę, np. __50.00__.', 'err'));
    if (gr > config.katalog.maxOrder * 100) return i.reply(ODP(ZA_DUZO, 'err')); // literówka nie wpadnie do statystyk
    const metodaId = ui.wartosc(i, 'method') || t.method;
    const pliki = ui.pliki(i, 'proof');
    if (T.proofRequired === true && !pliki.length) return i.reply(ODP('Dodaj **screen** __wpłaty__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const zrobione = await zakoncz(i, t, { priceGr: gr, method: metodaId, pliki });
    return i.editReply(ui.forReply(zrobione ? ODP(`**Zrobione!** Klient ma teraz ${ui.code(ui.trwanie(config.lc.confirmH * H))} na __potwierdzenie__.`) : ODP(nieDaSie(t), 'err')));
  }

  if (akcja === 'move') {
    const nowy = TYPY.get(i.values[0]);
    if (!nowy || nowy.own || ty.own || !ids.categoryId(i.guildId, nowy.category)) return i.update(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    await i.update(ui.forEdit(ODP(`**Nowa kategoria:** ${ui.code(nowy.label)}`)));
    t.type = nowy.id;
    await t.save();
    zapamietaj(t);
    await klodka.zastosuj(i.guild, i.channel, t); // nowy dział = nowa kategoria i nowe osoby z dostępem
    await odswiezPodsumowanie(i.guild, t);
    return i.channel.send(ui.info([ui.row('Nowa Kategoria', ui.code(nowy.label), e('folder'))], { title: 'Zmiana Kategorii', footer: 'Ticket' }));
  }
  return null;
}

// ───────────── /ticket (zamknij, przejmij, dodaj, usun, cena, wezwij) – to samo co przyciski, te same zasady ─────────────
async function zKomendy(i) {
  const sub = i.options.getSubcommand();
  const STOP = (tresc) => i.reply(ODP(tresc, 'err'));
  const t = await zKanalu(i.channelId);
  if (!t) return STOP('To działa tylko na **otwartym** __tickecie__.');
  if (sub === 'zamknij') {
    if (!mozeZamknac(i.member, t)) return STOP(config.texts.errors.noClose);
    if (zarobki.rozliczany(t)) return i.showModal(zarobki.okienko(t, zarobki.moj(t, i.user.id)));
    await i.reply(ODP('**Zamykamy** ten __ticket__.'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.clean(i.options.getString('powod')) });
  }
  if (!obsluga(i.member, t) || (i.user.id === t.userId && !ids.isAdmin(i.member))) return STOP(config.texts.errors.noStaff);
  if (cudzy(i.member, t)) return STOP(`Tym ticketem **zajmuje się** <@${t.claimedBy}>.`);
  if (sub === 'dodaj' || sub === 'usun') return zmienOsoby(i, t, i.options.getUser('osoba').id, sub === 'dodaj' ? 'add' : 'remove');
  if (sub === 'cena') return zmienCene(i, t, ui.grosze(i.options.getString('kwota')));
  if (sub === 'wezwij') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(ODP(await wezwij(i.guild, i.channel, t))));
  }
  // przejmij: wolny ticket → Twój, Twój → znowu wolny
  const przejmuje = !t.claimedBy;
  const stop = przejmuje && (await blokadaSprzedawcy(i.member, t));
  if (stop) return STOP(stop);
  await i.deferReply({ flags: ui.EPH });
  const odp = await zmienOpiekuna(i, t, przejmuje);
  return i.editReply(ui.forReply(odp || ODP(przejmuje ? '**Ticket** jest już __Twój__.' : '**Ticket** jest znowu __wolny__.')));
}

// /zwrot – także dla zamkniętych ticketów (ID ticketa jest na transkrypcie i na PV klienta)
async function zwrotZKomendy(i) {
  const code = ui.clean(i.options.getString('id'));
  const powod = ui.clean(i.options.getString('powod'));
  const t = await Ticket.findOne({ guildId: i.guildId, code });
  const stop = !t ? '**Nie ma** ticketa z takim __ID__.' : ids.swojeKonto(i.member, t.userId) ? config.texts.errors.self : bezZwrotu(t);
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const plik = i.options.getAttachment('screen');
  const ok = await zwrot(i.guild, t, { by: i.user, powod, pliki: plik ? [{ url: plik.url, name: plik.name, size: plik.size }] : [] });
  return i.editReply(ui.forReply(ok ? ODP(`**Zwrot** ${ui.code(ui.zl(t.priceGr))} dla <@${t.userId}> jest już __zapisany__.`) : ODP('To zamówienie jest **już** __zwrócone__.', 'err')));
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
const wyslanyFormularz = (i, typId, refId = '') =>
  zalozZFormularza(i, typId, async () => ({ refId, answers: (typ(typId).questions || []).map((q) => ({ label: q.short || q.label, value: String(ui.wartosc(i, q.id) || '').trim().slice(0, 1000) })) }));

// ───────────── ZDARZENIA ─────────────
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const o = otwarte.get(msg.channelId);
  if (!o) return;
  const klient = msg.author.id === o.userId;
  const ost = ostatniZapis.get(msg.channelId);
  if (ost && ost.klient === klient && Date.now() - ost.at < MIN) return; // nie mielimy bazy przy każdej wiadomości
  ostatniZapis.set(msg.channelId, { klient, at: Date.now() });
  const filtr = { channelId: msg.channelId, status: 'open' };
  if (klient) {
    await Ticket.updateOne(filtr, { lastUserAt: new Date(), remindersSent: 0 });
    // samo „dzięki” po wydaniu zamówienia nie czeka na odpowiedź, ale „nie działa mi to” już tak
    const dzieki = msg.content.length < 40 && /^\W*(dzi[eę]k|dzk|thx|thank|ok|git|super|spoko|pozdro|luz|gg)/i.test(msg.content);
    await Ticket.updateOne({ ...filtr, waitingSince: null, ...(dzieki ? { realizedAt: null } : {}) }, { waitingSince: new Date() });
  } else if (obsluga(msg.member, o)) {
    const t = await Ticket.findOneAndUpdate(filtr, { lastStaffAt: new Date(), waitingSince: null }).lean();
    if (t && !t.firstStaffAt) await Ticket.updateOne({ _id: t._id, firstStaffAt: null }, { firstStaffAt: new Date() });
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
// Auto Naprawa postawiła skasowany kanał od nowa (services/kopia.js) → ticket działa dalej: nowe podsumowanie i ping, że to tutaj
async function przywroc(guild, staryId, ch) {
  const t = await Ticket.findOneAndUpdate(
    { channelId: staryId, $or: [{ status: 'open' }, { closeReason: 'Kanał usunięty' }] },
    { channelId: ch.id, status: 'open', closedAt: null, closedBy: null, closeAt: null, closeReason: '', notifyMsgId: null, notifyDisabled: false, payMsgId: null, confirmMsgId: null },
    { returnDocument: 'after' },
  );
  if (!t) return;
  otwarte.delete(staryId);
  zapamietaj(t);
  const msg = await ch.send(await podsumowanie(guild, t, { ping: true }));
  await msg.pin().catch(() => {});
  await Ticket.updateOne({ _id: t._id }, { summaryId: msg.id });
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
      // zrealizowane → pilnujemy „Potwierdź Odbiór” (przypomnienie, koniec czasu, legitka); gdy klient pisze, że coś nie gra, ticket czeka dłużej
      if (t.realizedAt) {
        if (!t.refundedAt) await lc.pilnuj(guild, ch, t);
        const cisza = teraz - Math.max(t.lastUserAt?.getTime() || 0, t.lastStaffAt?.getTime() || 0, t.realizedAt.getTime());
        if (cisza >= T.autoCloseH * H && !zarobki.czeka(t)) await zaplanujZamkniecie(guild, t, { reason: 'Wszystko załatwione' });
        continue;
      }
      // cisza klienta (obsługa odpisała, klient nie) → przypomnienia → samo zamknięcie; po „Ping” pod danymi do płatności bot nie zamyka sam (kaska mogła już pójść)
      if (t.payPingAt || !t.lastStaffAt || t.lastStaffAt <= t.lastUserAt) continue;
      const cisza = teraz - t.lastStaffAt.getTime();
      // termin minął (także wtedy, gdy bot był wyłączony) → zamykamy; wcześniej jedno przypomnienie na każdy próg
      if (cisza >= T.autoCloseH * H) {
        await zaplanujZamkniecie(guild, t, { reason: 'Brak odpowiedzi klienta' });
        continue;
      }
      const prog = (T.clientRemindH || []).filter((h) => cisza >= h * H).length;
      if (prog > t.remindersSent) {
        const zdanie = ui.quote(`**Halo, jesteś tam?** Ticket zamknie się __sam__ ${ui.ts((t.lastStaffAt.getTime() + T.autoCloseH * H) / 1000)}.`, e('zegar'));
        await ch.send(ui.info([zdanie, '', ui.cta('**Odpisz**, żeby został __otwarty__!')], { title: 'Przypomnienie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Ticket' }));
        const u = await guild.client.users.fetch(t.userId).catch(() => null);
        if (u) await u.send(ui.panel({ title: 'Przypomnienie', blocks: [zdanie], rows: przejdz(t), footer: 'Ticket' })).catch(() => {});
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
  for (const t of await Ticket.find({ status: 'open' }, { channelId: 1, userId: 1, type: 1, sellersIn: 1 }).lean()) zapamietaj(t);
}

module.exports = {
  name: 'tickety', prefix: 'tk', handle, tick, onReady, events: { messageCreate, channelDelete },
  rejestrujTyp, punkt, przywroc, odswiezPodsumowanie, schowajPowiadomienie, zalozZFormularza, pokazFormularz, zaplanujZamkniecie, dosylijDane, wyslijDane, zKanalu, zKomendy, zwrotZKomendy, ZAKUPY,
};
