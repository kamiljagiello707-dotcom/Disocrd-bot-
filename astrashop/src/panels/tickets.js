// 🍃 AstraShop ˈ TICKETY – panel, formularz zależny od kategorii, prywatny kanał, menu akcji, Zrealizowano → legit check,
// zamykanie z odliczaniem, transkrypt HTML (logi + PV) i ocena obsługi ⭐1–5
const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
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
const { ticketChannelName, cleanNick } = require('../style/symbols.js');
const registry = require('./registry.js');
const promos = require('./promos.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => config.tickets.categories.find((c) => c.id === id);
const numer = (n) => `#${String(n).padStart(4, '0')}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rolaObslugi = (c) => [...new Set((c?.roles?.length ? c.roles : ['staff']).map(ids.roleId).filter(Boolean))];
const ticketKanalu = (channelId) => D().open[channelId];

// ───────────── panel ticketów ─────────────
function buildTicketPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('cart'), T().p1), ui.cta(T().cta)],
    rows: [ui.select('tk:open', T().placeholder, config.tickets.categories.map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji), description: c.description })))],
    banner: 'tickety',
    footer: T().footer,
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── wiadomość w tickecie ─────────────
function akcje(t) {
  const c = kat(t.cat);
  return [
    t.claimedBy
      ? { label: 'Oddaj ticket', value: 'unclaim', emoji: ui.e('claim'), description: 'Zwolnij ticket dla innej osoby z obsługi.' }
      : { label: 'Przejmij', value: 'claim', emoji: ui.e('claim'), description: 'Weź ten ticket na siebie.' },
    { label: 'Przypomnij klientowi', value: 'remind', emoji: ui.e('bell'), description: 'Ping na kanale + wiadomość na PV.' },
    { label: 'Dodaj osobę', value: 'add', emoji: ui.e('plus'), description: 'Daj komuś dostęp do ticketu.' },
    { label: 'Usuń osobę', value: 'remove', emoji: ui.e('minus'), description: 'Zabierz komuś dostęp do ticketu.' },
    { label: 'Zmień nazwę', value: 'rename', emoji: ui.e('pencil'), description: 'Nowa nazwa kanału.' },
    { label: 'Ustaw kwotę', value: 'price', emoji: ui.e('money'), description: 'Wpisz, ile klient ma zapłacić.' },
    { label: 'Zrealizowano', value: 'done', emoji: ui.e('ok'), description: c?.buy ? 'Zapisz zamówienie i poproś o legit checka.' : 'Zapisz zamówienie (panel klienta).' },
    { label: 'Transkrypt', value: 'transcript', emoji: ui.e('transcript'), description: 'Pobierz zapis rozmowy (HTML).' },
    { label: 'Zamknij', value: 'close', emoji: ui.e('lock'), description: 'Zamknij ticket (z potwierdzeniem).' },
    { label: 'Zamknij z powodem', value: 'closereason', emoji: ui.e('scroll'), description: 'Zamknij i podaj klientowi powód.' },
  ];
}

function buildTicketMessage(t) {
  const c = kat(t.cat) || { label: t.cat, emoji: 'ticket', questions: [], intro: '' };
  const dane = [
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('number'), 'Numer', ui.code(t.num)),
    ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label)),
    ui.row(ui.e('calendar'), 'Utworzono', ui.ts(t.createdAt, 'f')),
    ui.row(ui.e('claim'), 'Obsługuje', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('czeka na obsługę')),
  ].join('\n');
  // odpowiedzi z formularza: krótkie w linii, długie w osobnym bloku kodu
  const odpowiedzi = [];
  for (const q of c.questions || []) {
    const v = t.answers?.[q.id];
    if (!v || q.promo) continue; // kod rabatowy jest niżej, przy płatności
    if (q.display === 'block') odpowiedzi.push(`${ui.quote(ui.e('pencil'), `**${q.label.replace(/\s*\(opcjonalnie\)/i, '')}**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else odpowiedzi.push(ui.row(ui.e('pencil'), q.label.replace(/\s*\(opcjonalnie\)/i, '').replace(/\?$/, ''), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200))));
  }
  // płatność: kod, kwota, status
  const kasa = [];
  if (t.code) kasa.push(ui.row(ui.e('tag'), 'Kod rabatowy', t.code.ok ? `${ui.code(t.code.code)} ${ui.code(`−${t.code.percent}%`)}` : `${ui.code(t.code.raw)} – ${t.code.powod}`));
  if (c.buy || t.price || t.done) {
    const p = t.price;
    kasa.push(ui.row(ui.e('money'), 'Do zapłaty', p ? `${p.percent ? `~~${p.base.toFixed(2)}~~ ` : ''}${ui.code(ui.kwota(p.final))}${p.percent ? ` ${ui.code(`−${p.percent}%`)}` : ''}` : ui.code('do ustalenia')));
    kasa.push(ui.row(ui.e(t.done ? 'ok' : 'wait'), 'Status', ui.code(t.done ? `Zrealizowane – ${ui.kwota(t.done.amount)}` : 'Czeka na płatność')));
  }
  return ui.panel({
    title: c.label,
    blocks: [
      { text: ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${c.intro}`), thumbnail: t.avatar },
      dane,
      odpowiedzi.length ? odpowiedzi.join('\n') : null,
      kasa.length ? kasa.join('\n') : null,
    ],
    rows: [ui.select('tk:act', T().actionPlaceholder, akcje(t))],
    banner: c.banner || 'ticket',
    footer: `Ticket ${t.num}`,
  });
}
async function odswiezTicket(channel, t) {
  const msg = t.messageId && (await channel.messages.fetch(t.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildTicketMessage(t))).catch((e) => console.error('⚠️ Ticket:', e.message));
}

// ───────────── otwieranie ─────────────
async function sprawdzLimit(interaction) {
  const d = D();
  const uid = interaction.user.id;
  const moje = Object.values(d.open).filter((t) => t.ownerId === uid && t.guildId === interaction.guildId);
  for (const t of moje) {
    const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) {
      delete d.open[t.channelId]; // kanał ktoś usunął ręcznie
      continue;
    }
    if (moje.filter((x) => d.open[x.channelId]).length >= config.tickets.limit) return ui.fill(T().alreadyOpen, { kanal: `<#${t.channelId}>` });
  }
  zapisz();
  const ostatni = d.cooldowns[uid] || 0;
  if (ostatni + config.tickets.cooldown > ui.now()) return ui.fill(T().cooldown, { czas: ui.ts(ostatni + config.tickets.cooldown, 'R') });
  return null;
}

async function openTicketModal(interaction, catId, { productId } = {}) {
  const c = kat(catId);
  if (!c) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.reply(ui.notice(blad, 'err'));
  const p = productId && promos.produkt(productId);
  const modal = new ModalBuilder().setCustomId(`tk:modal:${c.id}:${productId || ''}`).setTitle(ui.tnij(c.label, 45));
  for (const q of c.questions.slice(0, 5)) {
    const input = new TextInputBuilder()
      .setCustomId(q.id)
      .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(q.required !== false)
      .setMaxLength(q.style === 'paragraph' ? 1000 : 200);
    if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
    if (p && q.id === 'produkt') input.setValue(p.name);
    modal.addLabelComponents(new LabelBuilder().setLabel(ui.tnij(q.label, 45)).setTextInputComponent(input));
  }
  return interaction.showModal(modal);
}

async function createTicket(interaction, catId, productId) {
  const c = kat(catId);
  const guild = interaction.guild;
  const user = interaction.user;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.editReply(ui.forEdit(ui.notice(blad, 'err')));
  // odpowiedzi
  const answers = {};
  for (const q of c.questions.slice(0, 5)) {
    const v = (interaction.fields.getTextInputValue(q.id) || '').trim();
    if (v) answers[q.id] = v;
  }
  // kod rabatowy i cena
  let code = null;
  const pytanieKodu = c.questions.find((q) => q.promo);
  if (pytanieKodu && answers[pytanieKodu.id]) {
    const w = promos.checkCode(answers[pytanieKodu.id], productId || null);
    code = w.ok ? { ok: true, code: w.code, percent: w.percent } : { ok: false, raw: answers[pytanieKodu.id].slice(0, 32), powod: w.powod };
  }
  const ilosc = Math.max(1, Math.min(100, parseInt(answers.ilosc, 10) || 1));
  const price = productId ? promos.priceOf(productId, code?.ok ? code.percent : 0, ilosc) : null;
  // kanał
  const d = D();
  d.counter += 1;
  const num = numer(d.counter);
  const staff = rolaObslugi(c);
  const parent = ids.categoryId('tickets');
  const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  let ch;
  try {
    ch = await guild.channels.create({
      name: ticketChannelName(ui.raw(c.emoji), c.slug || c.id, cleanNick(user.username)),
      type: ChannelType.GuildText,
      parent: parent || undefined,
      topic: `${num} • ${c.label} • ${user.tag || user.username}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, allow: widok },
        ...staff.map((r) => ({ id: r, allow: [...widok, PermissionFlagsBits.ManageMessages] })),
        { id: interaction.client.user.id, allow: [...widok, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      ],
    });
  } catch (e) {
    d.counter -= 1;
    console.error('⚠️ Tworzenie ticketu:', e.message);
    return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
  }
  const t = {
    num,
    channelId: ch.id,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.username,
    avatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    cat: c.id,
    answers,
    productId: productId || null,
    code,
    price,
    createdAt: ui.now(),
    claimedBy: null,
  };
  d.open[ch.id] = t;
  d.cooldowns[user.id] = ui.now();
  zapisz();
  const msg = await ch.send(buildTicketMessage(t));
  t.messageId = msg.id;
  zapisz();
  // ping klienta i obsługi – znika po chwili
  const ping = await ch.send({ content: [`<@${user.id}>`, ...staff.map((r) => `<@&${r}>`)].join(' '), allowedMentions: { users: [user.id], roles: staff } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), config.tickets.pingDelete * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  await log(guild, 'Nowy Ticket', [
    ui.row(ui.e('number'), 'Numer', ui.code(num)),
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`),
    ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label)),
    ui.row(ui.e('ticket'), 'Kanał', `<#${ch.id}>`),
    price ? ui.row(ui.e('money'), 'Do zapłaty', ui.code(ui.kwota(price.final))) : null,
  ].filter(Boolean));
  return t;
}

// ───────────── zamykanie ─────────────
async function closeTicket(guild, channel, t, kto, powod) {
  if (!t || t.closing) return;
  t.closing = true;
  const czas = config.tickets.closeDelay;
  await channel.send(ui.info(ui.quote(ui.e('lock'), ui.fill(T().closing, { czas: ui.ts(ui.now() + czas, 'R') })))).catch(() => {});
  await sleep(czas * 1000);
  Object.assign(t, { closedAt: ui.now(), closedBy: kto, closeReason: powod || 'Brak' });
  const c = kat(t.cat);
  // transkrypt
  let html = '';
  try {
    html = renderTranscript({ guild, channel, messages: await fetchAllMessages(channel), t, categoryLabel: c?.label });
  } catch (e) {
    console.error('⚠️ Transkrypt:', e.message);
  }
  const plik = `transkrypt-${t.num.replace('#', '')}.html`;
  const zalacznik = () => (html ? [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] : []);
  const plikV2 = () => (html ? [new FileBuilder().setURL(`attachment://${plik}`)] : []);
  const wiersze = [
    ui.row(ui.e('number'), 'Numer', ui.code(t.num)),
    ui.row(ui.e(c?.emoji || 'ticket'), 'Kategoria', ui.code(c?.label || t.cat)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('lock'), 'Zamknął', kto ? `<@${kto}>` : ui.code('bot')),
    ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)),
    ui.row(ui.e('calendar'), 'Otwarty', `${ui.ts(t.createdAt, 'f')} • zamknięty ${ui.ts(t.closedAt, 'R')}`),
  ];
  // kanał transkryptów (a jak go nie ma – plik leci na logi)
  const tid = ids.channelId('transcripts');
  const tch = tid && (await guild.channels.fetch(tid).catch(() => null));
  if (tch) {
    const p = ui.panel({ title: 'Transkrypt', blocks: [wiersze.join('\n')], footer: 'Transkrypty', extra: plikV2() });
    await tch.send({ ...p, files: zalacznik() }).catch((e) => console.error('⚠️ Transkrypt na kanał:', e.message));
    await log(guild, 'Ticket Zamknięty', wiersze);
  } else await log(guild, 'Ticket Zamknięty', wiersze, { files: zalacznik(), extra: plikV2() });
  // PV do klienta: info + transkrypt + ocena
  const owner = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (owner) {
    const p = buildZamknietyDm(t, false, html ? plik : null);
    await owner.send({ ...p, files: zalacznik() }).catch(() => {});
  }
  // historia + sprzątanie
  const d = D();
  delete d.open[channel.id];
  d.history = [...(d.history || []), { ...t, closing: undefined }].slice(-300);
  zapisz();
  await channel.delete(`${t.num} – ${t.closeReason}`).catch(() => {});
}

function buildZamknietyDm(t, ocena = false, plik = null) {
  const c = kat(t.cat);
  return ui.panel({
    title: 'Ticket Zamknięty',
    blocks: [
      ui.quote(ui.e('wave'), ui.fill(T().closedDm, { serwer: config.name })),
      [
        ui.row(ui.e('number'), 'Numer', ui.code(t.num)),
        ui.row(ui.e(c?.emoji || 'ticket'), 'Kategoria', ui.code(c?.label || t.cat)),
        ui.row(ui.e('scroll'), 'Powód', ui.code(t.closeReason)),
        ui.row(ui.e('calendar'), 'Zamknięty', ui.ts(t.closedAt, 'f')),
      ].join('\n'),
      ocena ? ui.quote(ui.e('star'), `${T().rated} Twoja ocena: ${ui.stars(ocena)}`) : ui.cta(T().rateAsk),
    ],
    extra: plik ? [new FileBuilder().setURL(`attachment://${plik}`)] : [],
    rows: ocena ? [] : [ui.buttons(...[1, 2, 3, 4, 5].map((n) => ui.button(`tk:rate:${t.num.replace('#', '')}:${n}`, String(n), ui.e('star'))))],
    footer: `Ticket ${t.num}`,
  });
}

// ───────────── legit check → ticket zamyka się sam ─────────────
async function onLegit(guild, userId) {
  const sek = config.tickets.autoCloseAfterLc;
  if (!sek) return;
  for (const t of Object.values(D().open).filter((x) => x.ownerId === userId && x.awaitingLc && x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    t.awaitingLc = false;
    zapisz();
    await ch.send(ui.info(ui.quote(ui.e('legit'), ui.fill(T().lcClose, { czas: ui.ts(ui.now() + sek, 'R') })))).catch(() => {});
    setTimeout(() => closeTicket(guild, ch, t, null, 'Legit check wystawiony').catch((e) => console.error('⚠️ Auto-zamknięcie:', e.message)), Math.max(0, sek - config.tickets.closeDelay) * 1000);
  }
}

// ───────────── po restarcie: tickety bez kanałów znikają z bazy ─────────────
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

// ───────────── okienka (modale) obsługi ─────────────
const pole = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc) i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const kwotaZ = (s) => {
  const n = Number(String(s || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};

// ───────────── obsługa interakcji tk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
  const guild = interaction.guild;

  // panel → wybór kategorii
  if (akcja === 'open') {
    await openTicketModal(interaction, interaction.values[0]);
    return registry.reset(interaction, 'tickets');
  }
  if (akcja === 'modal') return createTicket(interaction, a1, a2 || null);

  // ocena z PV (bez serwera)
  if (akcja === 'rate') {
    const d = D();
    const t = (d.history || []).find((x) => x.num === `#${a1}`);
    if (!t) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (d.ratings.some((r) => r.num === t.num)) return interaction.reply(ui.notice('Ten ticket **już oceniłeś** – dzięki! 💚', 'info'));
    const n = Math.max(1, Math.min(5, Number(a2)));
    d.ratings.push({ num: t.num, userId: interaction.user.id, n, at: ui.now(), staff: t.claimedBy });
    zapisz();
    await interaction.update(ui.forEdit(buildZamknietyDm(t, n)));
    const g = interaction.client.guilds.cache.get(t.guildId);
    return log(g, 'Ocena Obsługi', [ui.row(ui.e('number'), 'Ticket', ui.code(t.num)), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('claim'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n)))]);
  }

  const t = ticketKanalu(interaction.channelId);
  if (!t) return interaction.reply(ui.notice(config.texts.errors.notTicket, 'err'));
  const c = kat(t.cat);
  const staff = ids.isStaff(interaction.member, c?.roles || []);
  const odswiez = () => odswiezTicket(interaction.channel, t);
  const resetuj = () => interaction.message?.edit(ui.forEdit(buildTicketMessage(t))).catch(() => {});

  if (akcja === 'act') {
    const v = interaction.values[0];
    const klient = interaction.user.id === t.ownerId;
    if (!staff && !(klient && ['close', 'closereason'].includes(v))) {
      await interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
      return resetuj();
    }
    if (v === 'claim' || v === 'unclaim') {
      t.claimedBy = v === 'claim' ? interaction.user.id : null;
      zapisz();
      await interaction.update(ui.forEdit(buildTicketMessage(t)));
      return interaction.channel.send(ui.info(ui.quote(ui.e('claim'), ui.fill(v === 'claim' ? T().claimed : T().unclaimed, { staff: `<@${interaction.user.id}>` })))).catch(() => {});
    }
    if (v === 'remind') {
      await interaction.channel.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().remind, { user: `<@${t.ownerId}>` })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
      const dm = u && (await u.send(ui.panel({ title: 'Przypomnienie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().remindDm, { kanal: `<#${t.channelId}>`, serwer: config.name }))], footer: `Ticket ${t.num}` })).catch(() => null));
      await interaction.reply(ui.notice(`Przypomniałem ${dm ? 'na **kanale** i na __PV__' : 'na **kanale** (PV zablokowane)'} 🔔`, 'ok'));
      return resetuj();
    }
    if (v === 'add' || v === 'remove') {
      const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(`${ui.e(v === 'add' ? 'plus' : 'minus')} ${ui.sep()} **Kogo** ${v === 'add' ? 'dodać do' : 'usunąć z'} __ticketu__?`));
      c2.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`tk:${v}`).setPlaceholder(`👤 ${ui.sep()} Wybierz osoby`).setMinValues(1).setMaxValues(5)));
      await interaction.reply({ components: [c2], flags: ui.EPH });
      return resetuj();
    }
    if (v === 'rename') {
      await interaction.showModal(new ModalBuilder().setCustomId('tk:renamem').setTitle('Zmień nazwę ticketu').addLabelComponents(pole('nazwa', 'Nowa nazwa', { placeholder: 'np. nitro marek pilne', max: 60 })));
      return resetuj();
    }
    if (v === 'price') {
      await interaction.showModal(new ModalBuilder().setCustomId('tk:pricem').setTitle('Kwota do zapłaty').addLabelComponents(pole('kwota', `Kwota (${config.currency})`, { placeholder: 'np. 24.99', max: 12, wartosc: t.price?.final })));
      return resetuj();
    }
    if (v === 'done') {
      const prod = t.productId ? promos.produkt(t.productId)?.name : t.answers?.produkt;
      await interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:donem')
          .setTitle(`Zrealizowano ${t.num}`)
          .addLabelComponents(pole('produkt', 'Co klient kupił?', { placeholder: 'np. Nitro Boost 1M', max: 100, wartosc: prod }), pole('kwota', `Kwota (${config.currency})`, { placeholder: 'np. 24.99', max: 12, wartosc: t.price?.final })),
      );
      return resetuj();
    }
    if (v === 'transcript') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      resetuj();
      const html = renderTranscript({ guild, channel: interaction.channel, messages: await fetchAllMessages(interaction.channel), t: { ...t, closeReason: 'ticket nadal otwarty' }, categoryLabel: c?.label });
      const plik = `transkrypt-${t.num.replace('#', '')}.html`;
      const p = ui.panel({ title: 'Transkrypt', blocks: [ui.quote(ui.e('transcript'), `**Trzymaj** zapis ticketu ${ui.code(t.num)} – otwórz plik w __przeglądarce__.`)], footer: `Ticket ${t.num}`, extra: [new FileBuilder().setURL(`attachment://${plik}`)] });
      return interaction.editReply({ components: p.components, flags: ui.V2, files: [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] });
    }
    if (v === 'close') {
      const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(`${ui.e('lock')} ${ui.sep()} ${T().closeConfirm}`));
      c2.addActionRowComponents(ui.buttons(ui.button('tk:closeyes', 'Tak, zamknij', ui.e('lock'), 'red'), ui.button('tk:closeno', 'Anuluj', ui.e('no'))));
      await interaction.reply({ components: [c2], flags: ui.EPH });
      return resetuj();
    }
    if (v === 'closereason') {
      await interaction.showModal(new ModalBuilder().setCustomId('tk:closem').setTitle(`Zamknij ${t.num}`).addLabelComponents(pole('powod', 'Powód (dostanie go klient)', { styl: TextInputStyle.Paragraph, max: 300, placeholder: 'np. Zamówienie zrealizowane, dzięki!' })));
      return resetuj();
    }
    return null;
  }

  if (akcja === 'closeyes') {
    await interaction.update(ui.forEdit(ui.notice('**Zamykam** ticket…', 'ok')));
    return closeTicket(guild, interaction.channel, t, interaction.user.id, interaction.user.id === t.ownerId ? 'Zamknięty przez klienta' : 'Zamknięty przez obsługę');
  }
  if (akcja === 'closeno') return interaction.update(ui.forEdit(ui.notice('**Anulowano** – ticket zostaje otwarty.', 'info')));
  if (akcja === 'closem') {
    await interaction.reply(ui.notice('**Zamykam** ticket…', 'ok'));
    return closeTicket(guild, interaction.channel, t, interaction.user.id, interaction.fields.getTextInputValue('powod').slice(0, 300));
  }

  // od tu tylko obsługa
  if (!staff) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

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
    const nazwa = ticketChannelName(ui.raw(c?.emoji || 'ticket'), interaction.fields.getTextInputValue('nazwa').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, ''), '').replace(/·$/, '');
    await interaction.channel.setName(nazwa).catch(() => {});
    return interaction.reply(ui.notice(`**Nowa nazwa:** ${ui.code(nazwa)}`, 'ok'));
  }
  if (akcja === 'pricem') {
    const n = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!n) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 – wpisz __kwotę liczbą__, np. `24.99`.', 'err'));
    t.price = { base: n, final: n, percent: 0, manual: true };
    zapisz();
    await odswiez();
    return interaction.reply(ui.notice(`**Do zapłaty:** ${ui.code(ui.kwota(n))} – widać to w __tickecie__.`, 'ok'));
  }
  if (akcja === 'donem') {
    const n = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!n) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 – wpisz __kwotę liczbą__, np. `24.99`.', 'err'));
    const produkt = interaction.fields.getTextInputValue('produkt').slice(0, 100);
    const o = db.load('orders');
    o.counter += 1;
    o.list.push({ id: o.counter, ticket: t.num, userId: t.ownerId, product: produkt, productId: t.productId, amount: n, by: interaction.user.id, code: t.code?.ok ? t.code.code : null, at: ui.now() });
    db.save('orders');
    if (t.code?.ok && !t.done) promos.useCode(t.code.code);
    t.done = { amount: n, product: produkt, by: interaction.user.id, at: ui.now() };
    t.awaitingLc = Boolean(config.tickets.autoCloseAfterLc);
    if (!t.claimedBy) t.claimedBy = interaction.user.id;
    zapisz();
    const rola = ids.roleId('client');
    if (rola) await guild.members.fetch(t.ownerId).then((m) => m.roles.add(rola)).catch(() => {});
    await odswiez();
    const legit = ids.channelMention('legit');
    await interaction.channel
      .send(ui.info([ui.quote(ui.e('ok'), ui.fill(T().done, { legit })), `\`\`\`\n${config.legit.template}\n\`\`\``, `-# <@${t.ownerId}>`], { mentions: { users: [t.ownerId] } }))
      .catch(() => {});
    const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
    if (u)
      await u
        .send(ui.panel({ title: 'Dzięki Za Zakup', blocks: [ui.quote(ui.e('heart'), ui.fill(T().doneDm, { serwer: config.name, legit })), [ui.row(ui.e('box'), 'Produkt', ui.code(produkt)), ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(n)))].join('\n'), `${ui.quote(ui.e('pencil'), '**Wzór** legit checka:')}\n\`\`\`\n${config.legit.template}\n\`\`\``], footer: `Ticket ${t.num}` }))
        .catch(() => {});
    await interaction.reply(ui.notice(`**Zapisane!** ${ui.code(produkt)} za ${ui.code(ui.kwota(n))} – klient dostał __wzór LC__.`, 'ok'));
    return log(guild, 'Zamówienie Zrealizowane', [ui.row(ui.e('number'), 'Ticket', ui.code(t.num)), ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`), ui.row(ui.e('box'), 'Produkt', ui.code(produkt)), ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(n))), ui.row(ui.e('claim'), 'Obsługa', `<@${interaction.user.id}>`)]);
  }
  return null;
}

module.exports = { buildTicketPanel, buildTicketMessage, openTicketModal, createTicket, closeTicket, onLegit, cleanup, handle, numer };
