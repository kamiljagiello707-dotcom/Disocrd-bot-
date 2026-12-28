// 🔮 Aurabot︲ustawienia bota (wspólne dla wszystkich serwerów). Wygląd i teksty każdego serwera siedzą w bazie i zmienia się je w /panel_bota.
const env = process.env;
module.exports = {
  name: 'Aurabot',
  mark: '™',
  emoji: '🔮',
  color: '#8B5CF6',
  slogan: 'Opisz serwer, resztę zrobi AI',
  timezone: 'Europe/Warsaw',
  currency: 'PLN',
  dbName: env.MONGODB_DB || 'aurabot',
  ownerId: env.OWNER_ID || '',
  supportGuildId: env.SUPPORT_GUILD_ID || '',
  supportUrl: /^https:\/\//.test(env.SUPPORT_URL || '') ? env.SUPPORT_URL : '',
  ai: {
    klucz: env.ANTHROPIC_API_KEY || '',
    model: env.AI_MODEL || 'claude-opus-5-6',
    naRaz: 4, // tyle zapytań do AI leci jednocześnie
    dziennie: Number(env.AI_LIMIT_DZIENNY ?? 300) || 0, // na wszystkie serwery razem, 0 = bez limitu
    // na jeden serwer dziennie: teksty = panele i poprawki, serwery = całe projekty, asystent = pytania osób z serwera
    limit: { zwykly: { teksty: 30, serwery: 6, asystent: 40 }, premium: { teksty: 150, serwery: 20, asystent: 500 } },
  },
  kopie: { zwykly: 3, premium: 10 },
  usunPoDniach: 30, // bot wyrzucony z serwera → po tylu dniach dane tego serwera znikają z bazy
  status: ['{serwery} serwerów z aurą', '/caly_design︲opisz i gotowe', '/server_design︲nowy serwer w minutę', '/panel_bota︲wszystkie funkcje'],
};
