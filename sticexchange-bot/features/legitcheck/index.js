// ✅ Legit Check SticExchange
//  • kanał LC: klient wysyła „+rep @exchanger BLIK → PayPal [100 PLN]”
//  • bot usuwa wiadomość i publikuje kartę Legit Checka (numer, avatar, ikonki metod, ID transakcji)
//  • zły format → wzór i przykład (podpowiedź znika po chwili)
//  • zrealizowany ticket klienta dostaje podsumowanie „Ticket rozliczony” i zamyka się sam
//  • /legitcheck panel – panel z instrukcją (zawsze na dole kanału przy stickyPanel)

const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, Events } = require('discord.js');
const { isSnowflake, fillTemplate, timestamp } = require('../../utils/helpers');
const { isStaff } = require('../../utils/permissions');
const { fillIcons } = require('../../utils/emojis');
const { resendSticky, rememberSticky } = require('../../utils/sticky');
const f = require('../../utils/format');
const tickets = require('../tickets/service');

const META = { name: 'legitcheck', displayName: 'Legit Check' };
const IMAGE = /\.(png|jpe?g|gif|webp)$/i;
const LC_TEMPLATE = '+rep {exchanger} {from} → {to} [{amount}]';
const ARROW = /\s*(?:->|→|➜|=>|»|>|\bna\b)\s*/i;

const fill = (ctx, vars) => fillTemplate(ctx.settings.template ?? LC_TEMPLATE, vars);
const pattern = (ctx) => fill(ctx, { exchanger: '@exchanger', from: 'Co wysłałeś', to: 'Co dostałeś', amount: 'Kwota' });
const example = (ctx) => fill(ctx, { exchanger: '@Drax', from: 'BLIK', to: 'PayPal', amount: '100 PLN' });

const howTo = (ctx) => [f.field('olowek', 'Wzór', pattern(ctx)), f.field('strzalka', 'Przykład', example(ctx))];

function renderPanel(ctx) {
  return {
    banner: ctx.settings.banner || undefined,
    blocks: [fillIcons(ctx.settings.panelText ?? ''), [f.title('lista', 'Jak wystawić Legit Checka?'), ...howTo(ctx)]],
  };
}

// Nazwa metody z wiadomości → metoda z config (po nazwie albo id, bez wielkości liter)
function findMethod(text) {
  const key = String(text ?? '').trim().toLowerCase();
  return (tickets.settings().methods ?? []).find((m) => m.label.toLowerCase() === key || m.id === key) ?? null;
}
const side = (text) => {
  const m = findMethod(text);
  return m ? tickets.methodText(m.id) : `**${text}**`;
};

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
        [f.title('ostrzezenie', 'Ups, zły format!'), f.line('strzalka', 'Legit Check musi wyglądać tak:'), ...howTo(ctx)],
        f.note('klepsydra', `Ta wiadomość zniknie ${timestamp(Date.now() + seconds * 1000, 'R')}.`),
      ],
    })
    .catch(() => null);
  if (hint) setTimeout(() => hint.delete().catch(() => {}), seconds * 1000);
}

async function handleMessage(ctx, message) {
  if (!message.guild || message.author.bot || message.channelId !== ctx.settings.channelId) return;
  if (isStaff(message.member)) return; // exchangerzy mogą pisać na kanale normalnie

  const lc = parse(ctx, message);
  if (!lc) return rejectMessage(ctx, message);

  const { guild } = message;
  const number = ctx.db.update(`counter:${guild.id}`, (n) => n + 1, 0);
  const stats = tickets.addStaffStat(guild.id, lc.exchangerId, (s) => ({ ...s, lc: s.lc + 1 }));
  const ticket = tickets.completedTicketOf(guild.id, message.author.id);
  const images = [...message.attachments.values()]
    .filter((a) => IMAGE.test(a.name ?? ''))
    .slice(0, 4)
    .map((a, i) => ({ url: a.url, name: `lc-${number}-${i + 1}${a.name.match(IMAGE)[0]}` }));

  const card = await ctx.ui.send(message.channel, {
    allowedMentions: { parse: [] },
    banner: ctx.settings.banner || undefined,
    blocks: [
      {
        thumbnail: message.author.displayAvatarURL({ extension: 'png', size: 256 }),
        text: [
          f.title('legit_check', `Legit Check #${number}`),
          f.field('osoba', 'Klient', `${message.author}`, { raw: true }),
          f.field('korona', 'Exchanger', `<@${lc.exchangerId}>`, { raw: true }),
          f.field('strzalki', 'Wymiana', `${side(lc.from)} ${f.icon('strzalka')} ${side(lc.to)}`, { raw: true }),
          f.field('procent', 'Kwota', lc.amount),
          ticket ? f.field('paragon', 'Transakcja', ticket.code) : null,
          f.field('kalendarz', 'Data', timestamp(message.createdTimestamp, 'f'), { raw: true }),
        ],
      },
      images.length ? { gallery: images } : null,
      f.note('serce', `Dzięki, ${message.author}! To już **${stats.lc}.** Legit Check dla <@${lc.exchangerId}>.`),
    ],
  });
  ctx.db.set(`lc:${guild.id}:${number}`, {
    number,
    userId: message.author.id,
    ...lc,
    code: ticket?.code ?? null,
    messageId: card.id,
    createdAt: Date.now(),
  });
  if (ctx.settings.deleteOriginal !== false) await message.delete().catch(() => {});

  // Zrealizowany ticket klienta → „Ticket rozliczony” (+ zamknięcie)
  await tickets.settleAfterLegitCheck(message.client, guild.id, message.author.id, { number, url: card.url });

  if (ctx.settings.stickyPanel !== false && ctx.db.get(`sticky:${message.channelId}`, null)) {
    await resendSticky(message.channel, ctx.db, (ch) => ctx.ui.send(ch, renderPanel(ctx)));
  }
}

const command = {
  data: new SlashCommandBuilder()
    .setName('legitcheck')
    .setDescription('Legit Check')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel z instrukcją Legit Checka na ten kanał')),

  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const message = await ctx.ui.send(interaction.channel, renderPanel(ctx));
    rememberSticky(ctx.db, message);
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
