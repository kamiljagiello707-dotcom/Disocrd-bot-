// 🌙 Notharis Studio ︲ KONFIGURACJA
// Tu zmieniasz ID kanałów i ról, banery, metody płatności, usługi w ticketach itd.
// Po zmianie wystarczy zrestartować bota.

// ╭──────────────────────────────────────────────╮
// │        Notharis Studio ︲ konfiguracja         │
// ╰──────────────────────────────────────────────╯

// Emotki serwerowe (bot musi być na serwerze, z którego pochodzą)
const E = {
  e3: '<:emoji_3:1576577031695499494>',
  e12: '<:emoji_12:1576577640112848987>',
  e22: '<:emoji_22:1576578341601804329>',
  e29: '<:emoji_29:1576579039299117127>',
  // kadra
  e8: '<:emoji_8:1576577451746922576>',
  e25: '<:emoji_25:1576578556937371840>',
  e27: '<:emoji_27:1576578743676444782>',
  // metody płatności
  e19: '<:emoji_19:1576578061359521922>',
  e21: '<:emoji_21:1576578213956554822>',
  e24: '<:emoji_24:1576578483675463750>',
  e30: '<:emoji_30:1576601451512332328>',
  e31: '<:emoji_31:1576602686663434380>',
  e32: '<:emoji_32:1576602751620751410>',
  e33: '<:emoji_33:1576602851520544948>',
};

const config = {
  shopName: 'Notharis Studio',
  // Bot działa TYLKO na tych serwerach – z każdego innego sam od razu wychodzi (puste [] = wszędzie)
  dozwoloneSerwery: ['1533482460497580082'],
  // logo w nagłówkach – zwykła emotka (w ramce kodu custom emotki się nie wyświetlają)
  logo: '🌙',
  sep: '︲',
  // Styl nazw kanałów zakładanych przez bota (jak AquaCode): kategoria „« 🌙 ˈ Nothαrιs • Tιckεty”, kanał „ǀ│🛒・botˑnick”
  // „・” to szeroka kropka – wygląda jak „ • ” ze spacjami (zwykłych spacji Discord w kanałach tekstowych nie przepuszcza)
  nazwyKanalow: { marka: 'Nothαrιs', litery: { a: 'α', e: 'ε', i: 'ι' }, kreski: 'ǀ│', kropka: '・', laczenie: 'ˑ' },
  // Kolor paska kontenera (czarny; null = brak paska)
  color: 0x010101,
  // Ile spacji przed tekstem w dużych nagłówkach
  headerPad: 10,

  // Banery: nazwa pliku obok index.js albo link https://...
  banners: {
    klient: 'banner-klient.jpg',
    platnosci: 'banner-platnosci.jpg',
    kadra: 'banner-kadra.jpg',
    opinie: 'banner-opinie.jpg',
    blacklista: 'banner-blacklista.jpg',
    rekrutacja: 'banner-rekrutacja.jpg',
    tickety: 'banner-tickety.jpg',
    konkurs: 'banner-konkurs.jpg',
    regulamin: 'banner-regulamin.jpg',
    legit: 'banner-legit.jpg',
    weryfikacja: 'banner-weryfikacja.jpg',
    witamy: 'banner-witamy.jpg',
    czylegit: 'banner-czylegit.jpg',
    portfolio: 'banner-portfolio.jpg',
    cennik: 'banner-cennik.jpg',
    dzienne: 'banner-dzienne.jpg',
    statystyki: 'banner-statystyki.jpg',
    ogloszenie: 'banner-ogloszenie.jpg',
    ankieta: 'banner-ankieta.jpg',
    propozycje: 'banner-propozycje.jpg',
    faq: 'banner-faq.jpg',
    lojalnosc: 'banner-lojalnosc.jpg',
    t_montaz: 'banner-t-montaz.jpg',
    t_grafika: 'banner-t-grafika.jpg',
    t_bot: 'banner-t-bot.jpg',
    t_strona: 'banner-t-strona.jpg',
    t_design: 'banner-t-design.jpg',
    t_pomoc: 'banner-t-pomoc.jpg',
    t_reklamacja: 'banner-t-reklamacja.jpg',
    t_profil: 'banner-t-profil.jpg',
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '1576629064674975846',
    platnosci: '1576629057368625255',
    kadra: '1576629081854976000',
    opinie: '1576629069028790367', // kanał opinii – tu trafiają opinie, a panel z przyciskiem zawsze wraca na dół
    blacklista: '1576629049550184650', // kanał blacklisty – puste = wpis trafi na kanał, na którym wpiszesz /wystaw_bl
    odwolania: '1576629108731805746', // kanał dla administracji z odwołaniami – puste = bot sam utworzy prywatny „ǀ│⚖️・odwołαnιαˑbl”
    rekrutacja: '1576629087605227761', // kanał z panelem „Dołącz do zespołu”
    weryfikacja: '1576628960538927134', // kanał z przyciskiem weryfikacji
    powitania: '1576628965227896883', // kanał z powitaniami nowych osób
    tickety: '1576629054939988069', // kanał z panelem ticketów
    konkursy: '1576629046870286529', // kanał konkursów – puste = konkurs wyśle się na kanale, gdzie wpiszesz /konkurs
    regulamin: '1576628972983423046',
    legit: '1576629076100259990', // kanał legit checków – panel ze wzorem zawsze na dole + licznik w nazwie (np. 🌙・lεgιtˑchεckι→0)
    dowody: '1576629114146783422', // prywatny kanał, gdzie bot przechowuje screeny z dowodami – puste = bot sam utworzy „ǀ│📁・dowodyˑbl”
    // puste = bot sam założy kanał przy starcie (w kategorii z „newChannels”) i wyśle panel
    czylegit: '1577039651787641002', // „Czy jesteśmy legit?” – reakcje ✅ / ❌ + licznik w nazwie (zαznαczˑrεαkcjε→N)
    portfolio: '1577039663535759420', // portfolio – prace zespołu ze zdjęciami (panel zawsze na dole)
    cennik: '1577039673845354506', // cennik usług + kolejka zleceń
    dzienne: '1577039688953237684', // codzienny raport „Dzienne LC” o 00:00 + licznik w nazwie (dzιεnnεˑlc→N)
    statystyki: '1577039680443121864', // statystyki studia na żywo
    ogloszenia: '1576629043460051067', // domyślny kanał dla /ogloszenie
    propozycje: '1577051517503021176', // propozycje klientów z głosowaniem
    faq: '1577051523030974528', // najczęstsze pytania
  },

  // Gdzie bot zakłada nowe kanały (ID kategorii) i jak je nazywa
  newChannels: {
    czylegit: { parent: '1576628968914817134', name: '📌・zαznαczˑrεαkcjε→0' },
    portfolio: { parent: '1576629052264157254', name: 'ǀ│🖼️・portfolιo' },
    cennik: { parent: '1576629052264157254', name: 'ǀ│💸・cεnnιk' },
    dzienne: { parent: '1576628968914817134', name: '💜・dzιεnnεˑlc→0' },
    statystyki: { parent: '1576628968914817134', name: 'ǀ│📊・stαtystykι' },
    propozycje: { parent: '1576629090352631888', name: 'ǀ│💡・propozycjε' },
    faq: { parent: '1576628968914817134', name: 'ǀ│❓・fαq' },
  },

  // Etapy zlecenia (Ustawienia ticketa → Zmień etap). Klient dostaje PV przy każdej zmianie.
  etapy: ['W kolejce', 'W realizacji', 'Poprawki', 'Gotowe do odbioru'],

  // Poziomy lojalności – liczone z wydanej kwoty. Rabat nalicza się sam przy wycenie (lepszy z: kod / poziom)
  lojalnosc: {
    rabatAutomatyczny: true,
    poziomy: [
      { nazwa: 'Nowy klient', od: 0, rabat: 0, emoji: '🌱', roleId: '' },
      { nazwa: 'Brąz', od: 100, rabat: 3, emoji: '🥉', roleId: '' },
      { nazwa: 'Srebro', od: 300, rabat: 5, emoji: '🥈', roleId: '' },
      { nazwa: 'Złoto', od: 700, rabat: 8, emoji: '🥇', roleId: '' },
      { nazwa: 'Diament', od: 1500, rabat: 12, emoji: '💎', roleId: '' },
    ],
  },

  // FAQ – pytania w menu (emoji = klucz emotki bota albo zwykła emotka)
  faq: [
    { pytanie: 'Ile czeka się na zamówienie?', emoji: 'zegar', odpowiedz: 'Zależy od usługi – czasy są w **cenniku**. Grafika zwykle **1–2 dni**, bot **3–7 dni**, strona **5–10 dni**.' },
    { pytanie: 'Jak zapłacić?', emoji: 'koszyk', odpowiedz: 'BLIK, PSC, PayPal, krypto i inne – lista z prowizjami jest na kanale **metod płatności**. Płacisz po **wycenie** w tickecie.' },
    { pytanie: 'Czy mogę prosić o poprawki?', emoji: 'olowek', odpowiedz: 'Jasne! Poprawki robimy w ramach zlecenia – napisz w **tickecie**, co zmienić.' },
    { pytanie: 'Czy jest rabat dla stałych klientów?', emoji: 'prezent', odpowiedz: 'Tak – **poziomy lojalności** (Brąz, Srebro, Złoto, Diament) dają stały rabat do **12%**. Sprawdzisz w **Panelu Klienta**.' },
    { pytanie: 'Co jeśli coś jest nie tak z zamówieniem?', emoji: 'ostrzezenie', odpowiedz: 'Otwórz ticket **Reklamacja** – sprawdzimy i naprawimy. Bez stresu.' },
  ],

  // Szablony odpowiedzi dla zespołu (/szablon i Ustawienia ticketa). {klient} {sprzedawca} {usluga} {kwota}
  szablony: [
    { id: 'platnosc', nazwa: 'Prośba o płatność', emoji: 'koszyk', tresc: 'Hej {klient}! Wycena gotowa: **{kwota}**.\nPo płatności wrzuć **potwierdzenie** tutaj – od razu ruszamy z pracą!' },
    { id: 'wtoku', nazwa: 'Praca w toku', emoji: 'zegar', tresc: '{klient}, **{usluga}** jest w trakcie robienia.\nDamy znać, jak tylko będzie gotowe – zwykle to **kwestia godzin**.' },
    { id: 'podglad', nazwa: 'Podgląd do akceptacji', emoji: 'lupa', tresc: '{klient}, wrzucamy **podgląd** – zerknij i daj znać, czy wszystko gra.\nJak coś do poprawy – pisz śmiało!' },
    { id: 'gotowe', nazwa: 'Zlecenie gotowe', emoji: 'check', tresc: 'Gotowe, {klient}! **{usluga}** czeka na Ciebie.\nBędzie nam miło, jak zostawisz **legit check** i **opinię**!' },
    { id: 'czekamy', nazwa: 'Czekamy na odpowiedź', emoji: 'dzwonek', tresc: 'Hej {klient}, czekamy na Twoją **odpowiedź** w tickecie.\nBez niej nie możemy ruszyć dalej.' },
  ],

  // Martwe tickety: po X godzinach bez żadnej wiadomości ostrzeżenie, po kolejnych Y – zamknięcie
  autoZamykanie: {
    poGodzinach: 48,
    ostrzezenieGodzin: 24,
  },

  // „Czy jesteśmy legit?” – co robić z reakcją ❌
  czyLegit: {
    przerwaDni: 7, // długość przerwy (timeout) za ❌ bez dowodu
    autoPrzerwa: false, // true = przerwa od razu po ❌, false = zespół decyduje przyciskiem w logach
  },

  // Portfolio – kto może dodawać prace (oprócz administracji i ról z sellerRoleIds): każdy z kadry
  portfolio: {
    kadraMozeDodawac: true,
  },

  // Role systemowe
  roles: {
    verified: '1576628943216316456', // dostaje po weryfikacji (widzi serwer)
    unverified: '1576628946320101376', // dostaje po wejściu, zabierana po weryfikacji
    client: '1576628940414648351', // dostaje po pierwszym zrealizowanym zleceniu
  },

  // Tickety (zamówienia i pomoc). dept = stanowisko z rekrutacji – jego rola dostaje ping
  tickets: {
    parentId: '1576629116940329171', // kategoria na tickety – puste = bot sam utworzy „« 🌙 ˈ Nothαrιs • Tιckεty”
    staffRoleIds: ['1576628911368831156', '1576628914002853939', '1576628920655290439'], // role, które widzą wszystkie tickety (np. Zarząd, Support)
    logChannelId: '1576629105858707607', // logi z transkryptami – puste = bot sam utworzy „ǀ│📁・logιˑtιckεtów”
    remindAfterMinutes: 10, // po ilu min bez wiadomości sprzedawcy pojawia się „Powiadom sprzedawców” (PV + ping)
    categories: {
      zakup: { label: 'Zakup', description: 'Zamów montaż, grafikę, bota, stronę…', emoji: 'koszyk', prefix: '🛒', service: true },
      reklamacja: { label: 'Reklamacja', description: 'Problem z zamówieniem', emoji: 'ostrzezenie', prefix: '⚠️', slug: 'reklamacja', dept: 'Support', banner: 't_reklamacja' },
      pomoc: { label: 'Pomoc', description: 'Pytanie lub problem', emoji: 'pos_support', prefix: '❓', slug: 'pomoc', dept: 'Support', banner: 't_pomoc' },
    },
    // co można kupić w kategorii „Zakup” (dept = stanowisko, którego rola dostaje ping)
    services: [
      { id: 'montaz', label: 'Montaż', description: 'Filmy, shorty, intro', emoji: 'pos_capcut', dept: 'Montażysta', banner: 't_montaz', price: 'od 30 PLN', time: '1–3 dni' },
      { id: 'grafika', label: 'Grafika', description: 'Logo, banery, miniaturki', emoji: 'pos_adobe', dept: 'Grafik', banner: 't_grafika', price: 'od 15 PLN', time: '1–2 dni' },
      { id: 'bot', label: 'Bot Discord', description: 'Bot na Twój serwer', emoji: 'pos_bot', dept: 'Bot Developer', banner: 't_bot', price: 'od 60 PLN', time: '3–7 dni' },
      { id: 'strona', label: 'Strona WWW', description: 'Strony i landing page', emoji: 'pos_komputer', dept: 'Web Developer', banner: 't_strona', price: 'od 120 PLN', time: '5–10 dni' },
      { id: 'design', label: 'Server Design', description: 'Kanały, role, uprawnienia', emoji: 'pos_discord', dept: 'Server Design', banner: 't_design', price: 'od 40 PLN', time: '1–3 dni' },
      { id: 'profil', label: 'Profil Design', description: 'Avatar, banner profilu', emoji: 'osoba', dept: 'Profil Design', banner: 't_profil', price: 'od 20 PLN', time: '1–2 dni' },
      { id: 'inne', label: 'Inne', description: 'Coś innego? Opisz w tickecie', emoji: 'pos_plus', dept: '', banner: 'tickety', price: 'wycena', time: 'indywidualnie' },
    ],
  },

  // Regulamin (przycisk „Kliknij, aby zapoznać się z regulaminem”)
  rules: [
    { title: 'Postanowienia ogólne', rules: ['Bycie na serwerze oznacza akceptację regulaminu.', 'Nieznajomość regulaminu nie zwalnia z jego przestrzegania.', 'Administracja może zmienić regulamin w każdej chwili.'] },
    { title: 'Zamówienia', rules: ['Zamówienia składasz **tylko przez Ticket**.', 'Cenę ustala realizator po zapoznaniu się z opisem.', 'Prace startują po akceptacji wyceny i płatności (lub zaliczki).'] },
    { title: 'Płatności i zwroty', rules: ['Akceptujemy metody z kanału metod płatności (prowizje według cennika).', 'Zwrot możliwy, jeśli praca nie została rozpoczęta.', 'Chargeback / cofnięcie płatności = **blacklista**.'] },
    { title: 'Zachowanie', rules: ['Szanuj innych – zakaz obrażania, spamu i reklam.', 'Zakaz podszywania się pod zespół Notharis Studio.', 'Próba oszustwa kończy się **blacklistą**.'] },
  ],

  // Rekrutacja
  recruit: {
    categoryId: '1576629119767281682', // kategoria na tickety rekrutacji – puste = bot sam utworzy „« 🌙 ˈ Nothαrιs • Rεkrutαcjα”
    staffRoleIds: ['1576628911368831156', '1576628914002853939'], // role zarządu, które widzą tickety rekrutacji (administratorzy zawsze)
    // stanowiska: emotka z OE (klucz), opcjonalnie rola nadawana po przyjęciu
    positions: [
      { name: 'Montażysta', emoji: 'pos_capcut', roleId: '1576628923448426729' },
      { name: 'Grafik', emoji: 'pos_adobe', roleId: '1576628926342631586' },
      { name: 'Bot Developer', emoji: 'pos_bot', roleId: '1576628928968138925' },
      { name: 'Web Developer', emoji: 'pos_komputer', roleId: '1576628932042690560' },
      { name: 'Server Design', emoji: 'pos_discord', roleId: '1576628934643286026' },
      { name: 'Profil Design', emoji: 'osoba', roleId: '1576628937549680900' },
      { name: 'Support', emoji: 'pos_support', roleId: '1576628920655290439' },
      { name: 'Inne', emoji: 'pos_plus', roleId: '' },
    ],
  },

  // Blacklista
  blacklist: {
    color: 0x010101, // kolor paska przy wpisach (czarny, jak reszta)
    roleId: '', // opcjonalnie: rola nadawana osobom z blacklisty (np. bez dostępu do kanałów)
    appealCooldownHours: 24, // po odrzuceniu – po ilu godzinach można złożyć kolejne odwołanie
  },

  // Opinie
  opinions: {
    cooldownMinutes: 60, // jak często jedna osoba może wystawić opinię
    notifyCreator: true, // PV do twórcy, gdy dostanie opinię
  },

  // Metody płatności i prowizje
  payments: [
    { emoji: E.e30, name: 'BLIK', fee: '0%' },
    { emoji: E.e21, name: 'PSC', fee: '7%' },
    { emoji: E.e19, name: 'LTC', fee: '0%' },
    { emoji: E.e24, name: 'Crypto Waluta', fee: '0%' },
    { emoji: E.e33, name: 'GPay', fee: '5%' },
    { emoji: E.e31, name: 'PayPal', fee: '0%' },
    { emoji: E.e32, name: 'Visa', fee: '10%' },
  ],

  // Role, które mogą dodawać zakupy (/zakup). Administratorzy mogą zawsze. Np. ['123456789012345678']
  sellerRoleIds: ['1576628911368831156', '1576628914002853939'],

  // Token bota. Najlepiej w pliku .env (TOKEN=...), albo wklej go tutaj między ''.
  token: '',
};

Object.assign(global, { E, config });
