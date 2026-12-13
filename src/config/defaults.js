// Domyślne wartości nowej konfiguracji serwera. Nie ma tu żadnych prawdziwych kursów,
// platform ani metod płatności – administrator dodaje je komendami (/platforma, /metoda, /kurs, /prowizja).

module.exports = {
  branding: {
    name: 'EXCHANGE',
    emoji: '❄️',
    color: 0x38bdf8,
    bannerUrl: '',
    footer: 'Exchange Shop ︲ WinterCode × monkey',
  },
  ranks: [
    { name: 'Nowy klient', emoji: '❄️', minExchanges: 0, minVolume: 0, roleId: null },
    { name: 'Klient', emoji: '🧊', minExchanges: 1, minVolume: 0, roleId: null },
    { name: 'Stały klient', emoji: '☃️', minExchanges: 5, minVolume: 50000, roleId: null },
    { name: 'VIP', emoji: '💎', minExchanges: 20, minVolume: 500000, roleId: null },
    { name: 'Legenda', emoji: '👑', minExchanges: 50, minVolume: 2000000, roleId: null },
  ],
  settings: {
    maxOpenTickets: 1,
    maxOpenExchanges: 2,
    dailyReportTime: '23:55',
    reviewCooldownHours: 24,
    closeDelaySeconds: 5,
    rulesText:
      '**1.** Szanuj innych użytkowników i obsługę.\n' +
      '**2.** Wymiany realizujemy wyłącznie przez oficjalne zgłoszenia na serwerze.\n' +
      '**3.** Nigdy nie podajemy i nie prosimy o hasła, tokeny ani dane logowania.\n' +
      '**4.** Próby oszustwa kończą się wpisem na blacklistę.\n' +
      '**5.** Obsługa ma ostatnie słowo w sprawach spornych.\n\n' +
      '*Treść regulaminu zmienisz komendą* `/admin regulamin`.',
    antiSpam: { enabled: true, maxMessages: 6, intervalSeconds: 8, maxMentions: 5, timeoutMinutes: 5 },
    levels: { enabled: true, xpMin: 8, xpMax: 16, cooldownSeconds: 45 },
    welcomeEnabled: true,
    recruitmentPositions: 'Obsługa wymian, Middleman, Support',
  },
  reactionPanel: {
    title: 'ZAZNACZ REAKCJE',
    description: 'Zaznacz reakcję i pokaż, jak oceniasz nasz serwer!',
    options: [
      { emoji: '✅', label: 'Polecam' },
      { emoji: '❄️', label: 'Szybka obsługa' },
      { emoji: '💎', label: 'Najlepsze kursy' },
      { emoji: '🔥', label: 'Wrócę na pewno' },
    ],
  },
};
