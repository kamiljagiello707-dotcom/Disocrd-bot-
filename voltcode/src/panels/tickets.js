// ⚡ VoltCode ▸ TICKETY – panel z działami, formularz zależny od działu (zakup: produkt / płatność / kod rabatowy – cena liczy się sama),
// przypięta karta ticketu (status, klient, sprzedawca, zamówienie), POWIADOMIENIA SPRZEDAWCÓW (karta na #zamówienia, ping, PV),
// „Powiadom Sprzedawcę” dla klienta (gdy sprzedawca się nie odzywa – z limitem), kropka statusu w nazwie kanału (🟡 → 🔵 → 🟢),
// przypomnienie i auto-zamknięcie martwego ticketu, Zrealizuj → produkt + gotowy legit check na PV → po LC ticket zamyka się sam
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
const codes = require('../codes.js');
const products = require('./products.js');
const { ticketChannelName, cleanNick, slowa } = require('../style/symbols.js');
const registry = require('./registry.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const TK = () => config.tickets;
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => TK().categories.find((c) => c.id === id);
const losoweId = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const idRol = (klucze) => [...new Set(klucze.map(ids.roleId).filter(Boolean))];
const rolePing = (c) => idRol(c?.roles?.length ? c.roles : ['seller']);
const roleDostep = (c) => idRol([...(c?.roles?.length ? c.roles : ['seller']), 'admin']);
const kluczKategorii = (c) => `t_${slowa(c.kategoria || 'Tickety').replace(/-/g, '_')}`;
const sprzedaz = (c) => Boolean(c?.purchase || c?.id === 'custom');
const metoda = (id) => config.payments.find((m) => m.id === id) || null;
const numer = (t) => `#${String(t.num).padStart(4, '0')}`;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Ticket', ...o });

// ───────────── status → nazwa kanału ─────────────
const ST = (t) => TK().status[t.status || 'nowy'] || TK().status.nowy;
const nazwaKanalu = (t) => ticketChannelName(ST(t).emoji, kat(t.cat)?.slug || t.cat, t.nick);
// Discord: max 2 zmiany nazwy kanału na 10 min – pilnujemy sami, resztę dokończy tick() co minutę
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
function buildTicketPanel() {
  const otwarte = Object.keys(D().open).length;
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [[ui.row(ui.e('clock'), 'Odpisujemy', ui.code('zwykle do 15 min')), ui.row(ui.e('ticket'), 'Otwarte teraz', ui.code(otwarte))].join('\n'), ui.cta(T().cta)],
    rows: [ui.select('tk:open', `${ui.raw('ticket')} ${T().placeholder}`, TK().categories.map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji) })))],
    banner: 'tickety',
    footer: 'Tickety',
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── karta ticketu (przypięta) ─────────────
const doZaplaty = (o) => (o.final == null ? ui.code('ustali sprzedawca') : `${o.code && o.price ? `~~${ui.kwota(o.price)}~~ ` : ''}${ui.code(ui.kwota(o.final))}`);
function wierszeZamowienia(t) {
  const o = t.order;
  if (!o) return [];
  const m = metoda(o.metoda);
  return [
    ui.row(ui.e('box'), 'Produkt', ui.code(o.product)),
    ui.row(ui.e(m?.emoji || 'card'), 'Płatność', ui.code(m?.name || o.metoda || '—')),
    o.code ? ui.row(ui.e('gift'), 'Kod Rabatowy', ui.code(`${o.code} −${o.proc}%`)) : null,
    ui.row(ui.e('money'), 'Do Zapłaty', doZaplaty(o)),
  ].filter(Boolean);
}
const bezPytajnika = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');
function wierszeFormularza(t) {
  const c = kat(t.cat);
  const linie = [];
  const bloki = [];
  for (const q of c?.questions || []) {
    if (['produkt', 'metoda', 'kod'].includes(q.type)) continue;
    const v = t.answers?.[q.id];
    if (!v) continue;
    if (q.display === 'block') bloki.push(`${ui.sub(ui.e('pencil'), bezPytajnika(q.label))}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else linie.push(ui.row(ui.e('info'), bezPytajnika(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200))));
  }
  return { linie, bloki };
}
function buildSummary(t) {
  const c = kat(t.cat) || { label: t.cat, intro: '' };
  const glowne = [
    ui.row(ui.e(ST(t).icon), 'Status', ui.code(ST(t).label)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('support'), 'Sprzedawca', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('jeszcze nikt')),
    ui.row(ui.e('clock'), 'Otwarty', ui.ts(t.createdAt, 'R')),
  ];
  const f = wierszeFormularza(t);
  const dane = [...wierszeZamowienia(t), ...f.linie];
  const blokDanych = dane.length ? [ui.sub(ui.e(c.emoji || 'list'), t.order ? 'Zamówienie' : 'Formularz'), ...dane].join('\n') : null;
  const przyciski1 = [
    ui.button('tk:notify', 'Powiadom Sprzedawcę', ui.e('bell'), 'blue'),
    t.claimedBy ? ui.button('tk:unclaim', 'Oddaj', ui.e('unlock')) : ui.button('tk:claim', 'Przejmij', ui.e('lock')),
    sprzedaz(c) && !t.done ? ui.button('tk:done', 'Zrealizuj', ui.e('ok'), 'green') : null,
  ];
  const przyciski2 = [ui.button('tk:settings', 'Ustawienia', ui.e('settings')), ui.button('tk:close', 'Zamknij', ui.e('no'), 'red')];
  return ui.panel({
    title: c.label,
    section: `Ticket ${numer(t)}`,
    lead: `Siema <@${t.ownerId}>! ${c.intro}`,
    thumb: t.avatar,
    blocks: [glowne.join('\n'), blokDanych ? 'sep' : null, blokDanych, ...f.bloki],
    rows: [ui.buttons(...przyciski1), ui.buttons(...przyciski2)],
    banner: 'ticket',
    footer: `ID ${t.id}`,
  });
}
async function odswiezPodsumowanie(client, t) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && t.messageId && (await ch.messages.fetch(t.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildSummary(t))).catch((e) => console.error('⚠️ Karta ticketu:', e.message));
}

// ───────────── POWIADOMIENIA SPRZEDAWCÓW ─────────────
// karta na #zamówienia – status zmienia się sam, „Przejmij” działa prosto z karty
function buildKarta(t) {
  const c = kat(t.cat);
  const koniec = Boolean(t.closedAt);
  const status = koniec ? (t.done ? 'Zrealizowane' : 'Zamknięte') : ST(t).label;
  const sprzedawcy = rolePing(c);
  const wiersze = [
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ...(t.order ? wierszeZamowienia(t) : wierszeFormularza(t).linie),
    ui.row(ui.e('ticket'), 'Ticket', koniec ? ui.code(numer(t)) : `<#${t.channelId}>`),
    ui.row(ui.e(koniec ? 'st_done' : ST(t).icon), 'Status', `${ui.code(status)}${t.claimedBy ? ` ${ui.sep()} <@${t.claimedBy}>` : ''}`),
  ];
  const przyciski = [];
  if (!koniec && !t.claimedBy) przyciski.push(ui.button(`tk:take:${t.channelId}`, 'Przejmij', ui.e('lock'), 'green'));
  if (!koniec) przyciski.push(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Otwórz ticket', ui.e('ticket')));
  return ui.panel({
    title: t.order ? 'Nowe Zamówienie' : c?.label || 'Nowy Ticket',
    section: `Ticket ${numer(t)}`,
    thumb: t.avatar,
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
// sprzedawcy z roli (lista członków odświeżana max raz na 10 min)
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
// PV: do przejmującego sprzedawcy albo (gdy nikt nie przejął) do wszystkich sprzedawców
async function dmSprzedawcom(guild, t, { tytul, zdanie }) {
  const c = kat(t.cat);
  const odbiorcy = t.claimedBy ? [await guild.members.fetch(t.claimedBy).catch(() => null)].filter(Boolean) : await sprzedawcy(guild, c);
  let ile = 0;
  for (const m of odbiorcy) {
    const p = ui.panel({
      title: tytul,
      section: `Ticket ${numer(t)}`,
      lead: zdanie,
      thumb: t.avatar,
      blocks: [[ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`), ...wierszeZamowienia(t)].join('\n')],
      rows: [ui.buttons(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Otwórz ticket', ui.e('ticket')))],
      footer: 'Powiadomienia',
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
  for (const t of moje()) if (!(await interaction.guild.channels.fetch(t.channelId).catch(() => null))) delete d.open[t.channelId];
  zapisz();
  const otwarte = moje();
  if (otwarte.length >= TK().limit) return ui.fill(T().alreadyOpen, { kanal: `<#${otwarte[0].channelId}>` });
  const ostatni = d.cooldowns[uid] || 0;
  if (ostatni + TK().cooldown > ui.now()) return ui.fill(T().cooldown, { czas: ui.ts(ostatni + TK().cooldown, 'R') });
  return null;
}

const opcja = (label, value, emoji) => {
  const o = { label: ui.tnij(label, 100), value: String(value).slice(0, 100) };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  return o;
};
function pole(q, pre) {
  const l = new LabelBuilder().setLabel(ui.tnij(q.label, 45));
  if (q.type === 'metoda' || q.type === 'wybor') {
    const opcje = q.type === 'metoda' ? config.payments.map((m) => opcja(m.name, m.id, ui.e(m.emoji))) : q.options.map((x) => opcja(x, x));
    return l.setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(q.type === 'metoda' ? 'Wybierz, czym płacisz' : 'Wybierz…').addOptions(opcje.slice(0, 25)));
  }
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.type === 'kod' ? false : q.required !== false)
    .setMaxLength(q.type === 'kod' ? 24 : q.style === 'paragraph' ? 1000 : 100);
  if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
  else if (q.type === 'produkt') input.setPlaceholder('np. Sklep Internetowy');
  if (pre) input.setValue(String(pre).slice(0, 100));
  return l.setTextInputComponent(input);
}
async function openTicketModal(interaction, catId, pre = {}) {
  const c = kat(catId);
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  if (c.purchase && !S.otwarty()) return interaction.reply(ui.notice(T().shopClosed, 'err'));
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.reply(ui.notice(blad, 'warn'));
  const modal = new ModalBuilder().setCustomId(`tk:modal:${c.id}`).setTitle(ui.tnij(c.label, 45));
  for (const q of c.questions.slice(0, 5)) modal.addLabelComponents(pole(q, pre[q.id]));
  return interaction.showModal(modal);
}

async function createTicket(interaction, catId) {
  const c = kat(catId);
  const guild = interaction.guild;
  const user = interaction.user;
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.editReply(ui.forEdit(ui.notice(blad, 'warn')));
  const pobierz = (q) => {
    try {
      return q.type === 'metoda' || q.type === 'wybor' ? interaction.fields.getStringSelectValues(q.id)?.[0] || null : (interaction.fields.getTextInputValue(q.id) || '').trim();
    } catch {
      return null;
    }
  };
  const answers = {};
  let order = null;
  if (c.purchase) {
    if (!S.otwarty()) return interaction.editReply(ui.forEdit(ui.notice(T().shopClosed, 'err')));
    const q = (typ) => c.questions.find((x) => x.type === typ);
    const wpis = (q('produkt') && pobierz(q('produkt'))) || '';
    const p = products.znajdz(wpis);
    const kodTxt = (q('kod') && pobierz(q('kod'))) || '';
    let kod = null;
    if (kodTxt) {
      const s = codes.sprawdz(kodTxt, user.id);
      if (!s.ok) return interaction.editReply(ui.forEdit(ui.notice(T().badCode, 'err')));
      kod = s.k;
    }
    order = {
      productId: p?.id || null,
      product: p?.name || ui.tnij(wpis, 80) || '—',
      price: p?.price ?? null,
      metoda: (q('metoda') && pobierz(q('metoda'))) || config.payments[0]?.id,
      code: kod?.kod || null,
      proc: kod?.proc || 0,
    };
    order.final = order.price == null ? null : kod ? codes.cena(order.price, kod.proc) : order.price;
  }
  for (const q of c.questions.slice(0, 5).filter((x) => !['produkt', 'metoda', 'kod'].includes(x.type))) {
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
    notify: { count: 0, last: 0 },
  };
  t.lastName = nazwaKanalu(t);
  const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  let ch;
  try {
    ch = await guild.channels.create({
      name: t.lastName,
      type: ChannelType.GuildText,
      parent: ids.categoryId(kluczKategorii(c)) || undefined,
      topic: `${c.label} • ${user.username}${order?.final != null ? ` • ${ui.kwota(order.final)}` : ''}`,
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
  // ping klienta i sprzedawców – znika po chwili
  const pingRole = S.notify('ping') ? rolePing(c) : [];
  const ping = await ch.send({ content: [`<@${user.id}>`, ...pingRole.map((x) => `<@&${x}>`)].join(' '), allowedMentions: { users: [user.id], roles: pingRole } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), (TK().pingDelete ?? 3) * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  // powiadomienia sprzedawców: karta na #zamówienia + PV
  if (sprzedaz(c)) {
    const kid = ids.channelId('orders');
    const kch = S.notify('card') && kid && (await guild.channels.fetch(kid).catch(() => null));
    const karta = kch && (await kch.send(buildKarta(t)).catch((e) => console.error('⚠️ Karta zamówienia:', e.message)));
    if (karta) {
      t.cardMsgId = karta.id;
      t.cardChannelId = kch.id;
      zapisz();
    }
    if (S.notify('dm')) dmSprzedawcom(guild, t, { tytul: t.order ? 'Nowe Zamówienie' : c.label, zdanie: T().orderDm }).catch((e) => console.error('⚠️ PV sprzedawców:', e.message));
  }
  registry.refreshSoon(interaction.client, 'tickets');
  registry.refreshSoon(interaction.client, 'admin');
  await log(guild, t.order ? 'Nowe Zamówienie' : 'Nowy Ticket', [
    ui.row(ui.e('ticket'), 'Ticket', `<#${ch.id}> ${ui.code(numer(t))}`),
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`),
    ui.row(ui.e(c.emoji), 'Dział', ui.code(c.label)),
    ...wierszeZamowienia(t),
  ]);
  return t;
}

// ───────────── zamykanie ─────────────
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function closeTicket(guild, channel, t, kto, powod) {
  if (!t || t.closing) return;
  t.closing = true;
  const czas = TK().closeDelay;
  await channel.send(infoMsg(`${ui.e('lock')} ${ui.fill(T().closing, { czas: ui.ts(ui.now() + czas, 'R') })}`)).catch(() => {});
  await sleep(czas * 1000);
  Object.assign(t, { closedAt: ui.now(), closedBy: kto, closeReason: powod || 'Brak' });
  const c = kat(t.cat);
  let html = '';
  try {
    html = renderTranscript({ guild, channel, messages: await fetchAllMessages(channel), t: { ...t, num: numer(t), done: t.done ? { pln: t.done.pln } : null }, categoryLabel: c?.label });
  } catch (e) {
    console.error('⚠️ Transkrypt:', e.message);
  }
  const plik = `transkrypt-${t.id}.html`;
  const zalacznik = () => (html ? [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] : []);
  const plikV2 = () => (html ? [new FileBuilder().setURL(`attachment://${plik}`)] : []);
  const wiersze = [
    ui.row(ui.e('ticket'), 'Ticket', ui.code(`${numer(t)} · ${t.id}`)),
    ui.row(ui.e(c?.emoji || 'list'), 'Dział', ui.code(c?.label || t.cat)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    t.done ? ui.row(ui.e('money'), 'Zrealizowane', `${ui.code(t.done.product)} ${ui.sep()} ${ui.code(ui.kwota(t.done.pln))}`) : null,
    ui.row(ui.e('support'), 'Sprzedawca', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('lock'), 'Zamknął', kto ? `<@${kto}>` : ui.code('bot')),
    ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)),
    t.notify?.count ? ui.row(ui.e('bell'), 'Ponaglenia', ui.code(t.notify.count)) : null,
  ].filter(Boolean);
  const tid = ids.channelId('transcripts');
  const tch = tid && (await guild.channels.fetch(tid).catch(() => null));
  if (tch) {
    const p = ui.panel({ title: 'Transkrypt', section: `Ticket ${numer(t)}`, thumb: t.avatar, blocks: [wiersze.join('\n')], footer: 'Transkrypty', extra: plikV2() });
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
  registry.refreshSoon(guild.client, 'tickets');
  registry.refreshSoon(guild.client, 'admin');
  await channel.delete(`${t.id} – ${t.closeReason}`).catch(() => {});
}

function buildZamknietyDm(t, ocena = false, plik = null) {
  const c = kat(t.cat);
  return ui.panel({
    title: 'Ticket Zamknięty',
    section: `Ticket ${numer(t)}`,
    lead: ui.fill(T().closedDm, { serwer: ui.marka() }),
    blocks: [
      [ui.row(ui.e(c?.emoji || 'list'), 'Dział', ui.code(c?.label || t.cat)), ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)), ui.row(ui.e('calendar'), 'Zamknięty', ui.ts(t.closedAt, 'f'))].join('\n'),
      ocena ? `${ui.e('star')} ${T().rated} Twoja ocena: ${ui.stars(ocena)}` : ui.cta(T().rateAsk),
    ],
    extra: plik ? [new FileBuilder().setURL(`attachment://${plik}`)] : [],
    rows: ocena ? [] : [ui.buttons(...[1, 2, 3, 4, 5].map((n) => ui.button(`tk:rate:${t.id}:${n}`, String(n), ui.e('star'))))],
    footer: 'Ticket',
  });
}

// ───────────── automaty ─────────────
function onMessage(message) {
  if (!message.guild || message.author?.bot) return;
  const t = D().open[message.channelId];
  if (!t) return;
  if (message.author.id === t.ownerId) {
    t.lastClient = ui.now();
    t.idleWarnAt = null;
  } else if (ids.isStaff(message.member, kat(t.cat)?.roles || [])) t.lastStaff = ui.now();
  zapisz();
}
// „Sprzedawca jeszcze nie odpisał?” + Powiadom Sprzedawcę
function buildNieOdpisal(uzyte = false) {
  const c = new ContainerBuilder().setAccentColor(config.color);
  c.addTextDisplayComponents(ui.text(`${ui.e('bell')} ${T().noReply}\n${ui.footerText('Ticket')}`));
  c.addSeparatorComponents(ui.divider());
  c.addActionRowComponents(ui.buttons(ui.button('tk:notify:auto', uzyte ? 'Powiadomiono' : 'Powiadom Sprzedawcę', ui.e('bell'), 'blue', uzyte)));
  return { components: [c], flags: ui.V2, allowedMentions: { parse: [] } };
}
// co minutę (i po restarcie) – wszystko liczone z zapisanych dat
async function tick(client) {
  const teraz = ui.now();
  for (const t of Object.values(D().open)) {
    if (t.closing) continue;
    const guild = client.guilds.cache.get(t.guildId);
    const ch = guild && (await guild.channels.fetch(t.channelId).catch(() => null));
    if (!ch) continue;
    if (t.closeAt && teraz >= t.closeAt) {
      await closeTicket(guild, ch, t, null, t.closeReason || 'Legit check wystawiony');
      continue;
    }
    if (t.lastName !== nazwaKanalu(t)) await nazwij(client, t);
    if (TK().noReplyMinutes && !t.lastStaff && !t.noReplySent && teraz - t.createdAt >= TK().noReplyMinutes * 60) {
      t.noReplySent = teraz;
      zapisz();
      await ch.send(buildNieOdpisal()).catch(() => null);
    }
    // klient milczy po odpowiedzi obsługi → przypomnienie → samo zamknięcie
    if (TK().idleHours && t.lastStaff && t.lastStaff > (t.lastClient || 0) && !t.idleWarnAt && teraz - t.lastStaff >= TK().idleHours * 3600) {
      t.idleWarnAt = teraz;
      zapisz();
      await ch.send(infoMsg(`${ui.e('clock')} ${ui.fill(T().idle, { user: `<@${t.ownerId}>`, czas: ui.ts(teraz + TK().idleCloseHours * 3600, 'R') })}`, { mentions: { users: [t.ownerId] } })).catch(() => {});
    } else if (t.idleWarnAt && (t.lastClient || 0) < t.idleWarnAt && teraz - t.idleWarnAt >= TK().idleCloseHours * 3600) {
      await closeTicket(guild, ch, t, null, 'Brak odpowiedzi klienta');
    }
  }
}
// legit check klienta → jego zrealizowany ticket zamknie się sam
async function onLegit(guild, userId) {
  const sek = TK().autoCloseAfterLc;
  if (!sek) return null;
  let pierwszy = null;
  for (const t of Object.values(D().open).filter((x) => x.ownerId === userId && x.awaitingLc && x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    t.awaitingLc = false;
    t.closeAt = ui.now() + sek;
    t.closeReason = 'Legit check wystawiony';
    zapisz();
    await ch.send(infoMsg(`${ui.e('legit')} ${ui.fill(T().lcClose, { czas: ui.ts(t.closeAt, 'R') })}`)).catch(() => {});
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

// ───────────── POWIADOM SPRZEDAWCĘ (klient ponagla) ─────────────
const odKiedy = (t) => Math.max((t.lastStaff || t.createdAt) + TK().notifyAfter * 60, (t.notify?.last || 0) + TK().notifyCooldown * 60);
async function ponagl(interaction, t, zAuto) {
  const c = kat(t.cat);
  const klient = interaction.user.id === t.ownerId;
  if (!klient && !ids.isStaff(interaction.member, c?.roles || [])) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  if (!klient) return interaction.reply(ui.notice('Ten przycisk jest **dla klienta** – Ty po prostu odpisz 😉', 'info'));
  const kiedy = odKiedy(t);
  if (ui.now() < kiedy) return interaction.reply(ui.notice(ui.fill(T().notifyWait, { czas: ui.ts(kiedy, 'R') }), 'warn'));
  t.notify = { count: (t.notify?.count || 0) + 1, last: ui.now() };
  zapisz();
  if (zAuto) await interaction.update(ui.forEdit(buildNieOdpisal(true))).catch(() => {});
  else await interaction.reply(ui.notice(T().notifiedOk, 'ok'));
  const role = t.claimedBy ? [] : rolePing(c);
  const seller = t.claimedBy ? `<@${t.claimedBy}>` : role.map((x) => `<@&${x}>`).join(' ') || ui.code('Sprzedawca');
  await interaction.channel.send(infoMsg(`${ui.e('bell')} ${ui.fill(T().notified, { user: `<@${t.ownerId}>`, seller })}`, { mentions: { users: t.claimedBy ? [t.claimedBy] : [], roles: role } })).catch(() => {});
  const ile = await dmSprzedawcom(interaction.guild, t, { tytul: 'Klient Czeka', zdanie: ui.fill(T().notifyDm, { kanal: `<#${t.channelId}>` }) }).catch(() => 0);
  return log(interaction.guild, 'Ponaglenie Sprzedawcy', [
    ui.row(ui.e('ticket'), 'Ticket', `<#${t.channelId}> ${ui.code(numer(t))}`),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
    ui.row(ui.e('support'), 'Sprzedawca', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt nie przejął')),
    ui.row(ui.e('bell'), 'Które Ponaglenie', ui.code(t.notify.count)),
    ui.row(ui.e('chat'), 'PV Wysłane', ui.code(ile)),
  ]);
}

// ───────────── okienka i widoki ─────────────
const tekstPole = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
function buildUstawienia(t) {
  const zakup = t.order && !t.done;
  return ui.panel({
    title: 'Ustawienia',
    section: `Ticket ${numer(t)}`,
    lead: 'Co robimy z tym ticketem?',
    thumb: false,
    rows: [
      ui.select('tk:set', `${ui.raw('settings')} Wybierz akcję…`, [
        ...(zakup && t.status !== 'oplacony' ? [{ label: 'Oznacz jako opłacone', value: 'paid', emoji: ui.e('money') }] : []),
        ...(sprzedaz(kat(t.cat)) && !t.done ? [{ label: 'Ustaw produkt i cenę', value: 'price', emoji: ui.e('pencil') }] : []),
        { label: 'Dodaj osobę', value: 'add', emoji: ui.e('useradd') },
        { label: 'Usuń osobę', value: 'remove', emoji: ui.e('userremove') },
        { label: 'Wezwij klienta', value: 'summon', emoji: ui.e('bell') },
        { label: 'Transkrypt', value: 'transcript', emoji: ui.e('scroll') },
      ]),
    ],
    footer: 'Ustawienia',
    ephemeral: true,
  });
}
function wybierzOsoby(customId, pytanie) {
  const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(pytanie));
  c2.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder('Wybierz osoby…').setMinValues(1).setMaxValues(5)));
  return { components: [c2], flags: ui.EPH };
}
const gotowyLc = (t) => `+rep <@${t.done.by}> kupiłem [${t.done.product}] za [${ui.kwota(t.done.pln)}]`;
function buildZrealizowanaDm(t, guildId) {
  const url = ids.channelUrl(guildId, 'legit');
  return ui.panel({
    title: 'Zamówienie Zrealizowane',
    section: `Ticket ${numer(t)}`,
    lead: T().doneDm,
    blocks: [
      [ui.row(ui.e('box'), 'Produkt', ui.code(t.done.product)), ui.row(ui.e('money'), 'Zapłaciłeś', ui.code(ui.kwota(t.done.pln))), ui.row(ui.e('support'), 'Sprzedawca', `<@${t.done.by}>`)].join('\n'),
      t.done.link ? `${ui.sub(ui.e('gift'), 'Twój produkt')}\n${t.done.link}` : null,
      `${ui.sub(ui.e('legit'), 'Twój legit check')}\n\`\`\`\n${gotowyLc(t)}\n\`\`\``,
    ],
    rows: url ? [ui.buttons(ui.linkButton(url, 'Wystaw legit check', ui.e('legit')))] : [],
    footer: 'Zamówienia',
  });
}

async function przejmij(client, t, uid) {
  t.claimedBy = uid;
  if (t.status === 'nowy') t.status = 'przejety';
  zapisz();
  await odswiezPodsumowanie(client, t);
  await odswiezKarte(client, t);
  nazwij(client, t).catch(() => {});
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send(infoMsg(`${ui.e('lock')} ${ui.fill(T().claimed, { staff: `<@${uid}>` })}`)).catch(() => {});
}

async function zrealizuj(interaction, t) {
  const guild = interaction.guild;
  const client = interaction.client;
  const pln = S.kwotaZ(interaction.fields.getTextInputValue('pln'));
  const product = (interaction.fields.getTextInputValue('produkt') || '').trim();
  const link = (interaction.fields.getTextInputValue('link') || '').trim().slice(0, 900);
  if (!pln || !product) return interaction.reply(ui.notice('Ups, wpisz **kwotę** (np. `49.99`) i **produkt**.', 'err'));
  if (t.done) return interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
  if (!t.claimedBy) t.claimedBy = interaction.user.id;
  const p = (t.order?.productId && products.produkt(t.order.productId)) || products.znajdz(product);
  t.done = { pln, product, productId: p?.id || null, link: link || null, by: interaction.user.id, at: ui.now() };
  t.status = 'zrealizowany';
  t.awaitingLc = Boolean(TK().autoCloseAfterLc);
  zapisz();
  if (t.order?.code) codes.uzyj(t.order.code, t.ownerId, t.id);
  if (p) products.sprzedano(p.id);
  const o = db.load('orders');
  o.counter = (o.counter || 0) + 1;
  o.done = [...(o.done || []), { id: t.id, userId: t.ownerId, product, productId: p?.id || null, pln, by: interaction.user.id, at: ui.now() }].slice(-5000);
  db.save('orders');
  await interaction.reply(ui.notice(`**Zrealizowane!** ${ui.code(`${product} · ${ui.kwota(pln)}`)} – klient dostał produkt i gotowy legit check.`, 'ok'));
  await odswiezPodsumowanie(client, t);
  await odswiezKarte(client, t);
  nazwij(client, t).catch(() => {});
  await interaction.channel.send(infoMsg([`${ui.e('ok')} ${ui.fill(T().done, { legit: ids.channelMention('legit') })}`, `\`\`\`\n${gotowyLc(t)}\n\`\`\``, `-# <@${t.ownerId}>`], { mentions: { users: [t.ownerId] } })).catch(() => {});
  const u = await client.users.fetch(t.ownerId).catch(() => null);
  if (u) await u.send(buildZrealizowanaDm(t, guild.id)).catch(() => null);
  await require('./client.js').poZakupie(guild, t.ownerId, interaction.channel).catch((e) => console.error('⚠️ Rangi klienta:', e.message));
  for (const k of ['products', 'client', 'admin']) registry.refreshSoon(client, k);
  return log(guild, 'Zamówienie Zrealizowane', [
    ui.row(ui.e('ticket'), 'Ticket', ui.code(numer(t))),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
    ui.row(ui.e('box'), 'Produkt', ui.code(product)),
    ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(pln))),
    t.order?.code ? ui.row(ui.e('gift'), 'Kod', ui.code(t.order.code)) : null,
    ui.row(ui.e('support'), 'Sprzedawca', `<@${interaction.user.id}>`),
  ]);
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

  // ocena obsługi z PV
  if (akcja === 'rate') {
    const d = D();
    const t = (d.history || []).find((x) => x.id === a1);
    if (!t) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (d.ratings.some((r) => r.id === t.id)) return interaction.reply(ui.notice('Ten ticket **już oceniłeś** – dzięki! 💛', 'info'));
    const n = Math.max(1, Math.min(5, Number(a2)));
    d.ratings.push({ id: t.id, userId: interaction.user.id, n, at: ui.now(), staff: t.claimedBy });
    zapisz();
    await interaction.update(ui.forEdit(buildZamknietyDm(t, n)));
    return log(client.guilds.cache.get(t.guildId), 'Ocena Obsługi', [ui.row(ui.e('ticket'), 'Ticket', ui.code(numer(t))), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('support'), 'Sprzedawca', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n)))]);
  }

  // „Przejmij” z karty na #zamówienia
  if (akcja === 'take') {
    const t = D().open[a1];
    if (!ids.isStaff(interaction.member, kat(t?.cat)?.roles || [])) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (!t) return interaction.reply(ui.notice('Ten ticket jest **już zamknięty**.', 'info'));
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

  if (akcja === 'notify') return ponagl(interaction, t, a1 === 'auto');
  if (akcja === 'close') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return interaction.showModal(new ModalBuilder().setCustomId('tk:closem').setTitle(`Zamknij ticket ${numer(t)}`).addLabelComponents(tekstPole('powod', 'Powód (opcjonalnie – dostanie go klient)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Zamówienie zrealizowane, dzięki!' })));
  }
  if (akcja === 'closem') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    await interaction.reply(ui.notice('**Zamykam** ticket…', 'ok'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim();
    return closeTicket(guild, interaction.channel, t, interaction.user.id, powod.slice(0, 300) || (klient ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę'));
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
    return interaction.channel.send(infoMsg(`${ui.e('unlock')} ${ui.fill(T().unclaimed, { staff: `<@${interaction.user.id}>` })}`)).catch(() => {});
  }
  if (akcja === 'settings') return interaction.reply(buildUstawienia(t));
  if (akcja === 'done') {
    if (!sprzedaz(c)) return interaction.reply(ui.notice('To **nie jest** ticket sprzedaży.', 'err'));
    if (t.done) return interaction.reply(ui.notice('To zamówienie jest **już zrealizowane** ✅', 'info'));
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('tk:donem')
        .setTitle(`Zrealizuj ${numer(t)}`)
        .addLabelComponents(
          tekstPole('produkt', 'Co klient dostał?', { max: 80, wartosc: t.order?.product || t.answers?.typ }),
          tekstPole('pln', `Ile zapłacił? (${config.currency})`, { max: 10, wartosc: t.order?.final }),
          tekstPole('link', 'Link do pobrania / dane (trafi na PV)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 900, placeholder: 'np. https://… albo login i hasło do panelu' }),
        ),
    );
  }
  if (akcja === 'donem') return zrealizuj(interaction, t);
  if (akcja === 'set') {
    const v = interaction.values[0];
    if (v === 'add') return interaction.update(ui.forEdit(wybierzOsoby('tk:add', `${ui.e('useradd')} **Kogo** dodać do ticketu?`)));
    if (v === 'remove') return interaction.update(ui.forEdit(wybierzOsoby('tk:remove', `${ui.e('userremove')} **Kogo** usunąć z ticketu?`)));
    if (v === 'summon') {
      await interaction.channel.send(infoMsg(`${ui.e('bell')} ${ui.fill(T().summon, { user: `<@${t.ownerId}>` })}`, { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await client.users.fetch(t.ownerId).catch(() => null);
      const dm = u && (await u.send(ui.panel({ title: 'Wezwanie', section: `Ticket ${numer(t)}`, lead: ui.fill(T().summonDm, { kanal: `<#${t.channelId}>`, serwer: ui.marka() }), footer: 'Ticket' })).catch(() => null));
      return interaction.update(ui.forEdit(ui.notice(`Wezwałem klienta ${dm ? 'na kanale i na PV' : 'na kanale (PV zablokowane)'} 🔔`, 'ok')));
    }
    if (v === 'paid') {
      t.status = 'oplacony';
      t.paidAt = ui.now();
      if (!t.claimedBy) t.claimedBy = interaction.user.id;
      zapisz();
      await interaction.update(ui.forEdit(ui.notice('**Opłacone!** Nazwa kanału i karta zmienią się same 💸', 'ok')));
      await odswiezPodsumowanie(client, t);
      await odswiezKarte(client, t);
      nazwij(client, t).catch(() => {});
      await interaction.channel.send(infoMsg(`${ui.e('money')} ${ui.fill(T().paid, { staff: `<@${interaction.user.id}>` })}`)).catch(() => {});
      return log(guild, 'Zamówienie Opłacone', [ui.row(ui.e('ticket'), 'Ticket', ui.code(numer(t))), ...wierszeZamowienia(t), ui.row(ui.e('support'), 'Potwierdził', `<@${interaction.user.id}>`)]);
    }
    if (v === 'price')
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:pricem')
          .setTitle('Produkt i cena')
          .addLabelComponents(tekstPole('produkt', 'Produkt', { max: 80, wartosc: t.order?.product || t.answers?.typ }), tekstPole('pln', `Cena (${config.currency})`, { max: 10, wartosc: t.order?.final ?? '' })),
      );
    if (v === 'transcript') {
      await interaction.deferUpdate();
      const html = renderTranscript({ guild, channel: interaction.channel, messages: await fetchAllMessages(interaction.channel), t: { ...t, num: numer(t), closeReason: 'ticket nadal otwarty' }, categoryLabel: c?.label });
      const plik = `transkrypt-${t.id}.html`;
      const p = ui.panel({ title: 'Transkrypt', section: `Ticket ${numer(t)}`, lead: 'Otwórz plik w przeglądarce.', thumb: false, footer: 'Ustawienia', extra: [new FileBuilder().setURL(`attachment://${plik}`)] });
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
    return interaction.channel.send(infoMsg(`${ui.e(akcja === 'add' ? 'useradd' : 'userremove')} ${lista} ${akcja === 'add' ? '**dołącza** do ticketu' : '**opuszcza** ticket'} (<@${interaction.user.id}>)`)).catch(() => {});
  }
  if (akcja === 'pricem') {
    const pln = S.kwotaZ(interaction.fields.getTextInputValue('pln'));
    const produkt = (interaction.fields.getTextInputValue('produkt') || '').trim();
    if (!pln || !produkt) return interaction.reply(ui.notice('Ups, cena to **liczba**, np. `149.99`.', 'err'));
    const p = products.znajdz(produkt);
    t.order = { ...(t.order || { metoda: null, code: null, proc: 0 }), product: produkt, productId: p?.id || t.order?.productId || null, price: t.order?.code ? Math.round((pln / (1 - t.order.proc / 100)) * 100) / 100 : pln, final: pln };
    zapisz();
    await odswiezPodsumowanie(client, t);
    await odswiezKarte(client, t);
    await interaction.reply(ui.notice(`**Ustawione!** ${ui.code(`${produkt} · ${ui.kwota(pln)}`)}`, 'ok'));
    return interaction.channel.send(infoMsg(`${ui.e('money')} <@${interaction.user.id}> **ustawił cenę**: ${ui.code(`${produkt} · ${ui.kwota(pln)}`)}`)).catch(() => {});
  }
  return null;
}

module.exports = { buildTicketPanel, buildSummary, buildKarta, buildNieOdpisal, buildZrealizowanaDm, buildZamknietyDm, buildUstawienia, odswiezPodsumowanie, odswiezKarte, openTicketModal, createTicket, closeTicket, onMessage, tick, onLegit, cleanup, handle, kluczKategorii, nazwaKanalu, gotowyLc, odKiedy };
