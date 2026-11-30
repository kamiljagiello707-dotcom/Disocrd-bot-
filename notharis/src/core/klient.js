// 🌙 Notharis Studio ︲ klient Discord
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const S = config.sep;
const SHOP = config.shopName;
// logo w nagłówkach (zwykła emotka – w ramce kodu custom emotki się nie wyświetlają)
const LOGO = config.logo || '🌙';
const V2 = MessageFlags.IsComponentsV2;
// nazwy kanałów w stylu AquaCode: e→ε, i→ı (polskie litery zostają), słowa łączone „·”
const NK = () => config.nazwyKanalow || { marka: SHOP, litery: {} };
const stylKanalu = (s) => [...String(s)].map((c) => NK().litery?.[c] ?? c).join('');
const nazwaKategorii = (nazwa) => `« ${LOGO} ˈ ${NK().marka} • ${stylKanalu(nazwa)}`;
const nazwaKanalu = (emoji, nazwa) => `││${emoji}•${stylKanalu(String(nazwa).toLowerCase()).replace(/[\s-]+/g, '·')}`;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMessageReactions],
  // reakcje pod starymi wiadomościami („Czy jesteśmy legit?”) – bez tego Discord ich nie zgłasza
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0,
    // mały cache członków – bez niego wiadomości nie mają msg.member (rola zespołu na legit/ticketach)
    GuildMemberManager: { maxSize: 500, keepOverLimit: (m) => m.id === m.client.user.id },
    UserManager: { maxSize: 0, keepOverLimit: (u) => u.id === u.client.user.id },
    PresenceManager: 0,
    ReactionManager: 0,
    GuildEmojiManager: 0,
    GuildStickerManager: 0,
    VoiceStateManager: 0,
    ThreadManager: 0,
    GuildScheduledEventManager: 0,
    StageInstanceManager: 0,
    AutoModerationRuleManager: 0,
    GuildInviteManager: 0,
    GuildBanManager: 0,
  }),
});

Object.assign(global, { S, SHOP, LOGO, V2, EPH, client, stylKanalu, nazwaKategorii, nazwaKanalu });
