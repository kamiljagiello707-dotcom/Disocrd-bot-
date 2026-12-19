// ╭──────────────────────────────────────────────╮
// │        CleanShop ˈ weryfikacja ˈ config        │
// ╰──────────────────────────────────────────────╯
// Uzupełnij ID poniżej (PPM na rolę/kanał → Kopiuj ID, wymaga trybu dewelopera).

module.exports = {
  shopName: 'CleanShop',
  brandEmoji: '🫧',
  // Znak oddzielający emotkę od tekstu
  sep: 'ˈ',
  // Kolor paska po lewej (aqua)
  color: 0x22d3ee,
  colorSuccess: 0x2dd4bf,
  colorError: 0xf43f5e,

  // Rola nadawana po weryfikacji (wymagane)
  verifiedRoleId: 'ID_ROLI_ZWERYFIKOWANY',
  // Rola zabierana po weryfikacji, np. „Niezweryfikowany” ('' = wyłączone)
  unverifiedRoleId: '',
  // Kanał z logami weryfikacji ('' = wyłączone)
  logChannelId: '',
  // Minimalny wiek konta w dniach (0 = wyłączone), chroni przed multikontami
  minAccountAgeDays: 0,

  // Baner pod wiadomością. Link (https://...) albo '' żeby użyć pliku assets/banner.png
  bannerUrl: '',
  bannerFile: 'assets/banner.png',

  // Emotki w panelu. Możesz wkleić własne emotki serwera, np. '<:fala:123456789012345678>'
  emojis: {
    hello: '👋',
    psst: '🤫',
    button: '✅',
  },

  // Przycisk: 'Secondary' (szary), 'Primary' (niebieski), 'Success' (zielony)
  buttonStyle: 'Secondary',
  buttonLabel: 'Kliknij, aby zweryfikować się na naszym serwerze!',
};
