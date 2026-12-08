// ✅ Legit Check SticExchange
//  • kanał LC: klient wysyła „+rep @exchanger BLIK → PayPal [100,00 PLN]” – wiadomość zostaje na kanale
//  • bot sprawdza format, liczy Legit Checki (statystyki exchangera) i trzyma licznik w nazwie kanału
//  • zły format → wiadomość znika, a bot pokazuje wzór i przykład (podpowiedź znika po chwili)
//  • zrealizowany ticket klienta dostaje podsumowanie „Ticket rozliczony” i zamyka się sam
//  • panel ze WZOREM i PRZYKŁADEM zawsze na dole kanału (/legitcheck panel)

const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, Events } = require('discord.js');
const { isSnowflake, fillTemplate, timestamp } = require('../../utils/helpers');
const { isStaff } = require('../../utils/permissions');
const { fillIcons } = require('../../utils/emojis');
const { resendSticky, rememberSticky } = require('../../utils/sticky');
const f = require('../../utils/format');
const tickets = require('../tickets/service');

const META = { name: 'legitcheck', displayName: 'Legit Check' };
const LC_TEMPLATE = '+rep {exchanger} {from} → {to} [{amount}]';
const ARROW = /\s*(?:->|→|➜|➔|=>|»|>|\bna\b)\s*/i;
const RENAME_EVERY = 5 * 60_000; // Discord: 2 zmiany nazwy kanału na 10 minut

const fill = (ctx, vars) => fillTemplate(ctx.settings.template ?? LC_TEMPLATE, vars);
const pattern = (ctx) => fill(ctx, { exchanger: '@exchanger', from: 'Z CZEGO', to: 'NA CO', amount: 'KWOTA WALUTA' });
const example = (ctx, exchangerId) =>
  fill(ctx, { exchanger: exchangerId ? `<@${exchangerId}>` : '@exchanger', from: 'BLIK', to: 'Litecoin', amount: '150,00 PLN' });

// WZÓR i PRZYKŁAD – osobne cytaty
const howTo = (ctx, exchangerId) => [
  [f.line('olowek', '**__WZÓR__**'), `> \`${pattern(ctx).replace(/`/g, 'ˋ')}\``],
  [f.line('lupa', '**__PRZYKŁAD__**'), `> **${example(ctx, exchangerId)}**`],
];

/** Panel na dole kanału. exchangerId – exchanger z ostatniego LC (do przykładu). */
function renderPanel(ctx, exchangerId) {
  return {
    banner: ctx.settings.banner || undefined,
    allowedMentions: { parse: [] },
    blocks: [fillIcons(ctx.settings.panelText ?? ''), ...howTo(ctx, exchangerId)],
  };
}

// Nazwa metody z wiadomości → metoda z config (po nazwie albo id, bez wielkości liter)
function findMethod(text) {
  const key = String(text ?? '').trim().toLowerCase();
  return (tickets.settings().methods ?? []).find((m) => m.label.toLowerCase() === key || m.id === key) ?? null;
}

// „+rep @exchanger BLIK → PayPal [100 PLN]” → { exchangerId, from, to, amount } albo null
function parse(ctx, message) {
  const keyword = String(ctx.settings.keyword ?? '+rep').toLowerCase();
  const content = message.content.trim();
  if (keyword && !content.toLowerCase().startsWith(keyword)) return null;

  const mention = content.match(/<@!?(\d{17,20})>/);
  if (!mention || mention[1] === message.author.id) return null;
  if (message.mentions.users.get(mention[1])?.bot) return null;

  const rest = content.slice(keyword.length).replace(mention[0], '').trim();
  const bracket = rest.indexOf('[');
  if (bracket < 0) return null;
  const amount = rest.match(/\[([^\]]+)\]/)?.[1]?.trim();
  const [from, to] = rest
    .slice(0, bracket)
    .split(ARROW)
    .map((s) => s.trim());
  if (!from || !to || !amount) return null;
  return { exchangerId: mention[1], from: findMethod(from)?.label ?? from, to: findMethod(to)?.label ?? to, amount };
}

async function rejectMessage(ctx, message) {
  await message.delete().catch(() => {});
  const seconds = Math.max(5, Number(ctx.settings.invalidDeleteSeconds) || 15);
  const hint = await ctx.ui
    .send(message.channel, {
      mention: `${message.author}`,
      allowedMentions: { users: [message.author.id] },
      blocks: [
        [f.title('ostrzezenie', 'Ups, zły format!'), f.line('strzalka', 'Twoja wiadomość zniknęła – Legit Check musi wyglądać tak:')],
        ...howTo(ctx),
        f.note('klepsydra', `Ta wiadomość zniknie ${timestamp(Date.now() + seconds * 1000, 'R')}.`),
      ],
    })
    .catch(() => null);
  if (hint) setTimeout(() => hint.delete().catch(() => {}), seconds * 1000);
}

// ── Licznik w nazwie kanału ──────────────────────────────────
// Najwyżej jedna zmiana na 5 minut; kolejne LC w tym czasie trafią do nazwy przy następnej zmianie.
const renames = new Map(); // channelId → { last, timer }
const counterKey = (guildId) => `counter:${guildId}`;
const startCount = (ctx) => Math.max(0, Math.floor(Number(ctx.settings.startCount) || 0));
const currentCount = (ctx, guildId) => ctx.db.get(counterKey(guildId), startCount(ctx));

function scheduleRename(ctx, channel) {
  const template = ctx.settings.channelName;
  if (!template || !channel?.setName) return;
  const state = renames.get(channel.id) ?? { last: 0, timer: null };
  renames.set(channel.id, state);
  if (state.timer) return; // zmiana już zaplanowana – weźmie najnowszy licznik
  const wait = Math.max(0, state.last + RENAME_EVERY - Date.now());
  state.timer = setTimeout(async () => {
    state.timer = null;
    state.last = Date.now();
    const name = fillTemplate(template, { count: currentCount(ctx, channel.guild.id) }).slice(0, 100);
    if (channel.name !== name) await channel.setName(name, 'Licznik Legit Checków').catch((e) => ctx.logger.warn(`Nazwa kanału LC: ${e.message}`));
  }, wait);
  state.timer.unref?.();
}

async function handleMessage(ctx, message) {
  if (!message.guild || message.author.bot || message.channelId !== ctx.settings.channelId) return;
  if (isStaff(message.member)) return; // exchangerzy mogą pisać na kanale normalnie

  const lc = parse(ctx, message);
  if (!lc) return rejectMessage(ctx, message);

  const { guild } = message;
  const number = ctx.db.update(counterKey(guild.id), (n) => n + 1, startCount(ctx));
  tickets.addStaffStat(guild.id, lc.exchangerId, (s) => ({ ...s, lc: s.lc + 1 }));
  const ticket = tickets.completedTicketOf(guild.id, message.author.id);
  ctx.db.set(`lc:${guild.id}:${number}`, {
    number,
    userId: message.author.id,
    ...lc,
    code: ticket?.code ?? null,
    messageId: message.id,
    url: message.url,
    createdAt: Date.now(),
  });

  // Zrealizowany ticket klienta → „Ticket rozliczony” (+ zamknięcie)
  await tickets.settleAfterLegitCheck(message.client, guild.id, message.author.id, { number, url: message.url });
  scheduleRename(ctx, message.channel);

  if (ctx.settings.stickyPanel !== false && ctx.db.get(`sticky:${message.channelId}`, null)) {
    await resendSticky(message.channel, ctx.db, (ch) => ctx.ui.send(ch, renderPanel(ctx, lc.exchangerId)));
  }
}

const command = {
  data: new SlashCommandBuilder()
    .setName('legitcheck')
    .setDescription('Legit Check')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel ze wzorem Legit Checka na ten kanał')),

  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const message = await ctx.ui.send(interaction.channel, renderPanel(ctx));
    rememberSticky(ctx.db, message);
    if (interaction.channelId === ctx.settings.channelId) scheduleRename(ctx, interaction.channel);
    await ctx.ui.reply(interaction, { content: f.line('tak', 'Panel Legit Checka został wysłany.') });
  },
};

module.exports = {
  name: META.name,
  displayName: META.displayName,
  intents: ['GuildMessages', 'MessageContent'],
  commands: [command],
  events: [{ name: Events.MessageCreate, execute: handleMessage }],

  init(ctx) {
    if (!isSnowflake(ctx.settings.channelId)) ctx.logger.warn('Nie ustawiono kanału Legit Check (legitcheck.channelId).');
  },

  renderPanel,
  parse,
};
