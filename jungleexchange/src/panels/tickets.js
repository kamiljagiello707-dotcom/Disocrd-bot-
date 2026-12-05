// 🌿 JungleExchange ˈ TICKETY (wzorzec AquaCode) – panel, formularz wymiany (z czego / na co / kwota) z prowizją liczoną od razu,
// kanał w kategorii typu, przypięte podsumowanie (Zamknij / Ustawienia / Przejmij / Zrealizuj), ostrzeżenie o oszuście,
// „Nikt nie odpisał?” + Powiadom zespół, przypomnienie i auto-zamknięcie martwego ticketu,
// Zrealizowano → gotowy legit check na PV → po LC ticket zamyka się sam → transkrypt → ocena ⭐, zgłoszenie oszusta → lista oszustów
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
const fees = require('./fees.js');
const scammers = require('./scammers.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => config.tickets.categories.find((c) => c.id === id);
const losoweId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const rolaObslugi = (c) => [...new Set((c?.roles?.length ? c.roles : ['staff']).map(ids.roleId).filter(Boolean))];
const kluczKategorii = (c) => `t_${slowa(c.kategoria || 'Tickety').toLowerCase().replace(/·/g, '_')}`;
// pytanie z formularza jako etykieta: „Ile wysyłasz? (PLN)” → „Ile wysyłasz”
const bezOpcj = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');
// wymiana z ticketu → policzona prowizja (zawsze aktualna: ceny z /prowizje, rabaty za kwotę i zaproszenia)
const wymiana = (t) => (t.ex ? fees.policz({ z: t.ex.z, na: t.ex.na, kwota: t.ex.kwota, userId: t.ownerId, wlasnyProcent: t.ex.wlasnyProcent ?? null }) : null);
const metodaTxt = (id) => {
  const m = fees.metoda(id);
  return m ? `${ui.e(m.emoji)} ${ui.code(m.name)}` : ui.code(id || '—');
};

// ───────────── panel ticketów ─────────────
const opcjePanelu = () => config.tickets.categories.map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji) }));
function buildTicketPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('exchange'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('tk:open', T().placeholder, opcjePanelu())],
    banner: 'tickety',
    footer: T().footer,
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── podsumowanie w tickecie (przypięte) ─────────────
function buildSummary(t) {
  const c = kat(t.cat) || { label: t.cat, questions: [], intro: '' };
  const w = wymiana(t);
  const klient = [
    ui.sekcja(ui.e('user'), 'Informacje O Użytkowniku:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('TAG', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
  ].join('\n');
  const tytul = c.exchange ? 'Informacje O Wymianie:' : c.scam ? 'Informacje O Zgłoszeniu:' : 'Informacje O Tickecie:';
  const info = [ui.sekcja(ui.e('info'), tytul), ui.listRow('ID Ticketa', ui.code(t.id)), ui.listRow('Kategoria Ticketa', ui.code(c.label))];
  const bloki = [];
  for (const q of c.questions || []) {
    if (q.type === 'metoda') {
      info.push(ui.listRow(bezOpcj(q.label), metodaTxt(t.ex?.[q.id])));
      continue;
    }
    if (q.type === 'kwota') {
      if (!w) continue;
      info.push(ui.listRow(bezOpcj(q.label), ui.code(ui.kwota(w.wysylasz))));
      info.push(ui.listRow('Prowizja', `${ui.code(fees.fmtProc(w.procent))} . ${ui.code(ui.kwota(w.prowizja))}${w.rabat > 0 ? ` . ${ui.code(`rabat −${fees.fmtProc(w.rabat)}`)}` : ''}${t.ex?.wlasnyProcent !== null && t.ex?.wlasnyProcent !== undefined ? ` . ${ui.code('ustalona ręcznie')}` : ''}`));
      info.push(ui.listRow('Otrzymasz', ui.code(ui.kwota(w.otrzymasz))));
      continue;
    }
    const v = t.answers?.[q.id];
    if (!v) continue;
    if (q.display === 'block') bloki.push(`${ui.quote(ui.e('pencil'), `**${bezOpcj(q.label)}:**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else info.push(ui.listRow(bezOpcj(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200))));
  }
  if (c.scam) {
    const naLiscie = t.scamAdded ? scammers.wpis(t.scamAdded) : scammers.znajdz(t.answers?.kto || '')[0];
    info.push(ui.listRow('Na Liście Oszustów', naLiscie ? ui.code(`TAK - #${naLiscie.num}`) : ui.code('jeszcze nie')));
  }
  info.push(ui.listRow('Obsługuje', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('czeka na obsługę')));
  if (c.exchange) info.push(ui.listRow('Status', ui.code(t.done ? `Zrealizowana - ${ui.kwota(t.done.sent)} ➜ ${ui.kwota(t.done.got)}` : t.claimedBy ? 'W realizacji' : 'Czeka na obsługę')));
  // przyciski jeden pod drugim (jak w AquaCode)
  const rzad = (...b) => ui.buttons(...b);
  const przyciski = [
    rzad(ui.button('tk:close', 'Zamknij Ticketa', ui.e('no'))),
    rzad(ui.button('tk:settings', 'Ustawienia Ticketa', ui.e('settings'))),
    rzad(t.claimedBy ? ui.button('tk:unclaim', 'Odprzejmij Ticketa', ui.e('unlock')) : ui.button('tk:claim', 'Przejmij Ticketa', ui.e('lock'))),
  ];
  if (c.exchange && !t.done) przyciski.push(rzad(ui.button('tk:done', 'Zrealizuj Wymianę', ui.e('ok'))));
  if (c.scam && !t.scamAdded) przyciski.push(rzad(ui.button('tk:scam', 'Dodaj Do Oszustów', ui.e('ban'))));
  const ostrzezenie = t.scammer ? ui.quote(ui.e('warn'), T().scammerWarn) : null;
  return ui.panel({
    title: 'Podsumowanie Ticketa',
    blocks: [ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${c.intro}`), ostrzezenie, { text: klient, thumbnail: t.avatar }, 'sep', [info.join('\n'), ...bloki].join('\n')].filter(Boolean),
    rows: przyciski,
    banner: c.banner || 'ticket',
    footer: 'Podsumowanie Ticketa',
  });
}
async function odswiezPodsumowanie(client, t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.messageId && (await ch.messages.fetch(t.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildSummary(t))).catch((e) => console.error('⚠️ Podsumowanie:', e.message));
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

const opcja = (label, value, emoji) => {
  const o = { label: ui.tnij(`${ui.sep()} ${label}`, 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  return o;
};
// pole formularza; pre = wartość wpisana z góry (np. z kalkulatora „Wymień Teraz”)
function pole(q, pre) {
  const l = new LabelBuilder().setLabel(ui.tnij(q.label, 45));
  if (q.type === 'metoda') return l.setStringSelectMenuComponent(fees.menuMetod(q.id, `${q.id === 'na' ? '💰' : '💸'} ${ui.sep()} ${q.id === 'na' ? 'Wybierz, co chcesz dostać' : 'Wybierz, co wysyłasz'}`, pre));
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.type === 'kwota' ? true : q.required !== false)
    .setMaxLength(q.type === 'kwota' ? 12 : q.style === 'paragraph' ? 1000 : 200);
  if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
  if (pre) input.setValue(String(pre).slice(0, q.type === 'kwota' ? 12 : 200));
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
  const guild = interaction.guild;
  const user = interaction.user;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.editReply(ui.forEdit(ui.notice(blad, 'err')));
  const answers = {};
  const ex = c.exchange ? { z: null, na: null, kwota: null, wlasnyProcent: null } : null;
  for (const q of c.questions.slice(0, 5)) {
    if (q.type === 'metoda') ex[q.id] = interaction.fields.getStringSelectValues(q.id)?.[0] || null;
    else if (q.type === 'kwota' && ex) ex.kwota = (interaction.fields.getTextInputValue(q.id) || '').trim();
    else {
      const v = (interaction.fields.getTextInputValue(q.id) || '').trim();
      if (v) answers[q.id] = v;
    }
  }
  // wymiana: najpierw liczymy – zła para / za mała kwota = od razu luźny komunikat, bez pustego ticketu
  if (ex) {
    const w = fees.policz({ ...ex, userId: user.id });
    if (w.blad) return interaction.editReply(ui.forEdit(ui.notice(fees.bladTekst(w.blad), 'err')));
    ex.kwota = w.wysylasz;
  }
  const oszust = scammers.czyOszust(user.id);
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
    ex,
    scammer: oszust ? oszust.id : null,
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
  // ping klienta i obsługi – znika po chwili
  const ping = await ch.send({ content: [`<@${user.id}>`, ...staff.map((x) => `<@&${x}>`)].join(' '), allowedMentions: { users: [user.id], roles: staff } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), (config.tickets.pingDelete ?? 3) * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  const w = wymiana(t);
  await log(guild, oszust ? 'Ticket Od Oszusta!' : 'Nowy Ticket', [
    ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`),
    ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label)),
    w && !w.blad ? ui.row(ui.e('exchange'), 'Wymiana', ui.code(fees.opisWymiany(w))) : null,
    oszust ? ui.row(ui.e('warn'), 'Lista Oszustów', ui.code(`TAK - #${oszust.num}`)) : null,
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
    ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e(c?.emoji || 'ticket'), 'Kategoria', ui.code(c?.label || t.cat)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('lock'), 'Zamknął', kto ? `<@${kto}>` : ui.code('bot')),
    ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)),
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

function buildZamknietyDm(t, ocena = false, plik = null) {
  const c = kat(t.cat);
  return ui.panel({
    title: 'Ticket Zamknięty',
    blocks: [
      ui.quote(ui.e('wave'), ui.fill(T().closedDm, { serwer: config.name })),
      [ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)), ui.row(ui.e(c?.emoji || 'ticket'), 'Kategoria', ui.code(c?.label || t.cat)), ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)), ui.row(ui.e('calendar'), 'Zamknięty', ui.ts(t.closedAt, 'f'))].join('\n'),
      ocena ? ui.quote(ui.e('star'), `${T().rated} Twoja ocena: ${ui.stars(ocena)}`) : ui.cta(T().rateAsk),
    ],
    extra: plik ? [new FileBuilder().setURL(`attachment://${plik}`)] : [],
    rows: ocena ? [] : [ui.buttons(...[1, 2, 3, 4, 5].map((n) => ui.button(`tk:rate:${t.id}:${n}`, String(n), ui.e('star'))))],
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
function buildNieOdpisal(t, uzyte = false) {
  const c = new ContainerBuilder().setAccentColor(config.color);
  c.addTextDisplayComponents(ui.text(`${ui.quote(ui.e('info'), T().noReply)}\n> -# ${T().noReplyCta}`));
  c.addSeparatorComponents(ui.divider());
  c.addActionRowComponents(ui.buttons(ui.button(`tk:notify`, 'Powiadom zespół', ui.e('bell'), 'gray', uzyte)));
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.footer('Zespół nie odpisuje?'));
  return { components: [c], flags: ui.V2, allowedMentions: { parse: [] } };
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
      const m = await ch.send(buildNieOdpisal(t)).catch(() => null);
      t.noReplySent = teraz;
      if (m) t.noReplyMsgId = m.id;
      zapisz();
    }
    // klient milczy po odpowiedzi obsługi → przypomnienie → samo zamknięcie
    if (TK.idleHours && t.lastStaff && t.lastStaff > (t.lastClient || 0) && !t.idleWarnAt && teraz - t.lastStaff >= TK.idleHours * 3600) {
      t.idleWarnAt = teraz;
      zapisz();
      await ch.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().idle, { user: `<@${t.ownerId}>`, czas: ui.ts(teraz + TK.idleCloseHours * 3600, 'R') })), { mentions: { users: [t.ownerId] } })).catch(() => {});
    } else if (t.idleWarnAt && (t.lastClient || 0) < t.idleWarnAt && teraz - t.idleWarnAt >= TK.idleCloseHours * 3600) {
      await closeTicket(guild, ch, t, null, 'Brak odpowiedzi klienta');
    }
  }
}
// legit check klienta → ticket zamknie się sam (data zapisana – przetrwa restart)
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
// po restarcie: tickety bez kanałów znikają z bazy
async function cleanup(client) {
  const d = D();
  let ile = 0;
  for (const [id, t] of Object.entries(d.open)) {
    const ch = await client.channels.fetch(id).catch(() => null);
    if (!ch) {
      delete d.open[id];
      ile += 1;
    } else t.closing = false;
  }
  zapisz();
  if (ile) console.log(`🧹 Usunięto z bazy ${ile} ticketów bez kanału`);
}

// ───────────── okienka ─────────────
const tekstPole = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const kwotaZ = (s) => {
  const n = Number(String(s || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
function buildUstawienia(t) {
  const c = kat(t.cat);
  return ui.panel({
    title: 'Ustawienia Ticketa',
    blocks: [ui.quote(ui.e('settings'), `**Co chcesz zrobić** z ticketem ${ui.code(t.id)}? Wybierz __opcję__ z menu.`)],
    rows: [
      ui.select('tk:set', `${ui.raw('settings')} ${ui.sep()} Wybierz, co chcesz zrobić`, [
        { label: 'Dodaj Osobę', value: 'add', emoji: ui.e('plus') },
        { label: 'Usuń Osobę', value: 'remove', emoji: ui.e('minus') },
        { label: 'Wezwij Klienta', value: 'summon', emoji: ui.e('bell') },
        ...(c?.exchange ? [{ label: 'Zmień Wymianę', value: 'exchange', emoji: ui.e('exchange') }] : []),
        { label: 'Zmień Nazwę', value: 'rename', emoji: ui.e('pencil') },
        { label: 'Transkrypt', value: 'transcript', emoji: ui.e('transcript') },
      ]),
    ],
    footer: 'Ustawienia Ticketa',
    ephemeral: true,
  });
}
function wybierzOsoby(customId, pytanie, emoji) {
  const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(ui.quote(emoji, pytanie)));
  c2.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(`👤 ${ui.sep()} Wybierz osoby`).setMinValues(1).setMaxValues(5)));
  return { components: [c2], flags: ui.EPH };
}

// karta „Wymiana Zrealizowana” na PV klienta – z gotowym legit checkiem do skopiowania
const gotowyLc = (t) => `+rep <@${t.done.by}> Wymiana [${ui.kwota(t.done.sent)}] [${fees.krotka(fees.metoda(t.ex?.z))} ➜ ${fees.krotka(fees.metoda(t.ex?.na))}]`;
function buildZrealizowanaDm(t, guildId) {
  const url = ids.channelUrl(guildId, 'legit');
  return ui.panel({
    title: 'Wymiana Zrealizowana',
    blocks: [
      ui.quote(ui.e('ok'), ui.fill(T().doneDm, { legit: ids.channelMention('legit') })),
      [
        ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
        ui.row(fees.metoda(t.ex?.z) ? ui.e(fees.metoda(t.ex.z).emoji) : ui.e('send'), 'Wysłałeś', `${ui.code(ui.kwota(t.done.sent))} . ${ui.code(fees.metoda(t.ex?.z)?.name || '—')}`),
        ui.row(fees.metoda(t.ex?.na) ? ui.e(fees.metoda(t.ex.na).emoji) : ui.e('money'), 'Dostałeś', `${ui.code(ui.kwota(t.done.got))} . ${ui.code(fees.metoda(t.ex?.na)?.name || '—')}`),
        ui.row(ui.e('claim'), 'Realizował', `<@${t.done.by}>`),
      ].join('\n'),
      `${ui.quote(ui.e('pencil'), '**Twój Legit Check:**')}\n\`\`\`\n${gotowyLc(t)}\n\`\`\``,
      ui.cta('**Skopiuj** i wklej na kanale __**legit check**__ - oznaczenie realizatora **zadziała samo**.'),
    ],
    rows: url ? [ui.buttons(ui.linkButton(url, 'Legit Check', ui.e('legit')))] : [],
    footer: 'Wymiana Zrealizowana',
  });
}

// ───────────── obsługa interakcji tk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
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
    if (d.ratings.some((r) => r.id === t.id)) return interaction.reply(ui.notice('Ten ticket **już oceniłeś** - dzięki! 💚', 'info'));
    const n = Math.max(1, Math.min(5, Number(a2)));
    d.ratings.push({ id: t.id, userId: interaction.user.id, n, at: ui.now(), staff: t.claimedBy });
    zapisz();
    await interaction.update(ui.forEdit(buildZamknietyDm(t, n)));
    return log(interaction.client.guilds.cache.get(t.guildId), 'Ocena Obsługi', [ui.row(ui.e('number'), 'Ticket', ui.code(t.id)), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n)))]);
  }

  const t = D().open[interaction.channelId];
  if (!t) return interaction.reply(ui.notice(config.texts.errors.notTicket, 'err'));
  const c = kat(t.cat);
  const staff = ids.isStaff(interaction.member, c?.roles || []);
  const klient = interaction.user.id === t.ownerId;

  // Zamknij Ticketa – klient albo obsługa, z powodem
  if (akcja === 'close') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return interaction.showModal(
      new ModalBuilder().setCustomId('tk:closem').setTitle(`Zamknij ticket ${t.id}`).addLabelComponents(tekstPole('powod', 'Powód (opcjonalnie - dostanie go klient)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Wymiana zrealizowana, dzięki!' })),
    );
  }
  if (akcja === 'closem') {
    await interaction.reply(ui.notice('**Zamykam** ticket…', 'ok'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim();
    return closeTicket(guild, interaction.channel, t, interaction.user.id, powod.slice(0, 300) || (klient ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę'));
  }
  // Powiadom zespół – z wiadomości „Nikt z zespołu jeszcze Ci nie odpisał?”
  if (akcja === 'notify') {
    if (t.notifiedAt) return interaction.reply(ui.notice('Zespół **już został** powiadomiony - __zaraz__ ktoś się odezwie 🔔', 'info'));
    t.notifiedAt = ui.now();
    zapisz();
    await interaction.update(ui.forEdit(buildNieOdpisal(t, true)));
    const role = rolaObslugi(c);
    return interaction.channel
      .send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().notified, { user: `<@${interaction.user.id}>`, role: role.map((x) => `<@&${x}>`).join(' ') || '`Obsługa`' })), { mentions: { roles: role } }))
      .catch(() => {});
  }

  // od tu tylko obsługa
  if (!staff) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  if (akcja === 'claim' || akcja === 'unclaim') {
    t.claimedBy = akcja === 'claim' ? interaction.user.id : null;
    zapisz();
    await interaction.update(ui.forEdit(buildSummary(t)));
    return interaction.channel.send(ui.info(ui.quote(ui.e('claim'), ui.fill(akcja === 'claim' ? T().claimed : T().unclaimed, { staff: `<@${interaction.user.id}>` })))).catch(() => {});
  }
  if (akcja === 'settings') return interaction.reply(buildUstawienia(t));
  if (akcja === 'done') {
    if (t.done) return interaction.reply(ui.notice('Ta wymiana jest **już zrealizowana** ✅', 'info'));
    const w = wymiana(t);
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('tk:donem')
        .setTitle(`Zrealizuj ${t.id}`)
        .addLabelComponents(
          tekstPole('wyslal', `Ile klient wysłał? (${config.currency})`, { max: 12, wartosc: w && !w.blad ? w.wysylasz : '' }),
          tekstPole('dostal', `Ile klient dostał? (${config.currency})`, { max: 12, wartosc: w && !w.blad ? w.otrzymasz : '' }),
        ),
    );
  }
  // zgłoszenie oszusta → lista oszustów (pola wpisane z formularza klienta)
  if (akcja === 'scam') {
    const kto = t.answers?.kto || '';
    const id = /\d{17,20}/.exec(kto)?.[0] || '';
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('tk:scamm')
        .setTitle('Dodaj Do Oszustów')
        .addLabelComponents(
          tekstPole('id', 'ID oszusta (jeśli znasz)', { wymagane: false, max: 20, wartosc: id, placeholder: 'np. 123456789012345678' }),
          tekstPole('nick', 'Nick oszusta', { wymagane: false, max: 60, wartosc: id ? '' : kto }),
          tekstPole('powod', 'Co zrobił?', { styl: TextInputStyle.Paragraph, max: 500, wartosc: t.answers?.co }),
          tekstPole('kwota', 'Na ile oszukał? (opcjonalnie)', { wymagane: false, max: 40, wartosc: t.answers?.kwota }),
          tekstPole('dane', 'Mail / numer / adres (opcjonalnie)', { wymagane: false, max: 200, wartosc: t.answers?.dane }),
        ),
    );
  }
  if (akcja === 'scamm') {
    const v = (k) => (interaction.fields.getTextInputValue(k) || '').trim();
    const wynik = await scammers.dodajZFormularza(interaction, { id: v('id'), nick: v('nick'), powod: v('powod'), kwota: v('kwota'), dane: v('dane'), reporterId: t.ownerId, ticketId: t.id });
    if (!wynik) return null;
    t.scamAdded = wynik.id;
    zapisz();
    await odswiezPodsumowanie(interaction.client, t);
    return interaction.channel.send(ui.info(ui.quote(ui.e('ban'), `**Dodane!** Oszust jest na __liście__ jako ${ui.code(`#${wynik.num}`)} - dzięki za __zgłoszenie__, <@${t.ownerId}> 💚`), { mentions: { users: [t.ownerId] } })).catch(() => {});
  }
  if (akcja === 'set') {
    const v = interaction.values[0];
    if (v === 'add') return interaction.reply(wybierzOsoby('tk:add', '**Kogo** dodać do __ticketu__?', ui.e('plus')));
    if (v === 'remove') return interaction.reply(wybierzOsoby('tk:remove', '**Kogo** usunąć z __ticketu__?', ui.e('minus')));
    if (v === 'summon') {
      await interaction.channel.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().summon, { user: `<@${t.ownerId}>` })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
      const dm = u && (await u.send(ui.panel({ title: 'Wezwanie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().summonDm, { kanal: `<#${t.channelId}>`, serwer: config.name }))], footer: 'Wezwanie' })).catch(() => null));
      return interaction.update(ui.forEdit(ui.notice(`Wezwałem klienta ${dm ? 'na **kanale** i na __PV__' : 'na **kanale** (PV zablokowane)'} 🔔`, 'ok')));
    }
    if (v === 'exchange') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:exm')
          .setTitle('Zmień Wymianę')
          .addLabelComponents(
            tekstPole('kwota', `Ile klient wysyła? (${config.currency})`, { max: 12, wartosc: t.ex?.kwota }),
            tekstPole('procent', 'Własna prowizja w % (puste = z listy)', { wymagane: false, max: 6, wartosc: t.ex?.wlasnyProcent ?? '', placeholder: 'np. 3' }),
          ),
      );
    }
    if (v === 'rename') return interaction.showModal(new ModalBuilder().setCustomId('tk:renamem').setTitle('Zmień nazwę ticketu').addLabelComponents(tekstPole('nazwa', 'Nowa nazwa', { placeholder: 'np. wymiana blik paypal marek', max: 60 })));
    if (v === 'transcript') {
      await interaction.deferUpdate();
      const html = renderTranscript({ guild, channel: interaction.channel, messages: await fetchAllMessages(interaction.channel), t: { ...t, num: t.id, closeReason: 'ticket nadal otwarty' }, categoryLabel: c?.label });
      const plik = `transkrypt-${t.id}.html`;
      const p = ui.panel({ title: 'Transkrypt', blocks: [ui.quote(ui.e('transcript'), `**Trzymaj** zapis ticketu ${ui.code(t.id)} - otwórz plik w __przeglądarce__.`)], footer: 'Ustawienia Ticketa', extra: [new FileBuilder().setURL(`attachment://${plik}`)] });
      return interaction.followUp({ components: p.components, flags: ui.EPH, files: [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] });
    }
    return null;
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
  if (akcja === 'renamem') {
    const nazwa = ticketChannelName(c?.channelEmoji || ui.raw(c?.emoji || 'ticket'), slowa(interaction.fields.getTextInputValue('nazwa').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '')).replace(/·/g, '-'), '');
    await interaction.channel.setName(nazwa).catch(() => {});
    return interaction.reply(ui.notice(`**Nowa nazwa:** ${ui.code(nazwa)}`, 'ok'));
  }
  // zmiana kwoty / własna prowizja – podsumowanie przelicza się samo
  if (akcja === 'exm') {
    const n = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    const pTxt = (interaction.fields.getTextInputValue('procent') || '').trim();
    const proc = pTxt === '' ? null : Number(pTxt.replace(',', '.').replace('%', ''));
    if (!n || (proc !== null && (!Number.isFinite(proc) || proc < 0 || proc >= 100))) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - kwota to __liczba__, a prowizja od `0` do `99`.', 'err'));
    const w = fees.policz({ z: t.ex?.z, na: t.ex?.na, kwota: n, userId: t.ownerId, wlasnyProcent: proc });
    if (w.blad && w.blad !== 'tooLow' && w.blad !== 'tooHigh') return interaction.reply(ui.notice(fees.bladTekst(w.blad), 'err'));
    t.ex = { ...t.ex, kwota: n, wlasnyProcent: proc };
    zapisz();
    await odswiezPodsumowanie(interaction.client, t);
    await interaction.reply(ui.notice(`**Przeliczone!** ${ui.code(fees.opisWymiany(w))} - widać to w __podsumowaniu__.`, 'ok'));
    return interaction.channel.send(ui.info(ui.quote(ui.e('exchange'), `<@${interaction.user.id}> **zmienił** wymianę: ${ui.code(fees.opisWymiany(w))} . ${ui.code(`prowizja ${fees.fmtProc(w.procent)}`)}`))).catch(() => {});
  }
  if (akcja === 'donem') {
    const sent = kwotaZ(interaction.fields.getTextInputValue('wyslal'));
    const got = kwotaZ(interaction.fields.getTextInputValue('dostal'));
    if (!sent || !got) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __kwoty liczbą__, np. `100`.', 'err'));
    if (t.done) return interaction.reply(ui.notice('Ta wymiana jest **już zrealizowana** ✅', 'info'));
    if (!t.claimedBy) t.claimedBy = interaction.user.id;
    t.done = { sent, got, by: interaction.user.id, at: ui.now() };
    t.awaitingLc = Boolean(config.tickets.autoCloseAfterLc);
    zapisz();
    const ex = db.load('exchanges');
    ex.counter = (ex.counter || 0) + 1;
    ex.done = [...(ex.done || []), { id: t.id, userId: t.ownerId, z: t.ex?.z, na: t.ex?.na, sent, got, by: interaction.user.id, at: ui.now() }].slice(-5000);
    db.save('exchanges');
    const rola = ids.roleId('client');
    if (rola) await guild.members.fetch(t.ownerId).then((m) => m.roles.add(rola)).catch(() => {});
    await odswiezPodsumowanie(interaction.client, t);
    const legit = ids.channelMention('legit');
    await interaction.channel
      .send(ui.info([ui.quote(ui.e('ok'), ui.fill(T().done, { legit })), `\`\`\`\n${gotowyLc(t)}\n\`\`\``, `-# <@${t.ownerId}>`], { mentions: { users: [t.ownerId] } }))
      .catch(() => {});
    const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
    const dm = u && (await u.send(buildZrealizowanaDm(t, guild.id)).catch(() => null));
    await interaction.reply(ui.notice(`**Zrealizowane!** ${ui.code(`${ui.kwota(sent)} ➜ ${ui.kwota(got)}`)} - klient dostał __gotowy legit check__${dm ? ' na **PV**' : ' na **kanale** (PV zablokowane)'}.`, 'ok'));
    return log(guild, 'Wymiana Zrealizowana', [
      ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e('exchange'), 'Wymiana', `${ui.code(`${ui.kwota(sent)} ${fees.krotka(fees.metoda(t.ex?.z))}`)} ➜ ${ui.code(`${ui.kwota(got)} ${fees.krotka(fees.metoda(t.ex?.na))}`)}`),
      ui.row(ui.e('money'), 'Zarobek', ui.code(ui.kwota(Math.max(0, sent - got)))),
      ui.row(ui.e('claim'), 'Realizował', `<@${interaction.user.id}>`),
    ]);
  }
  return null;
}

module.exports = { buildTicketPanel, buildSummary, buildZrealizowanaDm, odswiezPodsumowanie, openTicketModal, createTicket, closeTicket, onMessage, tick, onLegit, cleanup, handle, kluczKategorii };
