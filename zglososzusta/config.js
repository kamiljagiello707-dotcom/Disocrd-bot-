// 🚨 Zgłoś Oszusta ︲ USTAWIENIA BOTA (po zmianie zrestartuj bota)

module.exports = {
  shopName: 'Zgłoś Oszusta', // nazwa w nagłówkach i stopkach
  shopEmoji: '🚨',
  brand: '', // własna marka w stopce (puste = „Zgłoś Oszusta™”)
  brandHeader: '', // własna marka w nagłówku (puste = „ZGŁOŚ OSZUSTA™”)
  currency: 'zł',

  // kolor paska przy wiadomościach (wynik ma swój kolor: zielony / żółty / czerwony)
  colors: {
    main: 0xe8333b,
    ok: 0x2ecc71,
    warn: 0xf5b700,
    danger: 0xe8333b,
    dark: 0x2b2d31,
  },

  // role zespołu (mogą dodawać do bazy). Administratorzy zawsze mogą. Np. ['123456789012345678']
  staffRoleIds: [],

  // prywatny kanał na dowody z bazy (puste = bot sam utworzy „📁︲dowody”)
  channels: {
    dowody: '',
  },

  // ocena ryzyka konta Discord
  ryzyko: {
    noweKontoDni: 7, // konto młodsze → wysokie ryzyko
    mlodeKontoDni: 30, // konto młodsze → średnie ryzyko
  },

  // Token bota – najlepiej w pliku .env (TOKEN=...)
  token: '',
};
