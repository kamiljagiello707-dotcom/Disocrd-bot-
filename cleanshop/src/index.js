require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
  REST,
  Routes,
  AttachmentBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
} = require('discord.js');
const config = require('./config');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const S = config.sep;
const E = config.emojis;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;
const VERIFY_ID = 'cleanshop_verify';

// ───────────── pomocnicze ─────────────
const now = () => Math.floor(Date.now() / 1000);
const isId = (id) => /^\d{17,20}$/.test(String(id || ''));

// pogrubione litery (𝗔𝗕𝗖), wyglądają jak na wzorze także w bloku kodu
function bold(s) {
  return [...s]
    .map((ch) => {
      const c = ch.codePointAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(0x1d5d4 + c - 65);
      if (c >= 97 && c <= 122) return String.fromCodePoint(0x1d5ee + c - 97);
      if (c >= 48 && c <= 57) return String.fromCodePoint(0x1d7ec + c - 48);
      return ch;
    })
    .join('');
}

const BANNER_PATH = path.join(__dirname, '..', config.bannerFile || '');
const hasBannerFile = () => !config.bannerUrl && config.bannerFile && fs.existsSync(BANNER_PATH);
const bannerFiles = () => (hasBannerFile() ? [new AttachmentBuilder(BANNER_PATH, { name: 'banner.png' })] : []);
const bannerSrc = () => config.bannerUrl || (hasBannerFile() ? 'attachment://banner.png' : null);

const text = (c) => new TextDisplayBuilder().setContent(c);
const sep = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const header = (title) =>
  text('```\n' + `${config.brandEmoji} ${S} ${bold(config.shopName.toUpperCase())}™  ✖\n\n${bold(title.toUpperCase())}` + '\n```');
const footer = (what) => text(`-# ${config.brandEmoji} © ${new Date().getFullYear()} ${config.shopName}™ × ${what}`);

// krótka odpowiedź widoczna tylko dla klikającego
function notice(title, msg, color = config.color) {
  const c = new ContainerBuilder()
    .setAccentColor(color)
    .addTextDisplayComponents(header(title))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(msg));
  return { components: [c], flags: EPH };
}

async function sendLog(guild, container) {
  if (!isId(config.logChannelId)) return;
  const ch = guild.channels.cache.get(config.logChannelId);
  if (ch) await ch.send({ components: [container], flags: V2 }).catch((e) => console.error('Log:', e.message));
}

// ───────────── panel weryfikacji ─────────────
function buildPanel() {
  const button = new ButtonBuilder()
    .setCustomId(VERIFY_ID)
    .setLabel(config.buttonLabel.slice(0, 80))
    .setEmoji(E.button)
    .setStyle(ButtonStyle[config.buttonStyle] || ButtonStyle.Secondary);

  const c = new ContainerBuilder()
    .setAccentColor(config.color)
    .addTextDisplayComponents(header('Weryfikacja'))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(
      text(
        `> ${E.hello} ${S} **Hej!** Kliknij przycisk __**poniżej**__, aby się __zweryfikować__! ` +
          `Dzięki temu **odblokujesz** pełny dostęp __**do wszystkich**__ kanałów serwera!`,
      ),
      text(`> -# ${E.psst} ${S} **pssst!** Nie __sprzedamy__ cię jako membersa / __nie dodamy__ cię na żaden inny serwer!`),
    )
    .addSeparatorComponents(sep())
    .addActionRowComponents(new ActionRowBuilder().addComponents(button));

  const src = bannerSrc();
  if (src) {
    c.addSeparatorComponents(sep()).addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(src).setDescription(`${config.shopName} × Weryfikacja`)),
    );
  }
  c.addSeparatorComponents(sep()).addTextDisplayComponents(footer('Weryfikacja'));

  return { components: [c], files: bannerFiles(), flags: V2 };
}

// ───────────── kliknięcie przycisku ─────────────
async function verify(interaction) {
  const { guild, member, user } = interaction;
  const role = isId(config.verifiedRoleId) ? guild.roles.cache.get(config.verifiedRoleId) : null;

  if (!role) {
    console.error('Brak roli weryfikacji – ustaw verifiedRoleId w src/config.js');
    return interaction.reply(notice('Błąd', `> ❌ ${S} Weryfikacja nie jest jeszcze skonfigurowana. Zgłoś to administracji!`, config.colorError));
  }
  if (member.roles.cache.has(role.id)) {
    return interaction.reply(notice('Weryfikacja', `> ${E.button} ${S} Jesteś już **zweryfikowany**! Wszystkie kanały stoją przed Tobą otworem.`));
  }

  const minAge = Number(config.minAccountAgeDays) || 0;
  const readyAt = Math.floor((user.createdTimestamp + minAge * 86400000) / 1000);
  if (minAge > 0 && readyAt > now()) {
    await interaction.reply(
      notice(
        'Za młode konto',
        `> ⏳ ${S} Twoje konto jest za **młode**, żeby się zweryfikować.\n> 📅 ${S} Spróbuj ponownie <t:${readyAt}:R>.`,
        config.colorError,
      ),
    );
    return sendLog(
      guild,
      new ContainerBuilder()
        .setAccentColor(config.colorError)
        .addTextDisplayComponents(header('Odrzucono'))
        .addSeparatorComponents(sep())
        .addTextDisplayComponents(
          text(
            `> 👤 ${S} **Użytkownik:** ${user} \`(${user.id})\`\n` +
              `> 📅 ${S} **Konto założone:** <t:${Math.floor(user.createdTimestamp / 1000)}:R>\n` +
              `> ⏳ ${S} **Powód:** konto młodsze niż \`${minAge} dni\``,
          ),
        ),
    );
  }

  try {
    await member.roles.add(role, 'Weryfikacja CleanShop');
    if (isId(config.unverifiedRoleId) && member.roles.cache.has(config.unverifiedRoleId)) {
      await member.roles.remove(config.unverifiedRoleId, 'Weryfikacja CleanShop').catch(() => {});
    }
  } catch (e) {
    console.error('Nie udało się nadać roli:', e.message);
    return interaction.reply(
      notice('Błąd', `> ❌ ${S} Nie mogę nadać roli. Rola bota musi być **wyżej** niż ${role} – zgłoś to administracji!`, config.colorError),
    );
  }

  await interaction.reply(
    notice(
      'Zweryfikowano',
      `> ${E.button} ${S} **Gotowe!** Otrzymujesz rolę ${role}.\n` +
        `> ${config.brandEmoji} ${S} Miłych zakupów w **${config.shopName}™**!`,
      config.colorSuccess,
    ),
  );

  await sendLog(
    guild,
    new ContainerBuilder()
      .setAccentColor(config.colorSuccess)
      .addTextDisplayComponents(header('Nowa weryfikacja'))
      .addSeparatorComponents(sep())
      .addTextDisplayComponents(
        text(
          `> 👤 ${S} **Użytkownik:** ${user} \`(${user.id})\`\n` +
            `> 📅 ${S} **Konto założone:** <t:${Math.floor(user.createdTimestamp / 1000)}:R>\n` +
            `> 🕒 ${S} **Zweryfikowano:** <t:${now()}:f>`,
        ),
      ),
  );
}

// ───────────── komendy ─────────────
const commands = [
  new SlashCommandBuilder()
    .setName('weryfikacja')
    .setDescription('🫧 Wysyła panel weryfikacji CleanShop')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((o) =>
      o.setName('kanal').setDescription('Gdzie wysłać panel (domyślnie ten kanał)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    ),
].map((c) => c.toJSON());

client.once('ready', async () => {
  console.log(`${config.brandEmoji} ${config.shopName} ${S} Zalogowano jako ${client.user.tag}`);
  client.user.setActivity(`${config.brandEmoji} ${S} ${config.shopName} weryfikacja`);
  if (!isId(config.verifiedRoleId)) console.warn('⚠️  Ustaw verifiedRoleId w src/config.js, inaczej weryfikacja nie zadziała!');
  try {
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
    const appId = process.env.CLIENT_ID || client.user.id;
    const route = process.env.GUILD_ID ? Routes.applicationGuildCommands(appId, process.env.GUILD_ID) : Routes.applicationCommands(appId);
    await rest.put(route, { body: commands });
    console.log('Komendy zarejestrowane');
  } catch (e) {
    console.error('Błąd rejestracji komend:', e);
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (!interaction.inGuild()) return;

    if (interaction.isChatInputCommand() && interaction.commandName === 'weryfikacja') {
      const channel = interaction.options.getChannel('kanal') || interaction.channel;
      await channel.send(buildPanel());
      return interaction.reply(notice('Weryfikacja', `> ${E.button} ${S} Panel weryfikacji wysłany na ${channel}!`, config.colorSuccess));
    }

    if (interaction.isButton() && interaction.customId === VERIFY_ID) return verify(interaction);
  } catch (err) {
    console.error(err);
    const payload = notice('Błąd', `> ❌ ${S} Coś poszło nie tak. Spróbuj ponownie.`, config.colorError);
    if (interaction.deferred || interaction.replied) interaction.followUp(payload).catch(() => {});
    else interaction.reply?.(payload).catch(() => {});
  }
});

client.login(process.env.TOKEN);

module.exports = { buildPanel, verify, notice };
