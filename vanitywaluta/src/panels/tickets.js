// 💎 VanityWaluta ˈ TICKETY – panel, formularz zakupu (serwer / nick / metoda / kwota) z walutą liczoną od razu po kursie,
// kanał w kategorii typu, przypięte podsumowanie (Zamknij / Przejmij / Ustawienia / Zrealizuj),
// POWIADOMIENIA SPRZEDAWCÓW (karta na #zamówienia z „Przejmij”, ping roli, PV), NAZWA KANAŁU ZE STATUSEM (🛒 → 🔒 → 💸 → ✅),
// „Nikt nie odpisał?” + Powiadom sprzedawców, przypomnienie i auto-zamknięcie martwego ticketu,
// Zrealizowano → gotowy legit check na PV → po LC ticket zamyka się sam → transkrypt → ocena ⭐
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
const S = require('../settings.js');
const { ticketChannelName, cleanNick, slowa } = require('../style/symbols.js');
const registry = require('./registry.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Ticket', ...o }); // krótka wiadomość ze stopką sekcji
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => config.tickets.categories.find((c) => c.id === id);
const losoweId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const idRol = (klucze) => [...new Set(klucze.map(ids.roleId).filter(Boolean))];
const rolePing = (c) => idRol(c?.roles?.length ? c.roles : ['seller']); // kogo wołamy (sprzedawcy)
const roleDostep = (c) => idRol([...(c?.roles?.length ? c.roles : ['seller']), 'admin']); // kto widzi ticket
const kluczKategorii = (c) => `t_${slowa(c.kategoria || 'Tickety').toLowerCase().replace(/·/g, '_')}`;
// pytanie z formularza jako etykieta: „Za ile chcesz kupić? (PLN)” → „Za ile chcesz kupić”
const bezOpcj = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');
const metoda = (id) => config.shop.methods.find((m) => m.id === id) || null;
const metodaTxt = (id) => (metoda(id) ? `${ui.e(metoda(id).emoji)} ${ui.code(metoda(id).name)}` : ui.code(id || '—'));
const NICK = /^[A-Za-z0-9_]{3,16}$/;

// ───────────── status ticketu → nazwa kanału ─────────────
const ST = () => config.tickets.status;
const statusLabel = (t) => ST()[t.status || 'nowy']?.label || t.status;
function nazwaKanalu(t) {
  const c = kat(t.cat);
  const emoji = ST()[t.status || 'nowy']?.emoji || c?.channelEmoji || ui.raw(c?.emoji || 'ticket');
  return ticketChannelName(emoji, t.slug || c?.slug || c?.id, t.slug ? '' : t.nick);
}
// Discord: max 2 zmiany nazwy kanału na 10 min – pilnujemy limitu sami, resztę dokończy tick() co minutę
async function nazwij(client, t) {
  const chce = nazwaKanalu(t);
  if (t.lastName === chce) return;
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (!ch) return;
  const teraz = ui.now();
  t.renames = (t.renames || []).filter((x) => teraz - x < 600);
  if (t.renames.length >= 2) return zapisz();
  t.renames.push(teraz);
  t.lastName = chce;
  zapisz();
  ch.setName(chce).catch((e) => console.error('⚠️ Nazwa ticketu:', e.message));
}

// ───────────── panel ticketów ─────────────
const opcjePanelu = () => config.tickets.categories.map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji) }));
function buildTicketPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('ticket'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('tk:open', T().placeholder, opcjePanelu())],
    banner: 'tickety',
    footer: T().footer,
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── podsumowanie w tickecie (przypięte) ─────────────
function buildSummary(t) {
  const c = kat(t.cat) || { label: t.cat, questions: [], intro: '' };
  const o = t.order;
  const srv = o && S.serwer(o.server);
  const klient = [
    ui.sekcja(ui.e('user'), 'Informacje O Użytkowniku:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('Nick', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
  ].join('\n');
  const info = [ui.sekcja(ui.e(c.purchase ? 'cart' : 'info'), c.purchase ? 'Opis Zakupu:' : 'Informacje O Tickecie:'), ui.listRow('ID Ticketa', ui.code(t.id))];
  if (!c.purchase) info.push(ui.listRow('Kategoria Ticketa', ui.code(c.label)));
  const bloki = [];
  for (const q of c.questions || []) {
    if (q.type === 'serwer' && o) info.push(ui.listRow(bezOpcj(q.label), ui.code(srv?.short || o.server)));
    else if (q.type === 'nick' && o) info.push(ui.listRow(bezOpcj(q.label), ui.code(o.nick)));
    else if (q.type === 'metoda' && o) info.push(ui.listRow(bezOpcj(q.label), metodaTxt(o.metoda)));
    else if (q.type === 'kwota' && o) {
      info.push(ui.listRow(bezOpcj(q.label), ui.code(ui.kwota(o.pln))));
      info.push(ui.listRow('Ile waluty otrzymasz', `${ui.code(S.waluta(o.waluta, srv))}${o.wlasnyKurs ? ` . ${ui.code(`kurs ${S.liczba(o.rate)}${srv?.unit ?? '$'}`)}` : ''}`));
    } else if (q.type === 'text' || !q.type) {
      const v = t.answers?.[q.id];
      if (!v) continue;
      if (q.display === 'block') bloki.push(`${ui.quote(ui.e('pencil'), `**${bezOpcj(q.label)}:**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
      else info.push(ui.listRow(bezOpcj(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200))));
    }
  }
  info.push(ui.listRow('Status', ui.code(statusLabel(t))));
  if (t.claimedBy) info.push(ui.listRow('Obsługuje', `<@${t.claimedBy}>`));
  const przyciski = [
    ui.button('tk:close', 'Zamknij', ui.e('no'), 'red'),
    t.claimedBy ? ui.button('tk:unclaim', 'Oddaj', ui.e('unlock')) : ui.button('tk:claim', 'Przejmij', ui.e('lock')),
    ui.button('tk:settings', 'Ustawienia', ui.e('settings')),
    c.purchase && !t.done ? ui.button('tk:done', 'Zrealizuj', ui.e('ok'), 'green') : null,
  ];
  return ui.panel({
    title: c.label,
    blocks: [ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${c.intro}`), { text: klient, thumbnail: t.avatar }, 'sep', [info.join('\n'), ...bloki].join('\n')],
    rows: [ui.buttons(...przyciski)],
    banner: c.banner || 'ticket',
    footer: c.label,
  });
}
async function odswiezPodsumowanie(client, t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.messageId && (await ch.messages.fetch(t.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildSummary(t))).catch((e) => console.error('⚠️ Podsumowanie:', e.message));
}

// ───────────── POWIADOMIENIA SPRZEDAWCÓW ─────────────
// karta zamówienia na #zamówienia – status zmienia się sam, „Przejmij” działa prosto z karty
function wierszeZamowienia(t) {
  const o = t.order;
  const srv = S.serwer(o.server);
  return [
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('server'), 'Serwer', ui.code(srv?.short || o.server)),
    ui.row(ui.e('pencil'), 'Nick W Grze', ui.code(o.nick)),
    ui.row(metoda(o.metoda) ? ui.e(metoda(o.metoda).emoji) : ui.e('money'), 'Metoda', ui.code(metoda(o.metoda)?.name || o.metoda)),
    ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(o.pln))),
    ui.row(ui.e('cart'), 'Waluta', ui.code(S.waluta(o.waluta, srv))),
  ];
}
function buildKarta(t) {
  const koniec = Boolean(t.closedAt);
  const status = koniec ? (t.done ? 'Zrealizowane' : 'Zamknięte') : statusLabel(t);
  const sprzedawcy = rolePing(kat(t.cat));
  const wiersze = [
    ...wierszeZamowienia(t),
    ui.row(ui.e('ticket'), 'Ticket', koniec ? ui.code(t.id) : `<#${t.channelId}>`),
    ui.row(ui.e('lock'), 'Status', `${ui.code(status)}${t.claimedBy ? ` . <@${t.claimedBy}>` : ''}`),
  ];
  const przyciski = [];
  if (!koniec && !t.claimedBy) przyciski.push(ui.button(`tk:take:${t.channelId}`, 'Przejmij', ui.e('lock'), 'green'));
  if (!koniec) przyciski.push(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Otwórz Ticket', ui.e('ticket')));
  return ui.panel({
    title: 'Zamówienie',
    blocks: [wiersze.join('\n'), !koniec && !t.claimedBy && sprzedawcy.length ? `-# ${sprzedawcy.map((r) => `<@&${r}>`).join(' ')}` : null],
    rows: przyciski.length ? [ui.buttons(...przyciski)] : [],
    footer: 'Zamówienia',
    mentions: { roles: sprzedawcy },
  });
}
async function odswiezKarte(client, t) {
  if (!t.cardMsgId || !t.cardChannelId) return;
  const ch = await client.channels.fetch(t.cardChannelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(t.cardMsgId).catch(() => null));
  if (msg) await msg.edit({ ...ui.forEdit(buildKarta(t)), allowedMentions: { parse: [] } }).catch((e) => console.error('⚠️ Karta zamówienia:', e.message));
}
// PV do każdego sprzedawcy (lista członków odświeżana max raz na 10 min)
let pobrano = 0;
async function sprzedawcy(guild, c) {
  if (Date.now() - pobrano > 600000) {
    await guild.members.fetch().catch(() => {});
    pobrano = Date.now();
  }
  const lista = new Map();
  for (const r of rolePing(c)) for (const m of guild.roles.cache.get(r)?.members.values() || []) if (!m.user.bot) lista.set(m.id, m);
  return [...lista.values()];
}
async function dmSprzedawcom(guild, t) {
  const c = kat(t.cat);
  let ile = 0;
  for (const m of await sprzedawcy(guild, c)) {
    const p = ui.panel({
      title: 'Nowe Zamówienie',
      blocks: [ui.quote(ui.e('bell'), T().orderDm), wierszeZamowienia(t).join('\n')],
      rows: [ui.buttons(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Otwórz Ticket', ui.e('ticket')))],
      footer: 'Zamówienia',
    });
    if (await m.send(p).catch(() => null)) ile += 1;
  }
  return ile;
}

// ───────────── otwieranie ─────────────
async function sprawdzLimit(interaction) {
  const d = D();
  const uid = interaction.user.id;
  const moje = () => Object.values(d.open).filter((x) => x.ownerId === uid && x.guildId === interaction.guildId);
  for (const t of moje()) {
    const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) delete d.open[t.channelId]; // kanał ktoś usunął ręcznie
  }
  zapisz();
  const otwarte = moje();
  if (otwarte.length >= config.tickets.limit) return ui.fill(T().alreadyOpen, { kanal: `<#${otwarte[0].channelId}>` });
  const ostatni = d.cooldowns[uid] || 0;
  if (ostatni + config.tickets.cooldown > ui.now()) return ui.fill(T().cooldown, { czas: ui.ts(ostatni + config.tickets.cooldown, 'R') });
  return null;
}

const opcja = (label, value, emoji, domyslna) => {
  const o = { label: ui.tnij(`${ui.sep()} ${label}`, 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (domyslna) o.default = true;
  return o;
};
// pole formularza; pre = wartość wpisana z góry (np. z przelicznika „Kup Teraz”)
function pole(q, pre) {
  const l = new LabelBuilder().setLabel(ui.tnij(q.label, 45));
  if (q.type === 'serwer') {
    if (S.serwery().length < 2) return null; // jeden serwer – bot wpisze go sam
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(`🔍 ${ui.sep()} Wybierz serwer`).addOptions(S.serwery().map((s) => opcja(s.name, s.id, ui.e(s.emoji), pre === s.id)));
    return l.setStringSelectMenuComponent(m);
  }
  if (q.type === 'metoda') {
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(`💸 ${ui.sep()} Wybierz, czym płacisz`).addOptions(config.shop.methods.slice(0, 25).map((x) => opcja(x.name, x.id, ui.e(x.emoji), pre === x.id)));
    return l.setStringSelectMenuComponent(m);
  }
  const kwota = q.type === 'kwota';
  const nick = q.type === 'nick';
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(kwota || nick ? true : q.required !== false)
    .setMaxLength(kwota ? 10 : nick ? 16 : q.style === 'paragraph' ? 1000 : 200);
  if (nick) input.setMinLength(3);
  if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
  if (pre) input.setValue(String(pre).slice(0, kwota ? 10 : 200));
  return l.setTextInputComponent(input);
}
async function openTicketModal(interaction, catId, pre = {}) {
  const c = kat(catId);
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  if (c.purchase && !S.otwarty()) return interaction.reply(ui.notice(T().shopClosed, 'err'));
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.reply(ui.notice(blad, 'err'));
  const modal = new ModalBuilder().setCustomId(`tk:modal:${c.id}`).setTitle(ui.tnij(c.label, 45));
  for (const q of c.questions.slice(0, 5)) {
    const p = pole(q, pre[q.id]);
    if (p) modal.addLabelComponents(p);
  }
  return interaction.showModal(modal);
}

function bladZamowienia(w) {
  if (w.blad === 'tooLow') return ui.fill(T().tooLow, { min: ui.code(ui.kwota(S.min())) });
  if (w.blad === 'tooHigh') return ui.fill(T().tooHigh, { max: ui.code(ui.kwota(S.max())) });
  return T().badAmount;
}

async function createTicket(interaction, catId) {
  const c = kat(catId);
  const guild = interaction.guild;
  const user = interaction.user;
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.editReply(ui.forEdit(ui.notice(blad, 'err')));
  const answers = {};
  let order = null;
  const pobierz = (q) => {
    try {
      return q.type === 'serwer' || q.type === 'metoda' ? interaction.fields.getStringSelectValues(q.id)?.[0] || null : (interaction.fields.getTextInputValue(q.id) || '').trim();
    } catch {
      return null; // pola nie było w okienku (np. jeden serwer)
    }
  };
  if (c.purchase) {
    if (!S.otwarty()) return interaction.editReply(ui.forEdit(ui.notice(T().shopClosed, 'err')));
    const q = (typ) => c.questions.find((x) => x.type === typ);
    const serwer = (q('serwer') && pobierz(q('serwer'))) || S.serwery()[0].id;
    const nick = (q('nick') && pobierz(q('nick'))) || '';
    if (q('nick') && !NICK.test(nick)) return interaction.editReply(ui.forEdit(ui.notice(T().badNick, 'err')));
    const w = S.policz(serwer, q('kwota') ? pobierz(q('kwota')) : null);
    if (w.blad) return interaction.editReply(ui.forEdit(ui.notice(bladZamowienia(w), 'err')));
    order = { server: w.srv.id, nick, metoda: (q('metoda') && pobierz(q('metoda'))) || config.shop.methods[0]?.id, pln: w.pln, rate: w.rate, waluta: w.waluta };
  }
  for (const q of c.questions.slice(0, 5).filter((x) => x.type === 'text' || !x.type)) {
    const v = pobierz(q);
    if (v) answers[q.id] = v;
  }
  const d = D();
  const t = {
    id: losoweId(),
    num: d.counter + 1,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.username,
    nick: cleanNick(user.username),
    avatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    cat: c.id,
    status: 'nowy',
    answers,
    order,
    createdAt: ui.now(),
    claimedBy: null,
    lastClient: ui.now(),
    lastStaff: null,
  };
  t.lastName = nazwaKanalu(t);
  const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  let ch;
  try {
    ch = await guild.channels.create({
      name: t.lastName,
      type: ChannelType.GuildText,
      parent: ids.categoryId(kluczKategorii(c)) || undefined,
      topic: `${c.label} • ${user.username}${order ? ` • ${ui.kwota(order.pln)}` : ''}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, allow: widok },
        ...roleDostep(c).map((x) => ({ id: x, allow: [...widok, PermissionFlagsBits.ManageMessages] })),
        { id: interaction.client.user.id, allow: [...widok, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      ],
    });
  } catch (e) {
    console.error('⚠️ Tworzenie ticketu:', e.message);
    return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
  }
  d.counter += 1;
  t.channelId = ch.id;
  d.open[ch.id] = t;
  d.cooldowns[user.id] = ui.now();
  zapisz();
  const msg = await ch.send(buildSummary(t));
  t.messageId = msg.id;
  zapisz();
  await msg.pin().catch(() => {});
  // ping klienta (i sprzedawców) – znika po chwili
  const pingRole = S.notify('ping') ? rolePing(c) : [];
  const ping = await ch.send({ content: [`<@${user.id}>`, ...pingRole.map((x) => `<@&${x}>`)].join(' '), allowedMentions: { users: [user.id], roles: pingRole } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), (config.tickets.pingDelete ?? 3) * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  // powiadomienia sprzedawców: karta na #zamówienia + PV
  if (c.purchase) {
    const kid = ids.channelId('orders');
    const kch = S.notify('card') && kid && (await guild.channels.fetch(kid).catch(() => null));
    const karta = kch && (await kch.send(buildKarta(t)).catch((e) => console.error('⚠️ Karta zamówienia:', e.message)));
    if (karta) {
      t.cardMsgId = karta.id;
      t.cardChannelId = kch.id;
      zapisz();
    }
    if (S.notify('dm')) dmSprzedawcom(guild, t).catch((e) => console.error('⚠️ PV sprzedawców:', e.message));
  }
  registry.refreshSoon(interaction.client, 'admin');
  await log(guild, c.purchase ? 'Nowe Zamówienie' : 'Nowy Ticket', [
    ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
    ...(order ? wierszeZamowienia(t) : [ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`), ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label))]),
    ui.row(ui.e('ticket'), 'Kanał', `<#${ch.id}>`),
  ]);
  return t;
}

// ───────────── zamykanie ─────────────
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function closeTicket(guild, channel, t, kto, powod) {
  if (!t || t.closing) return;
  t.closing = true;
  const czas = config.tickets.closeDelay;
  await channel.send(infoMsg(ui.quote(ui.e('lock'), ui.fill(T().closing, { czas: ui.ts(ui.now() + czas, 'R') })))).catch(() => {});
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
    t.order ? ui.row(ui.e('money'), 'Zamówienie', `${ui.code(ui.kwota(t.done?.pln ?? t.order.pln))} ➜ ${ui.code(S.waluta(t.done?.waluta ?? t.order.waluta, S.serwer(t.order.server)))}`) : null,
    ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('lock'), 'Zamknął', kto ? `<@${kto}>` : ui.code('bot')),
    ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)),
    ui.row(ui.e('calendar'), 'Otwarty', `${ui.ts(t.createdAt, 'f')} • zamknięty ${ui.ts(t.closedAt, 'R')}`),
  ].filter(Boolean);
  const tid = ids.channelId('transcripts');
  const tch = tid && (await guild.channels.fetch(tid).catch(() => null));
  if (tch) {
    const p = ui.panel({ title: 'Transkrypt', blocks: [wiersze.join('\n')], footer: 'Transkrypty', extra: plikV2() });
    await tch.send({ ...p, files: zalacznik() }).catch((e) => console.error('⚠️ Transkrypt na kanał:', e.message));
    await log(guild, 'Ticket Zamknięty', wiersze);
  } else await log(guild, 'Ticket Zamknięty', wiersze, { files: zalacznik(), extra: plikV2() });
  const owner = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send({ ...buildZamknietyDm(t, false, html ? plik : null), files: zalacznik() }).catch(() => {});
  await odswiezKarte(guild.client, t);
  const d = D();
  delete d.open[channel.id];
  d.history = [...(d.history || []), { ...t, closing: undefined, renames: undefined }].slice(-300);
  zapisz();
  registry.refreshSoon(guild.client, 'admin');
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

// ───────────── automaty: aktywność, „Nikt nie odpisał?”, martwe tickety, zamknięcie po LC, nazwy kanałów ─────────────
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
  const c = new ContainerBuilder().setAccentColor(config.color);
  c.addTextDisplayComponents(ui.text(`${ui.quote(ui.e('info'), T().noReply)}\n> -# ${T().noReplyCta}`));
  c.addSeparatorComponents(ui.divider());
  c.addActionRowComponents(ui.buttons(ui.button('tk:notify', 'Powiadom sprzedawców', ui.e('bell'), 'gray', uzyte)));
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.footer('Sprzedawca nie odpisuje?'));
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
    if (t.lastName !== nazwaKanalu(t)) await nazwij(client, t); // zaległa zmiana nazwy (limit Discorda)
    // nikt ze sprzedawców nie odpisał
    if (TK.noReplyMinutes && !t.lastStaff && !t.claimedBy && !t.noReplySent && teraz - t.createdAt >= TK.noReplyMinutes * 60) {
      t.noReplySent = teraz;
      zapisz();
      await ch.send(buildNieOdpisal()).catch(() => null);
    }
    // klient milczy po odpowiedzi obsługi → przypomnienie → samo zamknięcie
    if (TK.idleHours && t.lastStaff && t.lastStaff > (t.lastClient || 0) && !t.idleWarnAt && teraz - t.lastStaff >= TK.idleHours * 3600) {
      t.idleWarnAt = teraz;
      zapisz();
      await ch.send(infoMsg(ui.quote(ui.e('bell'), ui.fill(T().idle, { user: `<@${t.ownerId}>`, czas: ui.ts(teraz + TK.idleCloseHours * 3600, 'R') })), { mentions: { users: [t.ownerId] } })).catch(() => {});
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
    await ch.send(infoMsg(ui.quote(ui.e('legit'), ui.fill(T().lcClose, { czas: ui.ts(t.closeAt, 'R') })))).catch(() => {});
    setTimeout(() => tick(guild.client).catch(() => {}), sek * 1000 + 50);
    pierwszy ||= t;
  }
  return pierwszy;
}
// po restarcie: tickety bez kanałów znikają z bazy (a ich karty dostają status „Zamknięte”)
async function cleanup(client) {
  const d = D();
  let ile = 0;
  for (const [id, t] of Object.entries(d.open)) {
    const ch = await client.channels.fetch(id).catch(() => null);
    if (!ch) {
      t.closedAt = t.closedAt || ui.now();
      t.closeReason = t.closeReason || 'Kanał usunięty';
      await odswiezKarte(client, t);
      delete d.open[id];
      d.history = [...(d.history || []), { ...t, closing: undefined, renames: undefined }].slice(-300);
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
function buildUstawienia(t) {
  const c = kat(t.cat);
  const zakup = c?.purchase && t.order && !t.done;
  return ui.panel({
    title: 'Ustawienia Ticketa',
    blocks: [ui.quote(ui.e('settings'), `**Co robimy** z ticketem ${ui.code(t.id)}?`)],
    rows: [
      ui.select('tk:set', `${ui.raw('settings')} ${ui.sep()} Wybierz, co chcesz zrobić`, [
        ...(zakup && t.status !== 'oplacony' ? [{ label: 'Oznacz Jako Opłacone', value: 'paid', emoji: ui.e('paid') }] : []),
        ...(zakup ? [{ label: 'Zmień Zamówienie', value: 'order', emoji: ui.e('cart') }] : []),
        { label: 'Dodaj Osobę', value: 'add', emoji: ui.e('plus') },
        { label: 'Usuń Osobę', value: 'remove', emoji: ui.e('minus') },
        { label: 'Wezwij Klienta', value: 'summon', emoji: ui.e('bell') },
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
  c2.addSeparatorComponents(ui.divider()).addTextDisplayComponents(ui.footer('Ustawienia Ticketa'));
  return { components: [c2], flags: ui.EPH };
}

// karta „Zamówienie Zrealizowane” na PV klienta – z gotowym legit checkiem do skopiowania
const srvTicketu = (t) => S.serwer(t.order?.server) || S.serwery()[0];
const gotowyLc = (t) => `+rep <@${t.done.by}> Kupiłem [${S.waluta(t.done.waluta, srvTicketu(t))}] za [${ui.kwota(t.done.pln)}] [${srvTicketu(t)?.short || ''}]`;
function buildZrealizowanaDm(t, guildId) {
  const url = ids.channelUrl(guildId, 'legit');
  return ui.panel({
    title: 'Zamówienie Zrealizowane',
    blocks: [
      ui.quote(ui.e('ok'), ui.fill(T().doneDm, { legit: ids.channelMention('legit') })),
      [
        ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
        ui.row(ui.e('server'), 'Serwer', ui.code(srvTicketu(t)?.short)),
        ui.row(ui.e('money'), 'Zapłaciłeś', ui.code(ui.kwota(t.done.pln))),
        ui.row(ui.e('cart'), 'Otrzymałeś', ui.code(S.waluta(t.done.waluta, srvTicketu(t)))),
        ui.row(ui.e('claim'), 'Sprzedawca', `<@${t.done.by}>`),
      ].join('\n'),
      `${ui.quote(ui.e('pencil'), '**Twój Legit Check:**')}\n\`\`\`\n${gotowyLc(t)}\n\`\`\``,
    ],
    rows: url ? [ui.buttons(ui.linkButton(url, 'Legit Check', ui.e('legit')))] : [],
    footer: 'Zamówienie Zrealizowane',
  });
}

// przejęcie (z ticketu albo z karty na #zamówienia)
async function przejmij(client, t, uid) {
  t.claimedBy = uid;
  if (t.status === 'nowy') t.status = 'przejety';
  zapisz();
  await odswiezPodsumowanie(client, t);
  await odswiezKarte(client, t);
  nazwij(client, t).catch(() => {});
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send(infoMsg(ui.quote(ui.e('claim'), ui.fill(T().claimed, { staff: `<@${uid}>` })))).catch(() => {});
}

// ───────────── obsługa interakcji tk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
  const guild = interaction.guild;
  const client = interaction.client;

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
    return log(client.guilds.cache.get(t.guildId), 'Ocena Obsługi', [ui.row(ui.e('number'), 'Ticket', ui.code(t.id)), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n)))]);
  }

  // „Przejmij” z karty zamówienia na #zamówienia
  if (akcja === 'take') {
    const t = D().open[a1];
    if (!ids.isStaff(interaction.member, kat(t?.cat)?.roles || [])) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (!t) return interaction.update(ui.forEdit(ui.panel({ title: 'Zamówienie', blocks: [ui.quote(ui.e('lock'), 'Ten ticket jest **już zamknięty**.')], footer: 'Zamówienia' })));
    if (t.claimedBy) return interaction.reply(ui.notice(ui.fill(T().takenAlready, { staff: `<@${t.claimedBy}>` }), 'info'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await przejmij(client, t, interaction.user.id);
    return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().taken, { kanal: `<#${t.channelId}>` }), 'ok')));
  }

  const t = D().open[interaction.channelId];
  if (!t) return interaction.reply(ui.notice(config.texts.errors.notTicket, 'err'));
  const c = kat(t.cat);
  const staff = ids.isStaff(interaction.member, c?.roles || []);
  const klient = interaction.user.id === t.ownerId;

  // Zamknij – klient albo obsługa, z powodem
  if (akcja === 'close') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return interaction.showModal(
      new ModalBuilder().setCustomId('tk:closem').setTitle(`Zamknij ticket ${t.id}`).addLabelComponents(tekstPole('powod', 'Powód (opcjonalnie - dostanie go klient)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Zamówienie zrealizowane, dzięki!' })),
    );
  }
  if (akcja === 'closem') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    await interaction.reply(ui.notice('**Zamykam** ticket…', 'ok'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim();
    return closeTicket(guild, interaction.channel, t, interaction.user.id, powod.slice(0, 300) || (klient ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę'));
  }
  // Powiadom sprzedawców – z wiadomości „Nikt jeszcze Ci nie odpisał?”
  if (akcja === 'notify') {
    if (t.notifiedAt) return interaction.reply(ui.notice('Sprzedawcy **już zostali** powiadomieni - __zaraz__ ktoś się odezwie 🔔', 'info'));
    t.notifiedAt = ui.now();
    zapisz();
    await interaction.update(ui.forEdit(buildNieOdpisal(true)));
    const role = rolePing(c);
    if (c?.purchase && t.order && S.notify('dm')) dmSprzedawcom(guild, t).catch(() => {});
    return interaction.channel
      .send(infoMsg(ui.quote(ui.e('bell'), ui.fill(T().notified, { user: `<@${interaction.user.id}>`, role: role.map((x) => `<@&${x}>`).join(' ') || '`Sprzedawca`' })), { mentions: { roles: role } }))
      .catch(() => {});
  }

  // od tu tylko obsługa
  if (!staff) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  if (akcja === 'claim') {
    if (t.claimedBy) return interaction.reply(ui.notice(ui.fill(T().takenAlready, { staff: `<@${t.claimedBy}>` }), 'info'));
    await interaction.deferUpdate();
    return przejmij(client, t, interaction.user.id);
  }
  if (akcja === 'unclaim') {
    t.claimedBy = null;
    if (t.status === 'przejety') t.status = 'nowy';
    zapisz();
    await interaction.update(ui.forEdit(buildSummary(t)));
    await odswiezKarte(client, t);
    nazwij(client, t).catch(() => {});
    return interaction.channel.send(infoMsg(ui.quote(ui.e('unlock'), ui.fill(T().unclaimed, { staff: `<@${interaction.user.id}>` })))).catch(() => {});
  }
  if (akcja === 'settings') return interaction.reply(buildUstawienia(t));
  if (akcja === 'done') {
    if (!c?.purchase || !t.order) return interaction.reply(ui.notice('To **nie jest** ticket __zakupu__.', 'err'));
    if (t.done) return interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('tk:donem')
        .setTitle(`Zrealizuj ${t.id}`)
        .addLabelComponents(
          tekstPole('pln', `Ile klient zapłacił? (${config.currency})`, { max: 10, wartosc: t.order.pln }),
          tekstPole('waluta', 'Ile waluty wydano?', { max: 20, wartosc: S.liczba(t.order.waluta), placeholder: 'np. 260 000 albo 260k' }),
        ),
    );
  }
  if (akcja === 'set') {
    const v = interaction.values[0];
    if (v === 'add') return interaction.reply(wybierzOsoby('tk:add', '**Kogo** dodać do __ticketu__?', ui.e('plus')));
    if (v === 'remove') return interaction.reply(wybierzOsoby('tk:remove', '**Kogo** usunąć z __ticketu__?', ui.e('minus')));
    if (v === 'summon') {
      await interaction.channel.send(infoMsg(ui.quote(ui.e('bell'), ui.fill(T().summon, { user: `<@${t.ownerId}>` })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await client.users.fetch(t.ownerId).catch(() => null);
      const dm = u && (await u.send(ui.panel({ title: 'Wezwanie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().summonDm, { kanal: `<#${t.channelId}>`, serwer: config.name }))], footer: 'Wezwanie' })).catch(() => null));
      return interaction.update(ui.forEdit(ui.notice(`Wezwałem klienta ${dm ? 'na **kanale** i na __PV__' : 'na **kanale** (PV zablokowane)'} 🔔`, 'ok')));
    }
    if (v === 'paid') {
      if (!t.order || t.done) return interaction.update(ui.forEdit(ui.notice('Tu **nie ma** czego __oznaczać__.', 'info')));
      t.status = 'oplacony';
      t.paidAt = ui.now();
      if (!t.claimedBy) t.claimedBy = interaction.user.id;
      zapisz();
      await interaction.update(ui.forEdit(ui.notice('**Opłacone!** Nazwa kanału i karta zamówienia zmienią się __same__ 💸', 'ok')));
      await odswiezPodsumowanie(client, t);
      await odswiezKarte(client, t);
      nazwij(client, t).catch(() => {});
      await interaction.channel.send(infoMsg(ui.quote(ui.e('paid'), ui.fill(T().paid, { staff: `<@${interaction.user.id}>`, nick: ui.code(t.order.nick) })))).catch(() => {});
      return log(guild, 'Zamówienie Opłacone', [ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)), ...wierszeZamowienia(t), ui.row(ui.e('claim'), 'Potwierdził', `<@${interaction.user.id}>`)]);
    }
    if (v === 'order') {
      if (!t.order) return interaction.update(ui.forEdit(ui.notice('To **nie jest** ticket __zakupu__.', 'info')));
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:orderm')
          .setTitle('Zmień Zamówienie')
          .addLabelComponents(
            tekstPole('pln', `Kwota (${config.currency})`, { max: 10, wartosc: t.order.pln }),
            tekstPole('kurs', 'Kurs za 1 PLN (puste = aktualny)', { wymagane: false, max: 12, wartosc: t.order.wlasnyKurs ? t.order.rate : '', placeholder: `np. ${S.kurs(t.order.server)}` }),
            tekstPole('nick', 'Nick w grze', { max: 16, wartosc: t.order.nick }),
          ),
      );
    }
    if (v === 'rename') return interaction.showModal(new ModalBuilder().setCustomId('tk:renamem').setTitle('Zmień nazwę ticketu').addLabelComponents(tekstPole('nazwa', 'Nowa nazwa (status zostaje z przodu)', { placeholder: 'np. zakup 500k steve', max: 60 })));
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
    const osoby = interaction.values.filter((id) => id !== t.ownerId && id !== client.user.id);
    for (const id of osoby) {
      if (akcja === 'add') await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }).catch(() => {});
      else await interaction.channel.permissionOverwrites.delete(id).catch(() => {});
    }
    const lista = osoby.map((id) => `<@${id}>`).join(', ') || ui.code('nikt');
    await interaction.update(ui.forEdit(ui.notice(`${akcja === 'add' ? '**Dodano**' : '**Usunięto**'}: ${lista}`, 'ok')));
    return interaction.channel.send(infoMsg(ui.quote(ui.e(akcja === 'add' ? 'plus' : 'minus'), `${lista} ${akcja === 'add' ? '**dołącza** do' : '**opuszcza**'} __ticket__ (<@${interaction.user.id}>)`))).catch(() => {});
  }
  if (akcja === 'renamem') {
    const slug = slowa(interaction.fields.getTextInputValue('nazwa').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '')).replace(/·/g, '-').slice(0, 60);
    if (!slug) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __nazwę__ literami.', 'err'));
    t.slug = slug;
    zapisz();
    const limit = (t.renames || []).filter((x) => ui.now() - x < 600).length >= 2;
    nazwij(client, t).catch(() => {});
    return interaction.reply(ui.notice(`**Nowa nazwa:** ${ui.code(nazwaKanalu(t))}${limit ? ' - Discord pozwala na 2 zmiany na 10 min, więc zmieni się __za chwilę__ sama.' : ''}`, 'ok'));
  }
  // zmiana zamówienia (kwota / własny kurs / nick) – podsumowanie i karta przeliczają się same
  if (akcja === 'orderm') {
    if (!t.order) return interaction.reply(ui.notice('To **nie jest** ticket __zakupu__.', 'err'));
    const pln = S.kwotaZ(interaction.fields.getTextInputValue('pln'));
    const kTxt = (interaction.fields.getTextInputValue('kurs') || '').trim();
    const kurs = kTxt ? S.walutaZ(kTxt) : null;
    const nick = (interaction.fields.getTextInputValue('nick') || '').trim();
    if (!pln || (kTxt && !kurs)) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - kwota i kurs to __liczby__, np. `20` i `13000`.', 'err'));
    if (!NICK.test(nick)) return interaction.reply(ui.notice(T().badNick, 'err'));
    const rate = kurs || S.kurs(t.order.server);
    t.order = { ...t.order, pln, rate, wlasnyKurs: Boolean(kurs), waluta: Math.floor(pln * rate), nick };
    zapisz();
    await odswiezPodsumowanie(client, t);
    await odswiezKarte(client, t);
    const srv = S.serwer(t.order.server);
    await interaction.reply(ui.notice(`**Przeliczone!** ${ui.code(`${ui.kwota(pln)} ➜ ${S.waluta(t.order.waluta, srv)}`)} - widać to w __podsumowaniu__.`, 'ok'));
    return interaction.channel.send(infoMsg(ui.quote(ui.e('cart'), `<@${interaction.user.id}> **zmienił** zamówienie: ${ui.code(`${ui.kwota(pln)} ➜ ${S.waluta(t.order.waluta, srv)}`)} . ${ui.code(t.order.nick)}`))).catch(() => {});
  }
  if (akcja === 'donem') {
    if (!t.order) return interaction.reply(ui.notice('To **nie jest** ticket __zakupu__.', 'err'));
    const pln = S.kwotaZ(interaction.fields.getTextInputValue('pln'));
    const waluta = S.walutaZ(interaction.fields.getTextInputValue('waluta'));
    if (!pln || !waluta) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __liczby__, np. `20` i `260k`.', 'err'));
    if (t.done) return interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
    if (!t.claimedBy) t.claimedBy = interaction.user.id;
    t.done = { pln, waluta, by: interaction.user.id, at: ui.now() };
    t.status = 'zrealizowany';
    t.awaitingLc = Boolean(config.tickets.autoCloseAfterLc);
    zapisz();
    const o = db.load('orders');
    o.counter = (o.counter || 0) + 1;
    o.done = [...(o.done || []), { id: t.id, userId: t.ownerId, server: t.order.server, nick: t.order.nick, metoda: t.order.metoda, pln, waluta, by: interaction.user.id, at: ui.now() }].slice(-5000);
    db.save('orders');
    const rola = ids.roleId('client');
    if (rola) await guild.members.fetch(t.ownerId).then((m) => m.roles.add(rola)).catch(() => {});
    await interaction.reply(ui.notice(`**Zrealizowane!** ${ui.code(`${ui.kwota(pln)} ➜ ${S.waluta(waluta, srvTicketu(t))}`)} - klient dostał __gotowy legit check__.`, 'ok'));
    await odswiezPodsumowanie(client, t);
    await odswiezKarte(client, t);
    nazwij(client, t).catch(() => {});
    await interaction.channel
      .send(infoMsg([ui.quote(ui.e('ok'), ui.fill(T().done, { legit: ids.channelMention('legit') })), `\`\`\`\n${gotowyLc(t)}\n\`\`\``, `-# <@${t.ownerId}>`], { mentions: { users: [t.ownerId] } }))
      .catch(() => {});
    const u = await client.users.fetch(t.ownerId).catch(() => null);
    if (u) await u.send(buildZrealizowanaDm(t, guild.id)).catch(() => null);
    registry.refreshSoon(client, 'admin');
    return log(guild, 'Zamówienie Zrealizowane', [
      ui.row(ui.e('number'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(pln))),
      ui.row(ui.e('cart'), 'Waluta', ui.code(S.waluta(waluta, srvTicketu(t)))),
      ui.row(ui.e('claim'), 'Sprzedawca', `<@${interaction.user.id}>`),
    ]);
  }
  return null;
}

module.exports = { buildTicketPanel, buildSummary, buildKarta, buildZrealizowanaDm, odswiezPodsumowanie, odswiezKarte, openTicketModal, createTicket, closeTicket, onMessage, tick, onLegit, cleanup, handle, kluczKategorii, nazwaKanalu, metoda, gotowyLc };
