// Struktura serwera tworzona przez /setup. Klucze (np. "commissionList") są zapisywane
// w GuildConfig.channels – po /setup możesz zmieniać kanały komendą /admin kanal.
// mode: readonly = wszyscy widzą, tylko bot pisze; chat = wszyscy piszą; staff = tylko obsługa; admin = tylko administracja.

const categories = [
  { key: 'catLobby', name: '👋 ━ LOBBY' },
  { key: 'catExchange', name: '💱 ━ EXCHANGE' },
  { key: 'catSupport', name: '🎄 ━ POMOC' },
  { key: 'catTrust', name: '✅ ━ ZAUFANIE' },
  { key: 'catEvents', name: '🎉 ━ EVENTY' },
  { key: 'catSecurity', name: '🛡️ ━ BEZPIECZEŃSTWO' },
  { key: 'catCommunity', name: '💬 ━ COMMUNITY' },
  { key: 'catStaff', name: '🔒 ━ ADMINISTRACJA', mode: 'staff' },
  // prywatne kanały tworzone przez bota
  { key: 'catExchanges', name: '💱 ━ AKTYWNE WYMIANY', mode: 'staff' },
  { key: 'catTickets', name: '🎫 ━ TICKETY', mode: 'staff' },
  { key: 'catMiddleman', name: '🤝 ━ MIDDLEMAN', mode: 'staff' },
];

const channels = {
  welcome: { name: '👋・nowi', category: 'catLobby', mode: 'readonly', label: 'Powitania' },
  rules: { name: '📜・regulamin', category: 'catLobby', mode: 'readonly', label: 'Regulamin' },
  invites: { name: '📩・zaproszenia', category: 'catLobby', mode: 'readonly', label: 'Zaproszenia' },

  exchange: { name: '💱・wymiana', category: 'catExchange', mode: 'readonly', label: 'Panel wymiany' },
  commissionList: { name: '❄️・lista-prowizji', category: 'catExchange', mode: 'readonly', label: 'Lista prowizji' },
  commissionCalc: { name: '🏔️・oblicz-prowizje', category: 'catExchange', mode: 'readonly', label: 'Kalkulator prowizji' },
  clientPanel: { name: '🚠・panel-klienta', category: 'catExchange', mode: 'readonly', label: 'Panel klienta' },
  addData: { name: '☃️・dodaj-dane', category: 'catExchange', mode: 'readonly', label: 'Dodaj dane' },
  discounts: { name: '🚀・zniżki', category: 'catExchange', mode: 'readonly', label: 'Zniżki' },

  ticket: { name: '🎄・stwórz-ticket', category: 'catSupport', mode: 'readonly', label: 'Tickety' },
  middleman: { name: '🎄・stwórz-middleman', category: 'catSupport', mode: 'readonly', label: 'Middleman' },
  recruitment: { name: '🎄・rekrutacja', category: 'catSupport', mode: 'readonly', label: 'Rekrutacja' },

  legitChecks: { name: '✅・legit-checks', category: 'catTrust', mode: 'readonly', label: 'Legit checki' },
  reviews: { name: '🌟・opinie-klientów', category: 'catTrust', mode: 'readonly', label: 'Opinie' },
  reactions: { name: '📌・zaznacz-reakcje', category: 'catTrust', mode: 'readonly', label: 'Panel reakcji' },
  dailyLc: { name: '🔥・dzienne-lc', category: 'catTrust', mode: 'readonly', label: 'Raport dzienny' },
  exchangesFeed: { name: '💰・wymiany-klientów', category: 'catTrust', mode: 'readonly', label: 'Wymiany klientów' },

  eventMain: { name: '🚠・event-glowny-panel', category: 'catEvents', mode: 'readonly', label: 'Eventy' },
  tasks: { name: '🎅・zadania', category: 'catEvents', mode: 'readonly', label: 'Zadania' },
  hunt: { name: '🦌・polowanie', category: 'catEvents', mode: 'readonly', label: 'Polowanie' },
  calendar: { name: '❄️・kalendarz', category: 'catEvents', mode: 'readonly', label: 'Kalendarz' },
  happyHour: { name: '🗓️・happy-hour', category: 'catEvents', mode: 'readonly', label: 'Happy Hour' },
  payouts: { name: '💰・wypłaty', category: 'catEvents', mode: 'admin', label: 'Wypłaty (administracja)' },

  blacklist: { name: '🚨・blacklista', category: 'catSecurity', mode: 'readonly', label: 'Blacklista' },
  scammers: { name: '🚫・oszuści', category: 'catSecurity', mode: 'readonly', label: 'Oszuści' },

  chat: { name: '☃️・chat', category: 'catCommunity', mode: 'chat', label: 'Chat' },

  logs: { name: '📁・logi', category: 'catStaff', mode: 'staff', label: 'Logi administracji' },
  staffQueue: { name: '📥・zgłoszenia', category: 'catStaff', mode: 'staff', label: 'Zgłoszenia dla obsługi' },
};

const roles = {
  admin: { name: '👑 Administracja', color: 0xfacc15, label: 'Administracja' },
  exchanger: { name: '💱 Obsługa wymian', color: 0x38bdf8, label: 'Obsługa wymian' },
  middleman: { name: '🤝 Middleman', color: 0x7dd3fc, label: 'Middleman' },
  support: { name: '🛟 Support', color: 0xa78bfa, label: 'Support (tickety)' },
  verified: { name: '❄️ Zweryfikowany', color: 0xe0f2fe, label: 'Po akceptacji regulaminu' },
  client: { name: '💎 Klient', color: 0x60a5fa, label: 'Po pierwszej wymianie' },
  blacklisted: { name: '🚫 Blacklista', color: 0x7f1d1d, label: 'Osoby na blackliście' },
};

module.exports = { categories, channels, roles };
