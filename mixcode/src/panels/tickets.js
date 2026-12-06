// 💠 MixCode︲TICKETY – panel z menu kategorii, formularz (bot z cennika + płatność), kanał w kategorii typu,
// przypięte podsumowanie (klient + ile już u nas wydał, zamówienie, status) z JEDNYM menu akcji zamiast sterty przycisków,
// wiadomość z danymi do płatności, „Nikt nie odpisał?” + Powiadom Zespół, przypomnienie (kanał + PV) i auto-zamknięcie martwego ticketu,
// Zrealizowano → bot na PV + gotowy legit check → po LC ticket zamyka się sam → transkrypt (kanał + PV) → ocena ⭐
const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  ChannelType,
  PermissionFlagsBits,
  UserSelectMenuBuilder,
  ActionRowBuilder,
  ContainerBuilder,
  AttachmentBuilder,
  FileBuilder,
  MessageFlags,
} = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const { ticketChannelName, cleanNick, slowa } = require('../style/symbols.js');
const registry = require('./registry.js');
const pricing = require('./pricing.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => config.tickets.categories.find((c) => c.id === id);
const losoweId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const rolaObslugi = (c) => [...new Set((c?.roles?.length ? c.roles : ['staff']).map(ids.roleId).filter(Boolean))];
const kluczKategorii = (c) => `t_${slowa(c.kategoria || 'Tickety').toLowerCase().replace(/-/g, '_')}`;
// pytanie z formularza jako etykieta: „Kolor i styl (opcjonalnie)” → „Kolor i styl”
const bezOpcj = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');
const platnosc = (id) => config.payments.find((p) => p.id === id) || null;
const kwotaZ = (s) => {
  const n = Number(String(s || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};

// ile klient już u nas wydał (zrealizowane zamówienia)
function wydal(userId) {
  const lista = (db.load('orders').list || []).filter((o) => o.userId === userId);
  return { suma: lista.reduce((s, o) => s + (o.kwota || 0), 0), ile: lista.length };
}
const statusTxt = (t) => (t.done ? 'Zrealizowane' : t.order?.paid ? 'Opłacone - w realizacji' : t.order?.cena ? 'Czeka na płatność' : 'Czeka na wycenę');

// ───────────── panel ticketów ─────────────
function buildTicketPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('ticket'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('tk:open', null, config.tickets.categories.map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji), description: c.description })))],
    banner: 'tickety',
    footer: T().footer,
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── podsumowanie w tickecie (przypięte) ─────────────
function opcjeAkcji(t) {
  const c = kat(t.cat);
  const zam = c?.order && !t.done;
  return [
    t.claimedBy
      ? { label: 'Oddaj Ticket', value: 'claim', emoji: ui.e('unlock'), description: 'Niech zajmie się nim ktoś inny' }
      : { label: 'Przejmij Ticket', value: 'claim', emoji: ui.e('lock'), description: 'Zajmij się tym ticketem' },
    zam ? { label: 'Ustaw Cenę', value: 'price', emoji: ui.e('price'), description: 'Zmień kwotę do zapłaty' } : null,
    zam
      ? t.order?.paid
        ? { label: 'Cofnij Opłacenie', value: 'paid', emoji: ui.e('card'), description: 'Płatność jednak nie doszła' }
        : { label: 'Oznacz Jako Opłacone', value: 'paid', emoji: ui.e('card'), description: 'Klient zapłacił - startujemy z robotą' }
      : null,
    zam ? { label: 'Zrealizowano', value: 'done', emoji: ui.e('ok'), description: 'Oddaj bota i wyślij klientowi legit check' } : null,
    { label: 'Wezwij Klienta', value: 'summon', emoji: ui.e('bell'), description: 'Ping na kanale i na PV' },
    { label: 'Dodaj Osobę', value: 'add', emoji: ui.e('plus'), description: 'Dodaj kogoś do ticketu' },
    { label: 'Usuń Osobę', value: 'remove', emoji: ui.e('minus'), description: 'Usuń kogoś z ticketu' },
    { label: 'Transkrypt', value: 'transcript', emoji: ui.e('transcript'), description: 'Zapis ticketu do pliku' },
    { label: 'Zamknij Ticket', value: 'close', emoji: ui.e('no'), description: 'Zamknij z powodem - klient też może' },
  ].filter(Boolean);
}

function buildSummary(t) {
  const c = kat(t.cat) || { label: t.cat, questions: [], intro: '' };
  const w = wydal(t.ownerId);
  const klient = [
    ui.sekcja(ui.e('user'), 'Informacje O Kliencie:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('TAG', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
    ui.listRow('Wydał U Nas', w.ile ? `${ui.code(ui.kwota(w.suma))} . ${ui.code(ui.odm(w.ile, 'zamówienie', 'zamówienia', 'zamówień'))}` : ui.code('pierwsze zamówienie')),
  ].join('\n');
  const info = [ui.sekcja(ui.e('info'), c.order ? 'Informacje O Zamówieniu:' : 'Informacje O Tickecie:'), ui.listRow('ID Ticketa', ui.code(t.id)), ui.listRow('Kategoria Ticketa', ui.code(c.label))];
  const bloki = [];
  for (const q of c.questions || []) {
    if (q.type === 'produkt') {
      const p = pricing.produkt(t.order?.produkt);
      info.push(ui.listRow(bezOpcj(q.label), p ? `${ui.e(p.emoji)} ${ui.code(p.name)}` : ui.code('—')));
      continue;
    }
    if (q.type === 'platnosc') {
      const m = platnosc(t.order?.platnosc);
      info.push(ui.listRow(bezOpcj(q.label), m ? `${ui.e(m.emoji)} ${ui.code(m.name)}` : ui.code('—')));
      continue;
    }
    const v = t.answers?.[q.id];
    if (!v) continue;
    if (q.display === 'block') bloki.push(`${ui.quote(ui.e('pencil'), `**${bezOpcj(q.label)}:**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else info.push(ui.listRow(bezOpcj(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200))));
  }
  if (c.order) {
    info.push(ui.listRow('Do Zapłaty', ui.code(t.order?.cena ? ui.kwota(t.order.cena) : config.texts.pricing.customPrice)));
    info.push(ui.listRow('Status', ui.code(statusTxt(t))));
  }
  info.push(ui.listRow('Obsługuje', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('czeka na obsługę')));
  return ui.panel({
    title: T().summaryTitle,
    blocks: [ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${c.intro}`), { text: klient, thumbnail: t.avatar }, 'sep', [info.join('\n'), ...bloki].join('\n')],
    rows: [ui.select('tk:act', null, opcjeAkcji(t))],
    banner: c.banner || 'ticket',
    footer: T().summaryTitle,
  });
}
async function odswiezPodsumowanie(client, t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.messageId && (await ch.messages.fetch(t.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildSummary(t))).catch((e) => console.error('⚠️ Podsumowanie:', e.message));
  const pay = ch && t.payMsgId && (await ch.messages.fetch(t.payMsgId).catch(() => null));
  if (pay) await pay.edit(ui.forEdit(buildPlatnosc(t))).catch(() => {});
}
// menu akcji wraca do „Nie wybrano żadnej opcji” (żeby dało się wybrać to samo jeszcze raz)
const resetMenu = (interaction, t) => interaction.message?.edit(ui.forEdit(buildSummary(t))).catch(() => {});

// wiadomość „Płatność” w tickecie zamówienia – metoda, dane do wpłaty, kwota, tytuł przelewu
function buildPlatnosc(t) {
  const m = platnosc(t.order?.platnosc);
  const linie = [
    ui.quote(ui.e('card'), t.done ? '**Zamówienie** zrealizowane - __dzięki__! 💜' : t.order?.paid ? T().paid : t.order?.cena ? T().paymentInfo : T().paymentWait),
    '',
    ui.dane('Metoda', m ? `${ui.e(m.emoji)} ${ui.code(m.name)}` : ui.code('—')),
    ui.dane('Dane Do Wpłaty', ui.code(m?.details || 'poda obsługa na tickecie')),
    ui.dane('Kwota', ui.code(t.order?.cena ? ui.kwota(t.order.cena) : config.texts.pricing.customPrice)),
    ui.dane('Tytuł', ui.code(`${config.name} ${t.id}`)),
    ui.dane('Status', ui.code(statusTxt(t))),
  ];
  return ui.maly(linie, { footer: 'Płatność' });
}

// ───────────── otwieranie ─────────────
async function sprawdzLimit(interaction) {
  const d = D();
  const uid = interaction.user.id;
  for (const t of Object.values(d.open).filter((x) => x.ownerId === uid && x.guildId === interaction.guildId)) {
    const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) {
      delete d.open[t.channelId]; // kanał ktoś usunął ręcznie
      continue;
    }
    if (Object.values(d.open).filter((x) => x.ownerId === uid && x.guildId === interaction.guildId).length >= config.tickets.limit) return ui.fill(T().alreadyOpen, { kanal: `<#${t.channelId}>` });
  }
  zapisz();
  const ostatni = d.cooldowns[uid] || 0;
  if (ostatni + config.tickets.cooldown > ui.now()) return ui.fill(T().cooldown, { czas: ui.ts(ostatni + config.tickets.cooldown, 'R') });
  return null;
}

const opcja = (label, value, emoji, domyslna = false) => {
  const o = { label: ui.tnij(`${ui.sep().trim()}${label}`, 100), value, default: domyslna };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  return o;
};
// menu w formularzu: bot z cennika (bez Custom – ten ma swoją kategorię) i metoda płatności
const menuProduktow = (id, pre) =>
  new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(`${ui.raw('bot')}${ui.sep()}Wybierz bota`)
    .addOptions(pricing.produkty().filter((p) => !p.custom).map((p) => opcja(`${p.name} - ${pricing.cenaTxt(p)}`, p.id, ui.e(p.emoji), p.id === pre)));
const menuPlatnosci = (id, pre) =>
  new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(`${ui.raw('card')}${ui.sep()}Wybierz, jak płacisz`)
    .addOptions(config.payments.slice(0, 25).map((m) => opcja(m.name, m.id, ui.e(m.emoji), m.id === pre)));
// pole formularza; pre = wartość wpisana z góry (np. bot wybrany w cenniku)
function pole(q, pre) {
  const l = new LabelBuilder().setLabel(ui.tnij(q.label, 45));
  if (q.type === 'produkt') return l.setStringSelectMenuComponent(menuProduktow(q.id, pre));
  if (q.type === 'platnosc') return l.setStringSelectMenuComponent(menuPlatnosci(q.id, pre));
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.required !== false)
    .setMaxLength(q.style === 'paragraph' ? 1000 : 200);
  if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
  if (pre) input.setValue(String(pre).slice(0, 200));
  return l.setTextInputComponent(input);
}
async function openTicketModal(interaction, catId, pre = {}) {
  const c = kat(catId);
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.reply(ui.notice(blad, 'err'));
  const modal = new ModalBuilder().setCustomId(`tk:modal:${c.id}`).setTitle(ui.tnij(c.label, 45));
  for (const q of c.questions.slice(0, 5)) modal.addLabelComponents(pole(q, pre[q.id]));
  return interaction.showModal(modal);
}

async function createTicket(interaction, catId) {
  const c = kat(catId);
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  const guild = interaction.guild;
  const user = interaction.user;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.editReply(ui.forEdit(ui.notice(blad, 'err')));
  const answers = {};
  const order = c.order ? { produkt: c.product || null, cena: null, platnosc: null, paid: false } : null;
  for (const q of c.questions.slice(0, 5)) {
    if (q.type === 'produkt') order.produkt = interaction.fields.getStringSelectValues(q.id)?.[0] || null;
    else if (q.type === 'platnosc') order.platnosc = interaction.fields.getStringSelectValues(q.id)?.[0] || null;
    else {
      const v = (interaction.fields.getTextInputValue(q.id) || '').trim();
      if (v) answers[q.id] = v;
    }
  }
  if (order) {
    const p = pricing.produkt(order.produkt);
    order.cena = p?.price ?? null; // Custom = null → obsługa ustawi cenę po wycenie
  }
  const staff = rolaObslugi(c);
  const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  let ch;
  try {
    ch = await guild.channels.create({
      name: ticketChannelName(c.channelEmoji || ui.raw(c.emoji), c.slug || c.id, cleanNick(user.username)),
      type: ChannelType.GuildText,
      parent: ids.categoryId(kluczKategorii(c)) || undefined,
      topic: `${c.label} • ${user.username}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, allow: widok },
        ...staff.map((x) => ({ id: x, allow: [...widok, PermissionFlagsBits.ManageMessages] })),
        { id: interaction.client.user.id, allow: [...widok, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      ],
    });
  } catch (e) {
    console.error('⚠️ Tworzenie ticketu:', e.message);
    return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
  }
  const d = D();
  d.counter += 1;
  const t = {
    id: losoweId(),
    num: d.counter,
    channelId: ch.id,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.username,
    avatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    cat: c.id,
    answers,
    order,
    createdAt: ui.now(),
    claimedBy: null,
    lastClient: ui.now(),
    lastStaff: null,
  };
  d.open[ch.id] = t;
  d.cooldowns[user.id] = ui.now();
  zapisz();
  const msg = await ch.send(buildSummary(t));
  t.messageId = msg.id;
  zapisz();
  await msg.pin().catch(() => {});
  if (order) {
    const pay = await ch.send(buildPlatnosc(t)).catch(() => null);
    if (pay) t.payMsgId = pay.id;
    zapisz();
  }
  // ping klienta i obsługi – znika po chwili
  const ping = await ch.send({ content: [`<@${user.id}>`, ...staff.map((x) => `<@&${x}>`)].join(' '), allowedMentions: { users: [user.id], roles: staff } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), (config.tickets.pingDelete ?? 3) * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  const p = order && pricing.produkt(order.produkt);
  await log(guild, 'Nowy Ticket', [
    ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`),
    ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label)),
    p ? ui.row(ui.e(p.emoji), 'Bot', `${ui.code(p.name)} . ${ui.code(pricing.cenaTxt(p))}`) : null,
    ui.row(ui.e('ticket'), 'Kanał', `<#${ch.id}>`),
  ].filter(Boolean));
  return t;
}

// ───────────── zamykanie ─────────────
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function closeTicket(guild, channel, t, kto, powod) {
  if (!t || t.closing) return;
  t.closing = true;
  const czas = config.tickets.closeDelay;
  await channel.send(ui.info(ui.quote(ui.e('lock'), ui.fill(T().closing, { czas: ui.ts(ui.now() + czas, 'R') })))).catch(() => {});
  await sleep(czas * 1000);
  Object.assign(t, { closedAt: ui.now(), closedBy: kto, closeReason: powod || 'Brak' });
  const c = kat(t.cat);
  let html = '';
  try {
    html = renderTranscript({ guild, channel, messages: await fetchAllMessages(channel), t: { ...t, num: t.id }, categoryLabel: c?.label });
  } catch (e) {
    console.error('⚠️ Transkrypt:', e.message);
  }
  const plik = `transkrypt-${t.id}.html`;
  const zalacznik = () => (html ? [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] : []);
  const plikV2 = () => (html ? [new FileBuilder().setURL(`attachment://${plik}`)] : []);
  const wiersze = [
    ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e(c?.emoji || 'ticket'), 'Kategoria', ui.code(c?.label || t.cat)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('support'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('lock'), 'Zamknął', kto ? `<@${kto}>` : ui.code('bot')),
    ui.row(ui.e('rules'), 'Powód', ui.code(t.closeReason)),
    ui.row(ui.e('calendar'), 'Otwarty', `${ui.ts(t.createdAt, 'f')} • zamknięty ${ui.ts(t.closedAt, 'R')}`),
  ];
  const tid = ids.channelId('transcripts');
  const tch = tid && (await guild.channels.fetch(tid).catch(() => null));
  if (tch) {
    const p = ui.panel({ title: 'Transkrypt', blocks: [wiersze.join('\n')], footer: 'Transkrypty', extra: plikV2() });
    await tch.send({ ...p, files: zalacznik() }).catch((e) => console.error('⚠️ Transkrypt na kanał:', e.message));
    await log(guild, 'Ticket Zamknięty', wiersze);
  } else await log(guild, 'Ticket Zamknięty', wiersze, { files: zalacznik(), extra: plikV2() });
  const owner = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send({ ...buildZamknietyDm(t, false, html ? plik : null), files: zalacznik() }).catch(() => {});
  const d = D();
  delete d.open[channel.id];
  d.history = [...(d.history || []), { ...t, closing: undefined }].slice(-300);
  zapisz();
  await channel.delete(`${t.id} – ${t.closeReason}`).catch(() => {});
}

// PV po zamknięciu: podsumowanie + transkrypt + ocena obsługi (menu z gwiazdkami)
const OCENY = [
  [5, 'Sztos, polecam'],
  [4, 'Dobrze'],
  [3, 'Może być'],
  [2, 'Słabo'],
  [1, 'Źle'],
];
function buildZamknietyDm(t, ocena = false, plik = null) {
  const c = kat(t.cat);
  return ui.panel({
    title: 'Ticket Zamknięty',
    blocks: [
      [
        ui.quote(ui.e('wave'), ui.fill(T().closedDm, { serwer: config.name })),
        '',
        ui.dane('ID Ticketa', ui.code(t.id)),
        ui.dane('Kategoria', ui.code(c?.label || t.cat)),
        ui.dane('Powód', ui.code(t.closeReason)),
        ui.dane('Zamknięty', ui.ts(t.closedAt, 'f')),
        '',
        ocena ? ui.quote(ui.e('star'), `${T().rated} Twoja ocena: ${ui.code(ui.stars(ocena))}`) : ui.cta(T().rateAsk),
      ].join('\n'),
    ],
    extra: plik ? [new FileBuilder().setURL(`attachment://${plik}`)] : [],
    rows: ocena ? [] : [ui.select(`tk:rate:${t.id}`, `${ui.raw('star')}${ui.sep()}Oceń naszą obsługę`, OCENY.map(([n, l]) => ({ label: `${n}/5 - ${l}`, value: String(n), emoji: ui.e('star') })))],
    footer: 'Ticket Zamknięty',
  });
}

// ───────────── automaty: aktywność, „Nikt nie odpisał?”, martwe tickety, zamknięcie po LC ─────────────
function onMessage(message) {
  if (!message.guild || message.author?.bot) return;
  const t = D().open[message.channelId];
  if (!t) return;
  if (message.author.id === t.ownerId) {
    t.lastClient = ui.now();
    t.idleWarnAt = null; // klient odpisał – liczymy od nowa
  } else if (ids.isStaff(message.member, kat(t.cat)?.roles || [])) t.lastStaff = ui.now();
  zapisz();
}
function buildNieOdpisal(uzyte = false) {
  return ui.maly([ui.quote(ui.e('info'), T().noReply), `> -# ${T().noReplyCta}`], {
    rows: [ui.buttons(ui.button('tk:notify', 'Powiadom Zespół', ui.e('bell'), 'gray', uzyte))],
    footer: 'Zespół Nie Odpisuje?',
  });
}
// co minutę (i po restarcie) – wszystko liczone z zapisanych dat, więc nic nie ginie
async function tick(client) {
  const teraz = ui.now();
  const TK = config.tickets;
  for (const t of Object.values(D().open)) {
    if (t.closing) continue;
    const guild = client.guilds.cache.get(t.guildId);
    const ch = guild && (await guild.channels.fetch(t.channelId).catch(() => null));
    if (!ch) continue;
    if (t.closeAt && teraz >= t.closeAt) {
      await closeTicket(guild, ch, t, null, t.closeReason || 'Legit check wystawiony');
      continue;
    }
    // nikt z obsługi nie odpisał
    if (TK.noReplyMinutes && !t.lastStaff && !t.noReplySent && teraz - t.createdAt >= TK.noReplyMinutes * 60) {
      t.noReplySent = teraz;
      zapisz();
      await ch.send(buildNieOdpisal()).catch(() => null);
    }
    // klient milczy po odpowiedzi obsługi → przypomnienie (kanał + PV) → samo zamknięcie
    if (TK.idleHours && t.lastStaff && t.lastStaff > (t.lastClient || 0) && !t.idleWarnAt && teraz - t.lastStaff >= TK.idleHours * 3600) {
      t.idleWarnAt = teraz;
      zapisz();
      const czas = ui.ts(teraz + TK.idleCloseHours * 3600, 'R');
      await ch.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().idle, { user: `<@${t.ownerId}>`, czas })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await client.users.fetch(t.ownerId).catch(() => null);
      if (u) await u.send(ui.panel({ title: 'Przypomnienie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().idleDm, { kanal: `<#${t.channelId}>`, czas }))], footer: 'Przypomnienie' })).catch(() => {});
    } else if (t.idleWarnAt && (t.lastClient || 0) < t.idleWarnAt && teraz - t.idleWarnAt >= TK.idleCloseHours * 3600) {
      await closeTicket(guild, ch, t, null, 'Brak odpowiedzi klienta');
    }
  }
}
// legit check klienta → jego zrealizowany ticket zamknie się sam (data zapisana – przetrwa restart)
async function onLegit(guild, userId) {
  const sek = config.tickets.autoCloseAfterLc;
  if (!sek) return null;
  let pierwszy = null;
  for (const t of Object.values(D().open).filter((x) => x.ownerId === userId && x.awaitingLc && x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    t.awaitingLc = false;
    t.closeAt = ui.now() + sek;
    t.closeReason = 'Legit check wystawiony';
    zapisz();
    await ch.send(ui.info(ui.quote(ui.e('legit'), ui.fill(T().lcClose, { czas: ui.ts(t.closeAt, 'R') })))).catch(() => {});
    setTimeout(() => tick(guild.client).catch(() => {}), sek * 1000 + 50);
    pierwszy ||= t;
  }
  return pierwszy;
}
// po restarcie: tickety bez kanałów znikają z bazy, a podsumowania dostają aktualny wygląd
async function cleanup(client) {
  const d = D();
  let ile = 0;
  for (const [id, t] of Object.entries(d.open)) {
    const ch = await client.channels.fetch(id).catch(() => null);
    if (!ch) {
      delete d.open[id];
      ile += 1;
    } else {
      t.closing = false;
      await odswiezPodsumowanie(client, t);
    }
  }
  zapisz();
  if (ile) console.log(`🧹 Usunięto z bazy ${ile} ticketów bez kanału`);
}
// po zmianie ceny w /cennik – otwarte tickety z tym botem (jeszcze nieopłacone) dostają nową kwotę
async function przeliczCeny(client, produktId) {
  const p = pricing.produkt(produktId);
  for (const t of Object.values(D().open)) {
    if (!t.order || t.order.produkt !== produktId || t.order.paid || t.done || t.order.cenaReczna) continue;
    t.order.cena = p?.price ?? null;
    zapisz();
    await odswiezPodsumowanie(client, t);
  }
}

// ───────────── okienka ─────────────
const tekstPole = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
function wybierzOsoby(customId, pytanie, emoji) {
  const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(ui.quote(emoji, pytanie)));
  c2.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(`${ui.raw('user')}${ui.sep()}Wybierz osoby`).setMinValues(1).setMaxValues(5)));
  return { components: [c2], flags: ui.EPH };
}

// gotowy legit check: „+rep @realizator Bot Shop [30.00 PLN]”
const gotowyLc = (t) => `+rep <@${t.done.by}> ${pricing.produkt(t.order?.produkt)?.name || 'Bot'} [${ui.kwota(t.done.kwota)}]`;
const czyLink = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim());
// karta „Zamówienie Zrealizowane” na PV klienta – bot (link), wiadomość i gotowy legit check do skopiowania
function buildZrealizowaneDm(t, guildId) {
  const url = ids.channelUrl(guildId, 'legit');
  const p = pricing.produkt(t.order?.produkt);
  const link = czyLink(t.done.link) ? t.done.link.trim() : null;
  return ui.panel({
    title: 'Zrealizowano',
    blocks: [
      [
        ui.quote(ui.e('gift'), ui.fill(T().doneDm, { legit: ids.channelMention('legit') })),
        '',
        ui.dane('ID Ticketa', ui.code(t.id)),
        ui.dane('Bot', p ? `${ui.e(p.emoji)} ${ui.code(p.name)}` : ui.code('—')),
        ui.dane('Kwota', ui.code(ui.kwota(t.done.kwota))),
        ui.dane('Realizował', `<@${t.done.by}>`),
        t.done.link && !link ? ui.dane('Bot Do Pobrania', ui.code(t.done.link)) : null,
        t.done.note ? ui.dane('Wiadomość', ui.code(t.done.note)) : null,
      ]
        .filter((x) => x !== null)
        .join('\n'),
      `${ui.quote(ui.e('pencil'), '**Twój Legit Check:**')}\n\`\`\`\n${gotowyLc(t)}\n\`\`\`\n${ui.cta('**Skopiuj** i wklej na __**legit check**__ - oznaczenie realizatora **zadziała samo**.')}`,
    ],
    rows: [ui.buttons(link ? ui.linkButton(link, 'Pobierz Bota', ui.e('package')) : null, url ? ui.linkButton(url, 'Legit Check', ui.e('legit')) : null)].filter((r) => r.components.length),
    footer: 'Zrealizowano',
  });
}

// ───────────── obsługa interakcji tk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  const guild = interaction.guild;

  if (akcja === 'open') {
    await openTicketModal(interaction, interaction.values[0]);
    return registry.reset(interaction, 'tickets');
  }
  if (akcja === 'modal') return createTicket(interaction, a1);

  // ocena z PV
  if (akcja === 'rate') {
    const d = D();
    const t = (d.history || []).find((x) => x.id === a1);
    if (!t) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (d.ratings.some((r) => r.id === t.id)) return interaction.reply(ui.notice('Ten ticket **już oceniłeś** - dzięki! 💜', 'info'));
    const n = Math.max(1, Math.min(5, Number(interaction.values?.[0]) || 5));
    d.ratings.push({ id: t.id, userId: interaction.user.id, n, at: ui.now(), staff: t.claimedBy });
    zapisz();
    await interaction.update(ui.forEdit(buildZamknietyDm(t, n)));
    return log(interaction.client.guilds.cache.get(t.guildId), 'Ocena Obsługi', [ui.row(ui.e('list'), 'Ticket', ui.code(t.id)), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('support'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n)))]);
  }

  const t = D().open[interaction.channelId];
  if (!t) return interaction.reply(ui.notice(config.texts.errors.notTicket, 'err'));
  const c = kat(t.cat);
  const staff = ids.isStaff(interaction.member, c?.roles || []);
  const klient = interaction.user.id === t.ownerId;

  // Powiadom Zespół – z wiadomości „Nikt z zespołu jeszcze Ci nie odpisał?”
  if (akcja === 'notify') {
    if (t.notifiedAt) return interaction.reply(ui.notice('Zespół **już został** powiadomiony - __zaraz__ ktoś się odezwie 🔔', 'info'));
    t.notifiedAt = ui.now();
    zapisz();
    await interaction.update(ui.forEdit(buildNieOdpisal(true)));
    const role = rolaObslugi(c);
    return interaction.channel
      .send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().notified, { user: `<@${interaction.user.id}>`, role: role.map((x) => `<@&${x}>`).join(' ') || '`Obsługa`' })), { mentions: { roles: role } }))
      .catch(() => {});
  }

  // MENU AKCJI w podsumowaniu
  if (akcja === 'act') {
    const v = interaction.values[0];
    // Zamknij – klient albo obsługa, z powodem
    if (v === 'close') {
      if (!staff && !klient) {
        await interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
        return resetMenu(interaction, t);
      }
      await interaction.showModal(
        new ModalBuilder().setCustomId('tk:closem').setTitle(`Zamknij ticket ${t.id}`).addLabelComponents(tekstPole('powod', 'Powód (opcjonalnie - dostanie go klient)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Bot oddany, dzięki!' })),
      );
      return resetMenu(interaction, t);
    }
    if (!staff) {
      await interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
      return resetMenu(interaction, t);
    }
    if (v === 'claim') {
      const bylo = t.claimedBy;
      t.claimedBy = bylo ? null : interaction.user.id;
      zapisz();
      await interaction.update(ui.forEdit(buildSummary(t)));
      return interaction.channel.send(ui.info(ui.quote(ui.e('support'), ui.fill(bylo ? T().unclaimed : T().claimed, { staff: `<@${interaction.user.id}>` })))).catch(() => {});
    }
    if (v === 'price') {
      await interaction.showModal(
        new ModalBuilder().setCustomId('tk:pricem').setTitle('Ustaw Cenę').addLabelComponents(tekstPole('kwota', `Kwota do zapłaty (${config.currency})`, { max: 12, wartosc: t.order?.cena ?? '', placeholder: 'np. 45' })),
      );
      return resetMenu(interaction, t);
    }
    if (v === 'paid') {
      if (t.done) {
        await interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
        return resetMenu(interaction, t);
      }
      t.order.paid = !t.order.paid;
      t.order.paidBy = t.order.paid ? interaction.user.id : null;
      t.order.paidAt = t.order.paid ? ui.now() : null;
      if (t.order.paid && !t.claimedBy) t.claimedBy = interaction.user.id;
      zapisz();
      await interaction.update(ui.forEdit(buildSummary(t)));
      await odswiezPodsumowanie(interaction.client, t);
      await interaction.channel
        .send(ui.info(ui.quote(ui.e(t.order.paid ? 'rocket' : 'card'), t.order.paid ? `<@${t.ownerId}> ${T().paid}` : ui.fill(T().unpaid, { staff: `<@${interaction.user.id}>` })), { mentions: { users: t.order.paid ? [t.ownerId] : [] } }))
        .catch(() => {});
      return log(guild, t.order.paid ? 'Płatność Zaksięgowana' : 'Płatność Cofnięta', [
        ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
        ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
        ui.row(ui.e('money'), 'Kwota', ui.code(t.order.cena ? ui.kwota(t.order.cena) : config.texts.pricing.customPrice)),
        ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`),
      ]);
    }
    if (v === 'done') {
      if (t.done) {
        await interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
        return resetMenu(interaction, t);
      }
      await interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:donem')
          .setTitle(`Zrealizuj ${t.id}`)
          .addLabelComponents(
            tekstPole('kwota', `Ile klient zapłacił? (${config.currency})`, { max: 12, wartosc: t.order?.cena ?? '', placeholder: 'np. 30' }),
            tekstPole('link', 'Link do bota / plików (opcjonalnie)', { wymagane: false, max: 300, placeholder: 'np. https://… - pójdzie klientowi na PV' }),
            tekstPole('notka', 'Wiadomość dla klienta (opcjonalnie)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Token wpisz w .env, a potem /setup 😉' }),
          ),
      );
      return resetMenu(interaction, t);
    }
    if (v === 'summon') {
      await interaction.channel.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().summon, { user: `<@${t.ownerId}>` })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
      const dm = u && (await u.send(ui.panel({ title: 'Wezwanie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().summonDm, { kanal: `<#${t.channelId}>`, serwer: config.name }))], footer: 'Wezwanie' })).catch(() => null));
      await interaction.reply(ui.notice(`Wezwałem klienta ${dm ? 'na **kanale** i na __PV__' : 'na **kanale** (PV zablokowane)'} 🔔`, 'ok'));
      return resetMenu(interaction, t);
    }
    if (v === 'add' || v === 'remove') {
      await interaction.reply(v === 'add' ? wybierzOsoby('tk:add', '**Kogo** dodać do __ticketu__?', ui.e('plus')) : wybierzOsoby('tk:remove', '**Kogo** usunąć z __ticketu__?', ui.e('minus')));
      return resetMenu(interaction, t);
    }
    if (v === 'transcript') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await resetMenu(interaction, t);
      const html = renderTranscript({ guild, channel: interaction.channel, messages: await fetchAllMessages(interaction.channel), t: { ...t, num: t.id, closeReason: 'ticket nadal otwarty' }, categoryLabel: c?.label });
      const plik = `transkrypt-${t.id}.html`;
      const p = ui.panel({ title: 'Transkrypt', blocks: [ui.quote(ui.e('transcript'), `**Trzymaj** zapis ticketu ${ui.code(t.id)} - otwórz plik w __przeglądarce__.`)], footer: 'Transkrypt', extra: [new FileBuilder().setURL(`attachment://${plik}`)] });
      return interaction.editReply({ components: p.components, files: [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] });
    }
    return resetMenu(interaction, t);
  }

  if (akcja === 'closem') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    await interaction.reply(ui.notice('**Zamykam** ticket…', 'ok'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim();
    return closeTicket(guild, interaction.channel, t, interaction.user.id, powod.slice(0, 300) || (klient ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę'));
  }

  // od tu tylko obsługa
  if (!staff) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  if (akcja === 'pricem') {
    const n = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!n) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    t.order.cena = n;
    t.order.cenaReczna = true; // ręczna cena – zmiana w /cennik jej nie nadpisze
    zapisz();
    await odswiezPodsumowanie(interaction.client, t);
    await interaction.reply(ui.notice(`**Ustawione!** Do zapłaty: ${ui.code(ui.kwota(n))}`, 'ok'));
    return interaction.channel.send(ui.info(ui.quote(ui.e('price'), ui.fill(T().priceSet, { staff: `<@${interaction.user.id}>`, kwota: ui.code(ui.kwota(n)) })))).catch(() => {});
  }
  if (akcja === 'donem') {
    const kw = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!kw) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    if (t.done) return interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
    const link = (interaction.fields.getTextInputValue('link') || '').trim().slice(0, 300);
    const note = (interaction.fields.getTextInputValue('notka') || '').trim().slice(0, 300);
    if (!t.claimedBy) t.claimedBy = interaction.user.id;
    Object.assign(t.order, { cena: kw, paid: true });
    t.done = { kwota: kw, by: interaction.user.id, at: ui.now(), link, note };
    t.awaitingLc = Boolean(config.tickets.autoCloseAfterLc);
    zapisz();
    const o = db.load('orders');
    o.counter = (o.counter || 0) + 1;
    o.list = [...(o.list || []), { id: t.id, userId: t.ownerId, produkt: t.order?.produkt, kwota: kw, by: interaction.user.id, at: ui.now() }].slice(-5000);
    db.save('orders');
    const rola = ids.roleId('client');
    if (rola) await guild.members.fetch(t.ownerId).then((m) => m.roles.add(rola)).catch(() => {});
    await odswiezPodsumowanie(interaction.client, t);
    await interaction.channel
      .send(ui.info([ui.quote(ui.e('gift'), ui.fill(T().done, { legit: ids.channelMention('legit') })), `\`\`\`\n${gotowyLc(t)}\n\`\`\``, `-# <@${t.ownerId}>`], { mentions: { users: [t.ownerId] } }))
      .catch(() => {});
    const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
    const dm = u && (await u.send(buildZrealizowaneDm(t, guild.id)).catch(() => null));
    await interaction.reply(ui.notice(`**Zrealizowane!** ${ui.code(ui.kwota(kw))} - klient dostał __bota i gotowy legit check__${dm ? ' na **PV**' : ' na **kanale** (PV zablokowane)'}.`, 'ok'));
    const p = pricing.produkt(t.order?.produkt);
    return log(guild, 'Zamówienie Zrealizowane', [
      ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e(p?.emoji || 'bot'), 'Bot', ui.code(p?.name || '—')),
      ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(kw))),
      ui.row(ui.e('support'), 'Realizował', `<@${interaction.user.id}>`),
    ]);
  }
  if (akcja === 'add' || akcja === 'remove') {
    const osoby = interaction.values.filter((id) => id !== t.ownerId && id !== interaction.client.user.id);
    for (const id of osoby) {
      if (akcja === 'add') await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }).catch(() => {});
      else await interaction.channel.permissionOverwrites.delete(id).catch(() => {});
    }
    const lista = osoby.map((id) => `<@${id}>`).join(', ') || ui.code('nikt');
    await interaction.update(ui.forEdit(ui.notice(`${akcja === 'add' ? '**Dodano**' : '**Usunięto**'}: ${lista}`, 'ok')));
    return interaction.channel.send(ui.info(ui.quote(ui.e(akcja === 'add' ? 'plus' : 'minus'), `${lista} ${akcja === 'add' ? '**dołącza** do' : '**opuszcza**'} __ticket__ (<@${interaction.user.id}>)`))).catch(() => {});
  }
  return null;
}

module.exports = { buildTicketPanel, buildSummary, buildPlatnosc, buildZrealizowaneDm, odswiezPodsumowanie, openTicketModal, createTicket, closeTicket, onMessage, tick, onLegit, cleanup, przeliczCeny, handle, kluczKategorii, wydal };
