// 💙 kxnto™︲TICKETY: menu z kategoriami → formularz (opis, budżet, termin, metoda płatności) → kanał w kategorii działu
// → przypięte PODSUMOWANIE TICKETA z awatarem + ping działu nad ramką → POWIADOMIENIE pod nim („Powiadom Zespół” – działa po X min)
// → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// 🔒 KŁÓDKA: po przejęciu kanał dostaje kłódkę w nazwie, a pisać mogą tylko klient, osoba przejmująca, dodane osoby i administracja.
// ZLECENIA: cena z prowizją metody, dane do płatności sprzedawcy jednym kliknięciem, „Zapłaciłem” klienta, etapy z paskiem postępu.
// LC: Zrealizowano → zarobek do rozliczeń, wzór LC dla klienta, po +rep ticket zamyka się sam (bez +rep po X h leci Auto LC).
// Zamknięcie: potwierdzenie → transkrypt HTML na #transkrypty i PV „ZAMKNIĘTO TWOJEGO TICKETA”.
// Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { ChannelType, FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const paydata = require('../services/paydata.js');
const klodka = require('../services/klodka.js');
const { ticketChannelName } = require('../style/symbols.js');
const { Ticket, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { zProwizja } = require('./payments.js');

const { e } = ui;
const T = config.tickets;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ETAPY = T.stages;
const REALIZACJA = Math.min(2, ETAPY.length - 1); // od tego etapu („W Realizacji”) cisza klienta jest ok – ticket sam się nie zamyka
const GOTOWE = ETAPY.length - 1;

// ───────────── typy ticketów ─────────────
// publiczne z configu + rozszerzane przez inne moduły (zgłoszenie oszusta: własne przyciski i sekcje)
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get('pomoc');
const TICKET_KATEGORIA = (id) => typ(id).category;
const ZLECENIA = T.types.filter((t) => t.order).map((t) => t.id);
// kto obsługuje dany typ (przejmuje, zamyka, ustawia) – domyślnie zespół
const obsluga = (member, t) => (typ(t.type).kto ? typ(t.type).kto(member, t) : ids.isStaff(member));
// 🔒 ticket przejęty przez kogoś innego → przyciski klika tylko ta osoba i administracja
const cudzy = (member, t) => Boolean(T.lockOnClaim && t.claimedBy && t.claimedBy !== member.id && !ids.isAdmin(member));
// kogo pingować przy otwarciu (rola działu)
const rolePing = (guild, t) => {
  const { TICKET_PING } = require('../setup.js');
  const klucze = typ(t.type).ping || TICKET_PING[typ(t.type).category] || ['admin'];
  return klucze.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
};
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id).toLowerCase());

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
  if (!TYPY.has(typId)) return 'Tej kategorii **już nie ma** - wybierz inną.';
  const otw = await Ticket.find({ guildId: interaction.guildId, userId: interaction.user.id, status: 'open' }).lean();
  if (otw.length >= T.maxOpen) return `Spokojnie, **już masz** ticket ${otw.map((t) => `<#${t.channelId}>`).join(' ')} - __tam__ na Ciebie czekamy!`;
  if (typ(typId).order && (await Guild.findOne({ guildId: interaction.guildId }, { ordersClosed: 1 }).lean())?.ordersClosed)
    return ui.fill(config.texts.errors.closed, { pings: ids.channelMention(interaction.guildId, 'pings', '#wybierz-pinga') });
  if (!ids.categoryId(interaction.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return null;
}

// formularz pod typ; pre = gotowe wartości (np. „Chcę Podobny Projekt” z portfolio)
function formularz(typId, pre = {}) {
  const t = typ(typId);
  const pola = (t.questions || []).map((q) => {
    if (q.type === 'metoda')
      return { id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz metodę płatności', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: `${p.fee}% Prowizji` })) };
    if (q.type === 'select') return { id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz z listy', options: q.options.map((o) => ({ label: o, value: o, default: pre[q.id] === o })) };
    return { ...q, value: pre[q.id] };
  });
  return ui.modal(`tk:form:${typId}`, t.modalTitle || t.label, pola);
}

// otwarcie formularza (z menu ticketów, portfolio, regulaminu)
async function pokazFormularz(interaction, typId, pre = {}) {
  const b = await blokada(interaction, typId);
  if (b) return interaction.reply(ui.notice(b, 'err'));
  return interaction.showModal(formularz(typId, pre));
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, dane = {}) {
  const { answers = [], members = [], ...reszta } = dane;
  const t = typ(typId);
  const parentId = ids.categoryId(guild.id, t.category);
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) throw Object.assign(new Error('Brak kategorii ticketów – wpisz /setup'), { brakSetupu: true });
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
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  // POWIADOMIENIE zaraz pod podsumowaniem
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
const etapTxt = (n) => ui.code(ETAPY[Math.min(n, GOTOWE)] || '—');
const etapPasek = (n) => ui.code(ui.pasek((Math.min(n, GOTOWE) + 1) / ETAPY.length));
function kwotaOpis(t) {
  const m = metoda(t.method);
  return `${ui.code(ui.zl(t.priceGr))}${m?.fee ? ` ${ui.code(`w tym ${m.fee}% ${m.name}`)}` : ''}`;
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
    ...t.answers.filter((a) => a.value).map((a) => ui.row(etykieta(a.label), ui.code(ui.tnij(a.value, 500)))),
    t.claimedBy ? ui.row('Obsługuje', `<@${t.claimedBy}>${t.locked ? ` ${e('lock')}` : ''}`) : null,
  ];
  const zlecenie = ty.order
    ? [
        ui.sekcja(e('puzzle'), 'Zlecenie:'),
        ui.row('Etap', `${etapTxt(t.stage)} ${etapPasek(t.stage)}`),
        ui.row('Do Zapłaty', t.priceGr ? kwotaOpis(t) : ui.code('Czeka Na Wycenę')),
        t.paidAt ? ui.row('Wpłata', `${ui.code('Potwierdzona')} ${ui.ts(t.paidAt)}`) : null,
        t.realizedAt ? ui.row('Status', `${ui.code('Zrealizowane')} ${ui.ts(t.realizedAt)}`) : null,
      ]
    : [];
  const bloki = [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info.filter(Boolean).join('\n')];
  if (zlecenie.length) bloki.push('sep', zlecenie.filter(Boolean).join('\n'));
  if (ty.bloki) for (const b of await ty.bloki(t, guild)) bloki.push('sep', b);
  // 3 stałe przyciski jeden pod drugim + dodatkowe z modułów (np. zgłoszenie oszusta: Potwierdź / Odrzuć)
  const dodatkowe = ty.przyciski ? await ty.przyciski(t, guild) : [];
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
  const tekst = ty.order
    ? '**Nikt z zespołu** jeszcze się __nie odezwał__? Czekasz na **wycenę projektu** dłużej, niż chcesz? **Kliknij** przycisk __poniżej__, a damy im **znać**!'
    : '**Nikt z zespołu** jeszcze się __nie odezwał__? **Kliknij** przycisk __poniżej__, a damy im **znać**, że czekasz!';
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
  if (min < 60) return `${min} min`;
  return min < 24 * 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${Math.floor(min / 1440)} d ${Math.floor((min % 1440) / 60)} h`;
};

// sekcje „Informacje O Tickecie / O Zleceniu” (PV klienta i #transkrypty)
function sekcjeTranskryptu(t, ty, { dlaZespolu = false } = {}) {
  const m = metoda(t.method);
  const bloki = [
    [
      ui.sekcja(e('info'), 'Informacje O Tickecie:'),
      ui.li(`**ID Ticketa:** ${ui.code(t.code)}`),
      dlaZespolu ? ui.li(`**Klient:** <@${t.userId}> ${ui.code(t.userTag)}`) : null,
      ui.li(`**Zamknięto Ticketa:** ${ui.ts(t.closedAt, 'F')}`),
      ui.li(`**Kategoria Ticketa:** ${ui.code(ty.label)}`),
      ui.li(`**Obsługiwał:** ${t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt')}`),
      dlaZespolu ? ui.li(`**Zamknął:** ${t.closedBy ? `<@${t.closedBy}>` : ui.code('Automat')}`) : null,
      ui.li(`**Powód:** ${ui.code(t.closeReason || 'Brak powodu')}`),
      ui.li(`**Czas Trwania:** ${ui.code(czasTrwania(t.createdAt, t.closedAt))}`),
    ]
      .filter(Boolean)
      .join('\n'),
  ];
  if (t.realizedAt && ty.order)
    bloki.push(
      'sep',
      [
        ui.sekcja(e('puzzle'), 'Informacje O Zleceniu:'),
        ui.li(`**Zamówiono:** ${ui.code(t.product || ty.label)}`),
        ui.li(`**Wydano:** ${ui.code(ui.zl(t.priceGr))}`),
        ui.li(`**Metoda Płatności:** ${ui.code(m?.name || t.method || '—')}`),
        t.realizedBy ? ui.li(`**Zrealizował:** <@${t.realizedBy}>`) : null,
      ]
        .filter(Boolean)
        .join('\n'),
    );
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
  // #transkrypty: karta + plik HTML pod ramką
  const kanalTr = ids.channelId(guild.id, 'transcripts');
  const tr = kanalTr && (await guild.channels.fetch(kanalTr).catch(() => null));
  if (tr) {
    const karta = ui.panel({ title: 'Transkrypt Ticketa', blocks: sekcjeTranskryptu(t, ty, { dlaZespolu: true }), after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript', footer: 'Transkrypty' });
    if (plik) karta.files = [...(karta.files || []), plik()];
    await tr.send(karta).catch((err) => console.error('⚠️ Transkrypt:', err.message));
  }
  if (user) {
    const bloki = [ui.quote(`**Hejka** <@${t.userId}>! Twój ticket został **__zamknięty__**. Dzięki za __zaufanie__ i **do następnego projektu**!`, e('thanks')), 'sep', ...sekcjeTranskryptu(t, ty)];
    const dm = ui.panel({ title: 'Zamknięto Twojego Ticketa', blocks: bloki, after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript', footer: 'Zamknięto Twojego Ticketa' });
    if (plik) dm.files = [...(dm.files || []), plik()];
    await user.send(dm).catch(() => {});
  }
  if (ty.poZamknieciu) await ty.poZamknieciu(t, guild).catch((err) => console.error('⚠️ Po zamknięciu:', err.message));
  registry.refreshSoon(guild, 'admin');
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── ETAPY I PŁATNOŚĆ ─────────────
// zmiana etapu: karta z paskiem postępu na tickecie, PV przy „Gotowe”
async function ustawEtap(guild, t, n, { ch, byId } = {}) {
  t.stage = Math.max(0, Math.min(n, GOTOWE));
  await t.save();
  await odswiezPodsumowanie(guild, t);
  const kanal = ch || (await guild.channels.fetch(t.channelId).catch(() => null));
  const opis = t.stage === GOTOWE ? '**Twój projekt** jest __gotowy__! Sprawdź go i **daj znać**, czy wszystko śmiga.' : `**Twoje zlecenie** idzie do przodu - teraz jest na etapie __${ETAPY[t.stage]}__!`;
  if (kanal)
    await kanal.send(
      ui.info([ui.quote(opis, e('rocket')), '', ui.row('Etap', `${etapTxt(t.stage)} ${etapPasek(t.stage)}`), byId ? ui.row('Zmienił', `<@${byId}>`) : null], { title: 'Etap Zlecenia', footer: 'Etap Zlecenia', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }),
    );
  if (t.stage === GOTOWE) {
    const u = await guild.client.users.fetch(t.userId).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Projekt Gotowy', small: true, blocks: [ui.quote(`**Twój projekt** w ${ui.marka()} jest __gotowy__! Wpadnij na <#${t.channelId}> i **sprawdź**, czy wszystko śmiga.`, e('rocket'))], footer: 'Etap Zlecenia' })).catch(() => {});
  }
}

// karta „Dane Do Płatności” na tickecie (dane sprzedawcy z Panelu Sprzedawcy)
function kartaPlatnosci(t, pole, dane, sprzedawcaId) {
  return ui.panel({
    title: 'Dane Do Płatności',
    blocks: [
      [
        ui.quote(`**Płać śmiało** <@${t.userId}>! Po wpłacie **kliknij** przycisk __poniżej__, a sprzedawca od razu ją **sprawdzi**.`, e('money')),
        '',
        ui.row('Metoda', ui.code(pole.nazwa), e(pole.emoji)),
        ui.row('Dane', ui.code(dane)),
        ui.row('Kwota', t.priceGr ? kwotaOpis(t) : ui.code('Poda Sprzedawca')),
        ui.row('Tytuł', ui.code(t.code)),
        ui.row('Sprzedawca', `<@${sprzedawcaId}>`),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('tk:zaplacil', 'Zapłaciłem!', e('ok')))],
    footer: 'Płatność',
    banner: 'platnosci',
    top: `<@${t.userId}>`,
    mentions: { users: [t.userId] },
  });
}

// ───────────── ZREALIZOWANO ─────────────
const modalReal = (t) => {
  const kwota = t.priceGr ? (t.priceGr / 100).toFixed(2) : '';
  return ui.modal('tk:realM', 'Zrealizowano', [
    { id: 'co', label: 'Co Zostało Zrobione? (Trafi Do LC)', placeholder: 'np. Bot Discord', value: t.product || typ(t.type).label, max: 100 },
    { id: 'kwota', label: 'Kwota Od Klienta (Zł)', placeholder: 'np. 150.00', value: kwota, max: 10 },
    { id: 'metoda', label: 'Metoda Płatności', type: 'select', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === t.method })) },
    { id: 'zarobek', label: 'Ile Zarobiłeś (Zł)', placeholder: 'np. 150.00 - od tego liczy się opłata studia', value: kwota, max: 10 },
    { id: 'screen', label: 'Screen Projektu Albo Wpłaty', type: 'file', required: T.proofRequired === true, maxValues: 5 },
  ]);
};

// zlecenie zrealizowane → sprzedaż do rozliczeń, rangi klienta, prośba o LC z gotowym wzorem
async function zrealizuj(interaction, t, { product, priceGr, method, profitGr, pliki }) {
  const guild = interaction.guild;
  t.set({ product, priceGr, method, profitGr, stage: GOTOWE, realizedAt: new Date(), realizedBy: interaction.user.id, lcDueAt: new Date(Date.now() + T.autoLcH * H), claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  const m = metoda(method);
  const proofs = await proofy.zapisz(guild, 'Proof Zlecenia', [ui.row('Ticket', ui.code(t.code)), ui.row('Sprzedawca', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), ui.row('Zlecenie', ui.code(product)), ui.row('Kwota', ui.code(ui.zl(priceGr)))], pliki, { user: interaction.user });
  // sprzedawca: zarobek → opłata studia do zapłaty + log „ROZLICZENIE ZLECENIA”
  const sale = await require('../services/sellers.js').zapiszSprzedaz(guild, interaction.user.id, t, { proofs }).catch((err) => console.error('⚠️ Sprzedaż:', err.message));
  // ranga Klient + rangi za wydaną kaskę – nadają się same
  await require('./client.js').nadajRangi(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  const wzor = require('./lc.js').wzorDla(interaction.user.username, t);
  const lcKanal = ids.channelMention(guild.id, 'lc', '#legit-checks');
  await interaction.channel.send(
    ui.panel({
      title: 'Legit Check',
      blocks: [
        [ui.sekcja(e('legit'), 'Prośba O Legit Checka'), ui.cta(`**Projekt oddany!** Prosimy o wystawienie __Legit Checka__ <@${t.userId}>!`)].join('\n'),
        'sep',
        `${ui.sekcja(e('pencil'), 'Wzór:')}\n\`\`\`${wzor}\`\`\``,
        'sep',
        ui.cta(`Ticket **zamknie się automatycznie** po wystawieniu **LC** na ${lcKanal}!`),
      ],
      banner: 'lc',
      footer: 'Legit Check',
      top: `<@${t.userId}>`,
      mentions: { users: [t.userId] },
    }),
  );
  await interaction.channel.send({ content: wzor, allowedMentions: { parse: [] } }); // goły tekst – łatwo skopiować na telefonie
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user)
    await user
      .send(
        ui.panel({
          title: 'Zlecenie Zrealizowane',
          blocks: [
            ui.quote(`**Dzięki za zlecenie!** Twój projekt jest __gotowy__ - niech **śmiga bez błędów**!`, e('ok')),
            'sep',
            [ui.row('Zamówiono', ui.code(product)), ui.row('Zapłacono', ui.code(ui.zl(priceGr))), ui.row('Metoda Płatności', ui.code(m?.name || method || '—')), ui.row('Zrealizował', `<@${interaction.user.id}>`)].join('\n'),
            'sep',
            `${ui.quote('**Twój Legit Check:**', e('pencil'))}\n> \`${wzor}\`\n\n${ui.cta(`**Wklej** go na ${lcKanal} - ticket __zamknie się sam__!`)}`,
          ],
          footer: 'Zlecenie',
        }),
      )
      .catch(() => {});
  await log(guild, 'tickety', 'Zlecenie Zrealizowane', [ui.row('Zlecenie', ui.code(product)), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(m?.name || method || '—')), ui.row('Zrealizował', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), proofs.length ? ui.row('Proof', proofy.linki(proofs)) : null, ui.row('Ticket', ui.code(t.code))], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
  return sale;
}

// ───────────── PRZEJMOWANIE + 🔒 KŁÓDKA ─────────────
async function przejmij(i, t, naKogo) {
  t.claimedBy = naKogo;
  if (naKogo) t.lastStaffAt = new Date();
  await t.save();
  await klodka.zastosuj(i.guild, i.channel, t, typ(t.type).chEmoji);
  await odswiezPodsumowanie(i.guild, t);
}
const kartaPrzejecia = (t, uid) =>
  ui.info(
    [
      ui.quote(`<@${uid}> **przejął** Twój ticket! Od teraz **ogarnia** Twoją sprawę __od A do Z__.`, e('support')),
      T.lockOnClaim ? `\n${ui.cta('Ticket jest **zamknięty na kłódkę** - piszecie tu tylko __we dwoje__ (i administracja).', e('lock'))}` : null,
    ],
    { title: 'Ticket Przejęty', footer: 'Obsługa Ticketa', top: `<@${t.userId}>`, mentions: { users: [t.userId] } },
  );

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const ODP = (tresc, typ_ = 'ok', tytul) => ui.notice(tresc, typ_, tytul);

async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');

  // menu „Stwórz ticket”
  if (akcja === 'typ') {
    const typId = i.values[0];
    if (typId === 'oszust') await require('./scam.js').pokazZgloszenie(i);
    else await pokazFormularz(i, typId);
    return registry.reset(i, 'tickets');
  }
  // skrót do formularza z innych paneli (np. regulamin → pomoc)
  if (akcja === 'otworz') return pokazFormularz(i, a1);
  // wysłany formularz
  if (akcja === 'form') return wyslanyFormularz(i, a1);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty** albo __nie ma go w bazie__.', 'err'));
  const ty = typ(t.type);
  const czyObsluga = obsluga(i.member, t);
  const autor = i.user.id === t.userId;
  const BRAK = () => i.reply(ODP(config.texts.errors.noStaff, 'err'));
  const zajety = () => i.reply(ODP(`Ten ticket **obsługuje już** <@${t.claimedBy}> ${e('lock')} - klika tu tylko __ta osoba__ i administracja.`, 'err', 'Ticket Zajęty'));

  // ── zamykanie: zlecenie → potwierdzenie, reszta → powód
  if (akcja === 'close') {
    if (!czyObsluga && !autor) return BRAK();
    if (!autor && cudzy(i.member, t)) return zajety();
    if (ty.order)
      return i.reply(
        ui.panel({
          title: 'Potwierdzenie Zamknięcia',
          blocks: [[ui.sekcja(e('info'), 'Potwierdzenie zamknięcia ticketa'), ui.quote('**Czy zlecenie zostało zrealizowane?**'), ui.quote('Jeśli **nie**, kliknij __drugi przycisk__ i **napisz**, co poszło nie tak - **administracja** to sprawdzi.')].join('\n')],
          rows: ui.stack(ui.button('tk:closeTak', 'Tak, zlecenie zrealizowane', e('ok')), ui.button('tk:closeNie', 'Nie, nie zrealizowano', e('no'))),
          ephemeral: true,
          small: false,
          footer: 'Potwierdzenie Zamknięcia',
        }),
      );
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Powód (opcjonalnie)', placeholder: 'np. Sprawa załatwiona', required: false, max: 200 }]));
  }
  if (akcja === 'closeTak') {
    if (!czyObsluga && !autor) return BRAK();
    // zespół, a nic nieodhaczone → najpierw okienko „Zrealizowano” (zarobek, LC)
    if (czyObsluga && !autor && !t.realizedAt) return i.showModal(modalReal(t));
    await i.update(ui.forEdit(ODP('**Zamykam** ticket...', 'ok', 'Zamykanie Ticketa')));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: autor ? 'Zrealizowano (potwierdził klient)' : 'Zlecenie zrealizowane' });
  }
  if (akcja === 'closeNie') {
    if (!czyObsluga && !autor) return BRAK();
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Co Poszło Nie Tak?', placeholder: 'np. Klient zrezygnował, budżet nie pasował...', max: 200 }]));
  }
  if (akcja === 'closeM') {
    if (!czyObsluga && !autor) return BRAK();
    await i.reply(ODP('**Zamykam** ticket...', 'ok', 'Zamykanie Ticketa'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.wartosc(i, 'powod') || (autor && !czyObsluga ? 'Zamknięty przez klienta' : 'Brak powodu') });
  }

  // ── powiadom zespół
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
    // przejęty ticket → pingujemy konkretną osobę (kanał + PV), wolny → cały dział
    const pingi = t.claimedBy ? [] : rolePing(i.guild, t);
    const tresc = t.claimedBy ? `<@${t.claimedBy}>` : pingi.map((r) => `<@&${r}>`).join(' ');
    const ping = tresc && (await i.channel.send({ content: tresc, allowedMentions: { roles: pingi, users: t.claimedBy ? [t.claimedBy] : [] } }).catch(() => null));
    if (ping) setTimeout(() => ping.delete().catch(() => {}), 5000).unref?.(); // ping robi swoje i znika
    if (t.claimedBy) {
      const u = await i.client.users.fetch(t.claimedBy).catch(() => null);
      if (u) await u.send(ui.panel({ title: 'Klient Czeka', small: true, blocks: [ui.quote(`<@${t.userId}> **czeka** na Ciebie w <#${t.channelId}> - __wpadnij__, zanim się zniecierpliwi!`, e('bell'))], footer: 'Powiadomienie' })).catch(() => {});
    }
    await log(i.guild, 'tickety', 'Powiadomiono Zespół', [ui.row('Klient', `<@${t.userId}>`), ui.row('Ticket', ui.code(t.code)), ui.row('Kanał', `<#${t.channelId}>`)], { user: i.user });
    return i.followUp(ODP('**Dałem znać** zespołowi - zaraz __ktoś wpadnie__!', 'ok', 'Powiadomienie')).catch(() => {});
  }

  // ── klient: „Zapłaciłem!” pod danymi do płatności
  if (akcja === 'zaplacil') {
    if (!autor) return i.reply(ODP('To przycisk __dla klienta__!', 'err'));
    if (t.paidAt) return i.reply(ODP('Ta wpłata jest **już potwierdzona**!', 'info', 'Płatność'));
    await i.reply(ODP('**Dzięki!** Sprzedawca już __sprawdza__ wpłatę.', 'ok', 'Płatność'));
    const kogo = t.claimedBy || t.realizedBy;
    return i.channel.send(
      ui.info([ui.quote(`<@${t.userId}> **wysłał** wpłatę${t.priceGr ? ` ${ui.code(ui.zl(t.priceGr))}` : ''}! **Sprawdź konto** i kliknij przycisk __poniżej__.`, e('money'))], {
        title: 'Klient Zapłacił',
        rows: [ui.buttons(ui.button('tk:wplata', 'Potwierdź Wpłatę', e('ok'), 'green'))],
        footer: 'Płatność',
        top: kogo ? `<@${kogo}>` : undefined,
        mentions: { users: kogo ? [kogo] : [] },
      }),
    );
  }

  // od tego miejsca – tylko obsługa, a przy kłódce tylko osoba przejmująca i administracja
  if (!czyObsluga) return BRAK();
  if (cudzy(i.member, t)) return zajety();

  if (akcja === 'claim') {
    if (!t.claimedBy) {
      if (autor) return i.reply(ODP('Nie przejmiesz **własnego** ticketu!', 'err'));
      const blok = ty.order ? await require('../services/sellers.js').blokadaLimitu(i.guild, i.member) : null;
      if (blok) return i.reply(ODP(blok, 'err'));
    }
    const przejmuje = !t.claimedBy;
    await i.deferUpdate();
    await przejmij(i, t, przejmuje ? i.user.id : null);
    await log(i.guild, 'tickety', przejmuje ? 'Ticket Przejęty' : 'Ticket Odprzejęty', [ui.row(przejmuje ? 'Przejął' : 'Oddał', `<@${i.user.id}>`), ui.row('Ticket', ui.code(t.code)), ui.row('Klient', `<@${t.userId}>`)], { user: i.user });
    return i.channel.send(przejmuje ? kartaPrzejecia(t, i.user.id) : ui.info([ui.quote('Ticket **wolny** - kłódka zdjęta, zaraz __ktoś przejmie__!', e('unlock'))], { title: 'Ticket Wolny', footer: 'Obsługa Ticketa' }));
  }

  if (akcja === 'set') {
    const opcje = [
      ...(ty.order
        ? [
            { label: 'Ustaw Cenę', value: 'cena', emoji: e('money') },
            { label: 'Wyślij Dane Do Płatności', value: 'dane', emoji: e('card') },
            { label: 'Etap Zlecenia', value: 'etap', emoji: e('rocket') },
          ]
        : []),
      { label: 'Dodaj Osobę', value: 'dodaj', emoji: e('plus') },
      { label: 'Usuń Osobę', value: 'usun', emoji: e('leave') },
      { label: 'Wezwij Klienta', value: 'wezwij', emoji: e('bell') },
      { label: 'Przekaż Ticketa', value: 'przekaz', emoji: e('handshake') },
      { label: 'Zmień Kategorię', value: 'typ', emoji: e('folder') },
      ...(ty.order ? [{ label: 'Zrealizowano', value: 'zrealizowano', emoji: e('ok') }] : []),
    ];
    return i.reply(
      ui.panel({
        title: 'Ustawienia Ticketa',
        blocks: [[ui.quote('**Co chcesz** zmienić w __tym tickecie__?', e('settings')), '', ui.cta('**Wybierz** opcję z menu __**poniżej**__!')].join('\n')],
        rows: [ui.select('tk:opt', 'Wybierz Opcję Z Menu Poniżej...', opcje)],
        ephemeral: true,
        footer: 'Ustawienia Ticketa',
      }),
    );
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'dodaj' || v === 'usun') return i.showModal(ui.modal(`tk:osoba:${v}`, v === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę', [{ id: 'osoba', label: 'Wybierz Osobę', type: 'user', maxValues: 1 }]));
    if (v === 'przekaz') return i.showModal(ui.modal('tk:przekazM', 'Przekaż Ticketa', [{ id: 'osoba', label: 'Komu Przekazać?', type: 'user', maxValues: 1 }]));
    if (v === 'wezwij') {
      const kiedy = t.calledAt && t.calledAt.getTime() + 10 * MIN;
      if (kiedy && kiedy > Date.now()) return i.update(ui.forEdit(ODP(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err')));
      await Ticket.updateOne({ _id: t._id }, { calledAt: new Date() });
      await i.channel.send(ui.info([ui.quote(`<@${t.userId}>, zespół **czeka** na __Twoją odpowiedź__!`, e('bell'))], { title: 'Wezwanie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Wezwanie' }));
      const u = await i.client.users.fetch(t.userId).catch(() => null);
      const ok = u && (await u.send(ui.panel({ title: 'Wezwanie', small: true, blocks: [ui.quote(`Zespół ${ui.marka()} czeka na Ciebie w <#${t.channelId}>!`, e('bell'))], footer: 'Wezwanie' })).catch(() => null));
      return i.update(ui.forEdit(ODP(`**Wezwano** klienta${ok ? ' (kanał + PV)' : ' (PV zablokowane - tylko kanał)'}.`, 'ok', 'Ustawienia Ticketa')));
    }
    if (v === 'typ') {
      const lista = [...TYPY.values()].filter((x) => x.id !== t.type && x.id !== 'oszust');
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Zmień Kategorię',
            blocks: [[ui.quote('**Do jakiego działu** przenieść ticket?', e('folder')), '', ui.cta('**Wybierz** kategorię z menu __**poniżej**__!')].join('\n')],
            rows: [ui.select('tk:przenies', 'Wybierz Kategorię Z Menu Poniżej...', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))],
            ephemeral: true,
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    }
    if (!ty.order) return i.update(ui.forEdit(ODP('To działa tylko na __ticketach ze zleceniem__.', 'err')));
    if (t.realizedAt) return i.update(ui.forEdit(ODP('To zlecenie jest **już zrealizowane**!', 'err')));
    if (v === 'cena') return i.showModal(ui.modal('tk:cenaM', 'Ustaw Cenę', [{ id: 'kwota', label: 'Cena Zlecenia (Zł, Bez Prowizji)', placeholder: 'np. 150.00', value: t.baseGr ? (t.baseGr / 100).toFixed(2) : '', max: 10 }]));
    if (v === 'zrealizowano') return i.showModal(modalReal(t));
    if (v === 'etap')
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Etap Zlecenia',
            blocks: [[ui.quote('**Na jakim etapie** jest __projekt__? Klient dostanie info **od razu**.', e('rocket')), '', ui.cta('**Wybierz** etap z menu __**poniżej**__!')].join('\n')],
            rows: [ui.select('tk:etap', 'Wybierz Etap Z Menu Poniżej...', ETAPY.map((x, n) => ({ label: x, value: String(n), default: n === t.stage })))],
            ephemeral: true,
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    if (v === 'dane') {
      const d = await paydata.pobierz(i.guildId, i.user.id);
      const sa = paydata.zapisane(d);
      if (!sa.length)
        return i.update(
          ui.forEdit(
            ui.panel({
              title: 'Dane Płatności',
              blocks: [[ui.quote('Nie masz jeszcze **zapisanych danych** do płatności!', e('card')), '', ui.cta('**Kliknij** przycisk __**poniżej**__, uzupełnij je raz i **wracaj** tu!')].join('\n')],
              rows: [ui.buttons(ui.button('sp:dane', 'Uzupełnij Dane', e('pencil')))],
              ephemeral: true,
              footer: 'Ustawienia Ticketa',
            }),
          ),
        );
      const pasuje = paydata.dlaMetody(t.method);
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Dane Do Płatności',
            blocks: [[ui.quote(`**Klient** wybrał metodę ${ui.code(metoda(t.method)?.name || '—')}. Które __dane__ mam mu **wysłać**?`, e('card')), '', ui.cta('**Wybierz** dane z menu __**poniżej**__!')].join('\n')],
            rows: [ui.select('tk:dane', 'Wybierz Dane Z Menu Poniżej...', sa.map((p) => ({ label: p.id === pasuje.id ? `${p.nazwa} (Wybór Klienta)` : p.nazwa, value: p.id, emoji: e(p.emoji) })))],
            ephemeral: true,
            footer: 'Ustawienia Ticketa',
          }),
        ),
      );
    }
    return null;
  }

  if (akcja === 'dane') {
    const pole = paydata.pole(i.values[0]);
    const d = await paydata.pobierz(i.guildId, i.user.id);
    if (!pole || !d?.[pole.id]) return i.update(ui.forEdit(ODP('Tych danych **już nie masz** zapisanych.', 'err')));
    await i.channel.send(kartaPlatnosci(t, pole, d[pole.id], i.user.id));
    if (t.stage === 0) {
      t.stage = Math.min(1, GOTOWE);
      await t.save();
      await odswiezPodsumowanie(i.guild, t);
    }
    return i.update(ui.forEdit(ODP('**Wysłane!** Klient widzi dane i przycisk __Zapłaciłem__.', 'ok', 'Dane Do Płatności')));
  }

  if (akcja === 'wplata') {
    if (t.paidAt) return i.update(ui.forEdit(ui.info([ui.quote('Ta wpłata jest **już potwierdzona**!', e('ok'))], { title: 'Wpłata Potwierdzona', footer: 'Płatność' })));
    t.paidAt = new Date();
    await i.update(ui.forEdit(ui.info([ui.quote(`<@${i.user.id}> **potwierdził** wpłatę${t.priceGr ? ` ${ui.code(ui.zl(t.priceGr))}` : ''}. **Dzięki** <@${t.userId}>, __zaczynamy kodować__!`, e('ok'))], { title: 'Wpłata Potwierdzona', footer: 'Płatność' })));
    await log(i.guild, 'finanse', 'Wpłata Klienta', [ui.row('Klient', `<@${t.userId}>`), ui.row('Kwota', ui.code(ui.zl(t.priceGr))), ui.row('Metoda', ui.code(metoda(t.method)?.name || '—')), ui.row('Potwierdził', `<@${i.user.id}>`), ui.row('Ticket', ui.code(t.code))], { user: i.user });
    return ustawEtap(i.guild, t, Math.max(t.stage, REALIZACJA), { ch: i.channel });
  }

  if (akcja === 'etap') {
    const n = Number(i.values[0]);
    if (!ty.order || t.realizedAt || !ETAPY[n]) return i.update(ui.forEdit(ODP('Tego etapu **nie da się** już zmienić.', 'err')));
    if (n === t.stage) return i.update(ui.forEdit(ODP(`Zlecenie **już jest** na etapie ${etapTxt(n)}.`, 'info', 'Etap Zlecenia')));
    await i.update(ui.forEdit(ODP(`**Ustawione!** Etap: ${etapTxt(n)}`, 'ok', 'Etap Zlecenia')));
    return ustawEtap(i.guild, t, n, { ch: i.channel, byId: i.user.id });
  }

  if (akcja === 'osoba') {
    const uid = ui.osoby(i, 'osoba')[0];
    if (!uid) return i.reply(ODP('Nie wybrano **nikogo**!', 'err'));
    if (uid === t.userId) return i.reply(ODP(a1 === 'usun' ? 'Nie możesz **usunąć autora** ticketu!' : 'Autor **już tu jest**!', 'err'));
    if (a1 === 'usun' && !t.members.includes(uid)) return i.reply(ODP('Tej osoby **nie dodano** do ticketu - nie ma czego usuwać.', 'err'));
    t.members = a1 === 'dodaj' ? [...new Set([...t.members, uid])] : t.members.filter((x) => x !== uid);
    await t.save();
    await klodka.zastosuj(i.guild, i.channel, t, ty.chEmoji);
    await i.channel.send(
      a1 === 'dodaj'
        ? ui.info([ui.quote(`<@${uid}> **dołączył** do __ticketu__!`, e('plus'))], { title: 'Nowa Osoba', top: `<@${uid}>`, mentions: { users: [uid] }, footer: 'Ustawienia Ticketa' })
        : ui.info([ui.quote(`<@${uid}> **nie ma już** dostępu do __ticketu__.`, e('leave'))], { title: 'Usunięta Osoba', footer: 'Ustawienia Ticketa' }),
    );
    return i.reply(ODP('**Gotowe!**', 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'przekazM') {
    const uid = ui.osoby(i, 'osoba')[0];
    const m = uid && (await i.guild.members.fetch(uid).catch(() => null));
    if (!m || !obsluga(m, t) || uid === t.userId) return i.reply(ODP('Ticket przekażesz tylko **osobie z zespołu**!', 'err'));
    if (uid === t.claimedBy) return i.reply(ODP('Ta osoba **już obsługuje** ten ticket.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await przejmij(i, t, uid);
    await i.channel.send({ ...kartaPrzejecia(t, uid), allowedMentions: { users: [t.userId, uid] } });
    await log(i.guild, 'tickety', 'Ticket Przekazany', [ui.row('Przekazał', `<@${i.user.id}>`), ui.row('Komu', `<@${uid}>`), ui.row('Ticket', ui.code(t.code))], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`**Przekazane!** Od teraz obsługuje go <@${uid}>.`, 'ok', 'Ustawienia Ticketa')));
  }

  if (akcja === 'cenaM') {
    if (t.realizedAt) return i.reply(ODP('To zlecenie jest **już zrealizowane**!', 'err'));
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Cenę** wpisz jak __150.00__.', 'err'));
    t.set({ baseGr: gr, priceGr: zProwizja(gr, metoda(t.method)), stage: Math.max(t.stage, Math.min(1, GOTOWE)) });
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(
      ui.info([ui.quote(`**Wycena gotowa!** Pasuje Ci taka cena? **Napisz** tutaj, a zaraz dostaniesz __dane do płatności__.`, e('money')), '', ui.row('Zlecenie', ui.code(t.product || ty.label)), ui.row('Do Zapłaty', kwotaOpis(t))], { title: 'Wycena', footer: 'Wycena', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }),
    );
    return i.reply(ODP(`**Cena ustawiona:** ${kwotaOpis(t)}`, 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'realM') {
    if (!ty.order) return i.reply(ODP('To działa tylko na __ticketach ze zleceniem__.', 'err'));
    const product = String(ui.wartosc(i, 'co') || '').replace(/[[\]`\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    const zarobek = ui.grosze(ui.wartosc(i, 'zarobek'));
    if (!product) return i.reply(ODP('Napisz, **co zostało zrobione** - np. __Bot Discord__.', 'err'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Kwotę** wpisz jak __150.00__.', 'err'));
    if (zarobek === null) return i.reply(ODP('Ups! **Ile zarobiłeś** wpisz jak __120.00__.', 'err'));
    if (zarobek > gr) return i.reply(ODP('Zarobek **nie może być większy** niż __kwota od klienta__!', 'err'));
    if (t.realizedAt) return i.reply(ODP('To zlecenie jest **już zrealizowane**!', 'err'));
    const pliki = ui.pliki(i, 'screen');
    if (T.proofRequired === true && !pliki.length) return i.reply(ODP('Dorzuć **screena** projektu albo wpłaty.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const sale = await zrealizuj(i, t, { product, priceGr: gr, method: ui.wartosc(i, 'metoda') || t.method, profitGr: zarobek, pliki });
    return i.editReply(ui.forEdit(ODP(`**Gotowe!** Klient dostał wzór LC.${sale?.shopGr ? ` Opłata studia (${sale.pct}%): ${ui.code(ui.zl(sale.shopGr))} - zapłacisz ją w __rozliczeniach__.` : ''}`, 'ok', 'Zrealizowano')));
  }

  if (akcja === 'przenies') {
    const nowy = TYPY.get(i.values[0]);
    if (!nowy || !ids.categoryId(i.guildId, nowy.category)) return i.update(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
    await i.update(ui.forEdit(ODP(`**Przeniesiono** do działu ${ui.code(nowy.label)}!`, 'ok', 'Ustawienia Ticketa')));
    t.type = nowy.id;
    if (nowy.order && !t.product) t.product = nowy.label;
    await t.save();
    otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
    await i.channel.setParent(ids.categoryId(i.guildId, nowy.category), { lockPermissions: false }).catch(() => {});
    await klodka.zastosuj(i.guild, i.channel, t, nowy.chEmoji); // nowy dział = nowe osoby z dostępem
    await odswiezPodsumowanie(i.guild, t);
    return i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **przeniósł** ticket do działu ${ui.code(nowy.label)}.`, e('folder'))], { title: 'Zmiana Kategorii', footer: 'Ustawienia Ticketa' }));
  }
  return null;
}

// ───────────── WYSŁANY FORMULARZ → KANAŁ TICKETU ─────────────
async function wyslanyFormularz(i, typId) {
  const b = await blokada(i, typId);
  if (b) return i.reply(ui.notice(b, 'err'));
  const ty = typ(typId);
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const m = metoda(v('metoda'));
  if (ty.order && !m) return i.reply(ui.notice('Wybierz **metodę płatności** z listy.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const answers = (ty.questions || []).map((q) => ({ label: q.label, value: q.type === 'metoda' ? m.name : v(q.id).slice(0, 1000) }));
  const dane = ty.order ? { product: [ty.label, v('rodzaj')].filter(Boolean).join(' - '), budget: v('budzet'), deadline: v('termin'), method: m.id } : {};
  const { channel } = await utworz(i.guild, i.user, typId, { answers, ...dane });
  return i.editReply(ui.forEdit(ui.panel({ title: 'Sukces', blocks: [ui.quote(`**Sukces!** Twój ticket **został utworzony**! Znajdziesz __go__ na <#${channel.id}>.`, e('ok'))], ephemeral: true, small: false, footer: 'Sukces' })));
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
  await Ticket.updateOne({ channelId: ch.id, status: 'open' }, { status: 'closed', closedAt: new Date(), closeReason: 'Kanał usunięty ręcznie' });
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
        continue;
      }
      if (!ch) continue;
      const ty = typ(t.type);
      // Auto LC po realizacji
      if (t.realizedAt && ty.order && !t.lcDone && t.lcDueAt && t.lcDueAt.getTime() <= teraz) {
        await require('./lc.js').autoLc(guild, t);
        continue;
      }
      // „Powiadomiono…” → po cooldownie przycisk wraca
      if (t.notifyDisabled && t.notifyMsgId && t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN <= teraz) {
        const m = await ch.messages.fetch(t.notifyMsgId).catch(() => null);
        if (m) await m.edit(ui.forEdit(powiadomienie(t, false))).catch(() => {});
        t.notifyDisabled = false;
        await t.save();
      }
      // cisza klienta (zespół odpisał, klient nie) → przypomnienia → samo zamknięcie; projekt w realizacji czeka na nas, nie na klienta
      const wRealizacji = ty.order && t.stage >= REALIZACJA;
      if (!t.realizedAt && !wRealizacji && t.lastStaffAt && t.lastStaffAt > t.lastUserAt) {
        const cisza = teraz - t.lastStaffAt.getTime();
        const progi = T.clientRemindH || [];
        if (t.remindersSent < progi.length && cisza >= progi[t.remindersSent] * H) {
          const zamkniecie = t.lastStaffAt.getTime() + T.autoCloseH * H;
          await ch.send(ui.info([ui.quote(`**Halo, jesteś tam?** Ticket zamknie się sam ${ui.ts(zamkniecie / 1000)}.`, e('time')), '', ui.cta('**Napisz** cokolwiek, a ticket __zostaje__!')], { title: 'Przypomnienie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Przypomnienie' }));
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
  rejestrujTyp, typ, TICKET_KATEGORIA, ZLECENIA, ETAPY, etapTxt, etapPasek, blokada, utworz, pokazFormularz, podsumowanie, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, obsluga, cudzy, otwarte, metoda, powiadomienie,
};
