// 💧 FastBuy™︲TICKETY: menu z kategoriami → formularz → kanał w kategorii działu → przypięte TICKET SUMMARY z awatarem + ping działu nad ramką
// → Close / Settings / Claim (jeden pod drugim) + przyciski modułów (Issue Verdict, Confirm Scammer, Accept Seller…).
// POWIADOMIENIA: nikt nie odpisał przez X min → „Has no one replied to you yet?” z przyciskiem Notify The Team (ping działu albo osoby, która przejęła).
// 🔒 Po „Claim” kanał dostaje kłódkę w nazwie, a pisać mogą tylko klient, osoba przejmująca, dodane osoby i administracja.
// ZAKUPY: cena z prowizją metody (nigdy ponad limit sprzedawcy), dane do płatności jednym kliknięciem, „I Have Paid” klienta.
// LC: Mark As Completed (albo werdykt) → wzór dla klienta → po +rep ticket zamyka się sam (bez +rep po X h: Auto LC przy zakupie).
// Zamknięcie: transkrypt HTML na #transcripts i PV klienta. Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { ChannelType, FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const paydata = require('../services/paydata.js');
const sellers = require('../services/sellers.js');
const klodka = require('../services/klodka.js');
const listy = require('../services/lists.js');
const { ticketChannelName } = require('../style/symbols.js');
const { Ticket, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { metoda, zProwizja } = require('./payments.js');

const { e } = ui;
const T = config.tickets;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── typy ticketów ─────────────
// publiczne z configu + rozszerzane przez moduły:
//   sprawdz(i) → powód odmowy • pokaz(i, pre) → własne okienko • przygotuj(i, v) → dane do ticketu
//   bloki(t, guild), przyciski(t, guild) → sekcje i przyciski w podsumowaniu • poZamknieciu(t, guild)
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get(T.fallback);
const ZAKUPY = T.types.filter((t) => t.order).map((t) => t.id);
// kto obsługuje dany typ = kto widzi jego kategorię (config.ticketCategories → roles)
const obsluga = (member, t) => ids.isAdmin(member) || ids.maRole(member, config.ticketCategories.find((k) => k.key === typ(t.type).category)?.roles || ['admin']);
// ticket przejęty przez kogoś innego → klika tylko ta osoba i administracja
const cudzy = (member, t) => Boolean(T.lockOnClaim && t.claimedBy && t.claimedBy !== member.id && !ids.isAdmin(member));
// kogo pingować: przejęty → ta osoba, zakup u wybranego sprzedawcy → on, reszta → rola działu
function kogoPingowac(guild, t) {
  const osoba = t.claimedBy || t.sellerId;
  if (osoba) return { users: [osoba], roles: [] };
  return { users: [], roles: (typ(t.type).notify || ['admin']).map((k) => ids.roleId(guild.id, k)).filter(Boolean) };
}
const pingTekst = ({ users, roles }) => [...roles.map((r) => `<@&${r}>`), ...users.map((u) => `<@${u}>`)].join(' ');

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { id, userId, type }
const otwarte = new Map();
const ostatniZapis = new Map(); // channelId → { kto: 'client'|'team', at }
const zakladane = new Set(); // kto właśnie zakłada ticket (podwójne kliknięcie nie zrobi dwóch)

// ───────────── PANEL „CREATE TICKET” ─────────────
registry.register('tickets', async () => {
  const tx = config.texts.tickets;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'ticket')],
    rows: [ui.select('tk:type', tx.placeholder, T.types.filter((t) => !t.hidden).map((t) => ({ label: t.label, value: t.id, emoji: e(t.emoji) })))],
    banner: 'tickets',
    footer: 'Create Ticket',
  });
});

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(i, typId) {
  if (!TYPY.has(typId)) return 'This category is **no longer available**. Please select __another one__.';
  if (typId !== 'appeal' && (await listy.naLiscie(i.guildId, i.user.id)))
    return ui.fill(config.texts.errors.blacklisted, { appeals: ids.channelMention(i.guildId, 'appeals', '#appeals') });
  const otw = await Ticket.find({ guildId: i.guildId, userId: i.user.id, status: 'open' }).lean();
  if (otw.length >= T.maxOpen) return `You have **reached the limit** of open tickets: ${otw.map((t) => `<#${t.channelId}>`).join(' ')}`;
  if (typ(typId).order && (await Guild.findOne({ guildId: i.guildId }, { ordersClosed: 1 }).lean())?.ordersClosed) return config.texts.errors.closed;
  if (!ids.categoryId(i.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return typ(typId).sprawdz ? typ(typId).sprawdz(i) : null; // własny warunek typu (np. „jesteś już sprzedawcą”)
}

// formularz pod typ; pre = gotowe wartości (np. sprzedawca z #verified-sellers)
function formularz(typId, pre = {}) {
  const t = typ(typId);
  const pola = (t.questions || []).map((q) => {
    if (q.type === 'method')
      return { id: q.id, label: q.label, type: 'select', placeholder: 'Select a payment method...', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: p.fee ? `${p.fee}% Fee` : undefined })) };
    if (q.type === 'select') return { id: q.id, label: q.label, type: 'select', placeholder: 'Select an option...', required: q.required, options: q.options.map((o) => ({ label: o, value: o, default: pre[q.id] === o })) };
    if (q.type === 'seller') return { id: q.id, label: q.label, type: 'user', placeholder: 'Select a verified seller...', required: q.required, maxValues: 1, value: pre[q.id] };
    if (q.type === 'file') return { id: q.id, label: q.label, type: 'file', required: q.required, maxValues: 10 };
    return { id: q.id, label: q.label, style: q.style, placeholder: q.placeholder, required: q.required, max: q.max, value: pre[q.id] };
  });
  return ui.modal(`tk:form:${typId}`, t.modalTitle || t.label, pola);
}

// otwarcie formularza (z menu ticketów i z innych paneli) – typy „own” mają swój formularz w osobnym module
async function pokazFormularz(i, typId, pre = {}) {
  const b = await blokada(i, typId);
  if (b) return i.reply(ODP(b, 'err'));
  const t = typ(typId);
  return t.pokaz ? t.pokaz(i, pre) : i.showModal(formularz(typId, pre));
}

// wspólna droga każdego formularza: sprawdzenia → „myślę…” → dane → kanał → „Your ticket is ready” (null = ticket nie powstał, osoba już wie dlaczego)
// przygotuj() → { answers, refId, …, cofnij? } (cofnij = posprzątaj dokument, gdy kanału nie da się założyć) albo { stop: komunikat lub gotowy panel }
async function zalozZFormularza(i, typId, przygotuj) {
  const klucz = `${i.guildId}:${i.user.id}`;
  if (zakladane.has(klucz)) {
    await i.reply(ODP('Your ticket is **already being created**. Please wait __a moment__.', 'err'));
    return null;
  }
  zakladane.add(klucz); // od razu, przed pierwszym await – inaczej dwa kliknięcia naraz zrobiłyby dwa tickety
  let cofnij = null;
  try {
    const b = await blokada(i, typId);
    if (b) {
      await i.reply(ODP(b, 'err'));
      return null;
    }
    await i.deferReply({ flags: ui.EPH });
    const { cofnij: c, stop, ...dane } = await przygotuj();
    if (stop) {
      await i.editReply(ui.forEdit(typeof stop === 'string' ? ODP(stop, 'err') : stop));
      return null;
    }
    cofnij = c;
    const wynik = await utworz(i.guild, i.user, typId, dane);
    await i.editReply(ui.forEdit(ODP(`**Your ticket is ready:** <#${wynik.channel.id}>`, 'ok', 'Ticket Created')));
    return wynik;
  } catch (err) {
    await cofnij?.().catch(() => {});
    throw err;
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
    name: ticketChannelName(t.chEmoji || '🎫', klodka.nickKanalu(user.username)),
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
    await ch.delete('Ticket error').catch(() => {});
    throw err;
  }
  otwarte.set(ch.id, { id: String(doc._id), userId: user.id, type: t.id });
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  await doc.save();
  // nikt nie odpisał przez X min → powiadomienie (po restarcie pilnuje tego tick)
  setTimeout(() => sprawdzCzekanie(guild, doc._id).catch((err) => console.error('⚠️ Powiadomienie:', err.message)), T.notifyAfterMin * MIN + 1000).unref?.();
  await log(guild, 'tickety', 'Ticket Opened', [ui.row('Client', kto(user)), ui.row('Ticket ID', ui.code(doc.code)), ui.row('Category', ui.code(t.label)), ui.row('Channel', `<#${ch.id}>`)], { user });
  registry.refreshSoon(guild, 'admin');
  return { ticket: doc, channel: ch };
}

// ───────────── TICKET SUMMARY (przypięta wiadomość) ─────────────
const etykieta = (l) => String(l).replace(/\s*\(optional\)\s*/i, '').replace(/[?:]\s*$/, '').trim();
function kwotaOpis(t) {
  const m = metoda(t.method);
  return `${ui.code(ui.zl(t.priceGr))}${m?.fee ? ` ${ui.code(`incl. ${m.fee}% ${m.name} fee`)}` : ''}`;
}
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const pingi = kogoPingowac(guild, t);
  const klient = [ui.sekcja(e('user'), 'Client Information:'), ui.row('Ping', `<@${t.userId}>`), ui.row('Username', ui.code(t.userTag)), ui.row('User ID', ui.code(t.userId))].join('\n');
  const info = [
    ui.sekcja(e('info'), 'Ticket Information:'),
    ui.row('Ticket ID', ui.code(t.code)),
    ui.row('Category', ui.code(ty.label)),
    ...t.answers.filter((a) => a.value).map((a) => ui.row(etykieta(a.label), /^<[@#][!&]?\d+>$/.test(a.value) ? a.value : ui.code(ui.tnij(a.value, 600)))),
    t.proofs?.length ? ui.row('Evidence', proofy.linki(t.proofs)) : null,
    // cena pojawia się dopiero, gdy jest ustawiona – po wpłacie zmienia się w „Paid”
    ty.order && t.priceGr ? ui.row(t.paidAt || t.realizedAt ? 'Paid' : 'Amount Due', kwotaOpis(t)) : null,
    t.claimedBy ? ui.row('Handled By', `<@${t.claimedBy}>`) : null,
  ];
  const bloki = [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info.filter(Boolean).join('\n')];
  if (ty.bloki) for (const b of await ty.bloki(t, guild)) bloki.push('sep', b);
  const dodatkowe = ty.przyciski ? await ty.przyciski(t, guild) : [];
  return ui.panel({
    title: 'Ticket Summary',
    blocks: bloki,
    rows: [
      ...ui.stack(
        ui.button('tk:close', 'Close Ticket', e('no')),
        ui.button('tk:set', 'Ticket Settings', e('settings')),
        t.claimedBy ? ui.button('tk:claim', 'Unclaim Ticket', e('unlock')) : ui.button('tk:claim', 'Claim Ticket', e('lock')),
      ),
      ...(dodatkowe.length ? [ui.buttons(...dodatkowe)] : []),
    ],
    banner: ty.banner || 'tickets',
    footer: ty.footer || ty.label,
    top: [pingTekst(pingi), `<@${t.userId}>`].filter(Boolean).join(' | '),
    mentions: ping ? { users: [...new Set([t.userId, ...pingi.users])], roles: pingi.roles } : { parse: [] },
  });
}
// nowyBaner: inny dział ma inny baner, więc plik leci od nowa (przy zwykłym odświeżeniu zostaje ten z wiadomości)
async function odswiezPodsumowanie(guild, t, { nowyBaner = false } = {}) {
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.summaryId && (await ch.messages.fetch(t.summaryId).catch(() => null));
  if (!msg) return;
  const p = await podsumowanie(guild, t);
  await msg.edit(nowyBaner ? { ...p, attachments: [] } : ui.forEdit(p)).catch((err) => console.error('⚠️ Podsumowanie ticketu:', err.message));
}

// ───────────── POWIADOMIENIA „HAS NO ONE REPLIED TO YOU YET?” ─────────────
const powiadomienie = (wyslane = false) =>
  ui.info([ui.quote('**Has no one** from our team __replied__ to you yet?', e('bell')), '', ui.cta('**Click** the button __**below**__ and we will **notify** them.')], {
    title: 'Notification',
    rows: ui.stack(ui.button('tk:notify', wyslane ? 'Team Notified' : 'Notify The Team', e('bell'), 'gray', wyslane)),
  });
// klient czeka za długo → pokaż powiadomienie (jedno naraz)
async function sprawdzCzekanie(guild, ticketId, ch) {
  const t = await Ticket.findOne({ _id: ticketId, status: 'open' });
  if (!t || t.notifyMsgId || t.closeAt || t.realizedAt || !t.waitingSince) return;
  if (Date.now() - t.waitingSince.getTime() < (t.lastStaffAt ? T.notifyAgainMin : T.notifyAfterMin) * MIN) return;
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
async function zaplanujZamkniecie(guild, t, { by, reason = '', delaySec = T.closeDelaySec } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', closeAt: null }, { closeAt, closedBy: by || null, closeReason: reason });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  if (ch)
    await ch
      .send(ui.info([ui.quote(`**This ticket will close** ${ui.ts(closeAt)}. Thank you for choosing ${ui.marka()}.`, e('lock')), reason ? `\n${ui.row('Reason', ui.code(reason))}` : null], { title: 'Closing Ticket', footer: 'Closing Ticket' }))
      .catch(() => {});
  if (delaySec <= 600) setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000).unref?.();
  return true;
}

// sekcje „Ticket Information / Purchase Information” (PV klienta i #transcripts)
function sekcjeTranskryptu(t, ty, { dlaZespolu = false } = {}) {
  const bloki = [
    [
      ui.sekcja(e('info'), 'Ticket Information:'),
      ui.row('Ticket ID', ui.code(t.code)),
      dlaZespolu ? ui.row('Client', `<@${t.userId}> ${ui.code(t.userTag)}`) : null,
      ui.row('Category', ui.code(ty.label)),
      ui.row('Closed', ui.ts(t.closedAt, 'f')),
      dlaZespolu && t.claimedBy ? ui.row('Handled By', `<@${t.claimedBy}>`) : null,
      t.closeReason && !t.realizedAt ? ui.row('Reason', ui.code(t.closeReason)) : null, // po udanym zakupie powód jest oczywisty
    ],
  ];
  if (t.realizedAt && ty.order) bloki.push([ui.sekcja(e('bag'), 'Purchase Information:'), ui.row('Product', ui.code(t.product || ty.label)), ui.row('Paid', ui.code(ui.zl(t.priceGr))), ui.row('Payment Method', ui.code(metoda(t.method)?.name || t.method || '—'))]);
  return bloki.flatMap((b, n) => [...(n ? ['sep'] : []), b.filter(Boolean).join('\n')]);
}

async function zamknij(guild, ticketId) {
  const t = await Ticket.findOneAndUpdate({ _id: ticketId, status: 'open' }, { status: 'closed', closedAt: new Date() }, { new: true });
  if (!t) return; // ktoś był szybszy
  otwarte.delete(t.channelId);
  ostatniZapis.delete(t.channelId);
  const ty = typ(t.type);
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  let plik = null;
  let ileWiadomosci = 0;
  const nazwaPliku = `transcript-${t.code}.html`;
  if (ch) {
    const wiadomosci = await fetchAllMessages(ch).catch(() => []);
    ileWiadomosci = wiadomosci.length;
    const html = renderTranscript({ guild, channel: ch, messages: wiadomosci, t: t.toObject(), categoryLabel: ty.label });
    plik = () => ({ attachment: Buffer.from(html, 'utf8'), name: nazwaPliku });
  }
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  await log(
    guild,
    'tickety',
    'Ticket Closed',
    [
      ui.row('Ticket ID', ui.code(t.code)),
      ui.row('Category', ui.code(ty.label)),
      ui.row('Client', kto(user || { id: t.userId, tag: t.userTag })),
      t.claimedBy ? ui.row('Handled By', `<@${t.claimedBy}>`) : null,
      ui.row('Closed By', t.closedBy ? `<@${t.closedBy}>` : ui.code('System')),
      t.closeReason ? ui.row('Reason', ui.code(t.closeReason)) : null,
      ui.row('Messages', ui.code(ileWiadomosci)),
    ],
    { user },
  );
  const karta = (opcje) => {
    const p = ui.panel({ ...opcje, after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript' });
    if (plik) p.files = [...(p.files || []), plik()];
    return p;
  };
  // #transcripts: karta + plik HTML pod ramką
  const kanalTr = ids.channelId(guild.id, 'transcripts');
  const tr = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (tr) await tr.send(karta({ title: 'Transcript', blocks: sekcjeTranskryptu(t, ty, { dlaZespolu: true }), footer: 'Transcripts' })).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  if (user)
    await user
      .send(karta({ title: 'Ticket Closed', blocks: [ui.quote(`**Your ticket** has been __closed__. Thank you for choosing ${ui.marka()}.`, e('ok')), 'sep', ...sekcjeTranskryptu(t, ty)], footer: 'Ticket Closed' }))
      .catch(() => {});
  if (ty.poZamknieciu) await ty.poZamknieciu(t, guild).catch((err) => console.error('⚠️ Po zamknięciu:', err.message));
  await require('./summons.js').anulujTicketu(guild, t).catch((err) => console.error('⚠️ Wezwania ticketu:', err.message));
  registry.refreshSoon(guild, 'admin');
  if (ch) await ch.delete(`${config.name} – ticket closed`).catch(() => {});
}

// ───────────── PŁATNOŚĆ ─────────────
// karta „Payment Details” na tickecie (dane sprzedawcy z Seller Panel)
// dane pasujące do metody wybranej przez klienta podpisujemy jej nazwą (np. PSC, a nie „Other”)
const metodaPola = (t, pole) => (pole.payments.includes(t.method) && metoda(t.method)) || { name: pole.nazwa, emoji: pole.emoji };
const kartaPlatnosci = (t, pole, dane) =>
  ui.panel({
    title: 'Payment Details',
    blocks: [
      [
        ui.quote('**Please send** your payment using the __details below__.', e('money')),
        '',
        ui.row('Method', ui.code(metodaPola(t, pole).name), e(metodaPola(t, pole).emoji)),
        ui.row('Details', ui.code(dane)),
        t.priceGr ? ui.row('Amount', kwotaOpis(t)) : null,
        ui.row('Reference', ui.code(t.code)),
        '',
        ui.cta('**Click** the button __**below**__ once you have **paid**.'),
      ].filter((x) => x !== null).join('\n'),
    ],
    rows: [ui.buttons(ui.button('tk:paid', 'I Have Paid', e('ok')))],
    banner: 'payments',
    footer: 'Payment Details',
    top: `<@${t.userId}>`,
    mentions: { users: [t.userId] },
  });

// ───────────── PROŚBA O LEGIT CHECK (po zakupie i po werdykcie) ─────────────
async function prosbaOLc(guild, ch, t, { wzor, zdanie, dm = true }) {
  const lcKanal = ids.channelMention(guild.id, 'lc', '#legit-checks');
  const karta = (tresc, opcje = {}) =>
    ui.panel({
      title: 'Legit Check',
      blocks: [ui.quote(tresc, e('legit')), 'sep', `${ui.sekcja(e('pencil'), 'Format:')}\n\`\`\`${wzor}\`\`\``, 'sep', ui.cta(`**Send** the format on ${lcKanal} and this ticket will __close__.`)],
      footer: 'Legit Check',
      ...opcje,
    });
  await ch.send(karta(`${zdanie} Please **confirm** it with a **__legit check__**.`, { banner: 'lc', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  await ch.send({ content: wzor, allowedMentions: { parse: [] } }); // goły tekst – łatwo skopiować na telefonie
  if (!dm) return;
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(karta(`${zdanie} We would appreciate your **__legit check__**.`)).catch(() => {});
}

// ───────────── MARK AS COMPLETED ─────────────
// sprzedawca = osoba, która obsługuje ticket (administracja może kliknąć za nią, ale sprzedaż i LC zostają u sprzedawcy)
const sprzedawcaTicketu = (t, userId) => t.claimedBy || userId;
const okienkoZakonczenia = (t, userId) => {
  const kwota = t.priceGr ? (t.priceGr / 100).toFixed(2) : '';
  const moj = sprzedawcaTicketu(t, userId) === userId;
  return ui.modal('tk:doneM', 'Mark As Completed', [
    { id: 'product', label: 'What Did The Client Buy?', placeholder: 'e.g. Discord Nitro', value: t.product, max: 100 },
    { id: 'amount', label: `Amount Paid By The Client (${config.currency})`, placeholder: 'e.g. 20.00', value: kwota, max: 12 },
    { id: 'method', label: 'Payment Method', type: 'select', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === t.method })) },
    { id: 'profit', label: `${moj ? 'Your' : "Seller's"} Profit (${config.currency})`, placeholder: 'e.g. 5.00', value: kwota, max: 12 },
    { id: 'proof', label: T.proofRequired ? 'Evidence' : 'Evidence (Optional)', type: 'file', required: T.proofRequired === true, maxValues: 5 },
  ]);
};
// pola ticketu po zakończeniu (zakup albo werdykt) – od teraz ticket czeka już tylko na legit check
const zakonczony = (userId) => ({ realizedAt: new Date(), realizedBy: userId, lcDueAt: new Date(Date.now() + T.autoLcH * H), waitingSince: null });
// zakup zakończony → sprzedaż do rozliczeń, rangi klienta, prośba o LC z gotowym wzorem
async function zakoncz(i, t, { product, priceGr, method, profitGr, pliki }) {
  const guild = i.guild;
  const sellerId = sprzedawcaTicketu(t, i.user.id);
  const sprzedawca = sellerId === i.user.id ? i.user : (await guild.client.users.fetch(sellerId).catch(() => null)) || i.user;
  t.set({ product, priceGr, method, profitGr, ...zakonczony(sellerId) });
  await (t.claimedBy ? t.save() : przejmij(i, t, i.user.id));
  const proofs = await proofy.zapisz(guild, 'Purchase Evidence', [ui.row('Ticket ID', ui.code(t.code)), ui.row('Seller', `<@${sellerId}>`), ui.row('Client', `<@${t.userId}>`), ui.row('Product', ui.code(product)), ui.row('Amount', ui.code(ui.zl(priceGr)))], pliki, { user: sprzedawca });
  // opłata serwera do rozliczenia + rangi klienta za wydaną kwotę – nadają się same
  await sellers.zapiszSprzedaz(guild, sellerId, t, { proofs }).catch((err) => console.error('⚠️ Sprzedaż:', err.message));
  await require('./client.js').nadajRangi(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  await prosbaOLc(guild, i.channel, t, { wzor: require('./lc.js').wzorDla(sprzedawca.username, t), zdanie: '**Your purchase** is __complete__.' });
  await log(guild, 'tickety', 'Purchase Completed', [ui.row('Product', ui.code(product)), ui.row('Amount', ui.code(ui.zl(priceGr))), ui.row('Method', ui.code(metoda(method)?.name || method || '—')), ui.row('Seller', `<@${sellerId}>`), ui.row('Client', `<@${t.userId}>`), proofs.length ? ui.row('Evidence', proofy.linki(proofs)) : null, sellerId === i.user.id ? null : ui.row('Completed By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code))], { user: sprzedawca });
  return odswiezPodsumowanie(guild, t);
}

// ───────────── CLAIM / UNCLAIM ─────────────
async function przejmij(i, t, naKogo) {
  t.claimedBy = naKogo;
  if (naKogo) {
    t.set({ lastStaffAt: new Date(), waitingSince: null });
    ostatniZapis.delete(t.channelId); // następna wiadomość klienta liczy się od razu (nawet napisana sekundę później)
  }
  await t.save();
  if (naKogo) await schowajPowiadomienie(i.channel, t);
  await klodka.zastosuj(i.guild, i.channel, t, typ(t.type).chEmoji);
  await odswiezPodsumowanie(i.guild, t);
}
const kartaPrzejecia = (t, uid, pingi = [t.userId]) =>
  ui.info([ui.quote(`<@${uid}> is now **handling** your __ticket__.`, e('support'))], { title: 'Ticket Claimed', footer: 'Ticket Claimed', top: pingi.map((x) => `<@${x}>`).join(' '), mentions: { users: pingi } });

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');

  // menu „Create Ticket”
  if (akcja === 'type') {
    await pokazFormularz(i, i.values[0]);
    return registry.reset(i, 'tickets');
  }
  // skrót do formularza z innych paneli (regulamin → support, wynik wyszukiwania → purchase u tego sprzedawcy)
  if (akcja === 'open') return pokazFormularz(i, a1, a2 ? { seller: a2 } : {});
  if (akcja === 'form') return wyslanyFormularz(i, a1);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('This ticket is **already closed**.', 'err'));
  const ty = typ(t.type);
  const autor = i.user.id === t.userId;
  const czyObsluga = obsluga(i.member, t) && (!autor || ids.isAdmin(i.member)); // na własnym tickecie nikt (poza administracją) nie jest obsługą
  const BRAK = () => i.reply(ODP(config.texts.errors.noStaff, 'err'));
  const zajety = () => i.reply(ODP(`This ticket is **handled** by <@${t.claimedBy}>.`, 'err', 'Ticket Claimed'));

  // ── zamykanie: niezakończony zakup → pytanie, reszta → powód
  if (akcja === 'close') {
    if (!czyObsluga && !autor) return BRAK();
    if (!autor && cudzy(i.member, t)) return zajety();
    if (ty.order && !t.realizedAt && czyObsluga)
      return i.reply(
        ui.panel({
          title: 'Close Ticket',
          blocks: [ui.quote('**Has this purchase** been __completed__?', e('question'))],
          rows: [ui.buttons(ui.button('tk:closeYes', 'Yes, Completed', e('ok')), ui.button('tk:closeNo', 'No, Close Ticket', e('no')))],
          ephemeral: true,
          footer: 'Close Ticket',
        }),
      );
    return i.showModal(ui.modal('tk:closeM', 'Close Ticket', [{ id: 'reason', label: 'Reason (Optional)', placeholder: 'e.g. Issue resolved', required: false, max: 200 }]));
  }
  if (akcja === 'closeNo') {
    if (!czyObsluga && !autor) return BRAK();
    return i.showModal(ui.modal('tk:closeM', 'Close Ticket', [{ id: 'reason', label: 'Reason', placeholder: 'e.g. The client has cancelled', max: 200 }]));
  }
  if (akcja === 'closeM') {
    if (!czyObsluga && !autor) return BRAK();
    await i.reply(ODP('**The ticket** is being __closed__.', 'ok', 'Close Ticket'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.wartosc(i, 'reason') || (autor && !czyObsluga ? 'Closed by the client' : '') });
  }

  // ── powiadom zespół (autor ticketu)
  if (akcja === 'notify') {
    if (!autor && !t.members.includes(i.user.id)) return i.reply(ODP('Only the **ticket author** can use this button.', 'err'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(kiedy / 1000) }), 'err'));
    t.set({ teamPingedAt: new Date(), notifyDisabled: true });
    await t.save();
    await i.update(ui.forEdit(powiadomienie(true)));
    const pingi = kogoPingowac(i.guild, t);
    const ping = pingTekst(pingi) && (await i.channel.send({ content: pingTekst(pingi), allowedMentions: pingi }).catch(() => null));
    if (ping) setTimeout(() => ping.delete().catch(() => {}), 5000).unref?.(); // ping robi swoje i znika
    for (const uid of pingi.users) {
      const u = await i.client.users.fetch(uid).catch(() => null);
      if (u) await u.send(ui.panel({ title: 'Client Waiting', small: true, blocks: [ui.quote(`<@${t.userId}> is **waiting** for your reply in <#${t.channelId}>.`, e('bell'))], footer: 'Notification' })).catch(() => {});
    }
    await log(i.guild, 'tickety', 'Team Notified', [ui.row('Client', `<@${t.userId}>`), ui.row('Ticket ID', ui.code(t.code)), ui.row('Channel', `<#${t.channelId}>`)], { user: i.user });
    return i.followUp(ODP('**Our team** has been __notified__.', 'ok', 'Notification')).catch(() => {});
  }

  // ── klient: „I Have Paid” pod danymi do płatności
  if (akcja === 'paid') {
    if (!autor) return i.reply(ODP('Only the **client** can use this button.', 'err'));
    if (t.paidAt) return i.reply(ODP('This payment is **already confirmed**.', 'info', 'Payment'));
    // jedno zgłoszenie = jedna karta dla sprzedawcy (kolejne dopiero po ponownym wysłaniu danych do płatności)
    const r = await Ticket.updateOne({ _id: t._id, paidClaimAt: null }, { paidClaimAt: new Date() });
    if (!r.modifiedCount) return i.reply(ODP('You have **already reported** this payment. The seller will __confirm__ it shortly.', 'info', 'Payment'));
    await i.reply(ODP('**Thank you.** The seller will __confirm__ your payment shortly.', 'ok', 'Payment'));
    const kogo = t.claimedBy || t.realizedBy;
    return i.channel.send(
      ui.info([ui.quote(`<@${t.userId}> has **sent** the payment${t.priceGr ? `: ${ui.code(ui.zl(t.priceGr))}` : ''}.`, e('money')), '', ui.cta('**Click** the button __**below**__ once it has **arrived**.')], {
        title: 'Payment Sent',
        rows: [ui.buttons(ui.button('tk:received', 'Confirm Payment', e('ok'), 'green'))],
        footer: 'Payment',
        top: kogo ? `<@${kogo}>` : undefined,
        mentions: { users: kogo ? [kogo] : [] },
      }),
    );
  }

  // od tego miejsca – tylko obsługa, a przy przejętym tickecie tylko osoba przejmująca i administracja
  if (!czyObsluga) return BRAK();
  if (cudzy(i.member, t)) return zajety();

  if (akcja === 'closeYes') return i.showModal(okienkoZakonczenia(t, i.user.id));

  if (akcja === 'claim') {
    const przejmuje = !t.claimedBy;
    const blok = przejmuje && ty.order ? await sellers.blokadaLimitu(i.guild, i.member) : null;
    if (blok) return i.reply(ODP(blok, 'err'));
    await i.deferUpdate();
    await przejmij(i, t, przejmuje ? i.user.id : null);
    await log(i.guild, 'tickety', przejmuje ? 'Ticket Claimed' : 'Ticket Unclaimed', [ui.row(przejmuje ? 'Claimed By' : 'Released By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code)), ui.row('Client', `<@${t.userId}>`)], { user: i.user });
    return i.channel.send(przejmuje ? kartaPrzejecia(t, i.user.id) : ui.info([ui.quote('**This ticket** is __available__ again.', e('unlock'))], { title: 'Ticket Unclaimed', footer: 'Ticket Unclaimed' }));
  }

  if (akcja === 'set') {
    const opcje = [
      ...(ty.order && !t.realizedAt
        ? [{ label: 'Set Price', value: 'price', emoji: e('money') }, { label: 'Send Payment Details', value: 'details', emoji: e('card') }, { label: 'Mark As Completed', value: 'done', emoji: e('ok') }]
        : []),
      { label: 'Summon A Person', value: 'summon', emoji: e('whistle') },
      { label: 'Add Member', value: 'add', emoji: e('plus') },
      { label: 'Remove Member', value: 'remove', emoji: e('leave') },
      { label: 'Transfer Ticket', value: 'transfer', emoji: e('handshake') },
      ...(ty.own || t.refId ? [] : [{ label: 'Change Category', value: 'category', emoji: e('folder') }]),
    ];
    return i.reply(
      ui.panel({
        title: 'Ticket Settings',
        blocks: [ui.zaczepka({ body: '**What would you like** to change in this __ticket__?', cta: '**Select** an option from the menu __**below**__.' }, 'settings')],
        rows: [ui.select('tk:opt', 'Select an option...', opcje)],
        ephemeral: true,
        footer: 'Ticket Settings',
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    const USTAWIENIA = (tresc, rodzaj = 'err') => i.update(ui.forEdit(ODP(tresc, rodzaj, 'Ticket Settings')));
    if (v === 'add' || v === 'remove') return i.showModal(ui.modal(`tk:member:${v}`, v === 'add' ? 'Add Member' : 'Remove Member', [{ id: 'user', label: 'Member', type: 'user', maxValues: 1 }]));
    if (v === 'transfer') return i.showModal(ui.modal('tk:transferM', 'Transfer Ticket', [{ id: 'user', label: 'New Handler', type: 'user', maxValues: 1 }]));
    if (v === 'summon') return require('./summons.js').pokazOkienko(i, t);
    if (v === 'category') {
      const lista = [...TYPY.values()].filter((x) => x.id !== t.type && !x.own && !x.przyciski);
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Change Category',
            blocks: [ui.zaczepka({ body: '**Where** should this ticket be __moved__?', cta: '**Select** a category from the menu __**below**__.' }, 'folder')],
            rows: [ui.select('tk:move', 'Select a category...', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))],
            ephemeral: true,
            footer: 'Ticket Settings',
          }),
        ),
      );
    }
    if (!ty.order) return USTAWIENIA('This option is available only in __purchase__ tickets.');
    if (t.realizedAt) return USTAWIENIA('This purchase is **already completed**.');
    if (v === 'price') return i.showModal(ui.modal('tk:priceM', 'Set Price', [{ id: 'amount', label: `Price (${config.currency}, Without Fees)`, placeholder: 'e.g. 20.00', value: t.baseGr ? (t.baseGr / 100).toFixed(2) : '', max: 12 }]));
    if (v === 'done') return i.showModal(okienkoZakonczenia(t, i.user.id));
    if (v === 'details') {
      const sellerId = sprzedawcaTicketu(t, i.user.id);
      const zapisane = paydata.zapisane(await paydata.pobierz(i.guildId, sellerId));
      if (!zapisane.length && sellerId !== i.user.id) return USTAWIENIA(`<@${sellerId}> has **no saved** payment details __yet__.`);
      if (!zapisane.length)
        return i.update(
          ui.forEdit(
            ui.panel({
              title: 'Payment Details',
              blocks: [ui.zaczepka({ body: 'You have **no saved** payment details __yet__.', cta: '**Click** the button __**below**__ to **add** them.' }, 'card')],
              rows: [ui.buttons(ui.button('sp:data', 'Add Payment Details', e('pencil')))],
              ephemeral: true,
              footer: 'Ticket Settings',
            }),
          ),
        );
      const pasuje = paydata.dlaMetody(t.method);
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Payment Details',
            blocks: [ui.zaczepka({ body: `**The client** has chosen ${ui.code(metoda(t.method)?.name || '—')}. Which details should be __sent__?`, cta: '**Select** the details from the menu __**below**__.' }, 'card')],
            rows: [ui.select('tk:details', 'Select payment details...', zapisane.map((p) => ({ label: p.id === pasuje.id ? `${metodaPola(t, p).name} (Client's Choice)` : p.nazwa, value: p.id, emoji: e(metodaPola(t, p).emoji) })))],
            ephemeral: true,
            footer: 'Ticket Settings',
          }),
        ),
      );
    }
    return null;
  }

  if (akcja === 'details') {
    const pole = paydata.pole(i.values[0]);
    const d = await paydata.pobierz(i.guildId, sprzedawcaTicketu(t, i.user.id));
    if (!pole || !d?.[pole.id]) return i.update(ui.forEdit(ODP('These details are **no longer saved**.', 'err')));
    await i.channel.send(kartaPlatnosci(t, pole, d[pole.id]));
    await Ticket.updateOne({ _id: t._id }, { paidClaimAt: null });
    return i.update(ui.forEdit(ODP('**The payment details** have been __sent__.', 'ok', 'Payment Details')));
  }

  if (akcja === 'received') {
    const KARTA = (tresc) => i.update(ui.forEdit(ui.info([ui.quote(tresc, e('ok'))], { title: 'Payment Confirmed', footer: 'Payment' })));
    if (t.paidAt) return KARTA('This payment is **already confirmed**.');
    t.paidAt = new Date();
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await KARTA(`<@${i.user.id}> has **confirmed** the payment${t.priceGr ? `: ${ui.code(ui.zl(t.priceGr))}` : ''}.`);
    return log(i.guild, 'finanse', 'Client Payment', [ui.row('Client', `<@${t.userId}>`), t.priceGr ? ui.row('Amount', ui.code(ui.zl(t.priceGr))) : null, ui.row('Method', ui.code(metoda(t.method)?.name || '—')), ui.row('Confirmed By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code))], { user: i.user });
  }

  if (akcja === 'member') {
    const uid = ui.osoby(i, 'user')[0];
    if (!uid) return i.reply(ODP('Please **select** a __member__.', 'err'));
    if (uid === t.userId) return i.reply(ODP('This person is the **ticket author**.', 'err'));
    if (a1 === 'remove' && !t.members.includes(uid)) return i.reply(ODP('This person **is not** a member of this __ticket__.', 'err'));
    t.members = a1 === 'add' ? [...new Set([...t.members, uid])] : t.members.filter((x) => x !== uid);
    await t.save();
    await klodka.zastosuj(i.guild, i.channel, t, ty.chEmoji);
    await i.channel.send(
      a1 === 'add'
        ? ui.info([ui.quote(`<@${uid}> has been **added** to this __ticket__.`, e('plus'))], { title: 'Member Added', top: `<@${uid}>`, mentions: { users: [uid] }, footer: 'Ticket Settings' })
        : ui.info([ui.quote(`<@${uid}> has been **removed** from this __ticket__.`, e('leave'))], { title: 'Member Removed', footer: 'Ticket Settings' }),
    );
    return i.reply(ODP(a1 === 'add' ? '**Member** __added__.' : '**Member** __removed__.', 'ok', 'Ticket Settings'));
  }

  if (akcja === 'transferM') {
    const uid = ui.osoby(i, 'user')[0];
    const m = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (!m || !obsluga(m, t) || uid === t.userId) return i.reply(ODP('The ticket can only be transferred to a **team member** of this __category__.', 'err'));
    if (uid === t.claimedBy) return i.reply(ODP('This person is **already handling** the ticket.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await przejmij(i, t, uid);
    await i.channel.send(kartaPrzejecia(t, uid, [t.userId, uid]));
    await log(i.guild, 'tickety', 'Ticket Transferred', [ui.row('Transferred By', `<@${i.user.id}>`), ui.row('New Handler', `<@${uid}>`), ui.row('Ticket ID', ui.code(t.code))], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`**Ticket transferred** to <@${uid}>.`, 'ok', 'Ticket Settings')));
  }

  if (akcja === 'priceM') {
    if (t.realizedAt) return i.reply(ODP('This purchase is **already completed**.', 'err'));
    const gr = ui.grosze(ui.wartosc(i, 'amount'));
    if (!gr) return i.reply(ODP('Please enter the **price** as a number, e.g. __20.00__.', 'err'));
    const ponad = await sellers.ponadLimit(i.guild, t.claimedBy || i.user.id, gr);
    if (ponad) return i.reply(ODP(ponad, 'err'));
    t.set({ baseGr: gr, priceGr: zProwizja(gr, metoda(t.method)) });
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote('**The price** for your __purchase__ is ready.', e('money')), '', ui.row('Amount Due', kwotaOpis(t))], { title: 'Price', footer: 'Price', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
    return i.reply(ODP(`**Price set:** ${kwotaOpis(t)}`, 'ok', 'Ticket Settings'));
  }

  if (akcja === 'doneM') {
    if (!ty.order) return i.reply(ODP('This option is available only in __purchase__ tickets.', 'err'));
    if (t.realizedAt) return i.reply(ODP('This purchase is **already completed**.', 'err'));
    const product = String(ui.wartosc(i, 'product') || '').replace(/[[\]`\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const gr = ui.grosze(ui.wartosc(i, 'amount'));
    const profit = ui.grosze(ui.wartosc(i, 'profit'));
    if (!product) return i.reply(ODP('Please enter the **product**, e.g. __Discord Nitro__.', 'err'));
    if (!gr) return i.reply(ODP('Please enter the **amount** as a number, e.g. __20.00__.', 'err'));
    if (profit === null) return i.reply(ODP('Please enter your **profit** as a number, e.g. __5.00__.', 'err'));
    if (profit > gr) return i.reply(ODP('Your **profit** cannot be higher than the __amount paid__.', 'err'));
    const pliki = ui.pliki(i, 'proof');
    if (T.proofRequired === true && !pliki.length) return i.reply(ODP('Please attach your **evidence**.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await zakoncz(i, t, { product, priceGr: gr, method: ui.wartosc(i, 'method') || t.method, profitGr: profit, pliki });
    return i.editReply(ui.forEdit(ODP('**Purchase completed.** The client has received the __legit check__ format.', 'ok', 'Purchase Completed')));
  }

  if (akcja === 'move') {
    const nowy = TYPY.get(i.values[0]);
    if (!nowy || !ids.categoryId(i.guildId, nowy.category)) return i.update(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    await i.update(ui.forEdit(ODP(`**Ticket moved** to ${ui.code(nowy.label)}.`, 'ok', 'Ticket Settings')));
    t.type = nowy.id;
    await t.save();
    otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
    await i.channel.setParent(ids.categoryId(i.guildId, nowy.category), { lockPermissions: false }).catch(() => {});
    await klodka.zastosuj(i.guild, i.channel, t, nowy.chEmoji); // nowy dział = nowe osoby z dostępem
    await odswiezPodsumowanie(i.guild, t, { nowyBaner: true });
    return i.channel.send(ui.info([ui.quote(`<@${i.user.id}> has **moved** this ticket to ${ui.code(nowy.label)}.`, e('folder'))], { title: 'Category Changed', footer: 'Ticket Settings' }));
  }
  return null;
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
async function wyslanyFormularz(i, typId) {
  const ty = typ(typId);
  const pytania = ty.questions || [];
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const zTypem = (rodzaj) => pytania.find((q) => q.type === rodzaj);
  // metoda płatności, kwoty i sprzedawca – sprawdzamy, zanim powstanie kanał
  const m = zTypem('method') && metoda(v(zTypem('method').id));
  if (zTypem('method') && !m) return i.reply(ODP('Please select a **payment method** from the __list__.', 'err'));
  for (const q of pytania.filter((x) => x.type === 'amount')) if (!ui.grosze(v(q.id))) return i.reply(ODP('Please enter the **amount** as a number, e.g. __20__.', 'err'));
  const sellerId = (zTypem('seller') && ui.osoby(i, zTypem('seller').id)[0]) || null;
  if (sellerId) {
    const blad = await bladSprzedawcy(i, sellerId, ui.grosze(v('budget')));
    if (blad) return i.reply(blad);
  }
  return zalozZFormularza(i, typId, async () => {
    const answers = pytania
      .filter((q) => q.type !== 'file')
      .map((q) => ({ label: q.short || q.label, value: q.type === 'method' ? m.name : q.type === 'seller' ? (sellerId ? `<@${sellerId}>` : '') : q.type === 'amount' ? ui.zl(ui.grosze(v(q.id))) : v(q.id).slice(0, 1000) }));
    const plikowe = zTypem('file');
    const proofs = plikowe ? await proofy.zapisz(i.guild, ty.label, [ui.row('Client', kto(i.user))], ui.pliki(i, plikowe.id), { user: i.user }) : [];
    const dane = { answers, proofs, ...(ty.order ? { product: v('item').slice(0, 200), budget: v('budget'), method: m?.id || '', sellerId } : {}) };
    return ty.przygotuj ? { ...dane, ...(await ty.przygotuj(i, v)) } : dane;
  });
}
// wybrany sprzedawca musi być zweryfikowany, dostępny i mieć wystarczający limit (inaczej: od razu przycisk „Check This Seller”)
async function bladSprzedawcy(i, sellerId, budzet) {
  if (sellerId === i.user.id) return ODP('You **cannot buy** from __yourself__.', 'err');
  const s = await sellers.aktywny(i.guildId, sellerId);
  if (!s)
    return ui.panel({
      title: 'Attention',
      blocks: [ui.quote(`<@${sellerId}> **is not** a verified seller. Request a __seller check__ before you pay.`, e('warn'))],
      rows: [ui.buttons(ui.button(`ck:new:${sellerId}`, 'Check This Seller', e('search')))],
      ephemeral: true,
      color: ui.KOLORY.err,
      footer: 'Seller Check',
    });
  const member = await i.guild.members.fetch(sellerId).catch(() => null);
  if (member && ids.maRole(member, ['vacation'])) return ODP(`<@${sellerId}> is currently **on vacation**. Please select __another seller__.`, 'err');
  const ponad = budzet ? await sellers.ponadLimit(i.guild, sellerId, budzet) : null;
  return ponad ? ODP(ponad, 'err') : null;
}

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
    await Ticket.updateOne({ ...filtr, waitingSince: null }, { waitingSince: new Date() });
  } else if (obsluga(msg.member, { type: o.type })) {
    const t = await Ticket.findOneAndUpdate(filtr, { lastStaffAt: new Date(), waitingSince: null }).lean();
    await schowajPowiadomienie(msg.channel, t);
  }
}
async function channelDelete(ch) {
  if (!otwarte.has(ch.id)) return;
  otwarte.delete(ch.id);
  await Ticket.updateOne({ channelId: ch.id, status: 'open' }, { status: 'closed', closedAt: new Date(), closeReason: 'Channel deleted' });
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
        otwarte.delete(t.channelId);
        await Ticket.updateOne({ _id: t._id }, { status: 'closed', closedAt: new Date(), closeReason: 'Channel deleted' });
        continue;
      }
      if (!ch) continue;
      // zakończone, a klient nie wystawił LC: zakup → Auto LC, sprawdzenie sprzedawcy → po prostu zamykamy
      if (t.realizedAt) {
        if (!t.lcDone && t.lcDueAt && t.lcDueAt.getTime() <= teraz) {
          if (typ(t.type).order) await require('./lc.js').autoLc(guild, t);
          else await zaplanujZamkniecie(guild, t, { reason: 'Completed' });
        }
        continue;
      }
      await sprawdzCzekanie(guild, t._id, ch);
      // „Team Notified” → po cooldownie przycisk wraca
      if (t.notifyDisabled && t.notifyMsgId && t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN <= teraz) {
        const m = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
        if (m) await m.edit(ui.forEdit(powiadomienie())).catch(() => {});
        await Ticket.updateOne({ _id: t._id }, { notifyDisabled: false });
      }
      // cisza klienta (zespół odpisał, klient nie) → przypomnienia → samo zamknięcie; opłacony zakup czeka na sprzedawcę, nie na klienta
      if (t.paidAt || !t.lastStaffAt || t.lastStaffAt <= t.lastUserAt) continue;
      const cisza = teraz - t.lastStaffAt.getTime();
      // termin minął (także wtedy, gdy bot był wyłączony) → zamykamy; wcześniej jedno przypomnienie na każdy próg
      if (cisza >= T.autoCloseH * H) {
        await zaplanujZamkniecie(guild, t, { reason: 'No response from the client' });
        continue;
      }
      const prog = (T.clientRemindH || []).filter((h) => cisza >= h * H).length;
      if (prog > t.remindersSent) {
        const zamkniecie = ui.ts((t.lastStaffAt.getTime() + T.autoCloseH * H) / 1000);
        await ch.send(ui.info([ui.quote(`**Are you still there?** This ticket will close ${zamkniecie}.`, e('time')), '', ui.cta('**Reply** to keep it __open__.')], { title: 'Reminder', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Reminder' }));
        const u = await guild.client.users.fetch(t.userId).catch(() => null);
        if (u) await u.send(ui.panel({ title: 'Reminder', small: true, blocks: [ui.quote(`**Our team** is waiting for your reply in <#${t.channelId}>. The ticket will close ${zamkniecie}.`, e('time'))], footer: 'Reminder' })).catch(() => {});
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
  for (const t of await Ticket.find({ status: 'open' }, { channelId: 1, userId: 1, type: 1 }).lean()) otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
}

module.exports = {
  name: 'tickety', prefix: 'tk', handle, tick, onReady, events: { messageCreate, channelDelete },
  rejestrujTyp, typ, ZAKUPY, blokada, utworz, zalozZFormularza, pokazFormularz, podsumowanie, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, prosbaOLc, przejmij, zakonczony, obsluga, cudzy, otwarte, bladSprzedawcy,
};
