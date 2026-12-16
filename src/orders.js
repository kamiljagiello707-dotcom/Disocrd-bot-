// ╭──────────────────────────────────────────────╮
// │       System wysyłania zamówień na PV         │
// ╰──────────────────────────────────────────────╯
// /zamowienie wyslij [klient] [plik] → formularz → zamówienie na PV klienta
// /zamowienie ponow numer            → ponowna wysyłka
// Ticket → menu akcji → „Wyślij zamówienie na PV”
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  SlashCommandBuilder,
  AttachmentBuilder,
} = require('discord.js');
const config = require('./config');
const ui = require('./ui');
const { S, I, V2, EPH, line, quote, code, block, money, now } = ui;

const C = config.orders;
const FOOTER = 'Zamówienia';

// ───────────── dane ─────────────
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'orders.json');
const FILES_DIR = path.join(DATA_DIR, 'order-files');
function load() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { counter: 0, orders: {}, clients: {} };
  }
}
const db = load();
function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

const STATUS = {
  wyslane: 'Wysłane',
  odebrane: 'Odebrane',
  problem: 'Zgłoszono problem',
  niedostarczone: 'Nie dostarczono',
};
const WHERE = { pv: 'PV', ticket: 'Ticket' };
const pad = (n) => String(n).padStart(4, '0');

// Kontekst formularza (komu, plik, ticket) — ważny 15 minut
const pending = new Map();
function addPending(ctx) {
  const key = crypto.randomBytes(6).toString('hex');
  pending.set(key, ctx);
  setTimeout(() => pending.delete(key), 15 * 60 * 1000).unref();
  return key;
}

// ───────────── formularze ─────────────
function input(id, label, style, { placeholder, value, max = 100, required = true } = {}) {
  const t = new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(required).setMaxLength(max);
  if (placeholder) t.setPlaceholder(placeholder);
  if (value) t.setValue(value);
  return new ActionRowBuilder().addComponents(t);
}

function orderModal(key, hasFile) {
  return new ModalBuilder()
    .setCustomId(`order_modal_${key}`)
    .setTitle('Wyślij zamówienie na PV')
    .addComponents(
      input('produkt', 'Produkt', TextInputStyle.Short, { placeholder: 'np. NordVPN 12M' }),
      input('ilosc', 'Ilość', TextInputStyle.Short, { value: '1', max: 6 }),
      input('kwota', 'Kwota (PLN)', TextInputStyle.Short, { placeholder: 'np. 18.00', max: 12 }),
      input('platnosc', 'Metoda płatności', TextInputStyle.Short, { placeholder: C.paymentHint, max: 40 }),
      input('dane', 'Dane zamówienia', TextInputStyle.Paragraph, {
        placeholder: hasFile ? 'Opcjonalnie — plik zostanie dołączony' : 'Login, hasło, kod, link…',
        max: 1500,
        required: !hasFile,
      }),
    );
}

function problemModal(number) {
  return new ModalBuilder()
    .setCustomId(`order_problem_${number}`)
    .setTitle(`Problem z zamówieniem #${number}`)
    .addComponents(
      input('opis', 'Opisz problem', TextInputStyle.Paragraph, { placeholder: 'np. Kod nie działa, konto ma zmienione hasło…', max: 1000 }),
    );
}

// ───────────── wiadomości ─────────────
function details(o) {
  return quote([
    line(I.box, `**Produkt:** ${code(o.product)}`),
    line(I.counter, `**Ilość:** ${code(o.qty)}`),
    line(I.wallet, `**Kwota:** ${code(money(o.amount))}`),
    line(I.card, `**Płatność:** ${code(o.payment)}`),
    line(I.person, `**Sprzedawca:** <@${o.sellerId}>`),
    line(I.clock, `**Data:** <t:${o.createdAt}:f>`),
    line(I.info, `**Status:** ${code(STATUS[o.status])}`),
  ]);
}

function clientButtons(o) {
  const btn = (id, emoji, label, disabled = false) =>
    new ButtonBuilder().setCustomId(id).setEmoji(emoji).setLabel(`${S} ${label}`).setStyle(ButtonStyle.Secondary).setDisabled(disabled);
  if (o.status === 'odebrane') {
    return new ActionRowBuilder().addComponents(btn(`order_done_${o.number}`, I.check, 'Odbiór potwierdzony!', true));
  }
  return new ActionRowBuilder().addComponents(
    btn(`order_ok_${o.number}`, I.check, 'Kliknij, aby potwierdzić odbiór!'),
    o.status === 'problem'
      ? btn(`order_bad_${o.number}`, I.cross, 'Problem zgłoszony!', true)
      : btn(`order_bad_${o.number}`, I.cross, 'Kliknij, aby zgłosić problem!'),
  );
}

// Zamówienie dla klienta (PV albo ticket, gdy PV zamknięte)
function clientPayload(o, where = o.deliveredIn) {
  const banner = ui.resolveBanner(C.banner);
  const files = banner?.file ? [banner.file] : [];

  const delivery = [line(I.key, o.data ? '**Dane zamówienia:**' : '**Plik z zamówieniem:**') + (o.data ? '\n' + block(o.data) : '')];
  if (o.file) {
    delivery.push({ file: o.file.name });
    files.push(new AttachmentBuilder(path.join(FILES_DIR, o.file.stored), { name: o.file.name }));
  }

  const info =
    o.status === 'odebrane'
      ? quote([line(I.check, `**Dziękujemy** za zakupy w **${config.shopName}**!`)])
      : quote([
          line(I.info, '**Zapisz dane** w bezpiecznym miejscu.'),
          line(I.arrows, '**Potwierdź odbiór** lub **zgłoś problem** poniżej!'),
        ]);

  const container = ui.panel({
    title: 'Zamówienie',
    footer: 'Zamówienie',
    blocks: [line(I.cart, `**Zamówienie** ${code('#' + o.number)} **zostało zrealizowane!**`) + '\n' + details(o), delivery, info],
    rows: [clientButtons(o)],
    banner,
  });

  // w tickecie: ping klienta w spoilerze nad kontenerem
  const components = where === 'ticket' ? [ui.text(`||<@${o.clientId}>||`), container] : [container];
  return { components, files, flags: V2, allowedMentions: { users: [o.clientId] } };
}

// Log zamówienia (bez danych zamówienia)
function logPayload(o) {
  const body =
    line(I.cart, `**Zamówienie:** ${code('#' + o.number)}`) +
    '\n' +
    quote([
      line(I.person, `**Klient:** <@${o.clientId}> ${code(o.clientId)}`),
      line(I.person, `**Sprzedawca:** <@${o.sellerId}>`),
      line(I.box, `**Produkt:** ${code(o.product)}`),
      line(I.counter, `**Ilość:** ${code(o.qty)}`),
      line(I.wallet, `**Kwota:** ${code(money(o.amount))}`),
      line(I.card, `**Płatność:** ${code(o.payment)}`),
      line(I.arrows, `**Dostarczono:** ${code(WHERE[o.deliveredIn] || 'Nie — zamknięte PV')}`),
      line(I.info, `**Status:** ${code(STATUS[o.status])}`),
    ]);
  const blocks = [o.clientAvatar ? [{ text: body, thumbnail: o.clientAvatar }] : body];
  if (o.problem) blocks.push(line(I.cross, '**Zgłoszony problem:**') + '\n' + block(o.problem));
  return {
    components: [ui.panel({ title: 'Logi zamówień', footer: 'Logi Zamówień', blocks })],
    flags: V2,
    allowedMentions: { parse: [] },
  };
}

// Alert o problemie (logi + ticket), ping sprzedawcy w spoilerze
function problemPayload(o) {
  const container = ui.panel({
    title: 'Problem z zamówieniem',
    footer: 'Logi Zamówień',
    blocks: [
      line(I.cross, `**Klient** <@${o.clientId}> **zgłosił problem** z zamówieniem ${code('#' + o.number)}`) +
        '\n' +
        quote([line(I.box, `**Produkt:** ${code(o.product)}`), line(I.person, `**Sprzedawca:** <@${o.sellerId}>`)]),
      line(I.pencil, '**Opis:**') + '\n' + block(o.problem),
    ],
  });
  return { components: [ui.text(`||<@${o.sellerId}>||`), container], flags: V2, allowedMentions: { users: [o.sellerId] } };
}

// ───────────── logika ─────────────
// PV klienta, a gdy ma zamknięte — ticket (jeśli jest). Zwraca { m, where } albo null.
async function deliver(client, o) {
  const user = await client.users.fetch(o.clientId).catch(() => null);
  const m = user && (await user.send(clientPayload(o, 'pv')).catch(() => null));
  if (m) return { m, where: 'pv' };
  const ch = o.ticketChannelId && client.channels.cache.get(o.ticketChannelId);
  if (ch) return { m: await ch.send(clientPayload(o, 'ticket')), where: 'ticket' };
  return null;
}

async function sendOrder(client, o) {
  const res = await deliver(client, o);
  if (res) {
    o.deliveredIn = res.where;
    o.message = { channelId: res.m.channelId, messageId: res.m.id };
    if (o.status === 'niedostarczone') o.status = 'wyslane';
  } else if (!o.message) o.status = 'niedostarczone'; // nieudana ponowna wysyłka nie cofa statusu
  save();
  await writeLog(client, o);
  return Boolean(res);
}

function logChannel(client, o) {
  const guild = client.guilds.cache.get(o.guildId);
  return guild?.channels.cache.get(C.logChannelId || config.logChannelId) || null;
}

async function writeLog(client, o) {
  const ch = logChannel(client, o);
  if (!ch) return;
  const old = o.log && (await ch.messages.fetch(o.log.messageId).catch(() => null));
  if (old) return old.edit(logPayload(o)).catch((e) => console.error('Log zamówienia:', e.message));
  const m = await ch.send(logPayload(o)).catch((e) => console.error('Log zamówienia:', e.message));
  if (m) {
    o.log = { channelId: ch.id, messageId: m.id };
    save();
  }
}

function sentReply(o, ok) {
  if (!ok) {
    return ui.error(
      'Zamknięte PV',
      `**Klient** <@${o.clientId}> ma __zablokowane__ **wiadomości prywatne**!`,
      `**Zamówienie** ${code('#' + o.number)} **zapisane**. Gdy klient włączy PV, użyj ${code(`/zamowienie ponow numer:${o.number}`)}`,
      FOOTER,
    );
  }
  const where = o.deliveredIn === 'pv' ? '**na PV**' : '**w tickecie** *(klient ma zamknięte PV)*';
  return {
    components: [
      ui.panel({
        title: 'Zamówienie wysłane',
        footer: FOOTER,
        big: false,
        blocks: [
          quote([
            line(I.check, `**Zamówienie** ${code('#' + o.number)} **wysłane** do <@${o.clientId}> ${where}.`),
            line(I.wallet, `**Kwota:** ${code(money(o.amount))}`),
          ]),
        ],
      }),
    ],
    flags: EPH,
    allowedMentions: { parse: [] },
  };
}

function parseAmount(s) {
  const n = Number(String(s).replace(/\s|zł|pln/gi, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

// Otwiera formularz: z komendy albo z menu ticketu
async function openForm(interaction, ctx, { clientId, ticketChannelId = null, file = null }) {
  const user = await interaction.client.users.fetch(clientId).catch(() => null);
  if (!user || user.bot) {
    return interaction.reply(ui.error('Błędny klient', '**Nie można** wysłać zamówienia do tej osoby!', '**Wybierz** innego klienta.', FOOTER));
  }
  const key = addPending({ clientId, ticketChannelId, file, guildId: interaction.guildId });
  return interaction.showModal(orderModal(key, Boolean(file)));
}

async function submitForm(interaction, key) {
  const p = pending.get(key);
  if (!p) {
    return interaction.reply(ui.error('Formularz wygasł', '**Formularz** jest __nieaktualny__!', '**Użyj** komendy ponownie.', FOOTER));
  }
  const f = (id) => interaction.fields.getTextInputValue(id).trim();
  const qty = Number.parseInt(f('ilosc'), 10);
  const amount = parseAmount(f('kwota'));
  if (!Number.isInteger(qty) || qty < 1 || amount === null) {
    return interaction.reply(
      ui.error('Błędne dane', '**Ilość** lub **kwota** ma __zły format__!', `**Wpisz** np. ilość ${code('1')} i kwotę ${code('18.00')}`, FOOTER),
    );
  }
  pending.delete(key);
  await interaction.deferReply({ flags: EPH });

  const user = await interaction.client.users.fetch(p.clientId);
  db.counter += 1;
  const number = pad(db.counter);

  let file = null;
  if (p.file) {
    const res = await fetch(p.file.url);
    if (!res.ok) throw new Error(`Pobieranie pliku: ${res.status}`);
    fs.mkdirSync(FILES_DIR, { recursive: true });
    const stored = `${number}-${p.file.name}`;
    fs.writeFileSync(path.join(FILES_DIR, stored), Buffer.from(await res.arrayBuffer()));
    file = { name: p.file.name, stored };
  }

  const o = {
    number,
    guildId: p.guildId,
    clientId: p.clientId,
    clientAvatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    sellerId: interaction.user.id,
    product: f('produkt'),
    qty,
    amount,
    payment: f('platnosc'),
    data: f('dane'),
    file,
    ticketChannelId: p.ticketChannelId,
    createdAt: now(),
    status: 'wyslane',
    deliveredIn: null,
    problem: null,
  };
  db.orders[number] = o;

  // statystyki klienta (pod panel klienta)
  const stats = (db.clients[o.clientId] ||= { spent: 0, orders: 0 });
  stats.spent = Math.round((stats.spent + amount) * 100) / 100;
  stats.orders += 1;

  const ok = await sendOrder(interaction.client, o);
  return interaction.editReply(sentReply(o, ok));
}

// ───────────── komendy ─────────────
const commands = [
  new SlashCommandBuilder()
    .setName('zamowienie')
    .setDescription('📦 Zamówienia na PV')
    .addSubcommand((s) =>
      s
        .setName('wyslij')
        .setDescription('📦 Wyślij zamówienie klientowi na PV')
        .addUserOption((o) => o.setName('klient').setDescription('Komu wysłać (w tickecie domyślnie właściciel)'))
        .addAttachmentOption((o) => o.setName('plik').setDescription('Plik z zamówieniem, np. .txt z kontami')),
    )
    .addSubcommand((s) =>
      s
        .setName('ponow')
        .setDescription('🔁 Wyślij zamówienie ponownie')
        .addStringOption((o) => o.setName('numer').setDescription('Numer zamówienia, np. 0001').setRequired(true)),
    ),
].map((c) => c.toJSON());

/**
 * Obsługa interakcji. Zwraca true, jeśli interakcja dotyczyła zamówień.
 * ctx: { isStaff(member), getTicket(channelId) }
 */
async function handle(interaction, ctx) {
  const client = interaction.client;

  if (interaction.isChatInputCommand() && interaction.commandName === 'zamowienie') {
    if (!interaction.inGuild()) return true;
    if (!ctx.isStaff(interaction.member)) {
      await interaction.reply(ui.error('Brak dostępu', '**Tylko obsługa** może wysyłać zamówienia!', null, FOOTER));
      return true;
    }
    const sub = interaction.options.getSubcommand();

    if (sub === 'wyslij') {
      const t = ctx.getTicket(interaction.channelId);
      const clientId = interaction.options.getUser('klient')?.id || t?.ownerId;
      if (!clientId) {
        await interaction.reply(
          ui.error('Brak klienta', '**Nie wybrano** klienta!', `**Podaj** opcję ${code('klient')} albo użyj komendy w tickecie.`, FOOTER),
        );
        return true;
      }
      const att = interaction.options.getAttachment('plik');
      if (att && att.size > C.maxFileMb * 1024 * 1024) {
        await interaction.reply(ui.error('Plik za duży', `**Plik** ma ponad ${code(`${C.maxFileMb} MB`)}!`, '**Wyślij** mniejszy plik.', FOOTER));
        return true;
      }
      const file = att && { url: att.url, name: att.name.replace(/[^\w.\-]/g, '_').slice(0, 80) || 'zamowienie.txt' };
      // ticket jako zapas tylko, gdy klient jest jego właścicielem
      const ticketChannelId = t && t.ownerId === clientId ? interaction.channelId : null;
      await openForm(interaction, ctx, { clientId, ticketChannelId, file });
      return true;
    }

    if (sub === 'ponow') {
      const number = pad(interaction.options.getString('numer').replace(/\D/g, '') || '0');
      const o = db.orders[number];
      if (!o || o.guildId !== interaction.guildId) {
        await interaction.reply(ui.error('Brak zamówienia', `**Nie znaleziono** zamówienia ${code('#' + number)}!`, '**Sprawdź** numer w logach zamówień.', FOOTER));
        return true;
      }
      await interaction.deferReply({ flags: EPH });
      const ok = await sendOrder(client, o);
      await interaction.editReply(sentReply(o, ok));
      return true;
    }
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith('order_modal_')) {
    await submitForm(interaction, interaction.customId.replace('order_modal_', ''));
    return true;
  }

  // przyciski klienta
  if (interaction.isButton() && /^order_(ok|bad)_/.test(interaction.customId)) {
    const [, action, number] = interaction.customId.split('_');
    const o = db.orders[number];
    if (!o) {
      await interaction.reply(ui.error('Brak zamówienia', `**Nie znaleziono** zamówienia ${code('#' + number)}!`, null, FOOTER));
      return true;
    }
    if (interaction.user.id !== o.clientId) {
      await interaction.reply(ui.error('Brak dostępu', '**To nie jest** Twoje zamówienie!', null, FOOTER));
      return true;
    }
    if (action === 'bad') {
      await interaction.showModal(problemModal(number));
      return true;
    }
    if (o.status !== 'odebrane') {
      o.status = 'odebrane';
      o.confirmedAt = now();
      save();
    }
    await interaction.update({ ...clientPayload(o), attachments: [] });
    await writeLog(client, o);
    return true;
  }

  // zgłoszenie problemu
  if (interaction.isModalSubmit() && interaction.customId.startsWith('order_problem_')) {
    const o = db.orders[interaction.customId.replace('order_problem_', '')];
    if (!o || interaction.user.id !== o.clientId) return true;
    o.status = 'problem';
    o.problem = interaction.fields.getTextInputValue('opis').trim();
    save();
    await interaction.update({ ...clientPayload(o), attachments: [] });
    await interaction.followUp({
      components: [
        ui.panel({
          title: 'Zgłoszenie wysłane',
          footer: FOOTER,
          big: false,
          blocks: [quote([line(I.check, '**Problem** został __przekazany__ sprzedawcy.'), line(I.arrows, '**Odpowiedź** dostaniesz wkrótce.')])],
        }),
      ],
      flags: EPH,
    });
    await writeLog(client, o);
    const targets = [logChannel(client, o), o.ticketChannelId && client.channels.cache.get(o.ticketChannelId)].filter(Boolean);
    for (const ch of targets) await ch.send(problemPayload(o)).catch((e) => console.error('Problem zamówienia:', e.message));
    return true;
  }

  return false;
}

// Z menu akcji ticketu: klient = właściciel ticketu
function openFromTicket(interaction, ctx, t) {
  return openForm(interaction, ctx, { clientId: t.ownerId, ticketChannelId: interaction.channelId });
}

module.exports = { commands, handle, openFromTicket, db };
