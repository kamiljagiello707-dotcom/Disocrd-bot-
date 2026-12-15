// 🎮 TanieGierki︲TICKETY: menu z kategoriami → formularz (pytania pod typ, metoda płatności z listy) → kanał w kategorii działu
// → przypięte podsumowanie z awatarem + ping działu nad ramką → Zamknij / Ustawienia / Przejmij (jeden pod drugim).
// Automaty (liczone od dat w bazie, więc działają po restarcie):
//   • „Nikt z zespołu jeszcze Ci nie odpisał?” + Powiadom Zespół po X min bez odpowiedzi,
//   • cisza klienta → przypomnienia (kanał + PV) → samo zamknięcie,
//   • Zrealizowano → PV ze wzorem LC → po +rep ticket zamyka się sam, a bez +rep po X h leci Auto LC,
//   • zamknięcie → transkrypt HTML na logi i PV.
// Inne moduły (middleman, oszuści, rekrutacja, dowody „na nie”) zakładają tickety przez utworz() i dokładają swoje przyciski.
const { PermissionFlagsBits, ChannelType, ModalBuilder, LabelBuilder, UserSelectMenuBuilder } = require('../lib.js');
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
// kogo pingować przy otwarciu
const rolePing = (guild, t) => {
  const { TICKET_ROLE } = require('../setup.js');
  const klucze = typ(t.type).ping || (TICKET_ROLE[typ(t.type).category] || ['admin']).filter((k) => k !== 'admin');
  return (klucze.length ? klucze : ['admin']).map((k) => ids.roleId(guild.id, k)).filter(Boolean);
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
    rows: [ui.select('tk:typ', tx.placeholder, T.types.map((t) => ({ label: t.label, value: t.id, emoji: e(t.emoji), description: t.description })))],
    banner: 'tickety',
    footer: 'Tickety',
  });
}
registry.register('tickets', panelTicketow);

// ───────────── sprawdzenia przed otwarciem ─────────────
async function blokada(interaction, typId) {
  const { czyNaLiscie } = require('./blacklist.js');
  if (await czyNaLiscie(interaction.guildId, interaction.user.id)) return config.texts.errors.blacklisted;
  const otw = await Ticket.find({ guildId: interaction.guildId, userId: interaction.user.id, status: 'open', type: { $in: T.types.map((t) => t.id) } }).lean();
  if (T.types.some((t) => t.id === typId) && otw.length >= T.maxOpen)
    return `Spokojnie, **już masz** otwarte tickety ${otw.map((t) => `<#${t.channelId}>`).join(' ')} - __tam__ na Ciebie czekamy! Max ${ui.code(T.maxOpen)} naraz.`;
  if (typ(typId).purchase && (await Guild.findOne({ guildId: interaction.guildId }, { shopClosed: 1 }).lean())?.shopClosed)
    return 'Sklep jest **chwilowo zamknięty**! Zamówienia __wracają niedługo__ - zerknij na ogłoszenia.';
  if (!ids.categoryId(interaction.guildId, typ(typId).category)) return config.texts.errors.notSetup;
  return null;
}

// formularz pod typ (zakup może mieć już wpisaną grę z cennika)
function formularz(typId, produkt) {
  const t = typ(typId);
  const pola = (t.questions || []).map((q) => {
    if (q.type === 'metoda')
      return { id: q.id, label: q.label, type: 'select', placeholder: 'Wybierz metodę płatności...', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), description: p.fee ? `${p.fee}% Prowizji${p.min ? ` • od ${p.min} zł` : ''}` : '0% Prowizji' })) };
    if (q.id === 'produkt' && produkt) return { ...q, value: produkt.name };
    return q;
  });
  return ui.modal(`tk:form:${typId}${produkt ? `:${produkt.key}` : ''}`, t.label, pola);
}

// otwarcie formularza (z menu ticketów albo z przycisku „Kliknij, aby zakupić!” w cenniku)
async function pokazFormularz(interaction, typId, produkt) {
  const b = await blokada(interaction, typId);
  if (b) return interaction.reply(ui.notice(b, 'err'));
  if (produkt && produkt.stock === 0) return interaction.reply(ui.notice(`Ojj, **${produkt.name}** chwilowo __niedostępne__! Daj znać na tickecie - **sprawdzimy restock**.`, 'err'));
  return interaction.showModal(formularz(typId, produkt));
}

// ───────────── ZAKŁADANIE KANAŁU ─────────────
async function utworz(guild, user, typId, { answers = [], product = '', qty = 1, method = '', priceGr = 0, refId = null, dueAt = null, members = [], rows } = {}) {
  const t = typ(typId);
  const parentId = ids.categoryId(guild.id, t.category);
  const parent = parentId && (await guild.channels.fetch(parentId).catch(() => null));
  if (!parent) throw Object.assign(new Error('Brak kategorii ticketów – wpisz /setup'), { brakSetupu: true });
  const perms = parent.permissionOverwrites.cache.map((o) => ({ id: o.id, allow: o.allow.bitfield, deny: o.deny.bitfield, type: o.type }));
  for (const id of [user.id, ...members]) perms.push({ id, allow: OSOBA, type: 1 });
  const ch = await guild.channels.create({
    name: ticketChannelName(t.chEmoji || '🎫', cleanNick(user.username)),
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
      answers, product, qty, method, priceGr, refId, dueAt, members, lastUserAt: new Date(),
    }).catch((err) => {
      if (err.code === 11000 && /code/.test(err.message)) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
  if (!doc) throw new Error('Nie udało się wylosować kodu ticketu');
  otwarte.set(ch.id, { id: String(doc._id), userId: user.id, type: t.id });
  const msg = await ch.send(await podsumowanie(guild, doc, { ping: true, rows }));
  await msg.pin().catch(() => {});
  doc.summaryId = msg.id;
  await doc.save();
  await log(guild, 'tickety', 'Nowy Ticket', [ui.row('Klient', kto(user)), ui.row('Kategoria', ui.code(t.label)), ui.row('ID Ticketa', ui.code(doc.code)), ui.row('Kanał', `<#${ch.id}>`)], { user });
  return { ticket: doc, channel: ch };
}

// ───────────── PODSUMOWANIE (przypięta wiadomość) ─────────────
async function podsumowanie(guild, t, { ping = false } = {}) {
  const ty = typ(t.type);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const pingi = rolePing(guild, t);
  const top = `${pingi.map((r) => `<@&${r}>`).join(' ')}${pingi.length ? ' | ' : ''}<@${t.userId}>`;
  const etykieta = (l) => (/[?:]$/.test(l) ? l : `${l}:`);
  const klient = [ui.sekcja(e('user'), 'Informacje O Użytkowniku:'), ui.li(`**Ping:** <@${t.userId}>`), ui.li(`**TAG:** ${ui.code(t.userTag)}`), ui.li(`**ID Użytkownika:** ${ui.code(t.userId)}`)].join('\n');
  const zamowienie = [
    ui.sekcja(e('info'), ty.purchase ? 'Informacje O Zamówieniu:' : 'Informacje O Tickecie:'),
    ui.li(`**ID Ticketa:** ${ui.code(t.code)}`),
    ui.li(`**Kategoria Ticketa:** ${ui.code(ty.label)}`),
    ...t.answers.filter((a) => a.value).map((a) => ui.li(`**${etykieta(a.label)}** ${ui.code(ui.tnij(a.value, 300))}`)),
  ].join('\n');
  const bloki = [{ text: klient, thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined }, zamowienie];
  if (ty.purchase) {
    const m = metoda(t.method);
    bloki.push(
      [
        ui.sekcja(e('money'), 'Płatność:'),
        ui.li(`**Do Zapłaty:** ${t.priceGr ? ui.code(ui.zl(t.priceGr)) : ui.code('Ustali obsługa')}${m?.fee && t.priceGr ? ` (w tym ${m.fee}% prowizji ${m.name})` : ''}`),
        ui.li(`**Status:** ${t.realizedAt ? `${ui.code('Zrealizowane')} ${ui.ts(t.realizedAt)}` : ui.code('Oczekuje na realizację')}`),
      ].join('\n'),
    );
  }
  if (ty.bloki) bloki.push(...(await ty.bloki(t, guild)));
  bloki.push([ui.sekcja(e('support'), 'Obsługa:'), ui.li(`**Obsługuje:** ${t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt jeszcze nie przejął')}`)].join('\n'));
  bloki.push(ui.cta(ty.powitanie || '**Opisz dokładnie**, czego potrzebujesz - zespół zwykle odpisuje __w kilka minut__!'));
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
    title: ty.title || `Ticket ${ty.label}`,
    blocks: bloki,
    rows: rzedy.slice(0, 5),
    banner: 'ticket',
    footer: `Ticket ${ty.label}`,
    top,
    mentions: ping ? { users: [t.userId], roles: pingi } : { parse: [] },
  });
}
async function odswiezPodsumowanie(guild, t) {
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.summaryId && (await ch.messages.fetch(t.summaryId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await podsumowanie(guild, t))).catch((err) => console.error('⚠️ Podsumowanie ticketu:', err.message));
}

// ticket z kanału, na którym kliknięto
const zKanalu = (channelId) => Ticket.findOne({ channelId, status: 'open' });

// ───────────── ZAMYKANIE ─────────────
async function zaplanujZamkniecie(guild, t, { by, reason, delaySec = T.closeDelaySec } = {}) {
  const closeAt = new Date(Date.now() + delaySec * 1000);
  const r = await Ticket.updateOne({ _id: t._id, status: 'open', closeAt: null }, { closeAt, closedBy: by || null, closeReason: reason || 'Brak powodu' });
  if (!r.modifiedCount) return false; // już się zamyka
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send(ui.info([ui.quote(`**Zamykamy** ticket ${ui.ts(closeAt)}. Dzięki, że __wpadłeś__ - do zobaczenia!`, e('lock')), ui.cta(`**Powód:** ${ui.code(reason || 'Brak powodu')}`)], { footer: 'Zamykanie Ticketa' })).catch(() => {});
  const timer = setTimeout(() => zamknij(guild, t._id).catch((err) => console.error('⚠️ Zamykanie ticketu:', err.message)), delaySec * 1000);
  timer.unref?.();
  return true;
}

async function zamknij(guild, ticketId) {
  const t = await Ticket.findOneAndUpdate({ _id: ticketId, status: 'open' }, { status: 'closed', closedAt: new Date() }, { new: true });
  if (!t) return; // ktoś był szybszy
  otwarte.delete(t.channelId);
  const ty = typ(t.type);
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  let plik = null;
  if (ch) {
    const wiadomosci = await fetchAllMessages(ch).catch(() => []);
    const html = renderTranscript({ guild, channel: ch, messages: wiadomosci, t: t.toObject(), categoryLabel: ty.label });
    plik = () => ({ attachment: Buffer.from(html, 'utf8'), name: `transkrypt-${t.code}.html` });
  }
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  const wiersze = [
    ui.row('Klient', kto(user || { id: t.userId, tag: t.userTag })),
    ui.row('Kategoria', ui.code(ty.label)),
    ui.row('ID Ticketa', ui.code(t.code)),
    ui.row('Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('Nikt')),
    ui.row('Zamknął', t.closedBy ? `<@${t.closedBy}>` : ui.code('Automat')),
    ui.row('Powód', ui.code(t.closeReason || 'Brak powodu')),
    ui.row('Otwarty', ui.ts(t.createdAt, 'f')),
  ];
  await log(guild, 'tickety', 'Ticket Zamknięty', wiersze, { user, files: plik ? [plik()] : [] });
  if (user) {
    const dm = ui.panel({
      title: 'Ticket Zamknięty',
      small: true,
      blocks: [
        ui.quote(`**Hejka!** Twój ticket na ${ui.marka()} został __zamknięty__. Coś jeszcze? **Wbijaj śmiało** - zawsze pomożemy!`, e('ticket')),
        [ui.row('ID Ticketa', ui.code(t.code)), ui.row('Kategoria', ui.code(ty.label)), ui.row('Powód', ui.code(t.closeReason || 'Brak powodu'))].join('\n'),
        ui.cta('**Transkrypt** rozmowy masz __w załączniku__ - otwórz go w przeglądarce.'),
      ],
      footer: 'Tickety',
    });
    if (plik) dm.files = [plik()];
    await user.send(dm).catch(() => {});
  }
  if (ty.poZamknieciu) await ty.poZamknieciu(t, guild).catch((err) => console.error('⚠️ Po zamknięciu:', err.message));
  if (ch) await ch.delete(`${config.name} – ticket zamknięty`).catch(() => {});
}

// ───────────── ZREALIZOWANO ─────────────
async function zrealizuj(interaction, t, { produkt, qty, priceGr, method }) {
  const guild = interaction.guild;
  const due = new Date(Date.now() + T.autoLcH * H);
  t.set({ product: produkt, qty, priceGr, method, realizedAt: new Date(), realizedBy: interaction.user.id, lcDueAt: due, claimedBy: t.claimedBy || interaction.user.id });
  await t.save();
  // gra w bazie: sprzedane +, magazyn −
  const re = new RegExp(`^${produkt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const prod = await Product.findOne({ guildId: guild.id, name: re });
  if (prod) await Product.updateOne({ _id: prod._id }, { $inc: { sold: qty, ...(prod.stock !== null && prod.stock !== undefined ? { stock: -Math.min(qty, prod.stock) } : {}) } });
  // sprzedawca: sprzedaż do rozliczenia
  await require('../services/sellers.js').zapiszSprzedaz(guild, interaction.user.id, t).catch((err) => console.error('⚠️ Sprzedaż:', err.message));
  // ranga Klient
  const klientRola = ids.roleId(guild.id, 'client');
  const member = await guild.members.fetch(t.userId).catch(() => null);
  if (member && klientRola) await member.roles.add(klientRola, 'Zakup zrealizowany').catch(() => {});
  const wzor = require('./lc.js').wzorDla(interaction.member?.displayName || interaction.user.username, t);
  const lcKanal = ids.channelMention(guild.id, 'lc');
  const blok = [
    [ui.row('Gra', ui.code(`${qty}x ${produkt}`)), ui.row('Kwota', ui.code(ui.zl(priceGr))), ui.row('Metoda', ui.code(metoda(method)?.name || method || '—')), ui.row('Zrealizował', `<@${interaction.user.id}>`)].join('\n'),
    `${ui.quote(`**Wystaw** nam __Legit Checka__ na ${lcKanal} - wzór masz __poniżej__!`, e('legit'))}\n\`\`\`${wzor}\`\`\``,
    ui.cta(`Po **+rep** ticket __zamknie się sam__. Bez +rep ${ui.ts(due)} wystawimy **Auto LC**.`),
  ];
  const kanal = ui.panel({ title: 'Zamówienie Zrealizowane', blocks: [ui.quote(`**Zamówienie zrealizowane!** Dzięki za __zakup__ - **miłego grania**!`, e('ok')), ...blok], footer: 'Realizacja', top: `<@${t.userId}>`, mentions: { users: [t.userId] } });
  await interaction.channel.send(kanal);
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(ui.panel({ title: 'Zamówienie Zrealizowane', small: true, blocks: [ui.quote(`**Twoje zamówienie** na ${ui.marka()} jest __gotowe__!`, e('gift')), ...blok], footer: 'Realizacja' })).catch(() => {});
  await log(guild, 'finanse', 'Zamówienie Zrealizowane', [ui.row('Klient', `<@${t.userId}>`), ...blok[0].split('\n'), ui.row('ID Ticketa', ui.code(t.code))], { user: interaction.user });
  await odswiezPodsumowanie(guild, t);
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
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
  if (!t) return i.reply(ui.notice('Ten ticket jest **już zamknięty** albo __nie ma go w bazie__.', 'err'));
  const czyObsluga = obsluga(i.member, t);

  if (akcja === 'close') {
    if (!czyObsluga && i.user.id !== t.userId) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    return i.showModal(ui.modal('tk:closeM', 'Zamknij Ticketa', [{ id: 'powod', label: 'Powód zamknięcia', placeholder: 'np. Zamówienie zrealizowane', required: false, max: 200 }]));
  }
  if (akcja === 'closeM') {
    await i.reply(ui.notice('**Zamykam** ticket...', 'ok'));
    return zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: ui.wartosc(i, 'powod') || (i.user.id === t.userId ? 'Zamknięty przez klienta' : 'Brak powodu') });
  }

  if (akcja === 'notify') {
    if (i.user.id !== t.userId) return i.reply(ui.notice('Ten przycisk jest **dla autora** ticketu!', 'err'));
    const kiedy = t.teamPingedAt && t.teamPingedAt.getTime() + T.notifyCooldownMin * MIN;
    if (kiedy && kiedy > Date.now()) return i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(kiedy / 1000) }), 'err'));
    t.teamPingedAt = new Date();
    await t.save();
    const pingi = rolePing(i.guild, t);
    await i.channel.send(
      ui.info([ui.quote(`**Klient czeka** na odpowiedź w tym tickecie!`, e('bell')), ui.cta(`Wezwany przez <@${i.user.id}> ${ui.ts(ui.now())}`)], {
        top: pingi.map((r) => `<@&${r}>`).join(' ') || undefined,
        mentions: { roles: pingi },
        footer: 'Powiadomienie',
      }),
    );
    return i.reply(ui.notice('**Zespół powiadomiony!** Zaraz ktoś __do Ciebie wpadnie__.', 'ok'));
  }

  // od tego miejsca – tylko obsługa
  if (!czyObsluga) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));

  if (akcja === 'claim') {
    if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ui.notice(`Ten ticket **obsługuje już** <@${t.claimedBy}>!`, 'err'));
    if (!t.claimedBy && typ(t.type).purchase) {
      const blok = await require('../services/sellers.js').blokadaLimitu(i.guild, i.member);
      if (blok) return i.reply(ui.notice(blok, 'err'));
    }
    const przejmuje = !t.claimedBy;
    t.claimedBy = przejmuje ? i.user.id : null;
    t.lastStaffAt = przejmuje ? new Date() : t.lastStaffAt;
    await t.save();
    await i.deferUpdate();
    await odswiezPodsumowanie(i.guild, t);
    return i.channel.send(
      ui.info(
        przejmuje
          ? [ui.quote(`<@${i.user.id}> **przejął** Twój ticket - od teraz __on się Tobą zajmie__!`, e('lock'))]
          : [ui.quote(`<@${i.user.id}> **oddał** ticket - zaraz __ktoś inny__ go przejmie.`, e('unlock'))],
        { footer: 'Obsługa Ticketa' },
      ),
    );
  }

  if (akcja === 'set') {
    const opcje = [
      { label: 'Dodaj Osobę', value: 'dodaj', emoji: e('plus'), description: 'Dodaj kogoś do tego ticketu' },
      { label: 'Usuń Osobę', value: 'usun', emoji: e('no'), description: 'Zabierz komuś dostęp do ticketu' },
      { label: 'Wezwij Klienta', value: 'wezwij', emoji: e('bell'), description: 'Ping na kanale + wiadomość na PV' },
      ...(typ(t.type).purchase
        ? [
            { label: 'Ustaw Cenę', value: 'cena', emoji: e('money'), description: 'Kwota do zapłaty w podsumowaniu' },
            { label: 'Zrealizowano', value: 'zrealizowano', emoji: e('ok'), description: 'Zamówienie gotowe - wzór LC na PV' },
          ]
        : []),
      { label: 'Zmień Kategorię', value: 'typ', emoji: e('folder'), description: 'Przenieś ticket do innego działu' },
    ];
    return i.reply(ui.panel({ title: 'Ustawienia Ticketa', blocks: [ui.quote(`**Co chcesz zrobić** z ticketem ${ui.code(t.code)}?`, e('settings'))], rows: [ui.select('tk:opt', 'Wybierz opcję...', opcje)], ephemeral: true }));
  }

  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'dodaj' || v === 'usun')
      return i.showModal(
        new ModalBuilder()
          .setCustomId(`tk:osoba:${v}`)
          .setTitle(v === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę')
          .addLabelComponents(new LabelBuilder().setLabel('Wybierz osobę').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMaxValues(1))),
      );
    if (v === 'wezwij') {
      await i.channel.send(ui.info([ui.quote(`<@${t.userId}> **zespół na Ciebie czeka** w tym tickecie - __odpisz__, jak tylko możesz!`, e('bell'))], { top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Wezwanie' }));
      const u = await i.client.users.fetch(t.userId).catch(() => null);
      const ok = u && (await u.send(ui.panel({ title: 'Wezwanie Do Ticketa', small: true, blocks: [ui.quote(`**Hej!** Zespół ${ui.marka()} czeka na Ciebie __w tickecie__ <#${t.channelId}>!`, e('bell'))], footer: 'Wezwanie' })).catch(() => null));
      return i.update(ui.forEdit(ui.notice(`**Wezwano** klienta${ok ? ' (kanał + PV)' : ' (PV zablokowane - tylko kanał)'}.`, 'ok')));
    }
    if (v === 'cena') return i.showModal(ui.modal('tk:cenaM', 'Ustaw Cenę', [{ id: 'kwota', label: 'Kwota do zapłaty (zł)', placeholder: 'np. 54.99', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', max: 10 }]));
    if (v === 'zrealizowano') {
      if (t.realizedAt) return i.update(ui.forEdit(ui.notice('To zamówienie jest **już zrealizowane**!', 'err')));
      return i.showModal(
        ui.modal('tk:realM', 'Zrealizowano', [
          { id: 'produkt', label: 'Gra / produkt', value: t.product || t.answers.find((a) => /grę|gra|produkt/i.test(a.label))?.value || '', max: 150 },
          { id: 'ilosc', label: 'Ilość', value: String(t.qty || 1), max: 3 },
          { id: 'kwota', label: 'Kwota (zł)', value: t.priceGr ? (t.priceGr / 100).toFixed(2) : '', placeholder: 'np. 54.99', max: 10 },
          { id: 'metoda', label: 'Metoda płatności', type: 'select', options: config.payments.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji), default: p.id === t.method })) },
        ]),
      );
    }
    if (v === 'typ') {
      const lista = [...TYPY.values()].filter((x) => x.id !== t.type && T.types.some((p) => p.id === x.id));
      return i.update(ui.forEdit(ui.panel({ title: 'Zmień Kategorię', blocks: [ui.quote('**Do jakiego działu** przenieść ticket?', e('folder'))], rows: [ui.select('tk:przenies', 'Wybierz kategorię...', lista.map((x) => ({ label: x.label, value: x.id, emoji: e(x.emoji) })))], ephemeral: true })));
    }
  }

  if (akcja === 'osoba') {
    const u = i.fields.getSelectedUsers('osoba')?.first();
    if (!u) return i.reply(ui.notice('Nie wybrano **nikogo**!', 'err'));
    if (u.id === t.userId && a1 === 'usun') return i.reply(ui.notice('Nie możesz **usunąć autora** ticketu!', 'err'));
    if (a1 === 'dodaj') {
      await i.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, ReadMessageHistory: true, SendMessages: true, AttachFiles: true, EmbedLinks: true });
      await Ticket.updateOne({ _id: t._id }, { $addToSet: { members: u.id } });
      await i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **dodał** <@${u.id}> do ticketu!`, e('plus'))], { top: `<@${u.id}>`, mentions: { users: [u.id] }, footer: 'Ustawienia Ticketa' }));
    } else {
      await i.channel.permissionOverwrites.delete(u.id).catch(() => {});
      await Ticket.updateOne({ _id: t._id }, { $pull: { members: u.id } });
      await i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **usunął** <@${u.id}> z ticketu.`, e('no'))], { footer: 'Ustawienia Ticketa' }));
    }
    return i.reply(ui.notice('**Gotowe!**', 'ok'));
  }

  if (akcja === 'cenaM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (gr === null) return i.reply(ui.notice('Ups, coś tu nie gra - kwotę wpisz jak __54.99__.', 'err'));
    t.priceGr = gr;
    await t.save();
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`**Do zapłaty:** ${ui.code(ui.zl(gr))} - ustawione przez <@${i.user.id}>.`, e('money'))], { footer: 'Płatność' }));
    return i.reply(ui.notice(`**Cena ustawiona:** ${ui.code(ui.zl(gr))}`, 'ok'));
  }

  if (akcja === 'realM') {
    const produkt = ui.wartosc(i, 'produkt');
    const qty = Math.max(1, Math.min(999, parseInt(ui.wartosc(i, 'ilosc'), 10) || 1));
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (!produkt || gr === null || gr <= 0) return i.reply(ui.notice('Ups, coś tu nie gra - podaj **grę** i **kwotę** (np. __54.99__).', 'err'));
    if (t.realizedAt) return i.reply(ui.notice('To zamówienie jest **już zrealizowane**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await zrealizuj(i, t, { produkt, qty, priceGr: gr, method: ui.wartosc(i, 'metoda') || t.method });
    return i.editReply(ui.forEdit(ui.notice(`**Zrealizowano!** Klient dostał wzór LC na PV. Auto LC za ${ui.code(`${T.autoLcH} h`)}.`, 'ok')));
  }

  if (akcja === 'przenies') {
    const nowy = typ(i.values[0]);
    const parent = ids.categoryId(i.guildId, nowy.category);
    if (!parent) return i.update(ui.forEdit(ui.notice(config.texts.errors.notSetup, 'err')));
    await i.channel.setParent(parent, { lockPermissions: false }).catch(() => {});
    await i.channel.setName(ticketChannelName(nowy.chEmoji, cleanNick(t.userTag))).catch(() => {});
    t.type = nowy.id;
    await t.save();
    otwarte.set(t.channelId, { id: String(t._id), userId: t.userId, type: t.type });
    await odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`<@${i.user.id}> **przeniósł** ticket do działu ${ui.code(nowy.label)}.`, e('folder'))], { footer: 'Ustawienia Ticketa' }));
    return i.update(ui.forEdit(ui.notice('**Przeniesiono!**', 'ok')));
  }
  return null;
}

// wysłany formularz → kanał ticketu
async function wyslanyFormularz(i, typId, produktKey) {
  const ty = typ(typId);
  const b = await blokada(i, typId);
  if (b) return i.reply(ui.notice(b, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const answers = [];
  let method = '';
  let qty = 1;
  let produktTxt = '';
  for (const q of ty.questions || []) {
    let v = ui.wartosc(i, q.id);
    if (q.type === 'metoda') {
      method = v;
      v = metoda(v)?.name || v;
    }
    if (q.id === 'ilosc') qty = Math.max(1, Math.min(999, parseInt(v, 10) || 1));
    if (q.id === 'produkt') produktTxt = v;
    answers.push({ label: q.label, value: String(v || '').slice(0, 1000) });
  }
  // zakup: dopasuj grę z cennika i policz cenę (+ prowizja metody)
  let priceGr = 0;
  let product = produktTxt;
  if (ty.purchase && produktTxt) {
    const szukaj = produktTxt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let prod = produktKey ? await Product.findOne({ guildId: i.guildId, key: produktKey, active: true }).lean() : null;
    if (prod && prod.name.toLowerCase() !== produktTxt.toLowerCase()) prod = null;
    if (!prod) {
      const trafienia = await Product.find({ guildId: i.guildId, active: true, name: new RegExp(szukaj, 'i') }).limit(2).lean();
      prod = trafienia.length === 1 ? trafienia[0] : await Product.findOne({ guildId: i.guildId, active: true, name: new RegExp(`^${szukaj}$`, 'i') }).lean();
    }
    if (prod) {
      if (prod.stock === 0) return i.editReply(ui.forEdit(ui.notice(`Ojj, **${prod.name}** chwilowo __niedostępne__! Wybierz inną grę albo zapytaj o restock na tickecie **Pomoc**.`, 'err')));
      product = prod.name;
      const m = metoda(method);
      const baza = prod.priceGr * qty;
      priceGr = Math.ceil(baza * (1 + (m?.fee || 0) / 100));
      if (m?.min && priceGr / 100 < m.min) return i.editReply(ui.forEdit(ui.notice(`Metoda **${m.name}** działa __od ${ui.code(ui.kwota(m.min))}__ - wybierz inną albo zwiększ zamówienie.`, 'err')));
      answers.push({ label: 'Cena W Sklepie', value: `${qty}x ${ui.zl(prod.priceGr)}${prod.steamGr ? ` (Steam: ${ui.zl(prod.steamGr)})` : ''}` });
    }
  }
  const { channel } = await utworz(i.guild, i.user, typId, { answers, product, qty, method, priceGr });
  return i.editReply(ui.forEdit(ui.notice(`**Gotowe!** Twój ticket czeka __tutaj__ <#${channel.id}>`, 'ok', 'Ticket Utworzony')));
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
      // „Nikt z zespołu jeszcze Ci nie odpisał?”
      if (!t.lastStaffAt && !t.claimedBy && !t.noReplyShown && t.createdAt.getTime() + T.noReplyMin * MIN <= teraz) {
        await ch.send(
          ui.info([ui.quote('**Nikt z zespołu** jeszcze Ci __nie odpisał__?', e('bell')), ui.cta(`**Kliknij** przycisk __**poniżej**__ - powiadomimy zespół, że **czekasz**!`)], {
            rows: [ui.buttons(ui.button('tk:notify', 'Powiadom Zespół', e('bell')))],
            footer: 'Powiadomienie',
          }),
        );
        t.noReplyShown = true;
        await t.save();
        continue;
      }
      // cisza klienta (zespół odpisał, klient nie) → przypomnienia → samo zamknięcie
      if (!t.realizedAt && t.lastStaffAt && t.lastStaffAt > t.lastUserAt) {
        const cisza = teraz - t.lastStaffAt.getTime();
        const progi = T.clientRemindH || [];
        if (t.remindersSent < progi.length && cisza >= progi[t.remindersSent] * H) {
          const zamkniecie = t.lastStaffAt.getTime() + T.autoCloseH * H;
          await ch.send(ui.info([ui.quote(`**Halo, jesteś tam?** Jak nic nie napiszesz ${ui.ts(zamkniecie / 1000)}, ticket **zamknie się sam**.`, e('time'))], { top: `<@${t.userId}>`, mentions: { users: [t.userId] }, footer: 'Przypomnienie' }));
          const u = await guild.client.users.fetch(t.userId).catch(() => null);
          if (u) await u.send(ui.panel({ title: 'Przypomnienie', small: true, blocks: [ui.quote(`**Hej!** Zespół ${ui.marka()} czeka na Twoją odpowiedź w <#${t.channelId}>. Ticket zamknie się ${ui.ts(zamkniecie / 1000)}.`, e('time'))], footer: 'Tickety' })).catch(() => {});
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
  rejestrujTyp, typ, utworz, pokazFormularz, podsumowanie, odswiezPodsumowanie, zaplanujZamkniecie, zamknij, obsluga, otwarte, metoda,
};
