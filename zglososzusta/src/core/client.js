// klient Discord z małym zużyciem pamięci
const { Client, GatewayIntentBits, Options } = require('./lib');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0,
    // mały cache członków – dzięki niemu wiadomości mają msg.member (role obsługi w ticketach)
    GuildMemberManager: { maxSize: 500, keepOverLimit: (m) => m.id === m.client.user.id },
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

module.exports = client;
