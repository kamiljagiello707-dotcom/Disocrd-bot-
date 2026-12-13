// Ustawienia całego bota (nie serwera). Konfiguracja serwera jest w MongoDB (GuildConfig).

module.exports = {
  // Opis bota w profilu („Dane o użytkowniku”). Bot wgrywa emotki logo na serwer
  // i ustawia sobie opis:  [logo] WinterCode × monkey
  //                        [logo] link
  profile: {
    enabled: true,
    name: 'WinterCode × monkey',
    link: 'https://discord.gg/wintercode', // ← wpisz swój link
    // pierwsze dwie emotki idą do opisu, kolejne są tylko wgrywane na serwer
    emojis: [
      { name: 'WinterCode_1', file: 'assets/emoji/wintercode_1.png' },
      { name: 'WinterCode_2', file: 'assets/emoji/wintercode_2.png' },
      { name: 'WinterCode_W', file: 'assets/emoji/wintercode_w.png' },
    ],
  },
  // status bota „Ogląda …”; {members} = liczba osób na serwerze
  activity: '{members} osób na serwerze!',
  timezone: process.env.TIMEZONE || 'Europe/Warsaw',
  baseCurrency: 'PLN',
};
