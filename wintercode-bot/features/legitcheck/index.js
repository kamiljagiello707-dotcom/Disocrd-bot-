// ✅ Legit Check
//  • kanał LC: klient wysyła wiadomość wg wzoru, np. „+rep @wykonawca | Bot Discord | 150 zł”
//  • bot usuwa wiadomość klienta i wysyła ją w formie karty Legit Checka (z numerem)
//  • zły format → bot pokazuje poprawny wzór (podpowiedź znika po chwili)
//  • zrealizowany ticket klienta zamyka się automatycznie
//  • /legitcheck panel – panel z instrukcją (zawsze na dole kanału przy stickyPanel)

const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, Events } = require('discord.js');
const { isSnowflake, fillTemplate, timestamp } = require('../../utils/helpers');
const { isStaff } = require('../../utils/permissions');
const { fillIcons } = require('../../utils/emojis');
const { resendSticky, rememberSticky } = require('../../utils/sticky');
const f = require('../../utils/format');

const META = { name: 'legitcheck', displayName: 'Legit Check' };
const IMAGE = /\.(png|jpe?g|gif|webp)$/i;

function exampleTemplate(ctx) {
  return fillTemplate(ctx.settings.template ?? '+rep {seller} | {product} | {price}', {
    seller: '@wykonawca',
    product: 'Bot Discord',
    price: '150 zł',
  });
}

function renderPanel(ctx) {
  return {
    banner: ctx.settings.banner || undefined,
    blocks: [
      fillIcons(ctx.settings.panelText ?? ''),
      [f.title('olowek', 'Wzór Legit Checka'), '```', exampleTemplate(ctx), '```'],
    ],
  };
}

// „+rep @wykonawca | usługa | kwota” → { sellerId, product, price } albo null
function parse(ctx, message) {
  const keyword = String(ctx.settings.keyword ?? '+rep').toLowerCase();
  const content = message.content.trim();
  if (keyword && !content.toLowerCase().startsWith(keyword)) return null;

  const mention = content.match(/<@!?(\d{17,20})>/);
  if (!mention || mention[1] === message.author.id) return null;
  const seller = message.mentions.users.get(mention[1]);
  if (seller?.bot) return null;

  const rest = content
    .slice(keyword.length)
    .replace(mention[0], '')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!rest.length) return null;
  return { sellerId: mention[1], product: rest[0], price: rest[1] ?? '' };
}

async function rejectMessage(ctx, message) {
  await message.delete().catch(() => {});
  const hint = await ctx.ui
    .send(message.channel, {
      mention: `${message.author}`,
      allowedMentions: { users: [message.author.id] },
      blocks: [
        [
          f.title('ostrzezenie', 'Nieprawidłowy Legit Check'),
          f.line('strzalka', '**Wyślij** Legit Checka według __wzoru__ poniżej:'),
          '```',
          exampleTemplate(ctx),
          '```',
          f.line('info', 'Wzór z Twoimi danymi znajdziesz w swoim **tickecie** po realizacji zamówienia.'),
        ],
      ],
    })
    .catch(() => null);
  const seconds = Math.max(5, Number(ctx.settings.invalidDeleteSeconds) || 15);
  if (hint) setTimeout(() => hint.delete().catch(() => {}), seconds * 1000);
}

async function handleMessage(ctx, message) {
  if (!message.guild || message.author.bot || message.channelId !== ctx.settings.channelId) return;
  if (isStaff(message.member)) return; // obsługa może pisać na kanale normalnie

  const lc = parse(ctx, message);
  if (!lc) return rejectMessage(ctx, message);

  const number = ctx.db.update(`counter:${message.guild.id}`, (n) => n + 1, 0);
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
          f.field('korona', 'Wykonawca', `<@${lc.sellerId}>`, { raw: true }),
          f.field('paczka', 'Usługa', lc.product),
          lc.price ? f.field('pieniadze', 'Kwota', lc.price) : null,
          f.field('kalendarz', 'Data', timestamp(message.createdTimestamp, 'f'), { raw: true }),
        ],
      },
      images.length ? { gallery: images } : null,
    ],
  });
  ctx.db.set(`lc:${message.guild.id}:${number}`, {
    number,
    userId: message.author.id,
    ...lc,
    messageId: card.id,
    createdAt: Date.now(),
  });
  if (ctx.settings.deleteOriginal !== false) await message.delete().catch(() => {});

  // Zrealizowany ticket klienta → automatyczne zamknięcie
  if (message.client.registry.features.has('tickets')) {
    const tickets = require('../tickets/service');
    await tickets.closeAfterLegitCheck(message.client, message.guild.id, message.author.id, { number, url: card.url });
  }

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
