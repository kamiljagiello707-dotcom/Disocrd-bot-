// 🎮 TanieGierki︲TICKETY (układ 1:1 jak BearShop): menu z kategoriami → formularz (pytania pod typ, metoda płatności z listy)
// → kanał w kategorii działu → przypięte PODSUMOWANIE TICKETA z awatarem + ping działu nad ramką → zaraz pod nim POWIADOMIENIE
// („Powiadom Sprzedawców” – działa po X min, potem szare „Powiadomiono…” + ping) → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// System LC: sprzedawca klika Zrealizowano → „Wystaw Legitcheck” (Produkt, Cena, Ilość, Metoda, Ile zarobiłeś) → w tickecie
// „Prośba o Legit Checka” + wzór do skopiowania → po +rep ticket zamyka się sam (bez +rep po X h leci Auto LC).
// Zamknięcie: potwierdzenie (czy transakcja się udała) → transkrypt HTML na logi i PV „ZAMKNIĘTO TWOJEGO TICKETA”.
// Wszystkie automaty liczą od dat w bazie, więc działają po restarcie.
const { PermissionFlagsBits, ChannelType, ModalBuilder, LabelBuilder, UserSelectMenuBuilder, FileBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { ticketChannelName, cleanNick } = require('../style/symbols.js');
const { Ticket, Guild, Product } = require('../db/models');
const { log, kto } = require('../logs.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');

const { e } = ui;
const P = PermissionFlagsBits;
const T = config.tickets;
const OSOBA = [P.ViewChannel, P.ReadMessageHistory, P.SendMessages, P.AttachFiles, P.EmbedLinks, P.AddReactions];
const MIN = 60 * 1000;
const H = 60 * MIN;

// ───────────── typy ticketów ─────────────
// publiczne z configu + dokładane przez inne moduły (mm, oszust, rekrutacja, dowod)
const TYPY = new Map(T.types.map((t) => [t.id, { ...t }]));
const rejestrujTyp = (id, def) => TYPY.set(id, { ...(TYPY.get(id) || {}), ...def, id });
const typ = (id) => TYPY.get(id) || TYPY.get('inne');
// kto obsługuje dany typ (przejmuje, zamyka, ustawia) – domyślnie zespół
const obsluga = (member, t) => (typ(t.type).kto ? typ(t.type).kto(member, t) : ids.isStaff(member));
// kogo pingować przy otwarciu (rola działu)
const rolePing = (guild, t) => {
  const { TICKET_PING } = require('../setup.js');
  const klucze = typ(t.type).ping || TICKET_PING[typ(t.type).category] || ['admin'];
  return klucze.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
};
const metoda = (id) => config.payments.find((p) => p.id === id || p.name.toLowerCase() === String(id).toLowerCase());
const KTO = { Sprzedawców: 'Sprzedawca', Support: 'Support', Realizatorów: 'Realizator', Middlemanów: 'Middleman', Administracji: 'Administracja' };

// kanały otwartych ticketów (żeby nie pytać bazy przy każdej wiadomości): channelId → { id, userId, type }
const otwarte = new Map();
const ostatniZapis = new Map(); // channelId → { kto: 'user'|'staff', at }

// ───────────── PANEL „STWÓRZ TICKET” ─────────────
async function panelTicketow() {
  const tx = config.texts.tickets;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('cart')), '', ui.cta(tx.cta)].join('\n')],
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
  if (typ(typId).purchase && (await Guild.findOne({ guildId: interaction.guildId }, { shopClosed: 1 }).lean())?.shopClosed) return 'Sklep jest **chwilowo zamknięty**! Wróć __później__.';
  if (!ids.categoryId(interaction.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return null;
}

// formularz pod typ (zakup może mieć już wpisaną gierkę z cennika)
function formularz(typId, produkt) {
  const t = typ(typId);
  const pola = (t.questions || []).map((q) => {
    if (q.type === 'metoda')
      return { id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz metodę płatności', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: p.fee ? `${p.fee}% Prowizji${p.min ? ` • od ${p.min} zł` : ''}` : '0% Prowizji' })) };
    if (q.id === 'produkt' && produkt) return { ...q, value: produkt.name };
    return q;
  });
  return ui.modal(`tk:form:${typId}${produkt ? `:${produkt.key}` : ''}`, t.modalTitle || t.label, pola);
}

// otwarcie formularza (z menu ticketów albo z przycisku „Kliknij, aby zakupić!” w cenniku / restocku)
async function pokazFormularz(interaction, typId, produkt) {
  const b = await blokada(interaction, typId);
  if (b) return interaction.reply(ui.notice(b, 'err'));
  if (produkt && produkt.stock === 0) return interaction.reply(ui.notice(`Ojj, **${produkt.name}** chwilowo __niedostępne__! Włącz ping **Restock** - damy znać.`, 'err'));
  return interaction.showModal(formularz(typId, produkt));
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, { answers = [], product = '', qty = 1, method = '', priceGr = 0, promoPct = 0, discountCode = '', discountPct = 0, refId = null, dueAt = null, members = [], rows } = {}) {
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
  for (let i = 0; i < 5 && !doc; i += 1)
    doc = await Ticket.create({
      guildId: guild.id, channelId: ch.id, code: ui.losowyKod(10), userId: user.id, userTag: user.tag || user.username, type: t.id,
      answers, product, qty, method, priceGr, promoPct, discountCode, discountPct, refId, dueAt, members, lastUserAt: new Date(),
    }).catch((err) => {
      if (err.code === 11000 && /code/.test(err.message)) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
  if (!doc) throw new Error('Nie udało się wylosować kodu ticketu');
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
const etykieta = (l) => `${String(l).replace(/\s*\(opcjonalnie\)\s*/i, '').replace(/[?:]\s*$/, '').trim()}:`;
function kwotaOpis(t) {
  if (!t.priceGr) return null;
  const m = metoda(t.method);
  const dopiski = [t.promoPct ? `-${t.promoPct}% promocja` : '', t.discountPct ? `-${t.discountPct}% kod ${t.discountCode}` : '', m?.fee ? `+${m.fee}% ${m.name}` : ''].filter(Boolean);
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
    ...t.answers.filter((a) => a.value).map((a) => ui.row(etykieta(a.label).slice(0, -1), ui.code(ui.tnij(a.value, 300)))),
    ty.purchase && t.priceGr ? ui.row('Do Zapłaty', kwotaOpis(t)) : null,
    t.claimedBy ? ui.row('Obsługuje', `<@${t.claimedBy}>`) : null,
    t.realizedAt ? ui.row('Status', `${ui.code('Zrealizowane')} ${ui.ts(t.realizedAt)}`) : null,
  ]
    .filter(Boolean)
    .join('\n');
  const bloki = [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, 'sep', info];
  if (ty.bloki) for (const b of await ty.bloki(t, guild)) bloki.push('sep', b);
  // 3 stałe przyciski jeden pod drugim + dodatkowe od modułu (przycisk = osobny rząd, gotowy rząd = kilka obok siebie)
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
  const ktos = KTO[kogo] || kogo;
  const tekst = ty.purchase
    ? `**${ktos}** jeszcze się __nie odezwał__? Czekasz na **gierkę** dłużej, niż chcesz? **Kliknij** przycisk __poniżej__, a damy mu **znać**!`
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
  const timer = setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000);
  timer.unref?.();
  return true;
}

const czasTrwania = (od, do_) => {
  const min = Math.max(1, Math.round((do_ - od) / MIN));
  return min < 60 ? `${min}min` : `${Math.floor(min / 60)}h ${min % 60}min`;
};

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
  const wiersze = [
    ui.row('Ticket', ui.code(t.code)),
    ui.row('Kategoria', ui.code(ty.label)),
    ui.row('Klient', kto(user || { id: t.userId, tag: t.userTag })),
    ui.row('Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt')),
    ui.row('Zamknął', t.closedBy ? `<@${t.closedBy}>` : ui.code('Automat')),
    ui.row('Powód', ui.code(t.closeReason || 'Brak powodu')),
    ui.row('Czas Trwania', ui.code(czasTrwania(t.createdAt, t.closedAt))),
    ui.row('Wiadomości', ui.code(ileWiadomosci)),
  ];
  await log(guild, 'tickety', 'Ticket Zamknięty', wiersze, { user, files: plik ? [plik()] : [] });
  if (user) {
    const m = metoda(t.method);
    const bloki = [
      `${ui.S(e('thanks'))}**Hejka** <@${t.userId}>! Twój ticket został **__zamknięty__**. Dziękujemy za __skorzystanie__ z **naszych usług, życzymy miłego grania**!`,
      'sep',
      [ui.sekcja(e('info'), 'Informacje O Tickecie:'), ui.li(`**ID Ticketa:** ${ui.code(t.code)}`), ui.li(`**Zamknięto Ticketa:** ${ui.ts(t.closedAt, 'F')}`), ui.li(`**Kategoria Ticketa:** ${ui.code(ty.label)}`)].join('\n'),
    ];
    if (ty.purchase && t.realizedAt)
      bloki.push('sep', [ui.sekcja(e('info'), 'Informacje O Transakcji:'), ui.li(`**Produkt:** ${ui.code(`${t.qty || 1}x ${t.product || '—'}`)}`), ui.li(`**Wydano:** ${ui.code(ui.zl(t.priceGr))}`), ui.li(`**Metoda Płatności:** ${ui.code(m?.name || t.method || '—')}`)].join('\n'));
    // transkrypt jako plik POD ramką (w ramce zostaje układ 1:1 jak w BearShop)
    const dm = ui.panel({ title: 'Zamknięto Twojego Ticketa', blocks: bloki, after: plik ? [new FileBuilder().setURL(`attachment://${nazwaPliku}`)] : [], banner: 'transcript', footer: 'Zamknięto Twojego Ticketa' });
    if (plik) dm.files = [...(dm.files || []), plik()];
    await user.send(dm).catch(() => {});
  }
  if (t.discountCode && !t.realizedAt) await require('./promos.js').zwolnijKod(guild.id, t.userId, t.discountCode).catch(() => {});
  if (ty.poZamknieciu) await ty.poZamknieciu(t, guild).catch((err) => console.error('⚠️ Po zamknięciu:', err.message));
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── ZREALIZOWANO → WYSTAW LEGITCHECK ─────────────
const modalLc = (t) =>
  ui.modal('tk:realM', 'Wystaw Legitcheck', [
    { id: 'produkt', label: 'Produkt', placeholder: 'np. Euro Truck Simulator 2', value: t.product || t.answers.find((a) => /gierk|gra|produkt/i.test(a.label))?.value || '', max: 120 },
    { id: 'kwota', label: 'Cena (Łącznie, Zł)', placeholder: 'np. 19.99', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 },
    { id: 'ilosc', label: 'Ilość', value: String(t.qty || 1), max: 3 },
    { id: 'metoda', label: 'Metoda Płatności', type: 'select', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === t.method })) },
    { id: 'zarobek', label: 'Ile Zarobiłeś (Zł)', placeholder: 'np. 5.00 - z tego idzie prowizja sklepu', max: 10 },
  ]);

// wzór LC dla klienta (sprzedawca po nazwie użytkownika – da się skopiować i wkleić)
async function zrealizuj(interaction, t, { produkt, qty, priceGr, method, profitGr }) {
  const guild = interaction.guild;
  const due = new Date(Date.now() + T.autoLcH * H);
  t.set({ product: produkt, qty, priceGr, method, profitGr, realizedAt: new Date(), realizedBy: interaction.user.id, lcDueAt: due, claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  // gierka w bazie: sprzedane +, magazyn −
  const re = new RegExp(`^${produkt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const prod = await Product.findOne({ guildId: guild.id, name: re });
  if (prod) await Product.updateOne({ _id: prod._id }, { $inc: { sold: qty, ...(prod.stock !== null && prod.stock !== undefined ? { stock: -Math.min(qty, prod.stock) } : {}) } });
  if (prod?.stock !== null && prod?.stock !== undefined) registry.refreshSoon(guild, 'products', 2000);
  // sprzedawca: zarobek → prowizja sklepu do zapłaty + log „ROZLICZENIE ZAMÓWIENIA”
  await require('../services/sellers.js').zapiszSprzedaz(guild, interaction.user.id, t).catch((err) => console.error('⚠️ Sprzedaż:', err.message));
  // ranga Klient + rangi za wydaną kaskę (Stały Klient, VIP, Legenda) – nadają się same
  await require('./client.js').nadajRangi(guild, t.userId).catch((err) => console.error('⚠️ Rangi klienta:', err.message));
  const wzor = require('./lc.js').wzorDla(interaction.user.username, t);
  const lcKanal = ids.channelMention(guild.id, 'lc', '#legit-checks');
  // w tickecie: LEGIT CHECK (prośba + wzór) – a pod nim sam wzór zwykłym tekstem do skopiowania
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
            ui.quote(`**Dzięki za zakup!** Twoja gierka jest już __u Ciebie__ - **miłego grania**!`, e('ok')),
            'sep',
            [ui.row('Produkt', ui.code(`${qty}x ${produkt}`)), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Sprzedawca', `<@${interaction.user.id}>`)].join('\n'),
            'sep',
            `${ui.quote(`**Twój Legit Check:**`, e('pencil'))}\n> \`${wzor}\`\n\n${ui.cta(`**Wklej** go na ${lcKanal} - ticket __zamknie się sam__!`)}`,
          ],
          footer: 'Zamówienie',
        }),
      )
      .catch(() => {});
  await log(guild, 'finanse', 'Zamówienie Zrealizowane', [ui.row('Produkt', ui.code(produkt)), ui.row('Ilość', ui.code(qty)), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(metoda(method)?.name || method || '—')), ui.row('Zrealizował', `<@${interaction.user.id}>`), ui.row('Klient', `<@${t.userId}>`), ui.row('Ticket', ui.code(t.code))], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const ODP = (tresc, typ_ = 'ok', tytul) => ui.notice(tresc, typ_, tytul);

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');

  // menu „Stwórz ticket”
  if (akcja === 'typ') {
    const typId = i.values[0];
    await pokazFormularz(i, typId);
    return registry.reset(i, 'tickets');
  }
  // wysłany formularz
  if (akcja === 'form') return wyslanyFormularz(i, a1, a2);

  const t = await zKanalu(i.channelId);
  if (!t) return i.reply(ODP('Ten ticket jest **już zamknięty** albo __nie ma go w bazie__.', 'err'));
  const czyObsluga = obsluga(i.member, t);
  const autor = i.user.id === t.userId;

  // ── zamykanie: zakup → potwierdzenie, reszta → powód
  if (akcja === 'close') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    if (typ(t.type).purchase)
      return i.reply(
        ui.panel({
          title: 'Potwierdzenie Zamknięcia',
          blocks: [[ui.sekcja(e('info'), 'Potwierdzenie zamknięcia ticketa'), ui.quote('**Czy transakcja została zrealizowana?**'), ui.quote('Jeśli **nie**, kliknij __drugi przycisk__ i **napisz**, co poszło nie tak - **administracja** to sprawdzi.')].join('\n')],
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
    // zespół, a zamówienie nieodhaczone → najpierw „Wystaw Legitcheck” (sprzedaż trafi do rozliczeń, klient dostanie wzór LC)
    if (czyObsluga && !t.realizedAt) return i.showModal(modalLc(t));
    await i.update(ui.forEdit(ODP('**Zamykam** ticket...', 'ok', 'Zamykanie Ticketa')));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: autor && !czyObsluga ? 'Zrealizowano (potwierdził klient)' : 'Transakcja zrealizowana' });
  }
  if (akcja === 'closeNie') {
    if (!czyObsluga && !autor) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Co Poszło Nie Tak?', placeholder: 'np. Klient zrezygnował, brak gierki na stanie...', max: 200 }]));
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
    await i.channel.send({ content: pingi.map((r) => `<@&${r}>`).join(' ') || `<@${t.userId}>`, allowedMentions: { roles: pingi } }).catch(() => {});
    await log(i.guild, 'tickety', 'Powiadomiono Zespół', [ui.row('Klient', `<@${t.userId}>`), ui.row('Ticket', ui.code(t.code)), ui.row('Kanał', `<#${t.channelId}>`)], { user: i.user });
    return i.followUp(ODP('**Dałem znać** zespołowi - zaraz __ktoś wpadnie__!', 'ok', 'Powiadomienie')).catch(() => {});
  }

  // od tego miejsca – tylko obsługa
  if (!czyObsluga) return i.reply(ODP(config.texts.errors.noStaff, 'err'));

  if (akcja === 'claim') {
    if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ODP(`Ten ticket **obsługuje już** <@${t.claimedBy}>!`, 'err'));
    if (!t.claimedBy && typ(t.type).purchase) {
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

  if (akcja === 'set') {
    const opcje = [
      { label: 'Dodaj Osobę', value: 'dodaj', emoji: e('plus') },
      { label: 'Usuń Osobę', value: 'usun', emoji: e('leave') },
      { label: 'Wezwij Klienta', value: 'wezwij', emoji: e('bell') },
      ...(typ(t.type).purchase ? [{ label: 'Ustaw Cenę', value: 'cena', emoji: e('money') }] : []),
      { label: 'Zmień Kategorię', value: 'typ', emoji: e('folder') },
      ...(typ(t.type).purchase ? [{ label: 'Zrealizowano', value: 'zrealizowano', emoji: e('ok') }] : []),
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
    if (v === 'dodaj' || v === 'usun')
      return i.showModal(
        new ModalBuilder()
          .setCustomId(`tk:osoba:${v}`)
          .setTitle(v === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę')
          .addLabelComponents(new LabelBuilder().setLabel('Wybierz Osobę').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMaxValues(1))),
      );
    if (v === 'wezwij') {
      const kiedy = t.calledAt && t.calledAt.getTime() + 10 * MIN;
      if (kiedy && kiedy > Date.now()) return i.update(ui.forEdit(ODP(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err')));
      await Ticket.updateOne({ _id: t._id }, { calledAt: new Date() });
      await i.channel.send(ui.info([ui.quote(`<@${t.userId}>, zespół **czeka** na __Twoją odpowiedź__!`, e('bell'))], { title: 'Wezwanie', top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Wezwanie' }));
      const u = await i.client.users.fetch(t.userId).catch(() => null);
      const ok = u && (await u.send(ui.panel({ title: 'Wezwanie', small: true, blocks: [ui.quote(`Zespół ${ui.marka()} czeka na Ciebie w <#${t.channelId}>!`, e('bell'))], footer: 'Wezwanie' })).catch(() => null));
      return i.update(ui.forEdit(ODP(`**Wezwano** klienta${ok ? ' (kanał + PV)' : ' (PV zablokowane - tylko kanał)'}.`, 'ok', 'Ustawienia Ticketa')));
    }
    if (v === 'cena') return i.showModal(ui.modal('tk:cenaM', 'Ustaw Cenę', [{ id: 'kwota', label: 'Kwota Do Zapłaty (Zł)', placeholder: 'np. 19.99', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 }]));
    if (v === 'zrealizowano') {
      if (t.realizedAt) return i.update(ui.forEdit(ODP('To zamówienie jest **już zrealizowane**!', 'err')));
      return i.showModal(modalLc(t));
    }
    if (v === 'typ') {
      const lista = [...TYPY.values()].filter((x) => x.id !== t.type && T.types.some((p) => p.id === x.id));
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
    const u = i.fields.getSelectedUsers('osoba')?.first();
    if (!u) return i.reply(ODP('Nie wybrano **nikogo**!', 'err'));
    if (u.id === t.userId && a1 === 'usun') return i.reply(ODP('Nie możesz **usunąć autora** ticketu!', 'err'));
    if (a1 === 'dodaj') {
      await i.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, ReadMessageHistory: true, SendMessages: true, AttachFiles: true, EmbedLinks: true });
      await Ticket.updateOne({ _id: t._id }, { $addToSet: { members: u.id } });
      await i.channel.send(ui.info([ui.quote(`<@${u.id}> **dołączył** do __ticketu__!`, e('plus'))], { title: 'Nowa Osoba', top: `<@${u.id}>`, mentions: { users: [u.id] }, footer: 'Ustawienia Ticketa' }));
    } else {
      await i.channel.permissionOverwrites.delete(u.id).catch(() => {});
      await Ticket.updateOne({ _id: t._id }, { $pull: { members: u.id } });
      await i.channel.send(ui.info([ui.quote(`<@${u.id}> **nie ma już** dostępu do __ticketu__.`, e('leave'))], { title: 'Usunięta Osoba', footer: 'Ustawienia Ticketa' }));
    }
    return i.reply(ODP('**Gotowe!**', 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'cenaM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Kwotę** wpisz jak __19.99__.', 'err'));
    t.priceGr = gr;
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`**Do zapłaty:** ${ui.code(ui.zl(gr))} - __płać śmiało__!`, e('money'))], { title: 'Cena Ustawiona', footer: 'Płatność' }));
    return i.reply(ODP(`**Cena ustawiona:** ${ui.code(ui.zl(gr))}`, 'ok', 'Ustawienia Ticketa'));
  }

  if (akcja === 'realM') {
    const produkt = ui.wartosc(i, 'produkt');
    const qty = parseInt(ui.wartosc(i, 'ilosc'), 10);
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    const zarobek = ui.grosze(ui.wartosc(i, 'zarobek'));
    if (!produkt) return i.reply(ODP('Ups! Wpisz **produkt** (np. __Euro Truck Simulator 2__).', 'err'));
    if (gr === null || gr <= 0) return i.reply(ODP('Ups! **Cenę** wpisz jak __19.99__.', 'err'));
    if (!qty || qty < 1 || qty > 999) return i.reply(ODP('Ups! **Ilość** wpisz jako __liczbę__.', 'err'));
    if (zarobek === null) return i.reply(ODP('Ups! **Ile zarobiłeś** wpisz jak __5.00__.', 'err'));
    if (zarobek > gr) return i.reply(ODP('Zarobek **nie może być większy** niż __cena zamówienia__!', 'err'));
    if (t.realizedAt) return i.reply(ODP('To zamówienie jest **już zrealizowane**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await zrealizuj(i, t, { produkt, qty, priceGr: gr, method: ui.wartosc(i, 'metoda') || t.method, profitGr: zarobek });
    return i.editReply(ui.forEdit(ODP(`**Gotowe!** Klient dostał wzór LC. Prowizja: ${ui.code(ui.zl(Math.round((zarobek * config.sellers.commission) / 100)))} - zapłacisz ją w __rozliczeniach__.`, 'ok', 'Legit Check')));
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

// wysłany formularz → kanał ticketu
async function wyslanyFormularz(i, typId, produktKey) {
  const ty = typ(typId);
  const b = await blokada(i, typId);
  if (b) return i.reply(ui.notice(b, 'err'));
  const answers = [];
  let method = '';
  let qty = 1;
  let produktTxt = '';
  let kodTxt = '';
  let kodIdx = -1;
  for (const q of ty.questions || []) {
    let v = ui.wartosc(i, q.id);
    if (q.type === 'rabat') {
      kodTxt = String(v || '').trim().toUpperCase().slice(0, 30);
      if (kodTxt) {
        kodIdx = answers.length;
        answers.push({ label: q.label, value: kodTxt });
      }
      continue;
    }
    if (q.type === 'metoda') {
      method = v;
      v = metoda(v)?.name || v;
    }
    if (q.id === 'ilosc') {
      qty = parseInt(v, 10);
      if (!qty || qty < 1 || qty > 100) return i.reply(ui.notice('Ups! **Ilość** wpisz jako __liczbę__ (1-100).', 'err'));
    }
    if (q.id === 'produkt') produktTxt = v;
    if (/link/i.test(q.label) && v && !/^https?:\/\//i.test(v)) return i.reply(ui.notice(`Ups! **${etykieta(q.label).slice(0, -1)}** musi zaczynać się od __https://__.`, 'err'));
    answers.push({ label: q.label, value: String(v || '').slice(0, 1000) });
  }
  await i.deferReply({ flags: ui.EPH });
  // zakup: dopasuj gierkę z cennika i policz cenę (promocja + prowizja metody)
  let priceGr = 0;
  let promoPct = 0;
  let discountPct = 0;
  let discountCode = '';
  let product = produktTxt;
  let prod = null;
  if (ty.purchase && produktTxt) {
    const szukaj = produktTxt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    prod = produktKey ? await Product.findOne({ guildId: i.guildId, key: produktKey, active: true }).lean() : null;
    if (prod && prod.name.toLowerCase() !== produktTxt.toLowerCase()) prod = null;
    if (!prod) {
      const trafienia = await Product.find({ guildId: i.guildId, active: true, name: new RegExp(szukaj, 'i') }).limit(2).lean();
      prod = trafienia.length === 1 ? trafienia[0] : await Product.findOne({ guildId: i.guildId, active: true, name: new RegExp(`^${szukaj}$`, 'i') }).lean();
    }
    if (prod) {
      if (prod.stock === 0) return i.editReply(ui.forEdit(ui.notice(`Ojj, **${prod.name}** chwilowo __niedostępne__! Włącz ping **Restock** - damy znać.`, 'err')));
      if (prod.stock && qty > prod.stock) return i.editReply(ui.forEdit(ui.notice(`Na stanie mamy tylko ${ui.code(`${prod.stock} szt.`)} **${prod.name}**!`, 'err')));
      product = prod.name;
    }
  }
  // kod zniżkowy: rezerwujemy jedno użycie (wraca, jeśli ticket zamknie się bez zakupu); nie łączy się z promką – wchodzi lepszy rabat
  const promos = require('./promos.js');
  const kod = ty.purchase && kodTxt ? await promos.uzyjKodu(i.guildId, i.user.id, kodTxt) : null;
  if (kod?.ok) {
    discountCode = kod.code;
    discountPct = kod.pct;
  }
  if (prod) {
    const cena = await promos.cena(i.guildId, prod);
    let jednaGr = cena.priceGr;
    promoPct = cena.pct;
    if (discountPct && discountPct > cena.pct) {
      jednaGr = Math.round((prod.priceGr * (100 - discountPct)) / 100);
      promoPct = 0;
    } else if (discountPct) {
      // promka daje więcej – kod wraca do puli
      await promos.zwolnijKod(i.guildId, i.user.id, discountCode);
      kod.why = 'promocja jest lepsza';
      kod.ok = false;
      discountPct = 0;
      discountCode = '';
    }
    const m = metoda(method);
    priceGr = Math.ceil(jednaGr * qty * (1 + (m?.fee || 0) / 100));
    if (m?.min && priceGr / 100 < m.min) {
      if (discountCode) await promos.zwolnijKod(i.guildId, i.user.id, discountCode);
      return i.editReply(ui.forEdit(ui.notice(`Ta metoda działa __od__ ${ui.code(ui.kwota(m.min))}!`, 'err')));
    }
  }
  if (kodIdx >= 0 && kod) answers[kodIdx].value = kod.ok ? `${kod.code} (-${kod.pct}%)` : `${kod.code} (${kod.why})`;
  const { channel } = await utworz(i.guild, i.user, typId, { answers, product, qty, method, priceGr, promoPct, discountCode, discountPct });
  // „SUKCES” jak w BearShop: duży nagłówek, jedno zdanie bez cytatu
  return i.editReply(ui.forEdit(ui.panel({ title: 'Sukces', blocks: [`**Sukces!** Twój ticket **został utworzony**! Znajdziesz __go__ na <#${channel.id}>.`], ephemeral: true, small: false, footer: 'Sukces' })));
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
      if (t.realizedAt && !t.lcDone && t.lcDueAt && t.lcDueAt.getTime() <= teraz) {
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
  rejestrujTyp, typ, utworz, pokazFormularz, podsumowanie, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, obsluga, otwarte, metoda, powiadomienie,
};
