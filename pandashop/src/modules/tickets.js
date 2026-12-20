// 🐼 PandaShop︲TICKETY (układ 1:1 jak BearShop): menu z kategoriami → formularz (tryb z cennika, ile kasy/zł, nick, metoda, kod)
// → kanał w kategorii działu → przypięte PODSUMOWANIE TICKETA z awatarem + ping działu nad ramką → POWIADOMIENIE pod nim
// („Powiadom Sprzedawców” – działa po X min) → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// Podsumowanie mówi konkretnie: „Otrzymasz: 600 000$” i „Do Zapłaty: 50.00 PLN” (skup: „Otrzymasz: 40.00 PLN”).
// System LC: sprzedawca klika Zrealizowano → „Wystaw Legitcheck” (kasa, kwota, metoda, zarobek, screen → #proofy) → w tickecie
// prośba o LC + wzór → po +rep ticket zamyka się sam (bez +rep po X h leci Auto LC).
// Zamknięcie: potwierdzenie → transkrypt HTML na #transkrypty i PV „ZAMKNIĘTO TWOJEGO TICKETA”.
// Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { PermissionFlagsBits, ChannelType, FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const proofy = require('../services/proofy.js');
const { ticketChannelName, cleanNick } = require('../style/symbols.js');
const { Ticket, Guild, Nagroda } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const cennik = require('./cennik.js');
const rabaty = require('./rabaty.js');
const { zProwizja } = require('./payments.js');

const { e } = ui;
const P = PermissionFlagsBits;
const T = config.tickets;
const OSOBA = [P.ViewChannel, P.ReadMessageHistory, P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];
const MIN = 60 * 1000;
const H = 60 * MIN;
const NICK_RE = /^[.*]?[A-Za-z0-9_]{2,16}$/;

// ───────────── typy ticketów ─────────────
// publiczne z configu + dokładane przez inne moduły (dowód „na nie”, zgłoszenie oszusta)
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get('inne');
const handlowy = (ty) => Boolean(ty.purchase || ty.skup);
// kto obsługuje dany typ (przejmuje, zamyka, ustawia) – domyślnie zespół
const obsluga = (member, t) => (typ(t.type).kto ? typ(t.type).kto(member, t) : ids.isStaff(member));
// kogo pingować przy otwarciu (rola działu)
const rolePing = (guild, t) => {
  const { TICKET_PING } = require('../setup.js');
  const klucze = typ(t.type).ping || TICKET_PING[typ(t.type).category] || ['admin'];
  return klucze.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
};
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id).toLowerCase());
const KTO = { Sprzedawców: 'Sprzedawca', Support: 'Pomocnik', Administracji: 'Administracja' };

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { id, userId, type }
const otwarte = new Map();
const ostatniZapis = new Map(); // channelId → { kto: 'user'|'staff', at }

// ───────────── PANEL „STWÓRZ TICKET” ─────────────
async function panelTicketow() {
  const tx = config.texts.tickets;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('ticket')), '', ui.cta(tx.cta)].join('\n')],
    rows: [ui.select('tk:typ', tx.placeholder, T.types.map((t) => ({ label: t.label, value: t.id, emoji: e(t.emoji) })))],
    banner: 'tickety',
    footer: 'Panel Ticketów',
  });
}
registry.register('tickets', panelTicketow);

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(interaction, typId) {
  const { czyNaLiscie } = require('./blacklist.js');
  if (await czyNaLiscie(interaction.guildId, interaction.user.id)) return config.texts.errors.blacklisted;
  const otw = await Ticket.find({ guildId: interaction.guildId, userId: interaction.user.id, status: 'open', type: { $in: T.types.map((t) => t.id) } }).lean();
  if (T.types.some((t) => t.id === typId) && otw.length >= T.maxOpen) return `Spokojnie, **już masz** ticket ${otw.map((t) => `<#${t.channelId}>`).join(' ')} - __tam__ na Ciebie czekamy!`;
  if (handlowy(typ(typId)) && (await Guild.findOne({ guildId: interaction.guildId }, { shopClosed: 1 }).lean())?.shopClosed) return 'Sklep jest **chwilowo zamknięty**! Wróć __później__.';
  if (!ids.categoryId(interaction.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return null;
}

// formularz pod typ; pre = wartości z kalkulatora / nagród ({ tryb, ile, nagroda })
async function formularz(guild, user, typId, pre = {}) {
  const t = typ(typId);
  const tryby = (t.questions || []).some((q) => q.type === 'tryb') ? await cennik.lista(guild.id) : [];
  const pola = [];
  for (const q of t.questions || []) {
    if (q.type === 'tryb') {
      const dost = t.purchase ? tryby.filter((x) => !x.soldOut) : tryby;
      if (!dost.length) return { err: t.purchase ? '**Chwilowo** brak kaski na __wszystkich trybach__ - wpadnij **niedługo**!' : 'Cennik jest **jeszcze pusty** - administracja musi dodać __tryby__.' };
      pola.push({
        id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz tryb',
        options: dost.slice(0, 25).map((x) => ({
          label: x.name, value: x.key, emoji: e('dolar'), default: pre.tryb === x.key,
          description: t.purchase ? `${kasa.pelna(kasa.progi(x)[0]?.kurs, x.currency)} za 1 PLN • min. ${ui.kwota(x.min)}` : undefined,
        })),
      });
    } else if (q.type === 'metoda') {
      pola.push({ id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz metodę płatności', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: `${p.fee}% Prowizji${p.min ? ` • od ${p.min} zł` : ''}` })) });
    } else if (q.type === 'wyplata') {
      pola.push({ id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz metodę wypłaty', options: (T.payouts || []).map((p) => ({ label: p, value: p, emoji: e('money') })) });
    } else if (q.type === 'nagroda') {
      const nagrody = await Nagroda.find({ guildId: guild.id, userId: user.id, status: 'czeka' }).sort({ createdAt: -1 }).limit(25).lean();
      if (!nagrody.length) return { err: 'Nie masz **żadnej nagrody** do odebrania! Zgarniesz ją z __dropa__, __zaproszeń__ albo __konkursu__.' };
      pola.push({ id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz nagrodę', options: nagrody.map((n) => ({ label: n.label, value: n.code, emoji: e('gift'), default: pre.nagroda === n.code, description: `${kasa.pelna(n.kasa)} • Kod ${n.code}` })) });
    } else if (q.type === 'ile') {
      pola.push({ id: q.id, label: q.label, placeholder: q.placeholder, max: q.max, value: pre.ile });
    } else pola.push({ ...q, type: undefined });
  }
  return { modal: ui.modal(`tk:form:${typId}`, t.modalTitle || t.label, pola) };
}

// otwarcie formularza (z menu ticketów, z kalkulatora „Kup Teraz”, z nagród, z regulaminu)
async function pokazFormularz(interaction, typId, pre = {}) {
  const b = await blokada(interaction, typId);
  if (b) return interaction.reply(ui.notice(b, 'err'));
  const f = await formularz(interaction.guild, interaction.user, typId, pre);
  if (f.err) return interaction.reply(ui.notice(f.err, 'err'));
  return interaction.showModal(f.modal);
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, dane = {}) {
  const { answers = [], members = [], rows, ...reszta } = dane;
  const t = typ(typId);
  const parentId = ids.categoryId(guild.id, t.category);
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) throw Object.assign(new Error('Brak kategorii ticketów – wpisz /setup'), { brakSetupu: true });
  const perms = parent.permissionOverwrites.cache.map((o) => ({ id: o.id, allow: o.allow.bitfield, deny: o.deny.bitfield, type: o.type }));
  for (const id of [user.id, ...members]) perms.push({ id, allow: OSOBA, type: 1 });
  const ch = await guild.channels.create({
    name: ticketChannelName(t.chEmoji || '🎫', cleanNick(user.username).replace(/\./g, '')),
    type: ChannelType.GuildText,
    parent: parent.id,
    permissionOverwrites: perms,
    topic: `${t.label} • ${user.tag || user.username} (${user.id})`,
    reason: `${config.name} – ticket`,
  });
  let doc = null;
  try {
    for (let i = 0; i < 5 && !doc; i += 1)
      doc = await Ticket.create({ guildId: guild.id, channelId: ch.id, code: ui.losowyKod(10), userId: user.id, userTag: user.tag || user.username, type: t.id, answers, members, lastUserAt: new Date(), ...reszta }).catch((err) => {
        if (err.code === 11000 && /code/.test(err.message)) return null; // kod się powtórzył – losujemy jeszcze raz
        throw err;
      });
    if (!doc) throw new Error('Nie udało się wylosować kodu ticketu');
  } catch (err) {
    await ch.delete('Błąd przy zakładaniu ticketu').catch(() => {});
    throw err;
  }
  otwarte.set(ch.id, { id: String(doc._id), userId: user.id, type: t.id });
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true, rows }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  // POWIADOMIENIE zaraz pod podsumowaniem (jak w BearShop)
  if (t.notify) {
    const n = await ch.send(powiadomienie(doc)).catch(() => null);
    if (n) doc.notifyMsgId = n.id;
  }
  await doc.save();
  await log(guild, 'tickety', 'Ticket Otwarty', [ui.row('Klient', kto(user)), ui.row('Ticket', ui.code(doc.code)), ui.row('Kategoria', ui.code(t.label)), ui.row('Kanał', `<#${ch.id}>`)], { user });
  return { ticket: doc, channel: ch };
}

// ───────────── PODSUMOWANIE TICKETA (przypięta wiadomość) ─────────────
const etykieta = (l) => String(l).replace(/\s*\(opcjonalnie\)\s*/i, '').replace(/[?:]\s*$/, '').trim();
function kwotaOpis(t) {
  if (!t.priceGr) return null;
  const m = metoda(t.method);
  const dopiski = [t.discountPct ? `-${t.discountPct}% kod ${t.discountCode}` : '', m?.fee ? `+${m.fee}% ${m.name}` : ''].filter(Boolean);
  return `${ui.code(ui.zl(t.priceGr))}${dopiski.length ? ` ${ui.code(dopiski.join(' • '))}` : ''}`;
}
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const pingi = rolePing(guild, t);
  const top = `${pingi.map((r) => `<@&${r}>`).join(' ')}${pingi.length ? ' | ' : ''}<@${t.userId}>`;
  const klient = [ui.sekcja(e('user'), 'Informacje O Użytkowniku:'), ui.row('Ping', `<@${t.userId}>`), ui.row('TAG', ui.code(t.userTag)), ui.row('ID Użytkownika', ui.code(t.userId))].join('\n');
  const info = [
    ui.sekcja(e('info'), 'Informacje O Tickecie:'),
    ui.row('ID Ticketa', ui.code(t.code)),
    ui.row('Kategoria Ticketa', ui.code(ty.label)),
    ...t.answers.filter((a) => a.value).map((a) => ui.row(etykieta(a.label), ui.code(ui.tnij(a.value, 300)))),
    ty.purchase && t.priceGr ? ui.row('Do Zapłaty', kwotaOpis(t)) : null,
    ty.skup ? ui.row('Otrzymasz', ui.code(t.priceGr ? ui.zl(t.priceGr) : 'Czeka Na Wycenę')) : null,
    t.claimedBy ? ui.row('Obsługuje', `<@${t.claimedBy}>`) : null,
    t.realizedAt ? ui.row('Status', `${ui.code(ty.reward ? 'Nagroda Wydana' : ty.skup ? 'Wypłacono' : 'Zrealizowane')} ${ui.ts(t.realizedAt)}`) : null,
  ]
    .filter(Boolean)
    .join('\n');
  const bloki = [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info];
  if (ty.bloki) for (const b of await ty.bloki(t, guild)) bloki.push('sep', b);
  // 3 stałe przyciski jeden pod drugim + dodatkowe (nagroda: „Wydaj Nagrodę”, moduły: własne)
  const dodatkowe = ty.przyciski ? await ty.przyciski(t, guild) : [];
  if (ty.reward && !t.realizedAt) dodatkowe.push(ui.button('tk:wydaj', 'Wydaj Nagrodę', e('gift'), 'green'));
  const rzedy = [
    ...ui.stack(
      ui.button('tk:close', 'Zamknij Ticketa', e('no')),
      ui.button('tk:set', 'Ustawienia Ticketa', e('settings')),
      t.claimedBy ? ui.button('tk:claim', 'Odprzejmij Ticketa', e('unlock')) : ui.button('tk:claim', 'Przejmij Ticketa', e('lock')),
    ),
    ...dodatkowe.map((x) => (typeof x.addComponents === 'function' ? x : ui.buttons(x))),
  ];
  return ui.panel({
    title: ty.title || 'Podsumowanie Ticketa',
    blocks: bloki,
    rows: rzedy.slice(0, 5),
    banner: ty.banner || 'ticket',
    footer: ty.footer || `Ticket ${ty.label}`,
    top,
    mentions: ping ? { users: [t.userId], roles: pingi } : { parse: [] },
  });
}
async function odswiezPodsumowanie(guild, t) {
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.summaryId && (await ch.messages.fetch(t.summaryId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await podsumowanie(guild, t))).catch((err) => console.error('⚠️ Podsumowanie ticketu:', err.message));
}

// ───────────── POWIADOMIENIE (pod podsumowaniem) ─────────────
function powiadomienie(t, wyslane = false) {
  const ty = typ(t.type);
  const kogo = ty.notify || 'Zespół';
  const ktos = KTO[kogo] || kogo;
  const czego = ty.purchase ? 'kaskę' : ty.skup ? 'wycenę itemów' : ty.reward ? 'nagrodę' : null;
  const tekst = czego
    ? `**${ktos}** jeszcze się __nie odezwał__? Czekasz na **${czego}** dłużej, niż chcesz? **Kliknij** przycisk __poniżej__, a damy mu **znać**!`
    : `**${ktos}** jeszcze się __nie odezwał__? **Kliknij** przycisk __poniżej__, a damy **znać**, że czekasz!`;
  return ui.info([ui.quote(tekst, e('bell'))], {
    title: 'Powiadomienie',
    rows: ui.stack(ui.button('tk:notify', wyslane ? `Powiadomiono ${kogo}` : `Powiadom ${kogo}`, e('bell'), 'gray', wyslane)),
    footer: 'Powiadomienie',
  });
}

// ticket z kanału, na którym kliknięto
const zKanalu = (channelId) => Ticket.findOne({ channelId, status: 'open' });

// ───────────── ZAMYKANIE ─────────────
async function zaplanujZamkniecie(guild, t, { by, reason, delaySec = T.closeDelaySec } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', closeAt: null }, { closeAt, closedBy: by || null, closeReason: reason || 'Brak powodu' });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  if (ch)
    await ch
      .send(ui.info([ui.quote(`**Zamykamy** ticket ${ui.ts(closeAt)}! Dzięki, że __wpadłeś__ do ${ui.marka()}!`, e('lock')), '', ui.cta(`**Powód:** ${ui.code(reason || 'Brak powodu')}`)], { title: 'Zamykanie Ticketa', footer: 'Zamykanie Ticketa' }))
      .catch(() => {});
  if (delaySec <= 600) {
    const timer = setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000);
    timer.unref?.();
  }
  return true;
}

const czasTrwania = (od, do_) => {
  const min = Math.max(1, Math.round((do_ - od) / MIN));
  return min < 60 ? `${min}min` : `${Math.floor(min / 60)}h ${min % 60}min`;
};

// to, co klient zostawił w tickecie, wraca (kod rabatowy, nagroda), jeśli nic nie zostało zrealizowane
async function zwolnij(guildId, t) {
  if (t.realizedAt) return;
  if (t.discountCode) await rabaty.zwolnijKod(guildId, t.userId, t.discountCode).catch(() => {});
  if (t.rewardId) await Nagroda.updateOne({ guildId, code: t.rewardId, status: 'w_tickecie' }, { $set: { status: 'czeka', ticketCode: null } }).catch(() => {});
}

// sekcje „Informacje O Tickecie / O Transakcji” (PV klienta i #transkrypty)
function sekcjeTranskryptu(t, ty, { dlaZespolu = false } = {}) {
  const m = metoda(t.method);
  const bloki = [
    [
      ui.sekcja(e('info'), 'Informacje O Tickecie:'),
      ui.li(`**ID Ticketa:** ${ui.code(t.code)}`),
      dlaZespolu ? ui.li(`**Klient:** <@${t.userId}> ${ui.code(t.userTag)}`) : null,
      ui.li(`**Zamknięto Ticketa:** ${ui.ts(t.closedAt, 'F')}`),
      ui.li(`**Kategoria Ticketa:** ${ui.code(ty.label)}`),
      dlaZespolu ? ui.li(`**Obsługiwał:** ${t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt')}`) : null,
      dlaZespolu ? ui.li(`**Zamknął:** ${t.closedBy ? `<@${t.closedBy}>` : ui.code('Automat')}`) : null,
      dlaZespolu ? ui.li(`**Powód:** ${ui.code(t.closeReason || 'Brak powodu')}`) : null,
      dlaZespolu ? ui.li(`**Czas Trwania:** ${ui.code(czasTrwania(t.createdAt, t.closedAt))}`) : null,
    ]
      .filter(Boolean)
      .join('\n'),
  ];
  if (t.realizedAt && ty.purchase)
    bloki.push('sep', [ui.sekcja(e('info'), 'Informacje O Transakcji:'), ui.li(`**Tryb:** ${ui.code(t.trybName || '—')}`), ui.li(`**Otrzymano:** ${ui.code(kasa.pelna(t.kasa, t.currency))}`), ui.li(`**Wydano:** ${ui.code(ui.zl(t.priceGr))}`), ui.li(`**Metoda Płatności:** ${ui.code(m?.name || t.method || '—')}`)].join('\n'));
  if (t.realizedAt && ty.skup)
    bloki.push('sep', [ui.sekcja(e('info'), 'Informacje O Transakcji:'), ui.li(`**Tryb:** ${ui.code(t.trybName || '—')}`), ui.li(`**Wypłacono:** ${ui.code(ui.zl(t.priceGr))}`), ui.li(`**Metoda Wypłaty:** ${ui.code(t.payout || '—')}`)].join('\n'));
  if (t.realizedAt && ty.reward)
    bloki.push('sep', [ui.sekcja(e('info'), 'Informacje O Nagrodzie:'), ui.li(`**Tryb:** ${ui.code(t.trybName || '—')}`), ui.li(`**Wydano:** ${ui.code(kasa.pelna(t.kasa, t.currency))}`), ui.li(`**Nick:** ${ui.code(t.nick || '—')}`)].join('\n'));
  return bloki;
}

async function zamknij(guild, ticketId) {
  const t = await Ticket.findOneAndUpdate({ _id: ticketId, status: 'open' }, { status: 'closed', closedAt: new Date() }, { new: true });
  if (!t) return; // ktoś był szybszy
  otwarte.delete(t.channelId);
  const ty = typ(t.type);
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  let plik = null;
  let ileWiadomosci = 0;
  const nazwaPliku = `transkrypt-${t.code}.html`;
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
    'Ticket Zamknięty',
    [
      ui.row('Ticket', ui.code(t.code)),
      ui.row('Kategoria', ui.code(ty.label)),
      ui.row('Klient', kto(user || { id: t.userId, tag: t.userTag })),
      ui.row('Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt')),
      ui.row('Zamknął', t.closedBy ? `<@${t.closedBy}>` : ui.code('Automat')),
      ui.row('Powód', ui.code(t.closeReason || 'Brak powodu')),
      ui.row('Wiadomości', ui.code(ileWiadomosci)),
    ],
    { user },
  );
  // #transkrypty: karta jak w BearShop + plik HTML pod ramką
  const kanalTr = ids.channelId(guild.id, 'transcripts');
  const tr = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (tr) {
    const karta = ui.panel({ title: 'Transkrypt Ticketa', blocks: sekcjeTranskryptu(t, ty, { dlaZespolu: true }), after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript', footer: 'Transkrypty' });
    if (plik) karta.files = [...(karta.files || []), plik()];
    await tr.send(karta).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  }
  if (user) {
    const bloki = [`${ui.S(e('thanks'))}**Hejka** <@${t.userId}>! Twój ticket został **__zamknięty__**. Dzięki za __skorzystanie__ z **naszego sklepu, miłego grania**!`, 'sep', ...sekcjeTranskryptu(t, ty)];
    const dm = ui.panel({ title: 'Zamknięto Twojego Ticketa', blocks: bloki, after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript', footer: 'Zamknięto Twojego Ticketa' });
    if (plik) dm.files = [...(dm.files || []), plik()];
    await user.send(dm).catch(() => {});
  }
  await zwolnij(guild.id, t);
  if (ty.poZamknieciu) await ty.poZamknieciu(t, guild).catch((err) => console.error('⚠️ Po zamknięciu:', err.message));
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── ZREALIZOWANO ─────────────
const metodySelect = (domyslna) => config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === domyslna }));
const modalLc = (t) =>
  ui.modal('tk:realM', 'Wystaw Legitcheck', [
    { id: 'kasa', label: `Ile Kasy Dałeś? (${t.trybName || 'tryb'})`.slice(0, 45), placeholder: 'np. 600k albo 600000$', value: t.kasa ? `${t.kasa}$` : '', max: 20 },
    { id: 'kwota', label: 'Kwota Od Klienta (Zł)', placeholder: 'np. 50.00', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 },
    { id: 'metoda', label: 'Metoda Płatności', type: 'select', options: metodySelect(t.method) },
    { id: 'zarobek', label: 'Ile Zarobiłeś (Zł)', placeholder: 'np. 12.00 - od tego liczy się procent sklepu', max: 10 },
    { id: 'screen', label: 'Screen Przelewu W Grze', type: 'file', required: T.proofRequired !== false, maxValues: 5 },
  ]);
const modalSkup = (t) =>
  ui.modal('tk:skupM', 'Wypłata Za Itemy', [
    { id: 'kwota', label: 'Ile Wypłaciłeś Klientowi (Zł)', placeholder: 'np. 40.00', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 },
    { id: 'wyplata', label: 'Metoda Wypłaty', type: 'select', options: (T.payouts || []).map((p) => ({ label: p, value: p, emoji: e('money'), default: p === t.payout })) },
    { id: 'screen', label: 'Screen Wypłaty / Odebranych Itemów', type: 'file', required: T.proofRequired !== false, maxValues: 5 },
  ]);
const modalWydaj = () => ui.modal('tk:wydajM', 'Wydaj Nagrodę', [{ id: 'screen', label: 'Screen Przelewu W Grze', type: 'file', required: false, maxValues: 5 }]);

// zakup zrealizowany → sprzedaż do rozliczeń, rangi klienta, prośba o LC z gotowym wzorem
async function zrealizuj(interaction, t, { kasaIle, priceGr, method, profitGr, pliki }) {
  const guild = interaction.guild;
  const due = new Date(Date.now() + T.autoLcH * H);
  t.set({ kasa: kasaIle, priceGr, method, profitGr, product: `${kasa.krotka(kasaIle, t.currency)} ${t.trybName}`, realizedAt: new Date(), realizedBy: interaction.user.id, lcDueAt: due, claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  const m = metoda(method);
  const proofs = await proofy.zapisz(
    guild,
    'Proof Zamówienia',
    [ui.row('Ticket', ui.code(t.code)), ui.row('Sprzedawca', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), ui.row('Tryb', ui.code(t.trybName)), ui.row('Kasa', ui.code(kasa.pelna(kasaIle, t.currency))), ui.row('Nick', ui.code(t.nick || '—'))],
    pliki,
    { user: interaction.user },
  );
  // sprzedawca: zarobek → procent sklepu do zapłaty + log „ROZLICZENIE ZAMÓWIENIA”
  const sale = await require('../services/sellers.js').zapiszSprzedaz(guild, interaction.user.id, t, { proofs }).catch((err) => console.error('⚠️ Sprzedaż:', err.message));
  // ranga Klient + rangi za wydaną kaskę – nadają się same
  await require('./client.js').nadajRangi(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  const wzor = require('./lc.js').wzorDla(interaction.user.username, t);
  const lcKanal = ids.channelMention(guild.id, 'lc', '#legit-checks');
  await interaction.channel.send(
    ui.panel({
      title: 'Legit Check',
      blocks: [
        [ui.sekcja(e('legit'), 'Prośba O Legit Checka'), ui.cta(`**Prosimy** o wystawienie __Legit Checka__ <@${t.userId}>!`)].join('\n'),
        'sep',
        `${ui.sekcja(e('pencil'), 'Wzór:')}\n\`\`\`${wzor}\`\`\``,
        'sep',
        ui.cta(`Ticket **zamknie się automatycznie** po wystawieniu **voucha** na ${lcKanal}!`),
      ],
      banner: 'lc',
      footer: 'Legit Check',
      top: `<@${t.userId}>`,
      mentions: { users: [t.userId] },
    }),
  );
  await interaction.channel.send({ content: wzor, allowedMentions: { parse: [] } });
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user)
    await user
      .send(
        ui.panel({
          title: 'Zamówienie Zrealizowane',
          blocks: [
            ui.quote(`**Dzięki za zakup!** Kaska jest już __na Twoim nicku__ - **miłego grania**!`, e('ok')),
            'sep',
            [ui.row('Tryb', ui.code(t.trybName)), ui.row('Otrzymałeś', ui.code(kasa.pelna(kasaIle, t.currency))), ui.row('Nick W Grze', ui.code(t.nick || '—')), ui.row('Zapłacono', ui.code(ui.zl(priceGr))), ui.row('Sprzedawca', `<@${interaction.user.id}>`)].join('\n'),
            'sep',
            `${ui.quote(`**Twój Legit Check:**`, e('pencil'))}\n> \`${wzor}\`\n\n${ui.cta(`**Wklej** go na ${lcKanal} - ticket __zamknie się sam__!`)}`,
          ],
          footer: 'Zamówienie',
        }),
      )
      .catch(() => {});
  await log(guild, 'finanse', 'Zamówienie Zrealizowane', [ui.row('Tryb', ui.code(t.trybName)), ui.row('Kasa', ui.code(kasa.pelna(kasaIle, t.currency))), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(m?.name || method || '—')), ui.row('Zrealizował', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), proofs.length ? ui.row('Proof', proofy.linki(proofs)) : null, ui.row('Ticket', ui.code(t.code))], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
  return sale;
}

// skup zrealizowany → wypłata wysłana, proof, PV, samo zamknięcie za 10 min
async function zrealizujSkup(interaction, t, { priceGr, payout, pliki }) {
  const guild = interaction.guild;
  t.set({ priceGr, payout, realizedAt: new Date(), realizedBy: interaction.user.id, claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  const proofs = await proofy.zapisz(guild, 'Proof Skupu', [ui.row('Ticket', ui.code(t.code)), ui.row('Wypłacił', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), ui.row('Tryb', ui.code(t.trybName || '—')), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(payout))], pliki, { user: interaction.user });
  const blok = [ui.row('Otrzymałeś', ui.code(ui.zl(priceGr))), ui.row('Metoda Wypłaty', ui.code(payout)), ui.row('Wypłacił', `<@${interaction.user.id}>`)].join('\n');
  await interaction.channel.send(ui.info([ui.quote(`**Kasa za itemy poszła!** Dzięki <@${t.userId}>, że __sprzedajesz__ u nas - **wpadaj częściej**!`, e('money')), '', blok], { title: 'Wypłata Wysłana', footer: 'Sprzedaż Itemów', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(ui.panel({ title: 'Wypłata Wysłana', small: true, blocks: [ui.quote(`**Kasa za itemy** z ${ui.marka()} jest __w drodze__!`, e('money')), blok], footer: 'Sprzedaż Itemów' })).catch(() => {});
  await log(guild, 'finanse', 'Skup Zrealizowany', [ui.row('Tryb', ui.code(t.trybName || '—')), ui.row('Wypłacono', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(payout)), ui.row('Wypłacił', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), proofs.length ? ui.row('Proof', proofy.linki(proofs)) : null, ui.row('Ticket', ui.code(t.code))], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
  return zaplanujZamkniecie(guild, t, { by: interaction.user.id, reason: 'Wypłata za itemy wysłana', delaySec: 600 });
}

// nagroda wydana → status w bazie, PV, samo zamknięcie za 10 min
async function wydajNagrode(interaction, t, pliki) {
  const guild = interaction.guild;
  const n = await Nagroda.findOneAndUpdate({ guildId: guild.id, code: t.rewardId, status: { $in: ['czeka', 'w_tickecie'] } }, { $set: { status: 'wydana', givenBy: interaction.user.id, givenAt: new Date(), tryb: t.trybName, nick: t.nick, ticketCode: t.code } }, { new: true });
  if (!n) return false;
  t.set({ realizedAt: new Date(), realizedBy: interaction.user.id, claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  const proofs = await proofy.zapisz(guild, 'Proof Nagrody', [ui.row('Nagroda', ui.code(n.label)), ui.row('Kod', ui.code(n.code)), ui.row('Wydał', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), ui.row('Nick', ui.code(t.nick || '—'))], pliki, { user: interaction.user });
  const blok = [ui.row('Nagroda', ui.code(n.label)), ui.row('Tryb', ui.code(t.trybName || '—')), ui.row('Otrzymałeś', ui.code(kasa.pelna(n.kasa, t.currency))), ui.row('Nick W Grze', ui.code(t.nick || '—'))].join('\n');
  await interaction.channel.send(ui.info([ui.quote(`**Nagroda wydana!** <@${t.userId}>, kaska jest już __na Twoim nicku__ - **gratulacje**!`, e('gift')), '', blok], { title: 'Nagroda Wydana', footer: 'Odbiór Nagrody', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(ui.panel({ title: 'Nagroda Wydana', small: true, blocks: [ui.quote(`**Gratulacje!** Twoja nagroda z ${ui.marka()} jest __na nicku__!`, e('gift')), blok], footer: 'Odbiór Nagrody' })).catch(() => {});
  await log(guild, 'finanse', 'Nagroda Wydana', [ui.row('Nagroda', ui.code(n.label)), ui.row('Źródło', ui.code(n.source)), ui.row('Kasa', ui.code(kasa.pelna(n.kasa, t.currency))), ui.row('Tryb', ui.code(t.trybName || '—')), ui.row('Wydał', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), proofs.length ? ui.row('Proof', proofy.linki(proofs)) : null], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
  await zaplanujZamkniecie(guild, t, { by: interaction.user.id, reason: 'Nagroda wydana', delaySec: 600 });
  return true;
}

// przeliczenie zakupu (zmiana ilości kasy w Ustawieniach) – te same zasady co przy otwarciu
async function przelicz(guildId, t, wejscie) {
  const tr = await cennik.jeden(guildId, t.tryb);
  if (!tr) return { err: 'Tego trybu **już nie ma** w cenniku.' };
  const w = kasa.wylicz(tr, wejscie);
  if (w.ponizejMin) return { err: `Minimalne zamówienie na **${tr.name}** to __${ui.kwota(tr.min)}__.` };
  const gr = t.discountPct ? Math.round((w.gr * (100 - t.discountPct)) / 100) : w.gr;
  return { kasa: w.kasa, priceGr: zProwizja(gr, metoda(t.method)), currency: tr.currency };
}
const ustawOdpowiedz = (t, label, value) => {
  const a = t.answers.find((x) => x.label === label);
  if (a) a.value = value;
  t.markModified('answers');
};

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const ODP = (tresc, typ_ = 'ok', tytul) => ui.notice(tresc, typ_, tytul);

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');

  // menu „Stwórz ticket”
  if (akcja === 'typ') {
    const typId = i.values[0];
    if (typId === 'oszust') await require('./scam.js').pokazZgloszenie(i);
    else await pokazFormularz(i, typId);
    return registry.reset(i, 'tickets');
  }
  // „Kup Teraz” z kalkulatora: formularz zakupu z wpisanym trybem i kwotą
  if (akcja === 'kup') {
    const ile = a2?.[0] === 'p' ? `${(Number(a2.slice(1)) / 100).toFixed(2)} zł` : a2?.[0] === 'k' ? `${Number(a2.slice(1))}$` : undefined;
    return pokazFormularz(i, 'zakup', { tryb: a1, ile });
  }
  // wysłany formularz
  if (akcja === 'form') return wyslanyFormularz(i, a1);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty** albo __nie ma go w bazie__.', 'err'));
  const ty = typ(t.type);
  const czyObsluga = obsluga(i.member, t);
  const autor = i.user.id === t.userId;

  // ── zamykanie: zakup / skup → potwierdzenie, reszta → powód
  if (akcja === 'close') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    if (handlowy(ty))
      return i.reply(
        ui.panel({
          title: 'Potwierdzenie Zamknięcia',
          blocks: [[ui.sekcja(e('info'), 'Potwierdzenie zamknięcia ticketa'), ui.quote(ty.skup ? '**Czy kasa za itemy została wypłacona?**' : '**Czy transakcja została zrealizowana?**'), ui.quote('Jeśli **nie**, kliknij __drugi przycisk__ i **napisz**, co poszło nie tak - **administracja** to sprawdzi.')].join('\n')],
          rows: ui.stack(ui.button('tk:closeTak', 'Tak, zrealizowano Pomyślnie', e('ok')), ui.button('tk:closeNie', 'Nie, nie zrealizowano', e('no'))),
          ephemeral: true,
          small: false,
          footer: 'Potwierdzenie zamknięcia ticketa',
        }),
      );
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Powód (opcjonalnie)', placeholder: 'np. Sprawa załatwiona', required: false, max: 200 }]));
  }
  if (akcja === 'closeTak') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    // zespół, a nic nieodhaczone → najpierw „Wystaw Legitcheck” / „Wypłata Za Itemy”
    if (czyObsluga && !t.realizedAt) return i.showModal(ty.skup ? modalSkup(t) : modalLc(t));
    await i.update(ui.forEdit(ODP('**Zamykam** ticket...', 'ok', 'Zamykanie Ticketa')));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: autor && !czyObsluga ? 'Zrealizowano (potwierdził klient)' : 'Transakcja zrealizowana' });
  }
  if (akcja === 'closeNie') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Co Poszło Nie Tak?', placeholder: 'np. Klient zrezygnował, brak kaski na trybie...', max: 200 }]));
  }
  if (akcja === 'closeM') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    await i.reply(ODP('**Zamykam** ticket...', 'ok', 'Zamykanie Ticketa'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.wartosc(i, 'powod') || (autor && !czyObsluga ? 'Zamknięty przez klienta' : 'Brak powodu') });
  }

  // ── powiadom sprzedawców / support
  if (akcja === 'notify') {
    if (!autor) return i.reply(ODP('To przycisk __dla autora__ ticketu!', 'err'));
    const od = t.createdAt.getTime() + T.notifyAfterMin * MIN;
    if (od > Date.now()) return i.reply(ODP(`Daj zespołowi __chwilę__! Możesz powiadomić ${ui.ts(od / 1000)}.`, 'info', 'Powiadomienie'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err'));
    t.teamPingedAt = new Date();
    t.notifyDisabled = true;
    await t.save();
    await i.update(ui.forEdit(powiadomienie(t, true)));
    const pingi = rolePing(i.guild, t);
    const ping = await i.channel.send({ content: pingi.map((r) => `<@&${r}>`).join(' ') || `<@${t.userId}>`, allowedMentions: { roles: pingi } }).catch(() => null);
    if (ping) setTimeout(() => ping.delete().catch(() => {}), 5000).unref?.(); // ping robi swoje i znika
    await log(i.guild, 'tickety', 'Powiadomiono Zespół', [ui.row('Klient', `<@${t.userId}>`), ui.row('Ticket', ui.code(t.code)), ui.row('Kanał', `<#${t.channelId}>`)], { user: i.user });
    return i.followUp(ODP('**Dałem znać** zespołowi - zaraz __ktoś wpadnie__!', 'ok', 'Powiadomienie')).catch(() => {});
  }

  // od tego miejsca – tylko obsługa
  if (!czyObsluga) return i.reply(ODP(config.texts.errors.noStaff, 'err'));

  if (akcja === 'claim') {
    if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ODP(`Ten ticket **obsługuje już** <@${t.claimedBy}>!`, 'err'));
    if (!t.claimedBy && ty.purchase) {
      const blok = await require('../services/sellers.js').blokadaLimitu(i.guild, i.member);
      if (blok) return i.reply(ODP(blok, 'err'));
    }
    const przejmuje = !t.claimedBy;
    t.claimedBy = przejmuje ? i.user.id : null;
    t.lastStaffAt = przejmuje ? new Date() : t.lastStaffAt;
    await t.save();
    await i.deferUpdate();
    await odswiezPodsumowanie(i.guild, t);
    await log(i.guild, 'tickety', przejmuje ? 'Ticket Przejęty' : 'Ticket Odprzejęty', [ui.row(przejmuje ? 'Przejął' : 'Oddał', `<@${i.user.id}>`), ui.row('Ticket', ui.code(t.code)), ui.row('Klient', `<@${t.userId}>`)], { user: i.user });
    return i.channel.send(
      przejmuje
        ? ui.info([ui.quote(`<@${i.user.id}> **przejął** Twój ticket! Od teraz __to on__ się Tobą **zajmie**.`, e('support'))], { title: 'Ticket Przejęty', footer: 'Obsługa Ticketa' })
        : ui.info([ui.quote(`Ticket **wolny** - zaraz __ktoś przejmie__!`, e('unlock'))], { title: 'Ticket Wolny', footer: 'Obsługa Ticketa' }),
    );
  }

  if (akcja === 'wydaj') {
    if (!ty.reward) return i.reply(ODP('To nie jest ticket __nagrody__.', 'err'));
    if (t.realizedAt) return i.reply(ODP('Ta nagroda jest **już wydana**!', 'err'));
    return i.showModal(modalWydaj());
  }
  if (akcja === 'wydajM') {
    if (t.realizedAt) return i.reply(ODP('Ta nagroda jest **już wydana**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const ok = await wydajNagrode(i, t, ui.pliki(i, 'screen'));
    return i.editReply(ui.forEdit(ok ? ODP('**Nagroda wydana!** Ticket zamknie się sam za __10 min__.', 'ok', 'Odbiór Nagrody') : ODP('Tej nagrody **nie ma** albo jest __już wydana__.', 'err')));
  }

  if (akcja === 'set') {
    const opcje = [
      { label: 'Dodaj Osobę', value: 'dodaj', emoji: e('plus') },
      { label: 'Usuń Osobę', value: 'usun', emoji: e('leave') },
      { label: 'Wezwij Klienta', value: 'wezwij', emoji: e('bell') },
      ...(ty.purchase ? [{ label: 'Zmień Ilość Kasy', value: 'kasa', emoji: e('dolar') }, { label: 'Ustaw Cenę', value: 'cena', emoji: e('money') }] : []),
      ...(ty.skup ? [{ label: 'Ustaw Wycenę', value: 'cena', emoji: e('money') }] : []),
      { label: 'Zmień Kategorię', value: 'typ', emoji: e('folder') },
      ...(handlowy(ty) ? [{ label: 'Zrealizowano', value: 'zrealizowano', emoji: e('ok') }] : []),
      ...(ty.reward ? [{ label: 'Wydaj Nagrodę', value: 'wydaj', emoji: e('gift') }] : []),
    ];
    return i.reply(
      ui.panel({
        title: 'Ustawienia Ticketa',
        blocks: [[ui.quote(`**Co chcesz** zmienić w __tym tickecie__?`, e('settings')), '', ui.cta('**Wybierz** opcję z menu __**poniżej**__!')].join('\n')],
        rows: [ui.select('tk:opt', 'Wybierz Opcję Do Zmiany...', opcje)],
        ephemeral: true,
        footer: 'Ustawienia Ticketa',
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'dodaj' || v === 'usun') return i.showModal(ui.modal(`tk:osoba:${v}`, v === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'osoba', label: 'Wybierz Osobę', type: 'user', maxValues: 1 }]));
    if (v === 'wezwij') {
      const kiedy = t.calledAt && t.calledAt.getTime() + 10 * MIN;
      if (kiedy && kiedy > Date.now()) return i.update(ui.forEdit(ODP(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err')));
      await Ticket.updateOne({ _id: t._id }, { calledAt: new Date() });
      await i.channel.send(ui.info([ui.quote(`<@${t.userId}>, zespół **czeka** na __Twoją odpowiedź__!`, e('bell'))], { title: 'Wezwanie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Wezwanie' }));
      const u = await i.client.users.fetch(t.userId).catch(() => null);
      const ok = u && (await u.send(ui.panel({ title: 'Wezwanie', small: true, blocks: [ui.quote(`Zespół ${ui.marka()} czeka na Ciebie w <#${t.channelId}>!`, e('bell'))], footer: 'Wezwanie' })).catch(() => null));
      return i.update(ui.forEdit(ODP(`**Wezwano** klienta${ok ? ' (kanał + PV)' : ' (PV zablokowane - tylko kanał)'}.`, 'ok', 'Ustawienia Ticketa')));
    }
    if (v === 'kasa') return i.showModal(ui.modal('tk:kasaM', 'Zmień Ilość Kasy', [{ id: 'ile', label: 'Ile Kasy Albo Ile Zł?', placeholder: 'np. 750k albo 60 (zł)', value: `${t.kasa}$`, max: 20 }]));
    if (v === 'cena')
      return i.showModal(ui.modal('tk:cenaM', ty.skup ? 'Ustaw Wycenę' : 'Ustaw Cenę', [{ id: 'kwota', label: ty.skup ? 'Ile Klient Dostanie (Zł)' : 'Kwota Do Zapłaty (Zł)', placeholder: 'np. 40.00', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 }]));
    if (v === 'zrealizowano') {
      if (t.realizedAt) return i.update(ui.forEdit(ODP('To jest **już zrealizowane**!', 'err')));
      return i.showModal(ty.skup ? modalSkup(t) : modalLc(t));
    }
    if (v === 'wydaj') {
      if (t.realizedAt) return i.update(ui.forEdit(ODP('Ta nagroda jest **już wydana**!', 'err')));
      return i.showModal(modalWydaj());
    }
    if (v === 'typ') {
      const lista = [...TYPY.values()].filter((x) => x.id !== t.type && T.types.some((p) => p.id === x.id) && !x.reward);
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Zmień Kategorię',
            blocks: [[ui.quote('**Do jakiego działu** przenieść ticket?', e('folder')), '', ui.cta('**Wybierz** kategorię z menu __**poniżej**__!')].join('\n')],
            rows: [ui.select('tk:przenies', 'Wybierz Nową Kategorię...', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))],
            ephemeral: true,
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    }
  }

  if (akcja === 'osoba') {
    const uid = ui.osoby(i, 'osoba')[0];
    if (!uid) return i.reply(ODP('Nie wybrano **nikogo**!', 'err'));
    if (uid === t.userId && a1 === 'usun') return i.reply(ODP('Nie możesz **usunąć autora** ticketu!', 'err'));
    if (a1 === 'dodaj') {
      await i.channel.permissionOverwrites.edit(uid, { ViewChannel: true, ReadMessageHistory: true, SendMessages: true, AttachFiles: true, EmbedLinks: true });
      await Ticket.updateOne({ _id: t._id }, { $addToSet: { members: uid } });
      await i.channel.send(ui.info([ui.quote(`<@${uid}> **dołączył** do __ticketu__!`, e('plus'))], { title: 'Nowa Osoba', top: `<@${uid}>`, mentions: { users: [uid] }, footer: 'Ustawienia Ticketa' }));
    } else {
      await i.channel.permissionOverwrites.delete(uid).catch(() => {});
      await Ticket.updateOne({ _id: t._id }, { $pull: { members: uid } });
      await i.channel.send(ui.info([ui.quote(`<@${uid}> **nie ma już** dostępu do __ticketu__.`, e('leave'))], { title: 'Usunięta Osoba', footer: 'Ustawienia Ticketa' }));
    }
    return i.reply(ODP('**Gotowe!**', 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'kasaM') {
    if (t.realizedAt) return i.reply(ODP('To zamówienie jest **już zrealizowane**!', 'err'));
    const wej = kasa.parsuj(ui.wartosc(i, 'ile'));
    if (!wej) return i.reply(ODP('Ups! Wpisz np. `750k` (kasa) albo `60` (zł).', 'err'));
    const r = await przelicz(i.guildId, t, wej);
    if (r.err) return i.reply(ODP(r.err, 'err'));
    t.set({ kasa: r.kasa, priceGr: r.priceGr, product: `${kasa.krotka(r.kasa, r.currency)} ${t.trybName}` });
    ustawOdpowiedz(t, 'Otrzymasz', kasa.pelna(r.kasa, r.currency));
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`**Zmiana zamówienia!** Otrzymasz ${ui.code(kasa.pelna(r.kasa, r.currency))} - do zapłaty ${ui.code(ui.zl(r.priceGr))}.`, e('dolar'))], { title: 'Zmiana Zamówienia', footer: 'Zamówienie' }));
    return i.reply(ODP('**Przeliczone!** Podsumowanie już pokazuje nowe kwoty.', 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'cenaM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Kwotę** wpisz jak __19.99__.', 'err'));
    t.priceGr = gr;
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(
      ty.skup
        ? ui.info([ui.quote(`**Wycena gotowa!** Za Twoje itemy dostaniesz ${ui.code(ui.zl(gr))} - pasuje? **Napisz** __na tickecie__!`, e('money'))], { title: 'Wycena', footer: 'Sprzedaż Itemów', top: `<@${t.userId}>`, mentions: { users: [t.userId] } })
        : ui.info([ui.quote(`**Do zapłaty:** ${ui.code(ui.zl(gr))} - __płać śmiało__!`, e('money'))], { title: 'Cena Ustawiona', footer: 'Płatność' }),
    );
    return i.reply(ODP(`**${ty.skup ? 'Wycena' : 'Cena'} ustawiona:** ${ui.code(ui.zl(gr))}`, 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'realM') {
    const wej = kasa.parsuj(ui.wartosc(i, 'kasa'));
    const kasaIle = wej?.typ === 'kasa' ? wej.kasa : null;
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    const zarobek = ui.grosze(ui.wartosc(i, 'zarobek'));
    if (!kasaIle) return i.reply(ODP('Ups! **Kasę** wpisz jak __600k__ albo __600000$__.', 'err'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Kwotę** wpisz jak __50.00__.', 'err'));
    if (zarobek === null) return i.reply(ODP('Ups! **Ile zarobiłeś** wpisz jak __12.00__.', 'err'));
    if (zarobek > gr) return i.reply(ODP('Zarobek **nie może być większy** niż __kwota od klienta__!', 'err'));
    if (t.realizedAt) return i.reply(ODP('To zamówienie jest **już zrealizowane**!', 'err'));
    const pliki = ui.pliki(i, 'screen');
    if (T.proofRequired !== false && !pliki.length) return i.reply(ODP('Dorzuć **screena przelewu** w grze - bez tego nie wystawię LC.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const sale = await zrealizuj(i, t, { kasaIle, priceGr: gr, method: ui.wartosc(i, 'metoda') || t.method, profitGr: zarobek, pliki });
    return i.editReply(ui.forEdit(ODP(`**Gotowe!** Klient dostał wzór LC.${sale ? ` Procent sklepu (${sale.pct}%): ${ui.code(ui.zl(sale.shopGr))} - zapłacisz go w __rozliczeniach__.` : ''}`, 'ok', 'Legit Check')));
  }

  if (akcja === 'skupM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Kwotę** wpisz jak __40.00__.', 'err'));
    if (t.realizedAt) return i.reply(ODP('Ta wypłata jest **już zapisana**!', 'err'));
    const pliki = ui.pliki(i, 'screen');
    if (T.proofRequired !== false && !pliki.length) return i.reply(ODP('Dorzuć **screena** wypłaty albo odebranych itemów.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await zrealizujSkup(i, t, { priceGr: gr, payout: ui.wartosc(i, 'wyplata') || t.payout || '—', pliki });
    return i.editReply(ui.forEdit(ODP('**Zapisane!** Klient dostał info, ticket zamknie się sam za __10 min__.', 'ok', 'Sprzedaż Itemów')));
  }

  if (akcja === 'przenies') {
    const nowy = typ(i.values[0]);
    const parent = ids.categoryId(i.guildId, nowy.category);
    if (!parent) return i.update(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    await i.channel.setParent(parent, { lockPermissions: false }).catch(() => {});
    await i.channel.setName(ticketChannelName(nowy.chEmoji, cleanNick(t.userTag).replace(/\./g, ''))).catch(() => {});
    t.type = nowy.id;
    await t.save();
    otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **przeniósł** ticket do działu ${ui.code(nowy.label)}.`, e('folder'))], { title: 'Zmiana Kategorii', footer: 'Ustawienia Ticketa' }));
    return i.update(ui.forEdit(ODP('**Przeniesiono!**', 'ok', 'Ustawienia Ticketa')));
  }
  return null;
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
const blad = (i, tresc) => (i.deferred ? i.editReply(ui.forEdit(ui.notice(tresc, 'err'))) : i.reply(ui.notice(tresc, 'err')));

async function wyslanyFormularz(i, typId) {
  const ty = typ(typId);
  const b = await blokada(i, typId);
  if (b) return blad(i, b);
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const q = (id) => (ty.questions || []).find((x) => x.id === id || x.type === id);
  const answers = [];
  const dane = {};
  const sprzataj = []; // co oddać, jeśli coś padnie po drodze

  try {
    if (ty.purchase) {
      // ── ZAKUP KASY: tryb + ile (zł albo kasa) → Otrzymasz / Do Zapłaty
      const tr = await cennik.jeden(i.guildId, v('tryb'));
      if (!tr || tr.soldOut) return blad(i, '**Chwilowo** brak kaski na tym __trybie__ - wybierz inny albo wpadnij **niedługo**!');
      const wej = kasa.parsuj(v('ile'));
      if (!wej) return blad(i, 'Ups! **Ile chcesz kupić** wpisz jak `50` (złotówki) albo `500k` / `1.5kk` (kasa).');
      const w = kasa.wylicz(tr, wej);
      if (w.ponizejMin) return blad(i, `Minimalne zamówienie na **${tr.name}** to __${ui.kwota(tr.min)}__ (= ${ui.code(kasa.pelna(kasa.zaGrosze(tr, kasa.minGr(tr)), tr.currency))}).`);
      const nick = v('nick');
      if (!NICK_RE.test(nick)) return blad(i, 'Ups! **Nick w grze** to __3-16 znaków__: litery, cyfry i _.');
      const m = metoda(v('metoda'));
      if (!m) return blad(i, 'Wybierz **metodę płatności** z listy.');
      await i.deferReply({ flags: ui.EPH });
      const kodTxt = v('rabat').toUpperCase().slice(0, 30);
      const kod = kodTxt ? await rabaty.uzyjKodu(i.guildId, i.user.id, kodTxt) : null;
      if (kod?.ok) sprzataj.push(() => rabaty.zwolnijKod(i.guildId, i.user.id, kod.code));
      const pct = kod?.ok ? kod.pct : 0;
      const priceGr = zProwizja(pct ? Math.round((w.gr * (100 - pct)) / 100) : w.gr, m);
      if (m.min && priceGr / 100 < m.min) {
        for (const f of sprzataj) await f().catch(() => {});
        return blad(i, `**${m.name}** działa __od__ ${ui.code(ui.kwota(m.min))}! Wybierz inną metodę albo **kup więcej**.`);
      }
      answers.push(
        { label: q('tryb').label, value: tr.name },
        { label: 'Otrzymasz', value: kasa.pelna(w.kasa, tr.currency) },
        { label: q('nick').label, value: nick },
        { label: q('metoda').label, value: m.name },
      );
      if (kodTxt) answers.push({ label: q('rabat').label, value: kod.ok ? `${kod.code} (-${kod.pct}%)` : `${kod.code} (${kod.why})` });
      Object.assign(dane, { tryb: tr.key, trybName: tr.name, currency: tr.currency, kasa: w.kasa, nick, method: m.id, priceGr, discountCode: kod?.ok ? kod.code : '', discountPct: pct, product: `${kasa.krotka(w.kasa, tr.currency)} ${tr.name}` });
    } else if (ty.skup) {
      // ── SPRZEDAŻ ITEMÓW: wycenę („Otrzymasz X PLN”) ustawia zespół
      const tr = await cennik.jeden(i.guildId, v('tryb'));
      const nick = v('nick');
      if (!NICK_RE.test(nick)) return blad(i, 'Ups! **Nick w grze** to __3-16 znaków__: litery, cyfry i _.');
      const cenaTxt = v('cena');
      const cenaGr = cenaTxt ? ui.grosze(cenaTxt) : null;
      if (cenaTxt && !cenaGr) return blad(i, 'Ups! **Cenę** wpisz jak __40__ albo zostaw puste - wycenimy sami.');
      answers.push({ label: q('tryb').label, value: tr?.name || v('tryb') }, { label: q('itemy').label, value: v('itemy') });
      if (cenaGr) answers.push({ label: 'Twoja Cena', value: ui.zl(cenaGr) });
      answers.push({ label: q('nick').label, value: nick }, { label: q('wyplata').label, value: v('wyplata') });
      Object.assign(dane, { tryb: tr?.key || '', trybName: tr?.name || '', currency: tr?.currency || '$', nick, payout: v('wyplata'), product: ui.tnij(v('itemy').replace(/\s+/g, ' '), 120) });
      await i.deferReply({ flags: ui.EPH });
    } else if (ty.reward) {
      // ── ODBIÓR NAGRODY: nagroda „czeka” → „w tickecie” (atomowo – ta sama nagroda nie pójdzie dwa razy)
      const tr = await cennik.jeden(i.guildId, v('tryb'));
      if (!tr) return blad(i, 'Tego trybu **już nie ma** w cenniku - wybierz inny.');
      const nick = v('nick');
      if (!NICK_RE.test(nick)) return blad(i, 'Ups! **Nick w grze** to __3-16 znaków__: litery, cyfry i _.');
      const n = await Nagroda.findOneAndUpdate({ guildId: i.guildId, userId: i.user.id, code: v('nagroda'), status: 'czeka', $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }, { $set: { status: 'w_tickecie' } }, { new: true });
      if (!n) return blad(i, 'Tej nagrody **nie ma**, wygasła albo __już ją odbierasz__.');
      sprzataj.push(() => Nagroda.updateOne({ _id: n._id, status: 'w_tickecie' }, { $set: { status: 'czeka' } }));
      await i.deferReply({ flags: ui.EPH });
      answers.push({ label: q('nagroda').label, value: n.label }, { label: 'Kod Nagrody', value: n.code }, { label: 'Otrzymasz', value: kasa.pelna(n.kasa, tr.currency) }, { label: q('tryb').label, value: tr.name }, { label: q('nick').label, value: nick });
      Object.assign(dane, { rewardId: n.code, kasa: n.kasa, tryb: tr.key, trybName: tr.name, currency: tr.currency, nick, product: `${kasa.krotka(n.kasa, tr.currency)} ${tr.name}` });
    } else {
      for (const x of ty.questions || []) answers.push({ label: x.label, value: v(x.id).slice(0, 1000) });
      await i.deferReply({ flags: ui.EPH });
    }

    const { ticket, channel } = await utworz(i.guild, i.user, typId, { answers, ...dane });
    if (dane.rewardId) await Nagroda.updateOne({ guildId: i.guildId, code: dane.rewardId }, { $set: { ticketCode: ticket.code } });
    // „SUKCES” jak w BearShop: duży nagłówek, jedno zdanie bez cytatu
    return i.editReply(ui.forEdit(ui.panel({ title: 'Sukces', blocks: [`**Sukces!** Twój ticket **został utworzony**! Znajdziesz __go__ na <#${channel.id}>.`], ephemeral: true, small: false, footer: 'Sukces' })));
  } catch (err) {
    for (const f of sprzataj) await f().catch(() => {});
    throw err;
  }
}

// ───────────── ZDARZENIA ─────────────
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const o = otwarte.get(msg.channelId);
  if (!o) return;
  const ktoPisze = msg.author.id === o.userId ? 'user' : 'staff';
  const ost = ostatniZapis.get(msg.channelId);
  if (ost && ost.kto === ktoPisze && Date.now() - ost.at < MIN) return; // nie mielimy bazy przy każdej wiadomości
  ostatniZapis.set(msg.channelId, { kto: ktoPisze, at: Date.now() });
  if (ktoPisze === 'user') await Ticket.updateOne({ channelId: msg.channelId, status: 'open' }, { lastUserAt: new Date(), remindersSent: 0 });
  else if (obsluga(msg.member, { type: o.type, userId: o.userId })) await Ticket.updateOne({ channelId: msg.channelId, status: 'open' }, { lastStaffAt: new Date() });
}
async function channelDelete(ch) {
  if (!otwarte.has(ch.id)) return;
  otwarte.delete(ch.id);
  const t = await Ticket.findOneAndUpdate({ channelId: ch.id, status: 'open' }, { status: 'closed', closedAt: new Date(), closeReason: 'Kanał usunięty ręcznie' }, { new: true }).lean();
  if (t) await zwolnij(t.guildId, t);
}

// ───────────── AUTOMATY (co minutę) ─────────────
async function tick(guild) {
  const teraz = Date.now();
  const lista = await Ticket.find({ guildId: guild.id, status: 'open' });
  for (const t of lista) {
    try {
      // zaplanowane zamknięcie (np. po restarcie w trakcie odliczania)
      if (t.closeAt) {
        if (t.closeAt.getTime() <= teraz) await zamknij(guild, t._id);
        continue;
      }
      const ch = await guild.channels.fetch(t.channelId).catch((err) => (err.code === 10003 ? 'brak' : null));
      if (ch === 'brak') {
        otwarte.delete(t.channelId);
        await Ticket.updateOne({ _id: t._id }, { status: 'closed', closedAt: new Date(), closeReason: 'Kanał usunięty' });
        await zwolnij(guild.id, t);
        continue;
      }
      if (!ch) continue;
      const ty = typ(t.type);
      // Auto LC po realizacji
      if (t.realizedAt && ty.purchase && !t.lcDone && t.lcDueAt && t.lcDueAt.getTime() <= teraz) {
        await require('./lc.js').autoLc(guild, t);
        continue;
      }
      if (ty.tick) {
        await ty.tick(t, guild, ch);
        continue;
      }
      // „Powiadomiono…” → po cooldownie przycisk wraca
      if (t.notifyDisabled && t.notifyMsgId && t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN <= teraz) {
        const m = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
        if (m) await m.edit(ui.forEdit(powiadomienie(t, false))).catch(() => {});
        t.notifyDisabled = false;
        await t.save();
      }
      // cisza klienta (zespół odpisał, klient nie) → przypomnienia → samo zamknięcie
      if (!t.realizedAt && t.lastStaffAt && t.lastStaffAt > t.lastUserAt) {
        const cisza = teraz - t.lastStaffAt.getTime();
        const progi = T.clientRemindH || [];
        if (t.remindersSent < progi.length && cisza >= progi[t.remindersSent] * H) {
          const zamkniecie = t.lastStaffAt.getTime() + T.autoCloseH * H;
          await ch.send(ui.info([ui.quote(`**Halo, jesteś tam?** Ticket zamknie się sam ${ui.ts(zamkniecie / 1000)}.`, e('time'))], { title: 'Przypomnienie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Przypomnienie' }));
          const u = await guild.client.users.fetch(t.userId).catch(() => null);
          if (u) await u.send(ui.panel({ title: 'Przypomnienie', small: true, blocks: [ui.quote(`Zespół ${ui.marka()} czeka na Ciebie w <#${t.channelId}>! Ticket zamknie się ${ui.ts(zamkniecie / 1000)}.`, e('time'))], footer: 'Przypomnienie' })).catch(() => {});
          t.remindersSent += 1;
          await t.save();
        } else if (t.remindersSent >= progi.length && cisza >= T.autoCloseH * H) {
          await zaplanujZamkniecie(guild, t, { reason: 'Brak odpowiedzi klienta' });
        }
      }
    } catch (err) {
      console.error(`⚠️ Ticket ${t.code}:`, err.message);
    }
  }
}

// start: lista otwartych ticketów do pamięci
async function onReady() {
  const lista = await Ticket.find({ status: 'open' }, { channelId: 1, userId: 1, type: 1 }).lean();
  for (const t of lista) otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
}

module.exports = {
  name: 'tickety', prefix: 'tk', handle, tick, onReady, events: { messageCreate, channelDelete },
  rejestrujTyp, typ, blokada, utworz, pokazFormularz, podsumowanie, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, obsluga, otwarte, metoda, powiadomienie,
};
