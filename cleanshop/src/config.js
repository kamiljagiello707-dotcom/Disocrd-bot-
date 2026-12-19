// ╭──────────────────────────────────────────────╮
// │        CleanShop · weryfikacja · config        │
// ╰──────────────────────────────────────────────╯
// Uzupełnij ID poniżej (PPM na rolę/kanał → Kopiuj ID, wymaga trybu dewelopera).

module.exports = {
  shopName: 'CleanShop',
  // Kolor paska po lewej (miętowy)
  color: 0x5eead4,
  colorSuccess: 0x34d399,
  colorError: 0xfb7185,

  // Rola nadawana po weryfikacji (wymagane)
  verifiedRoleId: 'ID_ROLI_ZWERYFIKOWANY',
  // Rola zabierana po weryfikacji, np. „Niezweryfikowany” ('' = wyłączone)
  unverifiedRoleId: '',
  // Kanał z logami weryfikacji ('' = wyłączone)
  logChannelId: '',
  // Kanał, do którego prowadzi przycisk po weryfikacji, np. #sklep ('' = bez przycisku)
  startChannelId: '',
  // Minimalny wiek konta w dniach (0 = wyłączone), chroni przed multikontami
  minAccountAgeDays: 0,

  // true = po kliknięciu trzeba znaleźć wskazany przedmiot (ochrona przed botami)
  // false = weryfikacja jednym kliknięciem
  captcha: true,

  // Co odblokowuje weryfikacja (lista w panelu)
  perks: ['🛒 Sklep i oferty', '💬 Czat społeczności', '🎉 Konkursy i dropy'],

  // Grafiki: link (https://...) albo '' żeby użyć pliku z assets/
  bannerUrl: '',
  bannerFile: 'assets/banner.png',
  logoUrl: '',
  logoFile: 'assets/logo.png',

  // Emotki. Możesz wkleić własne emotki serwera, np. '<:mydlo:123456789012345678>'
  emojis: {
    brand: '🫧',
    verify: '🫧',
    why: '❔',
    steps: '🧭',
    perks: '🎁',
    ok: '✅',
    no: '❌',
  },
};
