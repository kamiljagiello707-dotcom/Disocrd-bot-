// 🎫 TICKETY
// Panel → formularz zależny od kategorii → prywatny kanał z podsumowaniem i osią statusu zamówienia.
// Obsługa: cena, opłacone, wysłane (numer przesyłki), zrealizowane, przypomnienia, dodaj/usuń osobę.
// Zamknięcie: transkrypt HTML na PV + logi, ocena obsługi gwiazdkami. Automatyczne przypomnienia.
const { ChannelType, OverwriteType, PermissionFlagsBits, AttachmentBuilder } = require('../core/lib');
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, select, ok, err, info, warn, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');
const { renderTranscript, fetchAllMessages } = require('./transkrypt');

const db = store('tickety', { counter: 0, tickets: {} });
const CAT = config.tickets.categories;
const R = config.tickets.reminders;
const VIEW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

const katalog = () => require('./katalog');
const blacklista = () => require('./blacklista');
const klient = () => require('./klient');

const ticket = (channelId) => {
  const t = db.data.tickets[channelId];
  return t && !t.closed ? t : null;
};
const otwarteUzytkownika = (userId) => Object.values(db.data.tickets).filter((t) => !t.closed && t.ownerId === userId);
const poNumerze = (num) => Object.values(db.data.tickets).find((t) => String(t.num) === String(num));

// ── status zamówienia ──
const STATUSY = ['zlozone', 'platnosc', 'oplacone', 'wyslane', 'zrealizowane'];
const STATUS_TXT = {
  zlozone: '📝 Złożone – obsługa sprawdza zamówienie',
  platnosc: '💳 Czeka na płatność',
  oplacone: '✅ Opłacone – pakujemy paczkę',
  wyslane: '📦 Wysłane – paczka jest w drodze',
  zrealizowane: '🎉 Zrealizowane',
};
function osCzasu(t) {
  const idx = STATUSY.indexOf(t.status || 'zlozone');
  const krok = (label, done, cur) => `${done ? '🟢' : cur ? '🟡' : '⚪'} ${done || cur ? `**${label}**` : label}`;
  return [krok('Złożone', true), krok('Opłacone', idx >= 2, idx === 1), krok('Wysłane', idx >= 3, idx === 2), krok('Dostarczone', idx >= 4, idx === 3)].join(' ➜ ');
}
const kolor = (t) =>
  t.cat === 'reklamacja' ? C.orange : t.cat !== 'zakup' ? C.main : { platnosc: C.warn, oplacone: C.ok, zrealizowane: C.ok }[t.status] || C.main;

const PRZEWOZNICY = [
  { value: 'inpost', label: 'InPost', emoji: '📦', url: (n) => `https://inpost.pl/sledzenie-przesylek?number=${n}` },
  { value: 'dpd', label: 'DPD', emoji: '🚚', url: (n) => `https://tracktrace.dpd.com.pl/parcelDetails?p1=${n}` },
  { value: 'dhl', label: 'DHL', emoji: '🟨', url: (n) => `https://www.dhl.com/pl-pl/home/sledzenie-przesylek.html?tracking-id=${n}` },
  { value: 'poczta', label: 'Poczta Polska', emoji: '📮', url: (n) => `https://emonitoring.poczta-polska.pl/?numer=${n}` },
  { value: 'orlen', label: 'Orlen Paczka', emoji: '⛽', url: (n) => `https://www.orlenpaczka.pl/sledz-paczke/?numer=${n}` },
  { value: 'gls', label: 'GLS', emoji: '🔷', url: (n) => `https://gls-group.com/PL/pl/sledzenie-paczek?match=${n}` },
  { value: 'vinted', label: 'Vinted Go', emoji: '🟢', url: null },
  { value: 'inny', label: 'Inny', emoji: '✉️', url: null },
];

const ODP = {
  co: '🛍️ Co chce kupić',
  platnosc: '💳 Płatność',
  dostawa: '🚚 Dostawa',
  uwagi: '📝 Uwagi',
  pytanie: '❓ Pytanie',
  zamowienie: '🧾 Zamówienie',
  problem: '⚠️ Co się stało',
  kto: '👤 Kto pisze',
  propozycja: '💡 Propozycja',
};
const DLUGIE = ['uwagi', 'pytanie', 'problem', 'propozycja'];
const odpowiedzi = (t) =>
  Object.entries(t.answers || {})
    .filter(([, v]) => v)
    .map(([k, v]) => (DLUGIE.includes(k) ? `**${ODP[k]}:**\n${u.quote(v, 700)}` : `**${ODP[k]}:** ${u.clean(v, 200)}`));

// ── panel ticketów ──
function panelTicketow() {
  return panel(C.main)
    .banner('tickety')
    .title('🎫', 'Centrum pomocy', `${config.shopName} • zwykle odpisujemy w kilka minut`)
    .sep()
    .text('Hej! 👋 Wybierz z listy, w czym możemy Ci pomóc – otworzy się prywatny kanał tylko dla Ciebie i obsługi.')
    .text(Object.values(CAT).map((c) => `${c.emoji} **${c.label}** – ${c.desc}`))
    .sep()
    .text(`⏰ **Godziny obsługi:** ${config.tickets.hours}`, '-# Poza godzinami też piszemy – po prostu trochę wolniej 🙂')
    .row(
      select(
        'tk:cat',
        '🎫 Wybierz kategorię…',
        Object.entries(CAT).map(([value, c]) => ({ label: c.label, value, description: c.desc, emoji: c.emoji })),
      ),
    )
    .foot(`max ${config.tickets.maxOpen} otwarte tickety na osobę`);
}

// ── formularz otwarcia ──
function formularz(cat, p) {
  const id = `tk:open:${cat}:${p?.num || 0}`;
  const c = CAT[cat];
  const pr = p ? `**${u.productEmoji(p.name)} ${u.clean(p.name, 80)}** – ${u.money(p.price)}\n-# Produkt #${u.pad(p.num)}` : null;
  const platnosc = f.wybor(
    'Jak chcesz zapłacić?',
    'platnosc',
    config.payments.map((x) => ({ label: x.name, value: x.name, emoji: x.emoji })),
  );
  const dostawa = f.wybor(
    'Dostawa',
    'dostawa',
    config.delivery.map((x) => ({ label: x.name, value: x.name, emoji: x.emoji })),
  );
  if (cat === 'zakup') {
    return f.modal(
      id,
      `${c.emoji} ${c.label}`,
      pr,
      p ? null : f.pole('Co chcesz kupić?', 'co', { placeholder: 'Nazwa, link do Vinted albo opis', max: 200 }),
      platnosc,
      dostawa,
      f.pole('Uwagi', 'uwagi', { dlugie: true, placeholder: 'np. paczkomat KRA01M, pytanie o wymiary…', max: 500, wymagane: false }),
    );
  }
  if (cat === 'pytanie') {
    return f.modal(id, `${c.emoji} ${c.label}`, pr, f.pole('Twoje pytanie', 'pytanie', { dlugie: true, placeholder: 'np. Jaka jest długość wkładki? Czy są ślady użytkowania?', max: 1000 }));
  }
  if (cat === 'reklamacja') {
    return f.modal(
      id,
      `${c.emoji} ${c.label}`,
      f.pole('Numer zamówienia albo produkt', 'zamowienie', { placeholder: 'np. #0042 albo Nike Air Max', max: 120 }),
      f.pole('Co się stało?', 'problem', { dlugie: true, placeholder: 'Opisz problem – kiedy przyszła paczka, czego brakuje…', max: 1000 }),
      f.zdjecia('Zdjęcia (opcjonalnie)', 'zdjecia', { max: 5, opis: 'Zdjęcia paczki / produktu bardzo przyspieszą sprawę' }),
    );
  }
  return f.modal(
    id,
    `${c.emoji} ${c.label}`,
    f.pole('Kim jesteś?', 'kto', { placeholder: 'Nick, link do sklepu albo profilu', max: 200 }),
    f.pole('Twoja propozycja', 'propozycja', { dlugie: true, placeholder: 'Co proponujesz?', max: 1000 }),
  );
}

// sprawdzenie, czy ktoś może otworzyć ticket (blacklista, limit)
async function blokada(userId) {
  const bl = blacklista().naBliscie(userId);
  if (bl) return `Jesteś na blackliście sklepu${bl.until ? ` do <t:${bl.until}:f>` : ''} – nie możesz otwierać ticketów.`;
  const otwarte = [];
  for (const t of otwarteUzytkownika(userId)) {
    const ch = await client.channels.fetch(t.channelId).catch(() => null);
    if (ch) otwarte.push(t);
    else {
      t.closed = true;
      t.closedAt = u.now();
      db.save();
    }
  }
  if (otwarte.length >= config.tickets.maxOpen) return `Masz już otwarte tickety: ${otwarte.map((t) => `<#${t.channelId}>`).join(', ')} – dokończ je albo zamknij któryś 🙂`;
  return null;
}

async function otworzFormularz(i, cat, p) {
  const powod = await blokada(i.user.id);
  if (powod) return i.reply(err(powod, 'Nie da się otworzyć ticketu'));
  return i.showModal(formularz(cat, p));
}

async function kategoriaTicketow(guild) {
  const id = m.kategoriaId('tickety');
  const found = id && (await guild.channels.fetch(id).catch(() => null));
  if (found) return found;
  const created = await guild.channels.create({
    name: '🎫 TICKETY',
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels] },
      ...m.staffRoleIds().map((r) => ({ id: r, type: OverwriteType.Role, allow: VIEW })),
    ],
  });
  m.setup.data.categories.tickety = created.id;
  m.setup.save();
  return created;
}

// ── podsumowanie w tickecie ──
function opcjeZarzadzania(t) {
  const o = [];
  if (t.cat === 'zakup') {
    o.push(
      { label: 'Ustaw cenę', value: 'price', description: 'Kwota do zapłaty + przypomnienie o płatności', emoji: '💸' },
      { label: 'Oznacz jako opłacone', value: 'paid', description: 'Klient zapłacił', emoji: '💳' },
      { label: 'Wysłane – numer przesyłki', value: 'ship', description: 'Link do śledzenia + PV do klienta', emoji: '📦' },
      { label: 'Zrealizowane', value: 'done', description: 'Zakup trafia do Panelu klienta', emoji: '🎉' },
    );
  }
  o.push(
    { label: 'Ustaw przypomnienie', value: 'remind', description: 'np. za 2h – sprawdzić płatność', emoji: '⏰' },
    { label: 'Dodaj osobę', value: 'add', emoji: '➕' },
    { label: 'Usuń osobę', value: 'remove', emoji: '➖' },
    { label: 'Wezwij klienta na PV', value: 'summon', description: 'Wiadomość z linkiem do ticketu', emoji: '📣' },
  );
  return o;
}

function podsumowanie(t) {
  const c = CAT[t.cat];
  const P = panel(kolor(t)).allow({ users: [t.ownerId], roles: m.staffRoleIds() });
  P.section(
    [
      `## ${c.emoji} ${c.label}︱#${u.pad(t.num)}`,
      `👋 Hej <@${t.ownerId}>! ${t.cat === 'zakup' ? 'Dzięki za zamówienie – ' : ''}obsługa zaraz tu zajrzy.`,
      `-# ${m.staffRoleIds()
        .slice(0, 2)
        .map((r) => `<@&${r}>`)
        .join(' ')} • im więcej szczegółów, tym szybciej pomożemy`,
    ],
    t.avatar,
  );
  P.sep();
  if (t.product) {
    P.section(
      [`**📦 Produkt:** ${u.clean(t.product.name, 80)} \`#${u.pad(t.product.num)}\``, `**🏷️ Cena w katalogu:** ${u.money(t.product.price)}`],
      t.productImage ? `attachment://${t.productImage}` : null,
    );
  }
  P.text(odpowiedzi(t));
  if (t.cat === 'zakup') {
    P.sep();
    P.text(
      '**🧾 Status zamówienia**',
      osCzasu(t),
      `📍 **Teraz:** ${STATUS_TXT[t.status || 'zlozone']}`,
      t.price ? `💸 **Do zapłaty:** ${u.money(t.price)}` : null,
      t.tracking ? `🚚 **Przesyłka:** ${t.carrierLabel} \`${u.clean(t.tracking, 60)}\`` : null,
    );
  }
  P.sep();
  P.text(
    `🙋 **Obsługuje:** ${t.claimedBy ? `<@${t.claimedBy}>` : '_czeka na osobę z zespołu_'}`,
    t.added?.length ? `👥 **Dodani:** ${t.added.map((x) => `<@${x}>`).join(' ')}` : null,
  );
  P.row(btn('tk:close', 'Zamknij', '🔒', 'Danger'), t.claimedBy ? btn('tk:unclaim', 'Oddaj ticket', '🙅') : btn('tk:claim', 'Przejmij', '🙋', 'Primary'));
  P.row(select('tk:manage', '⚙️ Zarządzaj ticketem (obsługa)', opcjeZarzadzania(t)));
  P.text(`-# 🎫 Ticket #${u.pad(t.num)} • otwarty <t:${t.createdAt}:f>`);
  return P;
}

async function odswiezPodsumowanie(t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch && t.summaryId) await ch.messages.edit(t.summaryId, { ...podsumowanie(t).edit(), allowedMentions: { parse: [] } }).catch(() => {});
  return ch;
}

// ── tworzenie ticketu ──
async function utworz(i, cat, num) {
  await i.deferReply({ flags: EPH });
  const powod = await blokada(i.user.id);
  if (powod) return i.editReply(err(powod, 'Nie da się otworzyć ticketu'));
  const c = CAT[cat];
  if (!c) return i.editReply(err('Nieznana kategoria ticketu.'));
  const p = Number(num) ? katalog().produkt(num) : null;
  const answers = {};
  for (const k of Object.keys(ODP)) answers[k] = ['platnosc', 'dostawa'].includes(k) ? f.wybrane(i, k)[0] || '' : f.tekst(i, k);
  const guild = i.guild;
  const parent = await kategoriaTicketow(guild).catch((e) => console.error('Kategoria ticketów:', e.message));
  db.data.counter += 1;
  const t = {
    num: db.data.counter,
    cat,
    guildId: guild.id,
    ownerId: i.user.id,
    ownerTag: i.user.username,
    ownerName: i.member?.displayName || i.user.globalName || i.user.username,
    avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
    product: p ? { num: p.num, name: p.name, price: p.price } : null,
    answers,
    status: cat === 'zakup' ? 'zlozone' : null,
    price: null,
    claimedBy: null,
    added: [],
    createdAt: u.now(),
    lastClient: u.now(),
    lastStaff: 0,
    r: {},
  };
  const staff = m.staffRoleIds();
  const channel = await guild.channels
    .create({
      name: `${c.emoji}・${cat}-${u.slug(i.user.username)}`,
      type: ChannelType.GuildText,
      ...(parent ? { parent: parent.id } : {}),
      topic: `${c.label} • ${i.user.username} (${i.user.id}) • Ticket #${u.pad(t.num)}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
        { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
        { id: i.user.id, type: OverwriteType.Member, allow: VIEW },
        ...staff.map((r) => ({ id: r, type: OverwriteType.Role, allow: [...VIEW, PermissionFlagsBits.ManageMessages] })),
      ],
    })
    .catch((e) => e);
  if (channel instanceof Error) {
    db.data.counter -= 1;
    return i.editReply(err(`Nie udało się utworzyć kanału (\`${channel.message}\`). Bot potrzebuje uprawnienia **Zarządzanie kanałami**.`));
  }
  t.channelId = channel.id;
  // miniaturka produktu na stałe (linki z Discorda wygasają)
  const files = [];
  if (p) {
    const [url] = await linkiZWiadomosci(client, p.channelId, p.messageId);
    if (url) {
      const res = await fetch(url).catch(() => null);
      if (res?.ok) {
        t.productImage = `produkt-${p.num}.${/\.png/i.test(url) ? 'png' : 'jpg'}`;
        files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: t.productImage }));
      }
    }
  }
  const msg = await channel.send({ ...podsumowanie(t).msg(), files });
  t.summaryId = msg.id;
  msg.pin().catch(() => {});
  // zdjęcia z reklamacji
  const fotki = przeslane(i, 'zdjecia');
  if (fotki.length) {
    const { files: zdj } = await pobierzZdjecia(fotki, `zgloszenie-${t.num}`, guild);
    if (zdj.length) {
      await channel
        .send({ ...panel(C.orange).text('### 📎 Zdjęcia od klienta').gallery(zdj.map((x) => `attachment://${x.name}`)).msg(), files: zdj })
        .catch(() => {});
    }
  }
  db.data.tickets[channel.id] = t;
  db.save();
  console.log(`🎫 Ticket #${u.pad(t.num)} (${c.label}) od ${t.ownerTag}`);
  return i.editReply(
    panel(C.ok)
      .text(`### ✅ Ticket otwarty`, `Twój ticket: <#${channel.id}> – obsługa już dostała powiadomienie 🔔`)
      .row(link(`https://discord.com/channels/${guild.id}/${channel.id}`, 'Przejdź do ticketu', '🎫'))
      .eph(),
  );
}

// ── karty w tickecie ──
const platnosci = () => config.payments.map((p) => `${p.emoji} ${p.name}`).join('  •  ');

function kartaDoZaplaty(t, uwaga) {
  return panel(C.warn)
    .allow({ users: [t.ownerId] })
    .text(`## 💳 Do zapłaty: ${u.money(t.price)}`, `Hej <@${t.ownerId}>! ${uwaga ? u.clean(uwaga, 300) : 'Kwota jest już ustalona – możesz płacić 🙂'}`)
    .sep()
    .text(`**Metody płatności:**\n${platnosci()}`, t.answers?.platnosc ? `-# Wybrana w formularzu: **${u.clean(t.answers.platnosc)}**` : null)
    .text('📸 Po zapłacie wrzuć tu **potwierdzenie** – obsługa oznaczy zamówienie jako opłacone ✅')
    .foot('płatność');
}

// ── zamykanie ──
function kartaZamkniety(t, { dm = false, transcriptName } = {}) {
  const c = CAT[t.cat];
  const P = panel(C.dark).text(
    `## 🔒 Ticket #${u.pad(t.num)} zamknięty`,
    `**Kategoria:** ${c.emoji} ${c.label}`,
    !dm ? `**Klient:** <@${t.ownerId}> (\`${u.clean(t.ownerTag)}\`)` : null,
    `**Zamknął:** ${t.closedBy === client.user?.id ? '🤖 bot (automatycznie)' : `<@${t.closedBy}>`}`,
    `**Powód:** ${u.clean(t.reason || 'Brak', 300)}`,
    `**Otwarty:** <t:${t.createdAt}:f> • **Zamknięty:** <t:${t.closedAt}:R>`,
    t.claimedBy ? `**Obsługiwał:** <@${t.claimedBy}>` : null,
    t.status === 'zrealizowane' ? `**Zamówienie:** 🎉 zrealizowane • ${u.money(t.amount || t.price)}` : null,
  );
  if (transcriptName) P.attach(new AttachmentBuilder(Buffer.alloc(0), { name: transcriptName }));
  if (dm) {
    P.sep();
    if (t.rating) P.text(`### ${'⭐'.repeat(t.rating)} Dzięki za ocenę!`, '-# Twoja opinia trafiła do zespołu 💙');
    else {
      P.text('### ⭐ Jak oceniasz obsługę?', '-# Jedno kliknięcie – bardzo nam to pomaga');
      P.row([1, 2, 3, 4, 5].map((n) => btn(`tk:rate:${t.num}:${n}`, String(n), '⭐', n >= 4 ? 'Success' : 'Secondary')));
    }
  } else if (t.rating) P.text(`⭐ **Ocena obsługi:** ${t.rating}/5`);
  return P.foot('📄 pełna historia rozmowy w pliku .html');
}

async function zamknij(channel, t, { byId, reason, delay = 6000 }) {
  if (t.closing) return;
  t.closing = true;
  t.closedBy = byId;
  t.reason = reason || 'Brak';
  t.closedAt = u.now();
  const guild = channel.guild;
  const messages = await fetchAllMessages(channel).catch(() => []);
  const html = renderTranscript({
    guild,
    channel,
    messages,
    ownerId: t.ownerId,
    ownerTag: t.ownerTag,
    title: `Ticket #${u.pad(t.num)}`,
    stats: [
      ['Kategoria', CAT[t.cat].label],
      ['Klient', t.ownerTag],
      ['Obsługiwał', t.claimedBy ? (messages.find((x) => x.author.id === t.claimedBy)?.author.username ?? t.claimedBy) : 'Nikt'],
      ['Status', t.status ? STATUS_TXT[t.status].replace(/^\S+\s/, '') : '—'],
    ],
    footer: `Otwarty ${new Date(t.createdAt * 1000).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })} × Powód zamknięcia: ${t.reason}`,
  });
  const name = `ticket-${u.pad(t.num)}.html`;
  const plik = () => new AttachmentBuilder(Buffer.from(html, 'utf8'), { name });
  t.closed = true;
  db.save();
  const user = await client.users.fetch(t.ownerId).catch(() => null);
  if (user) {
    const dm = kartaZamkniety(t, { dm: true, transcriptName: name });
    await user.send({ ...dm.msg(), files: [plik()] }).catch(() => {});
  }
  const log = await m.kanal(guild, 'logi');
  if (log) {
    const lp = kartaZamkniety(t, { transcriptName: name });
    await log.send({ ...lp.msg(), files: [plik()] }).then((x) => (t.logMsg = { channelId: log.id, messageId: x.id })).catch(() => {});
  }
  db.save();
  console.log(`🔒 Ticket #${u.pad(t.num)} zamknięty (${t.reason})`);
  setTimeout(() => channel.delete(`Ticket #${u.pad(t.num)} zamknięty`).catch(() => {}), delay);
}

// ── przypomnienia automatyczne (wywoływane co 30 s z harmonogramu) ──
async function sprawdzTickety() {
  const teraz = u.now();
  for (const t of Object.values(db.data.tickets)) {
    if (t.closed || t.closing) continue;
    t.r = t.r || {};
    const ch = await client.channels.fetch(t.channelId).catch((e) => (e.code === 10003 ? 'brak' : null));
    if (ch === 'brak') {
      t.closed = true;
      t.closedAt = teraz;
      db.save();
      continue;
    }
    if (!ch) continue;
    const klientCzeka = t.lastClient >= t.lastStaff;
    // 1) klient czeka na obsługę
    if (klientCzeka && !t.r.staff && teraz - t.lastClient > R.staffAfterMin * 60) {
      t.r.staff = true;
      db.save();
      await ch
        .send(
          panel(C.warn)
            .text(
              '### ⏰ Obsługa jeszcze nie odpisała',
              `Sorki za czekanie, <@${t.ownerId}>! Zespół pewnie ogarnia inne zamówienia – jeśli sprawa jest pilna, zawołaj kogoś przyciskiem 👇`,
            )
            .row(btn(`tk:call`, 'Zawołaj obsługę', '🔔', 'Primary'))
            .foot(`ostatnia wiadomość: <t:${t.lastClient}:R>`)
            .allow({ users: [t.ownerId] })
            .msg(),
        )
        .catch(() => {});
    }
    // 2) obsługa odpisała, klient milczy
    if (!klientCzeka && !t.r.client && t.lastStaff && teraz - t.lastStaff > R.clientAfterH * 3600) {
      t.r.client = teraz;
      db.save();
      await ch
        .send(
          panel(C.main)
            .allow({ users: [t.ownerId] })
            .text('### 👋 Halo, jesteś tam?', `<@${t.ownerId}>, czekamy na Twoją odpowiedź – daj znać, czy wszystko jasne 🙂`)
            .foot('przypomnienie')
            .msg(),
        )
        .catch(() => {});
      const user = await client.users.fetch(t.ownerId).catch(() => null);
      user
        ?.send(
          panel(C.main)
            .text('### 👋 Masz nieodczytaną odpowiedź', `Obsługa **${config.shopName}** odpisała Ci w tickecie **#${u.pad(t.num)}** i czeka na Ciebie.`)
            .row(link(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Otwórz ticket', '🎫'))
            .foot('przypomnienie')
            .msg(),
        )
        .catch(() => {});
    }
    // 3) ostrzeżenie przed zamknięciem
    if (t.r.client && !t.r.warn && teraz - t.r.client > R.closeWarnAfterH * 3600) {
      t.r.warn = teraz;
      db.save();
      await ch
        .send(
          panel(C.danger)
            .allow({ users: [t.ownerId] })
            .text('### ⚠️ Ticket zaraz się zamknie', `<@${t.ownerId}>, brak odpowiedzi od dłuższego czasu – ticket zamknie się automatycznie <t:${teraz + R.closeAfterWarnH * 3600}:R>.`)
            .row(btn('tk:keep', 'Nie zamykaj, jestem!', '✋', 'Success'))
            .foot('auto-zamknięcie')
            .msg(),
        )
        .catch(() => {});
    }
    // 4) auto-zamknięcie
    if (t.r.warn && teraz - t.r.warn > R.closeAfterWarnH * 3600) {
      await zamknij(ch, t, { byId: client.user.id, reason: 'Brak odpowiedzi klienta', delay: 3000 });
      continue;
    }
    // 5) nieopłacone zamówienie
    if (t.status === 'platnosc' && !t.r.unpaid && t.priceAt && teraz - t.priceAt > R.unpaidAfterH * 3600) {
      t.r.unpaid = true;
      db.save();
      await ch.send(kartaDoZaplaty(t, 'Przypominamy o płatności – po wpłacie wrzuć potwierdzenie, a od razu ruszamy z wysyłką 📦').msg()).catch(() => {});
    }
  }
}

// wiadomość w tickecie – kto ostatnio pisał (do przypomnień)
function aktywnosc(msg) {
  const t = ticket(msg.channelId);
  if (!t || msg.author.bot) return;
  t.r = t.r || {};
  if (msg.author.id === t.ownerId) {
    t.lastClient = u.now();
    t.r.client = 0;
    t.r.warn = 0;
  } else if (m.isStaff(msg.member)) {
    t.lastStaff = u.now();
    t.r.staff = false;
    if (!t.claimedBy) {
      t.claimedBy = msg.author.id;
      odswiezPodsumowanie(t);
    }
  } else return;
  db.save();
}

// ── obsługa przycisków ──
const wTickecie = (i) => {
  const t = ticket(i.channelId);
  if (!t) i.reply(err('To nie jest aktywny ticket.'));
  return t;
};
const zespol = (i) => {
  if (m.isStaff(i.member)) return true;
  i.reply(err('To może zrobić tylko obsługa sklepu.'));
  return false;
};

const rate = async (i, num, n) => {
  const t = poNumerze(num);
  if (!t) return i.update(info('Ten ticket już nie istnieje – ale dzięki! 💙'));
  if (!t.rating) {
    t.rating = Math.max(1, Math.min(5, Number(n) || 5));
    db.save();
    const guild = client.guilds.cache.get(t.guildId);
    const log = await m.kanal(guild, 'logi');
    log
      ?.send(
        panel(t.rating >= 4 ? C.ok : C.warn)
          .text(`### ${'⭐'.repeat(t.rating)} Ocena obsługi • ticket #${u.pad(t.num)}`, `<@${t.ownerId}> ocenił(a) obsługę na **${t.rating}/5**${t.claimedBy ? ` • obsługiwał(a) <@${t.claimedBy}>` : ''}`)
          .msg(),
      )
      .catch(() => {});
  }
  return i.update(kartaZamkniety(t, { dm: true, transcriptName: `ticket-${u.pad(t.num)}.html` }).edit());
};
rate.dm = true;

module.exports = {
  id: 'tk',
  db,
  ticket,
  panelTicketow,
  otworzFormularz,
  sprawdzTickety,
  aktywnosc,
  zamknij,
  podsumowanie,
  kartaZamkniety,
  osCzasu,
  STATUS_TXT,
  kategoriaTicketow,

  selects: {
    cat: async (i) => {
      i.message?.edit(panelTicketow().edit()).catch(() => {}); // reset menu
      return otworzFormularz(i, i.values[0]);
    },
    manage: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const v = i.values[0];
      i.message?.edit({ ...podsumowanie(t).edit(), allowedMentions: { parse: [] } }).catch(() => {});
      if (v === 'price') {
        return i.showModal(
          f.modal(
            'tk:pricem',
            '💸 Kwota do zapłaty',
            f.pole('Kwota (zł)', 'kwota', { max: 12, wartosc: t.price || t.product?.price || '', placeholder: 'np. 159,99' }),
            f.pole('Info dla klienta (opcjonalnie)', 'uwaga', { dlugie: true, max: 300, wymagane: false, placeholder: 'np. Cena z wysyłką InPost 🙂' }),
          ),
        );
      }
      if (v === 'paid') {
        t.status = 'oplacone';
        t.paidAt = u.now();
        db.save();
        await i.reply(
          panel(C.ok)
            .allow({ users: [t.ownerId] })
            .text('## ✅ Płatność potwierdzona', `Dzięki <@${t.ownerId}>! Szykujemy paczkę – numer przesyłki dostaniesz tutaj 📦`)
            .foot('płatność')
            .msg(),
        );
        return odswiezPodsumowanie(t);
      }
      if (v === 'ship') {
        return i.showModal(
          f.modal(
            'tk:shipm',
            '📦 Paczka wysłana',
            f.wybor(
              'Przewoźnik',
              'przewoznik',
              PRZEWOZNICY.map((p) => ({ label: p.label, value: p.value, emoji: p.emoji })),
            ),
            f.pole('Numer przesyłki', 'numer', { max: 60, placeholder: 'np. 6200123456789012345678' }),
            f.pole('Link do śledzenia (opcjonalnie)', 'url', { max: 300, wymagane: false, placeholder: 'Zostaw puste – bot sam zrobi link' }),
          ),
        );
      }
      if (v === 'done') {
        return i.showModal(
          f.modal(
            'tk:donem',
            '🎉 Zamówienie zrealizowane',
            'Zakup trafi do **Panelu klienta** (historia, poziom lojalności), a klient dostanie PV z prośbą o opinię.',
            f.pole('Kwota zakupu (zł)', 'kwota', { max: 12, wartosc: t.price || t.product?.price || '' }),
            f.pole('Co kupił(a)?', 'co', { max: 100, wartosc: t.product?.name || t.answers?.co || '' }),
          ),
        );
      }
      if (v === 'remind') {
        return i.showModal(
          f.modal(
            'tk:remindm',
            '⏰ Przypomnienie',
            f.pole('Za ile?', 'za', { max: 20, placeholder: 'np. 30m, 2h, 1d 12h' }),
            f.pole('O czym przypomnieć?', 'tresc', { dlugie: true, max: 300, placeholder: 'np. Sprawdzić, czy klient zapłacił' }),
            f.wybor('Kogo oznaczyć?', 'kogo', [
              { label: 'Tylko mnie', value: 'ja', emoji: '🙋' },
              { label: 'Mnie i klienta', value: 'oboje', emoji: '👥' },
            ]),
          ),
        );
      }
      if (v === 'add' || v === 'remove') {
        return i.showModal(f.modal(`tk:${v}m`, v === 'add' ? '➕ Dodaj osobę do ticketu' : '➖ Usuń osobę z ticketu', f.osoba('Osoba', 'osoba', { wymagane: true })));
      }
      if (v === 'summon') {
        const user = await client.users.fetch(t.ownerId).catch(() => null);
        const sent = await user
          ?.send(
            panel(C.main)
              .text('### 📣 Obsługa na Ciebie czeka', `Hej! Zespół **${config.shopName}** potrzebuje Twojej odpowiedzi w tickecie **#${u.pad(t.num)}**.`)
              .row(link(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź do ticketu', '🎫'))
              .foot('wezwanie')
              .msg(),
          )
          .then(() => true)
          .catch(() => false);
        return i.reply(sent ? ok('Klient dostał wiadomość na PV 📣') : err('Klient ma zablokowane wiadomości prywatne.'));
      }
      return null;
    },
  },

  buttons: {
    claim: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      t.claimedBy = i.user.id;
      db.save();
      await i.update({ ...podsumowanie(t).edit(), allowedMentions: { parse: [] } });
      return i.channel.send(panel(C.main).text(`🙋 <@${i.user.id}> zajmie się tym ticketem.`).msg()).catch(() => {});
    },
    unclaim: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      if (t.claimedBy !== i.user.id && !m.isAdmin(i.member)) return i.reply(err(`Ten ticket obsługuje <@${t.claimedBy}> – tylko ta osoba albo admin może go oddać.`));
      t.claimedBy = null;
      db.save();
      return i.update({ ...podsumowanie(t).edit(), allowedMentions: { parse: [] } });
    },
    close: (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      if (i.user.id !== t.ownerId && !m.isStaff(i.member)) return i.reply(err('Ticket może zamknąć klient albo obsługa.'));
      return i.showModal(f.modal('tk:closem', '🔒 Zamknij ticket', f.pole('Powód (opcjonalnie)', 'powod', { max: 200, wymagane: false, placeholder: 'np. Zamówienie zrealizowane 🎉' })));
    },
    call: async (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      if (i.user.id !== t.ownerId) return i.reply(err('Ten przycisk jest dla klienta.'));
      if (t.lastCall && u.now() - t.lastCall < R.callCooldownMin * 60) return i.reply(warn(`Obsługa została już zawołana <t:${t.lastCall}:R> – zaraz ktoś się odezwie 🙏`));
      t.lastCall = u.now();
      db.save();
      const staff = m.staffRoleIds();
      await i.update(
        panel(C.ok)
          .text('### 🔔 Obsługa zawołana', 'Ktoś z zespołu zaraz się odezwie – dzięki za cierpliwość 💙')
          .foot('zawołano')
          .edit(),
      );
      return i.channel
        .send(
          panel(C.warn)
            .allow({ roles: staff, users: t.claimedBy ? [t.claimedBy] : [] })
            .text(`🔔 ${[...staff.map((r) => `<@&${r}>`), t.claimedBy ? `<@${t.claimedBy}>` : ''].join(' ')} – klient czeka na odpowiedź (ostatnia wiadomość <t:${t.lastClient}:R>)`)
            .msg(),
        )
        .catch(() => {});
    },
    keep: (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      t.r = { ...t.r, client: 0, warn: 0 };
      t.lastClient = u.now();
      db.save();
      return i.update(panel(C.ok).text('### 👍 Ticket zostaje otwarty', 'Super, że jesteś! Napisz, w czym jeszcze pomóc 🙂').edit());
    },
    rate,
  },

  modals: {
    open: (i, cat, num) => utworz(i, cat, num),
    closem: async (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      const reason = f.tekst(i, 'powod') || (i.user.id === t.ownerId ? 'Zamknięty przez klienta' : 'Brak');
      await i.reply(panel(C.dark).text(`### 🔒 Zamykam ticket…`, `Kanał zniknie za kilka sekund. Historia rozmowy trafi na PV klienta 📄`).msg());
      return zamknij(i.channel, t, { byId: i.user.id, reason });
    },
    pricem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const kwota = u.parseMoney(f.tekst(i, 'kwota'));
      if (!kwota) return i.reply(err('Zła kwota – wpisz np. `159,99`.'));
      t.price = kwota;
      t.status = 'platnosc';
      t.priceAt = u.now();
      t.r = { ...t.r, unpaid: false };
      db.save();
      await i.reply(kartaDoZaplaty(t, f.tekst(i, 'uwaga')).msg());
      return odswiezPodsumowanie(t);
    },
    shipm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const prz = PRZEWOZNICY.find((p) => p.value === f.wybrane(i, 'przewoznik')[0]) || PRZEWOZNICY.at(-1);
      const numer = f.tekst(i, 'numer').replace(/\s+/g, '');
      const url = f.tekst(i, 'url') || prz.url?.(encodeURIComponent(numer)) || '';
      Object.assign(t, { status: 'wyslane', shippedAt: u.now(), tracking: numer, carrier: prz.value, carrierLabel: `${prz.emoji} ${prz.label}`, trackUrl: url });
      db.save();
      const karta = (dm) =>
        panel(C.main)
          .allow({ users: [t.ownerId] })
          .text('## 📦 Paczka w drodze!', `${dm ? 'Hej!' : `<@${t.ownerId}>,`} Twoje zamówienie ${dm ? `z **${config.shopName}** ` : ''}zostało wysłane 🚚`)
          .sep()
          .text(`**Przewoźnik:** ${prz.emoji} ${prz.label}`, `**Numer przesyłki:** \`${u.clean(numer, 60)}\``, t.product ? `**Produkt:** ${u.clean(t.product.name, 80)}` : null)
          .row(/^https?:\/\//.test(url) ? link(url, 'Śledź przesyłkę', '📍') : null)
          .foot(`ticket #${u.pad(t.num)}`);
      await i.reply(karta().msg());
      const user = await client.users.fetch(t.ownerId).catch(() => null);
      user?.send(karta(true).msg()).catch(() => {});
      return odswiezPodsumowanie(t);
    },
    donem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const kwota = u.parseMoney(f.tekst(i, 'kwota'));
      if (!kwota) return i.reply(err('Zła kwota – wpisz np. `159,99`.'));
      await i.deferReply();
      const co = f.tekst(i, 'co') || t.product?.name || 'Zakup';
      Object.assign(t, { status: 'zrealizowane', doneAt: u.now(), amount: kwota, claimedBy: t.claimedBy || i.user.id });
      db.save();
      const zakup = await klient().dodajZakup(i.guild, { userId: t.ownerId, amount: kwota, product: co, ticket: t.num, by: i.user.id });
      if (t.product) {
        const p = katalog().produkt(t.product.num);
        if (p && p.status !== 'sprzedany') await katalog().ustawStatus(p, 'sprzedany', t.ownerId);
      }
      const op = m.kanalId('opinie');
      const lvl = klient().poziom(t.ownerId);
      const karta = (dm) =>
        panel(C.ok)
          .allow({ users: [t.ownerId] })
          .text(
            '## 🎉 Zamówienie zrealizowane!',
            `${dm ? 'Hej!' : `<@${t.ownerId}>,`} dziękujemy za zakupy w **${config.shopName}** 💙`,
            `🧾 **${u.clean(co, 80)}** • ${u.money(kwota)} • zakup \`#${u.pad(zakup.num)}\``,
            `🎖️ Twój poziom: **${lvl.teraz.emoji} ${lvl.teraz.name}**${lvl.nastepny ? ` • do ${lvl.nastepny.emoji} ${lvl.nastepny.name} brakuje **${u.money(lvl.brakuje)}**` : ''}`,
          )
          .sep()
          .text('⭐ Będzie nam super miło, jeśli zostawisz **krótką opinię** – zajmie to 30 sekund!')
          .row(op ? link(`https://discord.com/channels/${t.guildId}/${op}`, 'Wystaw opinię', '⭐') : null, dm ? null : btn('tk:close', 'Zamknij ticket', '🔒'))
          .foot(`ticket #${u.pad(t.num)}`);
      await i.editReply(karta(false).msg());
      const user = await client.users.fetch(t.ownerId).catch(() => null);
      user?.send(karta(true).msg()).catch(() => {});
      return odswiezPodsumowanie(t);
    },
    remindm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const ms = u.parseDuration(f.tekst(i, 'za'));
      if (!ms || ms < 60000 || ms > 30 * 86400000) return i.reply(err('Podaj czas od 1 minuty do 30 dni, np. `30m`, `2h`, `1d 12h`.'));
      const kto = [i.user.id, ...(f.wybrane(i, 'kogo')[0] === 'oboje' ? [t.ownerId] : [])];
      const r = require('./przypomnienia').dodaj({ channelId: t.channelId, guildId: t.guildId, at: Date.now() + ms, text: f.tekst(i, 'tresc'), by: i.user.id, ping: kto });
      return i.reply(ok(`Przypomnę <t:${Math.floor(r.at / 1000)}:R> (${u.fmtDuration(ms)}): _${u.clean(r.text, 200)}_`, 'Przypomnienie ustawione'));
    },
    addm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user) return i.reply(err('Wybierz osobę.'));
      await i.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
      t.added = [...new Set([...(t.added || []), user.id])];
      db.save();
      await i.reply(panel(C.ok).allow({ users: [user.id] }).text(`➕ Dodano <@${user.id}> do ticketu.`).msg());
      return odswiezPodsumowanie(t);
    },
    removem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user || user.id === t.ownerId) return i.reply(err('Nie możesz usunąć klienta z jego ticketu.'));
      await i.channel.permissionOverwrites.delete(user.id).catch(() => {});
      t.added = (t.added || []).filter((x) => x !== user.id);
      db.save();
      await i.reply(panel(C.dark).text(`➖ Usunięto <@${user.id}> z ticketu.`).msg());
      return odswiezPodsumowanie(t);
    },
  },
};
