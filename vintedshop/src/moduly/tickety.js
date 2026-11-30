// 🎫 TICKETY (układ jak AquaCode, pytania pod Vinted Shop)
// Panel → formularz zależny od kategorii → prywatny kanał z powitaniem i odpowiedziami.
// Przyciski: Zamknij (powód → transkrypt na PV + logi, ocena obsługi) • Ustawienia • Przejmij ↔ Odprzejmij.
// Ustawienia: osoby, wezwij klienta, cena, opłacone, wysłane (numer + link), zrealizowano (PV ze wzorem LC).
// Przypomnienia: „Zespół nie odpisuje?” + Powiadom zespół • „Halo, jesteś tam?” → auto-zamknięcie • płatność.
const { ChannelType, OverwriteType, PermissionFlagsBits, AttachmentBuilder } = require('../core/lib');
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, select, ok, err, info, warn, L, k, ph, EPH } = require('../ui/panel');
const { ez } = require('../ui/emoji');
const { nazwa } = require('../ui/stylize');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia, linkiZWiadomosci } = require('../core/pliki');
const { renderTranscript, fetchAllMessages } = require('./transkrypt');

const db = store('tickety', { counter: 0, tickets: {} });
const KAT = config.tickets.categories;
const R = config.tickets.reminders;
const kat = (id) => KAT.find((c) => c.id === id) || KAT[0];
const VIEW = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];

const katalog = () => require('./katalog');
const blacklista = () => require('./blacklista');
const klient = () => require('./klient');
const ticket = (channelId) => {
  const t = db.data.tickets[channelId];
  return t && !t.closed ? t : null;
};
const poNumerze = (num) => Object.values(db.data.tickets).find((t) => String(t.num) === String(num));

// ── status zamówienia ──
const KROKI = ['zlozone', 'platnosc', 'oplacone', 'wyslane', 'zrealizowane'];
const STATUS_TXT = { zlozone: 'Złożone', platnosc: 'Czeka na płatność', oplacone: 'Opłacone', wyslane: 'Wysłane', zrealizowane: 'Zrealizowane' };
function osCzasu(t) {
  const i = KROKI.indexOf(t.status || 'zlozone');
  const krok = (label, done, cur) => `${done ? '🟢' : cur ? '🟡' : '⚪'} ${done || cur ? `**${label}**` : label}`;
  return [krok('Złożone', true), krok('Opłacone', i >= 2, i === 1), krok('Wysłane', i >= 3, i === 2), krok('Dostarczone', i >= 4, i === 3)].join(' ➜ ');
}
const PRZEWOZNICY = [
  { value: 'inpost', label: 'InPost', emoji: '📦', url: (n) => `https://inpost.pl/sledzenie-przesylek?number=${n}` },
  { value: 'dpd', label: 'DPD', emoji: '🚚', url: (n) => `https://tracktrace.dpd.com.pl/parcelDetails?p1=${n}` },
  { value: 'dhl', label: 'DHL', emoji: '🟨', url: (n) => `https://www.dhl.com/pl-pl/home/sledzenie-przesylek.html?tracking-id=${n}` },
  { value: 'poczta', label: 'Poczta Polska', emoji: '📮', url: (n) => `https://emonitoring.poczta-polska.pl/?numer=${n}` },
  { value: 'orlen', label: 'Orlen Paczka', emoji: '⛽', url: (n) => `https://www.orlenpaczka.pl/sledz-paczke/?numer=${n}` },
  { value: 'vinted', label: 'Vinted Go', emoji: '🟢', url: null },
  { value: 'inny', label: 'Inny', emoji: '✉️', url: null },
];

// ── panel ──
function panelTicketow() {
  return panel()
    .banner('tickets')
    .header('Tickety')
    .sep()
    .q(L('cart', '**Chcesz coś kupić**, masz **pytanie** o __rozmiar__ albo **paczka** nie doszła? A może chcesz **sprzedać** nam __swoje ciuchy__?'))
    .q(KAT.map((c) => `• ${L(c.emoji, `**${c.label}** – ${c.desc}`)}`))
    .q(L('clock', `**Godziny obsługi:** ${k(config.tickets.hours)} – poza nimi też odpisujemy, tylko __trochę wolniej__ ⏳`))
    .q(L('arrow', '**Skorzystaj** z menu __poniżej__ i wybierz kategorię, a my **ogarniemy resztę**!'))
    .sep()
    .row(select('tk:cat', ph('Wybierz odpowiednią kategorię...', 'ticket'), KAT.map((c) => ({ label: c.label, value: c.id, description: c.desc, emoji: c.emoji }))))
    .foot('Tickety');
}

// ── formularze (pytania pod Vinted) ──
function formularz(catId, p) {
  const c = kat(catId);
  const id = `tk:open:${c.id}:${p?.num || 0}`;
  const tytul = `${ez(c.emoji)} ${c.label}`;
  const produkty = (wymagane) =>
    f.wybor(
      wymagane ? 'Co kupujesz?' : 'Którego produktu dotyczy? (opcjonalnie)',
      'produkt',
      [
        ...katalog()
          .dostepne()
          .slice(0, 24)
          .map((x) => ({ label: `${x.name} – ${u.money(x.price)}`, value: String(x.num), emoji: u.productEmoji(x.name), default: p?.num === x.num })),
        { label: 'Inny / na zamówienie', value: '0', emoji: '🔎', default: !p && wymagane },
      ],
      { wymagane },
    );
  if (c.id === 'zakup') {
    return f.modal(
      id,
      tytul,
      produkty(true),
      f.pole('Rozmiar / wariant (opcjonalnie)', 'rozmiar', { max: 60, wymagane: false, placeholder: 'np. 42, M, czarny' }),
      f.wybor(
        'Jak płacisz?',
        'platnosc',
        config.payments.map((x) => ({ label: `${x.name} (prowizja ${x.fee})`, value: x.name, emoji: x.emoji })),
      ),
      f.wybor(
        'Dostawa',
        'dostawa',
        config.delivery.map((x) => ({ label: x.name, value: x.name, emoji: x.emoji })),
      ),
      f.pole('Uwagi / paczkomat', 'uwagi', { dlugie: true, max: 500, wymagane: false, placeholder: 'np. paczkomat KRA01M albo opis produktu na zamówienie' }),
    );
  }
  if (c.id === 'pytanie') {
    return f.modal(id, tytul, produkty(false), f.pole('Twoje pytanie', 'pytanie', { dlugie: true, max: 1000, placeholder: 'np. Jaka jest długość wkładki? Są jakieś ślady użytkowania?' }));
  }
  if (c.id === 'sprzedaz') {
    return f.modal(
      id,
      tytul,
      f.pole('Co chcesz sprzedać?', 'co', { max: 120, placeholder: 'np. Bluza Nike Tech Fleece' }),
      f.pole('Marka | Rozmiar | Stan', 'szczegoly', { max: 120, placeholder: 'np. Nike | L | bardzo dobry' }),
      f.pole('Ile chcesz? (opcjonalnie)', 'cena', { max: 20, wymagane: false, placeholder: 'np. 150 PLN' }),
      f.zdjecia('Zdjęcia (opcjonalnie)', 'zdjecia', { max: 6, opis: 'Ze zdjęciami wycenimy szybciej 📸' }),
    );
  }
  if (c.id === 'reklamacja') {
    return f.modal(
      id,
      tytul,
      f.pole('Numer zamówienia albo produkt', 'zamowienie', { max: 120, placeholder: 'np. #0042 albo Nike Air Max 90' }),
      f.pole('Co się stało?', 'problem', { dlugie: true, max: 1000, placeholder: 'Opisz problem – kiedy przyszła paczka, czego brakuje…' }),
      f.zdjecia('Zdjęcia (opcjonalnie)', 'zdjecia', { max: 5, opis: 'Zdjęcia paczki / produktu bardzo przyspieszą sprawę' }),
    );
  }
  return f.modal(id, tytul, f.pole('Opisz sprawę', 'opis', { dlugie: true, max: 1000, placeholder: 'Napisz, w czym możemy pomóc 🙂' }));
}

async function blokada(userId) {
  const bl = blacklista().naBliscie(userId);
  if (bl) return `Jesteś na **__blackliście__** sklepu${bl.until ? ` do <t:${bl.until}:f>` : ''} – tickety są dla Ciebie **zablokowane** ⛔`;
  const otwarte = [];
  for (const t of Object.values(db.data.tickets).filter((x) => !x.closed && x.ownerId === userId)) {
    if (await client.channels.fetch(t.channelId).catch(() => null)) otwarte.push(t);
    else {
      t.closed = true;
      db.save();
    }
  }
  if (otwarte.length >= config.tickets.maxOpen) return `Spokojnie, **już masz** otwarty ticket 👉 ${otwarte.map((t) => `<#${t.channelId}>`).join(', ')} – __tam__ na Ciebie czekamy!`;
  return null;
}
async function otworzFormularz(i, catId, p) {
  const powod = await blokada(i.user.id);
  if (powod) return i.reply(info(powod, 'Ticket'));
  return i.showModal(formularz(catId, p));
}

async function kategoriaTicketow(guild) {
  const id = m.kategoriaId('tickety');
  const found = id && (await guild.channels.fetch(id).catch(() => null));
  if (found) return found;
  const sup = m.rolaId('support');
  const cat = await guild.channels.create({
    name: '🎫 TICKETY',
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels] },
      ...(sup ? [{ id: sup, type: OverwriteType.Role, allow: VIEW }] : []),
    ],
  });
  m.setup.data.categories.tickety = cat.id;
  m.setup.save();
  return cat;
}

// ── wiadomość w tickecie ──
function odpowiedzi(t) {
  const a = t.answers || {};
  return [
    t.product ? L('tag', `**Produkt:** ${k(t.product.name)} • ${k(u.money(t.product.price))}`) : null,
    a.co ? L('shirt', `**Do sprzedania:** ${k(a.co)}`) : null,
    a.szczegoly ? L('ruler', `**Marka / rozmiar / stan:** ${k(a.szczegoly)}`) : null,
    a.cena ? L('money', `**Oczekiwana cena:** ${k(a.cena)}`) : null,
    a.rozmiar ? L('ruler', `**Rozmiar / wariant:** ${k(a.rozmiar)}`) : null,
    a.platnosc ? L('card', `**Płatność:** ${k(a.platnosc)}`) : null,
    a.dostawa ? L('truck', `**Dostawa:** ${k(a.dostawa)}`) : null,
    a.zamowienie ? L('search', `**Zamówienie:** ${k(a.zamowienie)}`) : null,
    a.uwagi ? L('pencil', `**Uwagi:** ${k(a.uwagi)}`) : null,
    a.pytanie ? L('question', `**Pytanie:** ${k(a.pytanie)}`) : null,
    a.problem ? L('warn', `**Co się stało:** ${k(a.problem)}`) : null,
    a.opis ? L('pencil', `**Opis:** ${k(a.opis)}`) : null,
    t.zdjecia ? L('camera', `**Zdjęcia:** ${k(`${t.zdjecia} szt.`)} – __poniżej__ 👇`) : null,
  ];
}

function wiadomoscTicketu(t) {
  const c = kat(t.cat);
  const sup = m.rolaId('support');
  const P = panel()
    .banner('tickets')
    .allow({ users: [t.ownerId], roles: sup ? [sup] : [] })
    .header(`Ticket #${u.pad(t.num)}`)
    .sep()
    .section(
      [
        L('wave', `**Siema** <@${t.ownerId}>! 👋 **Dzięki** za __zgłoszenie__.`),
        L('clock', `Obsługa już **leci do Ciebie** – zwykle odpisujemy w __kilka minut__ ⏳${sup ? ` <@&${sup}>` : ''}`),
        L('pencil', 'W międzyczasie napisz, **czego dokładnie potrzebujesz**.'),
      ],
      t.avatar,
    )
    .sep()
    .section([L(c.emoji, `**Kategoria:** ${k(c.label)}`), ...odpowiedzi(t)], t.productImage ? `attachment://${t.productImage}` : null);
  if (t.cat === 'zakup') {
    P.sep().q(
      L('chart', `**Status:** ${osCzasu(t)}`),
      L('money', `**Do zapłaty:** ${t.price ? k(u.money(t.price)) : k('czeka na wycenę')}`),
      t.tracking ? L('truck', `**Przesyłka:** ${k(`${t.carrierLabel} ${t.tracking}`)}`) : null,
    );
  }
  P.sep()
    .q(L('user', `**Obsługuje:** ${t.claimedBy ? `<@${t.claimedBy}>` : k('czeka na obsługę')}`), t.added?.length ? L('users', `**Dodani:** ${t.added.map((x) => `<@${x}>`).join(' ')}`) : null)
    .sep()
    .row(
      btn('tk:close', 'Zamknij', 'lock', 'Danger'),
      btn('tk:set', 'Ustawienia', 'gear'),
      t.claimedBy ? btn('tk:unclaim', 'Odprzejmij', 'user') : btn('tk:claim', 'Przejmij', 'user'),
    );
  return P.foot(`Ticket #${u.pad(t.num)}`);
}

async function odswiez(t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch && t.msgId) await ch.messages.edit(t.msgId, { ...wiadomoscTicketu(t).edit(), allowedMentions: { parse: [] } }).catch(() => {});
  return ch;
}

// ── tworzenie ──
async function utworz(i, catId, num) {
  await i.deferReply({ flags: EPH });
  const powod = await blokada(i.user.id);
  if (powod) return i.editReply(info(powod, 'Ticket'));
  const c = kat(catId);
  const wybrany = f.wybrane(i, 'produkt')[0];
  const p = Number(wybrany) ? katalog().produkt(wybrany) : Number(num) ? katalog().produkt(num) : null;
  const answers = {};
  for (const key of ['rozmiar', 'uwagi', 'pytanie', 'co', 'szczegoly', 'cena', 'zamowienie', 'problem', 'opis']) answers[key] = f.tekst(i, key);
  answers.platnosc = f.wybrane(i, 'platnosc')[0] || '';
  answers.dostawa = f.wybrane(i, 'dostawa')[0] || '';
  const guild = i.guild;
  const parent = await kategoriaTicketow(guild).catch((e) => console.error('Kategoria ticketów:', e.message));
  const t = {
    num: db.data.counter + 1,
    cat: c.id,
    guildId: guild.id,
    ownerId: i.user.id,
    ownerTag: i.user.username,
    avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
    product: p ? { num: p.num, name: p.name, price: p.price } : null,
    answers,
    status: c.id === 'zakup' ? 'zlozone' : null,
    price: c.id === 'zakup' && p ? p.price : null,
    claimedBy: null,
    added: [],
    createdAt: u.now(),
    lastClient: u.now(),
    lastStaff: 0,
    r: {},
  };
  const sup = m.rolaId('support');
  const channel = await guild.channels
    .create({
      name: `${ez(c.emoji)}・${c.id}-${u.slug(i.user.username)}`,
      type: ChannelType.GuildText,
      ...(parent ? { parent: parent.id } : {}),
      topic: `${c.label} • ${i.user.username} (${i.user.id}) • Ticket #${u.pad(t.num)}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
        { id: client.user.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
        { id: i.user.id, type: OverwriteType.Member, allow: VIEW },
        ...(sup ? [{ id: sup, type: OverwriteType.Role, allow: [...VIEW, PermissionFlagsBits.ManageMessages] }] : []),
      ],
    })
    .catch((e) => e);
  if (channel instanceof Error) return i.editReply(err(`Ups, **coś się wysypało** 😬 Bot potrzebuje uprawnienia __Zarządzanie kanałami__. ${k(channel.message)}`));
  db.data.counter = t.num;
  t.channelId = channel.id;
  // miniaturka produktu na stałe (linki z Discorda wygasają)
  const files = [];
  if (p) {
    const [url] = await linkiZWiadomosci(client, p.channelId, p.messageId);
    const res = url ? await fetch(url).catch(() => null) : null;
    if (res?.ok) {
      t.productImage = `produkt-${p.num}.${/\.png/i.test(url) ? 'png' : 'jpg'}`;
      files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: t.productImage }));
    }
  }
  const { files: zdj } = await pobierzZdjecia(przeslane(i, 'zdjecia'), `zdjecie-${t.num}`, guild);
  t.zdjecia = zdj.length;
  const P = wiadomoscTicketu(t).msg();
  const msg = await channel.send({ ...P, files: [...P.files, ...files] });
  t.msgId = msg.id;
  msg.pin().catch(() => {});
  if (zdj.length) await channel.send({ ...panel().q(L('camera', '**Zdjęcia** od __klienta__:')).gallery(zdj.map((x) => `attachment://${x.name}`)).msg(), files: zdj }).catch(() => {});
  db.data.tickets[channel.id] = t;
  db.save();
  console.log(`🎫 Ticket #${u.pad(t.num)} (${c.label}) od ${t.ownerTag}`);
  return i.editReply(ok(`**Gotowe!** 🎫 Twój ticket czeka tutaj 👉 <#${channel.id}>`, 'Ticket', (X) => X.sep().row(link(`https://discord.com/channels/${guild.id}/${channel.id}`, 'Przejdź do ticketu', 'ticket'))));
}

// ── karty w tickecie ──
function kartaDoZaplaty(t, uwaga) {
  return panel()
    .allow({ users: [t.ownerId] })
    .header('Do zapłaty')
    .sep()
    .q(L('money', `<@${t.ownerId}> **Kwota** do zapłaty: ${k(u.money(t.price))}`), uwaga ? L('info', u.clean(uwaga, 300)) : null)
    .q(L('card', '**Płać tak, jak Ci wygodnie** 💳'), config.payments.map((x) => `• ${L(x.emoji, `**${x.name}** — ${k(x.fee)}`)}`))
    .q(L('camera', 'Po zapłacie **wrzuć tu** __potwierdzenie__ – od razu **ruszamy** z wysyłką 📦'))
    .foot('Płatność');
}

function ustawienia(t) {
  const o = [
    { label: 'Dodaj osobę', value: 'add', description: 'Wpuść kogoś do ticketu', emoji: '➕' },
    { label: 'Usuń osobę', value: 'remove', description: 'Wyrzuć kogoś z ticketu', emoji: '➖' },
    { label: 'Wezwij klienta', value: 'summon', description: 'Wiadomość na PV z linkiem', emoji: '📩' },
    { label: 'Halo, jesteś tam?', value: 'halo', description: 'Przypomnienie + start auto-zamknięcia', emoji: '👀' },
    { label: 'Ustaw przypomnienie', value: 'remind', description: 'np. za 2h – sprawdzić płatność', emoji: '⏰' },
  ];
  if (t.cat === 'zakup') {
    o.unshift(
      { label: 'Ustaw cenę', value: 'price', description: 'Kwota do zapłaty dla klienta', emoji: '💸' },
      { label: 'Opłacone', value: 'paid', description: 'Klient zapłacił', emoji: '💳' },
      { label: 'Wysłane', value: 'ship', description: 'Numer przesyłki + link do śledzenia', emoji: '📦' },
    );
  }
  o.unshift({ label: 'Zrealizowano', value: 'done', description: 'Zakup do panelu klienta + PV ze wzorem LC', emoji: '✅' });
  return panel()
    .header('Ustawienia ticketu')
    .sep()
    .q(L('gear', `**Ticket** ${k(`#${u.pad(t.num)}`)} • ${k(kat(t.cat).label)}`), L('arrow', '**Wybierz**, co chcesz __zrobić__ 👇'))
    .sep()
    .row(select('tk:setsel', ph('Wybierz opcję...', 'gear'), o))
    .foot('Ustawienia')
    .eph();
}

// ── zamykanie ──
function kartaZamkniety(t, { dm = false, plik } = {}) {
  const c = kat(t.cat);
  const P = panel()
    .header('Ticket zamknięty')
    .sep()
    .q(
      dm ? L('wave', `**Hejka!** Twój ticket na **${nazwa()}™** został __zamknięty__.`) : L('user', `**Klient:** <@${t.ownerId}> (${k(t.ownerTag)})`),
      L(c.emoji, `**Ticket:** ${k(`#${u.pad(t.num)} • ${c.label}`)}`),
      L('lock', `**Zamknął:** ${t.closedBy === client.user?.id ? k('bot (automatycznie)') : `<@${t.closedBy}>`}`),
      L('info', `**Powód:** ${k(t.reason || 'brak')}`),
      t.claimedBy ? L('user', `**Obsługiwał:** <@${t.claimedBy}>`) : null,
      t.status === 'zrealizowane' ? L('check', `**Zamówienie:** ${k(`zrealizowane • ${u.money(t.amount || t.price)}`)}`) : null,
    );
  if (plik) P.attach(plik);
  if (dm) {
    P.q(L('arrow', 'Coś jeszcze? **Wbijaj śmiało** na serwer – **zawsze pomożemy** 😉'));
    P.sep();
    if (t.rating) P.q(L('star', `**Dzięki** za __ocenę__ ${k(u.gwiazdki(t.rating))} 💙`));
    else {
      P.q(L('star', '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** – bardzo nam to pomaga!'));
      P.row([1, 2, 3, 4, 5].map((n) => btn(`tk:rate:${t.num}:${n}`, String(n), 'star', n >= 4 ? 'Success' : 'Secondary')));
    }
  } else if (t.rating) P.q(L('star', `**Ocena obsługi:** ${k(u.gwiazdki(t.rating))}`));
  return P.foot('Tickety');
}

async function zamknij(channel, t, { byId, reason, delay = 5000 }) {
  if (t.closing) return;
  Object.assign(t, { closing: true, closedBy: byId, reason: reason || 'brak', closedAt: u.now() });
  const messages = await fetchAllMessages(channel).catch(() => []);
  const html = renderTranscript({
    guild: channel.guild,
    channel,
    messages,
    ownerId: t.ownerId,
    ownerTag: t.ownerTag,
    title: `Ticket #${u.pad(t.num)}`,
    stats: [
      ['Kategoria', kat(t.cat).label],
      ['Klient', t.ownerTag],
      ['Produkt', t.product?.name || '—'],
      ['Status', t.status ? STATUS_TXT[t.status] : '—'],
    ],
    footer: `Powód zamknięcia: ${t.reason}`,
  });
  const name = `ticket-${u.pad(t.num)}.html`;
  const plik = () => new AttachmentBuilder(Buffer.from(html, 'utf8'), { name });
  t.closed = true;
  db.save();
  const user = await client.users.fetch(t.ownerId).catch(() => null);
  if (user) await user.send(kartaZamkniety(t, { dm: true, plik: plik() }).msg()).catch(() => {});
  const log = await m.kanal(channel.guild, 'logi');
  if (log) await log.send(kartaZamkniety(t, { plik: plik() }).msg()).catch(() => {});
  console.log(`🔒 Ticket #${u.pad(t.num)} zamknięty (${t.reason})`);
  setTimeout(() => channel.delete(`Ticket #${u.pad(t.num)} zamknięty`).catch(() => {}), delay);
}

// ── przypomnienia (co 30 s) ──
async function halo(ch, t) {
  const kiedy = u.now() + R.closeAfterH * 3600;
  t.r.halo = u.now();
  db.save();
  await ch
    .send(
      panel()
        .allow({ users: [t.ownerId] })
        .header('Ticket')
        .sep()
        .q(L('eyes', `<@${t.ownerId}> **Halo, jesteś tam?** 👀 Jak nic nie napiszesz __<t:${kiedy}:R>__, ticket **zamknie się sam**.`))
        .foot('Tickety')
        .msg(),
    )
    .catch(() => {});
  const user = await client.users.fetch(t.ownerId).catch(() => null);
  user
    ?.send(
      panel()
        .header('Ticket')
        .sep()
        .q(L('bell', `**Hejka!** Obsługa **${nazwa()}™** odpisała Ci w __tickecie__ ${k(`#${u.pad(t.num)}`)} i czeka na Ciebie 👀`))
        .sep()
        .row(link(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź do ticketu', 'ticket'))
        .foot('Tickety')
        .msg(),
    )
    .catch(() => {});
}
async function sprawdzTickety() {
  const teraz = u.now();
  for (const t of Object.values(db.data.tickets)) {
    if (t.closed || t.closing) continue;
    t.r = t.r || {};
    const ch = await client.channels.fetch(t.channelId).catch((e) => (e.code === 10003 ? 'brak' : null));
    if (ch === 'brak') {
      t.closed = true;
      db.save();
      continue;
    }
    if (!ch) continue;
    const klientCzeka = t.lastClient >= t.lastStaff;
    if (klientCzeka && !t.r.staff && teraz - t.lastClient > R.staffAfterMin * 60) {
      t.r.staff = true;
      db.save();
      await ch
        .send(
          panel()
            .allow({ users: [t.ownerId] })
            .header('Zespół nie odpisuje?')
            .sep()
            .q(L('clock', `<@${t.ownerId}> **Zespół** jeszcze __nie odpisał__? Sorki – pewnie **pakujemy paczki** 📦`), L('arrow', 'Jak sprawa jest **pilna**, kliknij __poniżej__ i **zawołaj** ekipę!'))
            .sep()
            .row(btn('tk:call', 'Powiadom zespół', 'bell'))
            .foot('Tickety')
            .msg(),
        )
        .catch(() => {});
    }
    if (!klientCzeka && !t.r.halo && t.lastStaff && teraz - t.lastStaff > R.clientAfterH * 3600) await halo(ch, t);
    else if (t.r.halo && teraz - t.r.halo > R.closeAfterH * 3600) {
      await zamknij(ch, t, { byId: client.user.id, reason: 'Brak odpowiedzi klienta', delay: 3000 });
      continue;
    }
    if (t.status === 'platnosc' && !t.r.unpaid && t.priceAt && teraz - t.priceAt > R.unpaidAfterH * 3600) {
      t.r.unpaid = true;
      db.save();
      await ch.send(kartaDoZaplaty(t, '**Przypominajka** o płatności 💸 Po wpłacie wrzuć __potwierdzenie__!').msg()).catch(() => {});
    }
  }
}

function aktywnosc(msg) {
  const t = ticket(msg.channelId);
  if (!t || msg.author.bot) return;
  t.r = t.r || {};
  if (msg.author.id === t.ownerId) {
    t.lastClient = u.now();
    t.r.halo = 0;
  } else if (m.isStaff(msg.member)) {
    t.lastStaff = u.now();
    t.r.staff = false;
    if (!t.claimedBy) {
      t.claimedBy = msg.author.id;
      odswiez(t);
    }
  } else return;
  db.save();
}

// klient wystawił legit check → zrealizowany ticket zamyka się sam
async function poLegicie(msg) {
  const t = Object.values(db.data.tickets).find((x) => !x.closed && !x.closing && x.status === 'zrealizowane' && x.ownerId === msg.author.id);
  if (!t) return;
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (!ch) return;
  t.legitUrl = msg.url;
  await ch
    .send(panel().header('Legit check').sep().q(L('check', `**Dzięki** za __legit checka__ <@${t.ownerId}>! 💙 ${msg.url}`), L('lock', `**Zamykamy** ticket za ${k('10 s')}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋`)).foot('Tickety').msg())
    .catch(() => {});
  return zamknij(ch, t, { byId: client.user.id, reason: 'Wystawiono legit check ✅', delay: 10000 });
}

// ── obsługa ──
const wTickecie = (i) => {
  const t = ticket(i.channelId);
  if (!t) i.reply(err('Ups, to **nie jest** aktywny ticket 😅'));
  return t;
};
const zespol = (i) => {
  if (m.isStaff(i.member)) return true;
  i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
  return false;
};

const rate = async (i, num, n) => {
  const t = poNumerze(num);
  if (!t) return i.update(info('Ten ticket **już nie istnieje** – ale dzięki! 💙', 'Ocena'));
  if (!t.rating) {
    t.rating = Math.max(1, Math.min(5, Number(n) || 5));
    db.save();
    const log = await m.kanal(client.guilds.cache.get(t.guildId), 'logi');
    log?.send(panel().header('Ocena obsługi').sep().q(L('star', `<@${t.ownerId}> ocenił obsługę na ${k(u.gwiazdki(t.rating))}${t.claimedBy ? ` • obsługiwał(a) <@${t.claimedBy}>` : ''}`)).foot('Logi').msg()).catch(() => {});
  }
  return i.update(kartaZamkniety(t, { dm: true, plik: new AttachmentBuilder(Buffer.alloc(0), { name: `ticket-${u.pad(t.num)}.html` }) }).edit());
};
rate.dm = true;

module.exports = {
  id: 'tk',
  db,
  panelTicketow,
  otworzFormularz,
  kategoriaTicketow,
  sprawdzTickety,
  aktywnosc,
  poLegicie,
  zamknij,
  osCzasu,
  STATUS_TXT,

  selects: {
    cat: (i) => {
      i.message?.edit(panelTicketow().edit()).catch(() => {});
      return otworzFormularz(i, i.values[0]);
    },
    setsel: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const v = i.values[0];
      if (v === 'add' || v === 'remove') return i.showModal(f.modal(`tk:${v}m`, v === 'add' ? '➕ Dodaj osobę' : '➖ Usuń osobę', f.osoba('Osoba', 'osoba', { wymagane: true })));
      if (v === 'price') {
        return i.showModal(
          f.modal(
            'tk:pricem',
            '💸 Kwota do zapłaty',
            f.pole('Kwota (PLN)', 'kwota', { max: 12, wartosc: (t.price || t.product?.price || '').toString(), placeholder: 'np. 259.99' }),
            f.pole('Info dla klienta (opcjonalnie)', 'uwaga', { dlugie: true, max: 300, wymagane: false, placeholder: 'np. Cena z wysyłką InPost 🙂' }),
          ),
        );
      }
      if (v === 'ship') {
        return i.showModal(
          f.modal(
            'tk:shipm',
            '📦 Paczka wysłana',
            f.wybor(
              'Przewoźnik',
              'przewoznik',
              PRZEWOZNICY.map((x) => ({ label: x.label, value: x.value, emoji: x.emoji })),
            ),
            f.pole('Numer przesyłki', 'numer', { max: 60, placeholder: 'np. 6200123456789012345678' }),
            f.pole('Link do śledzenia (opcjonalnie)', 'url', { max: 300, wymagane: false, placeholder: 'Puste – bot sam zrobi link' }),
          ),
        );
      }
      if (v === 'done') {
        return i.showModal(
          f.modal(
            'tk:donem',
            '✅ Zrealizowano',
            'Zakup trafi do **Panelu klienta**, a klient dostanie PV ze **wzorem legit checka**.',
            f.pole('Kwota (PLN)', 'kwota', { max: 12, wartosc: (t.price || t.product?.price || '').toString() }),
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
            f.pole('O czym przypomnieć?', 'tresc', { dlugie: true, max: 300, placeholder: 'np. Sprawdzić płatność' }),
            f.wybor('Kogo oznaczyć?', 'kogo', [
              { label: 'Tylko mnie', value: 'ja', emoji: '🙋' },
              { label: 'Mnie i klienta', value: 'oboje', emoji: '👥' },
            ]),
          ),
        );
      }
      if (v === 'paid') {
        Object.assign(t, { status: 'oplacone', paidAt: u.now() });
        db.save();
        await i.update(ok('Oznaczone jako **opłacone** 💳', 'Ustawienia'));
        await i.channel.send(panel().allow({ users: [t.ownerId] }).header('Płatność').sep().q(L('check', `<@${t.ownerId}> **Płatność** potwierdzona! 💙 Szykujemy __paczkę__ – numer przesyłki **dostaniesz tutaj** 📦`)).foot('Płatność').msg()).catch(() => {});
        return odswiez(t);
      }
      if (v === 'halo') {
        await halo(i.channel, t);
        return i.update(ok('Przypomnienie **poszło** 👀 Jak klient nie odpisze – ticket __zamknie się sam__.', 'Ustawienia'));
      }
      if (v === 'summon') {
        const user = await client.users.fetch(t.ownerId).catch(() => null);
        const sent = await user
          ?.send(
            panel()
              .header('Ticket')
              .sep()
              .q(L('bell', `**Hejka!** Obsługa **${nazwa()}™** czeka na Ciebie w __tickecie__ ${k(`#${u.pad(t.num)}`)} 👀`))
              .sep()
              .row(link(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź do ticketu', 'ticket'))
              .foot('Tickety')
              .msg(),
          )
          .then(() => true)
          .catch(() => false);
        return i.update(sent ? ok('Klient **dostał** wiadomość na __PV__ 📩', 'Ustawienia') : err('Klient ma **zablokowane** wiadomości __prywatne__ 😕'));
      }
      return null;
    },
  },

  buttons: {
    set: (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      return i.reply(ustawienia(t));
    },
    claim: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      t.claimedBy = i.user.id;
      db.save();
      await i.update({ ...wiadomoscTicketu(t).edit(), allowedMentions: { parse: [] } });
      return i.channel.send(panel().allow({ users: [t.ownerId] }).q(L('user', `<@${i.user.id}> **przejął** Twój ticket – od teraz __on się Tobą zajmie__ 😎`)).msg()).catch(() => {});
    },
    unclaim: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      if (t.claimedBy !== i.user.id && !m.isAdmin(i.member)) return i.reply(err(`Hola hola 😅 – ten ticket **ogarnia** <@${t.claimedBy}>.`));
      t.claimedBy = null;
      db.save();
      return i.update({ ...wiadomoscTicketu(t).edit(), allowedMentions: { parse: [] } });
    },
    close: (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      if (i.user.id !== t.ownerId && !m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – ticket zamyka __klient__ albo **obsługa**.'));
      return i.showModal(f.modal('tk:closem', '🔒 Zamknij ticket', f.pole('Powód (opcjonalnie)', 'powod', { max: 200, wymagane: false, placeholder: 'np. Zamówienie zrealizowane ✅' })));
    },
    call: async (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      if (i.user.id !== t.ownerId) return i.reply(err('Ten przycisk jest dla __klienta__ 😉'));
      if (t.lastCall && u.now() - t.lastCall < R.callCooldownMin * 60) return i.reply(warn(`Wolniej, wolniej 😄 Ekipa była wołana <t:${t.lastCall}:R> – **zaraz** ktoś wpadnie!`, 'Ticket'));
      t.lastCall = u.now();
      db.save();
      const sup = m.rolaId('support');
      await i.update(panel().header('Zespół powiadomiony').sep().q(L('bell', '**Zawołane!** 🔔 Ktoś z ekipy __zaraz__ się odezwie – dzięki za **cierpliwość** 💙')).foot('Tickety').edit());
      return i.channel
        .send(
          panel()
            .allow({ roles: sup ? [sup] : [], users: t.claimedBy ? [t.claimedBy] : [] })
            .q(L('bell', `${sup ? `<@&${sup}> ` : ''}${t.claimedBy ? `<@${t.claimedBy}> ` : ''}**Klient czeka** na odpowiedź – ostatnia wiadomość <t:${t.lastClient}:R>!`))
            .msg(),
        )
        .catch(() => {});
    },
    rate,
  },

  modals: {
    open: (i, catId, num) => utworz(i, catId, num),
    closem: async (i) => {
      const t = wTickecie(i);
      if (!t) return null;
      await i.reply(panel().q(L('lock', `**Zamykamy** ticket za ${k('5 s')}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋`)).msg());
      return zamknij(i.channel, t, { byId: i.user.id, reason: f.tekst(i, 'powod') || (i.user.id === t.ownerId ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę') });
    },
    pricem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const kwota = u.parseMoney(f.tekst(i, 'kwota'));
      if (!kwota) return i.reply(err('Ups, coś tu nie gra 😅 – kwotę wpisz jak __259.99__.'));
      Object.assign(t, { price: kwota, status: 'platnosc', priceAt: u.now(), r: { ...t.r, unpaid: false } });
      db.save();
      await i.reply(kartaDoZaplaty(t, f.tekst(i, 'uwaga')).msg());
      return odswiez(t);
    },
    shipm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const prz = PRZEWOZNICY.find((x) => x.value === f.wybrane(i, 'przewoznik')[0]) || PRZEWOZNICY.at(-1);
      const numer = f.tekst(i, 'numer').replace(/\s+/g, '');
      const url = f.tekst(i, 'url') || prz.url?.(encodeURIComponent(numer)) || '';
      Object.assign(t, { status: 'wyslane', shippedAt: u.now(), tracking: numer, carrierLabel: `${prz.emoji} ${prz.label}`, trackUrl: url });
      db.save();
      const karta = (dm) =>
        panel()
          .allow({ users: [t.ownerId] })
          .header('Paczka w drodze')
          .sep()
          .q(
            L('truck', `${dm ? '**Hejka!**' : `<@${t.ownerId}>`} Twoja **paczka** już __leci__ do Ciebie! 🚚`),
            L('box', `**Przewoźnik:** ${k(`${prz.emoji} ${prz.label}`)}`),
            L('search', `**Numer przesyłki:** ${k(numer)}`),
            t.product ? L('tag', `**Produkt:** ${k(t.product.name)}`) : null,
          )
          .sep()
          .row(/^https?:\/\//.test(url) ? link(url, 'Śledź przesyłkę', 'truck') : null)
          .foot('Wysyłka');
      await i.reply(karta(false).msg());
      const user = await client.users.fetch(t.ownerId).catch(() => null);
      user?.send(karta(true).msg()).catch(() => {});
      return odswiez(t);
    },
    donem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const kwota = u.parseMoney(f.tekst(i, 'kwota'));
      if (!kwota) return i.reply(err('Ups, coś tu nie gra 😅 – kwotę wpisz jak __259.99__.'));
      await i.deferReply();
      const co = f.tekst(i, 'co') || t.product?.name || 'Zakup';
      Object.assign(t, { status: 'zrealizowane', doneAt: u.now(), amount: kwota, claimedBy: t.claimedBy || i.user.id });
      db.save();
      const zakup = await klient().dodajZakup(i.guild, { userId: t.ownerId, amount: kwota, product: co, ticket: t.num, by: i.user.id });
      if (t.product) {
        const p = katalog().produkt(t.product.num);
        if (p && p.status !== 'sprzedany') await katalog().ustawStatus(p, 'sprzedany', t.ownerId);
      }
      const seller = i.member?.displayName || i.user.username;
      const wzor = `+rep @${seller} ${co} [${kwota.toFixed(2)} PLN] [${t.answers?.platnosc || 'BLIK'}]`;
      const lc = m.kanalId('legit');
      const op = m.kanalId('opinie');
      const lvl = klient().poziom(t.ownerId);
      const karta = (dm) =>
        panel()
          .allow({ users: [t.ownerId] })
          .header('Zrealizowano')
          .sep()
          .q(
            L('check', `${dm ? '**Hejka!**' : `<@${t.ownerId}>`} **Zamówienie zrealizowane!** ✅ Dzięki za __zakup__ 💙`),
            L('tag', `**Produkt:** ${k(co)} • **Kwota:** ${k(u.money(kwota))} • ${k(`#${u.pad(zakup.num)}`)}`),
            L('trophy', `**Twój poziom:** ${k(`${lvl.teraz.emoji} ${lvl.teraz.name}`)}${lvl.nastepny ? ` • do ${k(lvl.nastepny.name)} brakuje ${k(u.money(lvl.brakuje))}` : ''}`),
          )
          .q(L('pencil', `**Wystaw** legit checka${lc ? ` na <#${lc}>` : ''} – __wzór__ masz tutaj:`), k(wzor))
          .q(L('lock', 'Po **legit checku** ticket __zamknie się sam__ 🔒 Będzie nam też **mega miło**, jak zostawisz __opinię__!'))
          .sep()
          .row(lc ? link(`https://discord.com/channels/${t.guildId}/${lc}`, 'Legit check', 'check') : null, op ? link(`https://discord.com/channels/${t.guildId}/${op}`, 'Wystaw opinię', 'star') : null)
          .foot('Tickety');
      await i.editReply(karta(false).msg());
      const user = await client.users.fetch(t.ownerId).catch(() => null);
      user?.send(karta(true).msg()).catch(() => {});
      return odswiez(t);
    },
    remindm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const ms = u.parseDuration(f.tekst(i, 'za'));
      if (!ms || ms < 60000 || ms > 30 * 86400000) return i.reply(err('Ups, coś tu nie gra 😅 – czas wpisz jak __30m__, __2h__ albo __1d 12h__.'));
      const kto = [i.user.id, ...(f.wybrane(i, 'kogo')[0] === 'oboje' ? [t.ownerId] : [])];
      const r = require('./przypomnienia').dodaj({ channelId: t.channelId, at: Date.now() + ms, text: f.tekst(i, 'tresc'), by: i.user.id, ping: kto });
      return i.reply(ok(`Przypomnę <t:${Math.floor(r.at / 1000)}:R>: ${k(r.text)} ⏰`, 'Przypomnienie'));
    },
    addm: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user) return i.reply(err('Ups, wybierz __osobę__ 😅'));
      await i.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
      t.added = [...new Set([...(t.added || []), user.id])];
      db.save();
      await i.reply(panel().allow({ users: [user.id] }).q(L('users', `**Dodano** <@${user.id}> do __ticketu__ 👋`)).msg());
      return odswiez(t);
    },
    removem: async (i) => {
      const t = wTickecie(i);
      if (!t || !zespol(i)) return null;
      const user = f.wybranaOsoba(i, 'osoba');
      if (!user || user.id === t.ownerId) return i.reply(err('Hola hola 😅 – klienta **nie wyrzucisz** z jego __ticketu__.'));
      await i.channel.permissionOverwrites.delete(user.id).catch(() => {});
      t.added = (t.added || []).filter((x) => x !== user.id);
      db.save();
      await i.reply(panel().q(L('users', `**Usunięto** <@${user.id}> z __ticketu__.`)).msg());
      return odswiez(t);
    },
  },
};
