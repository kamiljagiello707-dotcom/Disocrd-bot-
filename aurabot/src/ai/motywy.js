// 🔮 Aurabot︲wbudowany projektant: rozpoznaje temat z opisu i ma gotowe zaczepki, role i kanały dla 12 rodzajów serwerów.
// Działa bez klucza AI i wtedy, gdy AI ma przerwę.
const { kolorZTekstu } = require('../grafika/kolory.js');
const { bezOgonkow } = require('../style/symbole.js');

// slowa: po czym poznać temat • role / kanaly: dodatki do wspólnego układu • t: zaczepki pod temat
// kanał: [emotka, nazwa, dostęp?, typ?]
const TYPY = {
  minecraft: { nazwa: 'Minecraft', slowa: 'minecraft|\\bmc\\b|anarchi|survival|skyblock|smp|bedwars|kilof|paper|spigot', emoji: '⛏️', kolor: '#22C55E', tlo: 'krysztal',
    role: [['💎', 'Legenda', '#38BDF8'], ['🧱', 'Budowniczy', '#F59E0B']], dzial: ['⛏️', 'Serwer Minecraft', [['🌍', 'jak dołączyć', 'czytanie'], ['📰', 'zmiany na serwerze', 'czytanie'], ['🧱', 'wasze budowle'], ['🤝', 'szukam ekipy']]],
    t: { tickety: ['**Brakuje Ci** __itemków__ albo **kaski** na serwerze? A może **potrzebujesz pomocy** od __administracji__?', '**Ktoś** Ci __zgriefował__ bazę? A może **coś nie działa** na __serwerze__?'], weryfikacja: ['**Kilof** w dłoń! Zanim zaczniesz __kopać__, zostaje tylko szybka **weryfikacja**!'], produkty: ['**Zbierasz** na __lepszy sprzęt__? A może **brakuje Ci** __kaski__ na serwerze?'], opinie: ['**Itemki** dotarły __bez problemu__? **Napisz** innym, czy **__warto__** wpaść!'], klient: ['**Ile kaski** poszło już u nas na __itemki__? A może **ciekawi Cię** __topka__ **kupujących**?'] },
    produkty: [['Rangi', 'korona', ['VIP', 'SVIP', 'Sponsor']], ['Itemki', 'miecz', ['Zestaw Startowy', 'Netherite Set']]] },
  roleplay: { nazwa: 'Roleplay', slowa: 'roleplay|\\brp\\b|fivem|gta|mta|erlc|policj|frakcj', emoji: '🚔', kolor: '#3B82F6', tlo: 'smugi',
    role: [['🚓', 'Służby', '#3B82F6'], ['🕶️', 'Organizacja', '#A855F7']], dzial: ['🏙️', 'Miasto', [['🗺️', 'jak zacząć', 'czytanie'], ['📰', 'wiadomości z miasta', 'czytanie'], ['🚓', 'frakcje'], ['🪪', 'wasze postacie']]],
    t: { tickety: ['**Ktoś** złamał __zasady akcji__? A może **potrzebujesz** pomocy **od __ekipy__**?'], weryfikacja: ['**Miasto** już na Ciebie __czeka__! Została tylko kontrola **na __wjeździe__**!'], opinie: ['**Dobrze** się bawisz w __naszym mieście__? **Napisz** innym, czy **__warto__** wpaść!'] },
    produkty: [['Pojazdy', 'auto', ['Limitowane Auto', 'Pakiet Garażowy']], ['Dodatki', 'gwiazda', ['Własna Organizacja', 'Kolejka Priorytetowa']]] },
  krypto: { nazwa: 'Wymiana I Krypto', slowa: 'exchange|wymian|krypto|crypto|\\bltc\\b|\\bbtc\\b|middleman|prowizj', emoji: '💱', kolor: '#F5B700', tlo: 'siatka',
    role: [['💱', 'Exchanger', '#F5B700'], ['🛡️', 'Middleman', '#38BDF8']], dzial: ['💱', 'Wymiana', [['📈', 'kursy', 'czytanie'], ['🧮', 'prowizje', 'czytanie']]],
    t: { tickety: ['**Masz PSC**, a potrzebujesz __BLIKA__? A może **coś nie gra** i szukasz __pomocy__?'], weryfikacja: ['**Szybka** __wymiana__ na uczciwych zasadach? Została tylko **weryfikacja**!'], produkty: ['**Ile** zostaje dla Ciebie **po wymianie**? Nasze __prowizje__ masz **czarno na białym**!'], opinie: ['**Wymiana** poszła __gładko__? **Powiedz** innym, jak **__Ci się u nas__** podobało!'], klient: ['**Ile kaski** już przez nas __przepłynęło__? A może **ciekawi Cię** __topka__ **klientów**?'] },
    produkty: [['Wymiana', 'krypto', ['PSC Na BLIK', 'BLIK Na LTC', 'PayPal Na BLIK']]] },
  sklep: { nazwa: 'Sklep', slowa: 'sklep|shop|store|sprzeda|nitro|konta|\\bkont\\b|netflix|spotify|v-?bucks|robux|skup|market|streaming', emoji: '🛒', kolor: '#8B5CF6', tlo: 'fale',
    role: [['💼', 'Sprzedawca', '#F59E0B', 'pomoc'], ['💎', 'VIP Klient', '#38BDF8']], dzial: null, zakupy: true,
    t: { tickety: ['**Masz chrapkę** na coś z naszej __oferty__? A może **zakup** __nie śmiga__ tak, jak **powinien**?', '**Upatrzone** już coś __dla siebie__? A może **potrzebujesz pomocy** z __zamówieniem__?'], weryfikacja: ['**Dobre** ceny i __świeże dostawy__ masz już **za rogiem**, została tylko **weryfikacja**!'], produkty: ['**Masz ochotę** na __seansik__? A może **polujesz** na coś do __gierek__? U nas **__znajdziesz wszystko__**!'], opinie: ['**Zakup** __śmiga__ jak trzeba? **Napisz** innym, czy **__warto__** wpaść!'], klient: ['**Ciekawi Cię**, ile __kaski__ poszło już **u nas**? A może kto siedzi w __topce__ **klientów**?'] },
    produkty: [['Discord', 'blyskawica', ['Nitro Basic', 'Nitro Boost', '14 Boostów']], ['Streaming', 'telewizor', ['Netflix', 'Spotify Premium', 'Disney+']], ['Gry', 'pad', ['V-Bucksy', 'Klucz Steam', 'Robux']]] },
  kod: { nazwa: 'Boty I Strony', slowa: 'bot[yów]*\\b|stron[yaę]|kod|program|developer|\\bdev\\b|hosting|it\\b|software|python|java', emoji: '💻', kolor: '#38BDF8', tlo: 'siatka',
    role: [['💻', 'Developer', '#38BDF8', 'pomoc'], ['🚀', 'Klient Premium', '#F5B700']], dzial: ['💻', 'Kącik Kodu', [['🧩', 'pomoc z kodem'], ['🚀', 'wasze projekty'], ['🖼️', 'portfolio', 'czytanie']]], zakupy: true,
    t: { tickety: ['**Masz pomysł** na __bota__ albo **stronę**? A może **coś przestało działać** i szukasz __pomocy__?'], weryfikacja: ['**Kod** już się __kompiluje__! Została tylko szybka **weryfikacja**!'], produkty: ['**Potrzebujesz** bota na swój __serwer__? A może **marzy Ci się** własna __strona__?'], opinie: ['**Projekt** __śmiga__ jak trzeba? **Powiedz** innym, jak **__Ci się z nami__** pracowało!'], klient: ['**Ciekawi Cię**, ile __kaski__ poszło już u nas na **kod**? A może kto jest w __topce__ **klientów**?'] },
    produkty: [['Boty Discord', 'robot', ['Bot Start', 'Bot Pro', 'Bot Na Zamówienie']], ['Strony', 'globus', ['Wizytówka', 'Sklep Internetowy', 'Portfolio']], ['Dodatki', 'narzedzia', ['Hosting', 'Poprawki']]] },
  grafika: { nazwa: 'Grafika', slowa: 'grafi|design|logo|baner|\\bart\\b|montaz|edytor|artyst|rysun', emoji: '🎨', kolor: '#EC4899', tlo: 'krysztal',
    role: [['🎨', 'Grafik', '#EC4899', 'pomoc'], ['🖌️', 'Artysta', '#F59E0B']], dzial: ['🎨', 'Pracownia', [['🖼️', 'portfolio', 'czytanie'], ['✏️', 'wasze prace'], ['💬', 'oceń moją pracę']]], zakupy: true,
    t: { tickety: ['**Marzy Ci się** świeże __logo__ albo **baner**? A może chcesz __poprawkę__ do **projektu**?'], weryfikacja: ['**Płótno** już __czeka__! Została tylko szybka **weryfikacja**!'], produkty: ['**Czegoś** brakuje Twojemu __profilowi__? A może **serwer** prosi się o **__nowy wygląd__**?'], opinie: ['**Grafika** robi __robotę__? **Powiedz** innym, jak **__Ci się z nami__** pracowało!'] },
    produkty: [['Grafiki', 'obraz', ['Logo', 'Baner', 'Avatar']], ['Zestawy', 'pudelko', ['Pakiet Serwerowy', 'Pakiet Na Stream']]] },
  streamer: { nazwa: 'Twórca', slowa: 'stream|twitch|kick\\b|youtub|tiktok|tworc|influenc|widz', emoji: '🎬', kolor: '#A855F7', tlo: 'poswiata',
    role: [['💜', 'Sub', '#A855F7'], ['🎬', 'Ekipa Twórcy', '#EC4899', 'pomoc']], dzial: ['🎬', 'Strefa Twórcy', [['🔴', 'na żywo', 'czytanie'], ['🎞️', 'nowe filmy', 'czytanie'], ['✂️', 'wasze klipy'], ['🎨', 'fanarty']]],
    t: { tickety: ['**Masz sprawę** do __ekipy__? A może **propozycję** wspólnego **__projektu__**?'], weryfikacja: ['**Stream** zaraz __startuje__! Została tylko szybka **weryfikacja**!'], opinie: ['**Podoba Ci się** to, co __robimy__? **Napisz** nam, co **__siadło__** najbardziej!'] } },
  anime: { nazwa: 'Anime', slowa: 'anime|manga|otaku|weeb|cosplay|naruto|one piece', emoji: '🌸', kolor: '#EC4899', tlo: 'poswiata',
    role: [['🌸', 'Otaku', '#EC4899'], ['🎭', 'Cosplayer', '#A855F7']], dzial: ['🌸', 'Anime I Manga', [['📺', 'co teraz oglądasz'], ['📚', 'manga'], ['⚠️', 'spoilery'], ['🖼️', 'fanarty']]],
    t: { tickety: ['**Coś** nie gra jak w __openingu__? A może **masz pytanie** do **__ekipy__**?'], weryfikacja: ['**Kolejny** odcinek już się __ładuje__! Została tylko szybka **weryfikacja**!'] } },
  muzyka: { nazwa: 'Muzyka', slowa: 'muzy|\\brap\\b|\\bbeat|producent|dj\\b|wokal|label', emoji: '🎧', kolor: '#EF4444', tlo: 'fale',
    role: [['🎤', 'Artysta', '#EF4444'], ['🎚️', 'Producent', '#F59E0B']], dzial: ['🎧', 'Studio', [['🎵', 'wasze numery'], ['🎚️', 'bity'], ['🎙️', 'szukam feata'], ['📻', 'polecajki']]],
    t: { tickety: ['**Szukasz** __bitu__ albo **feata**? A może **masz pytanie** do **__ekipy__**?'], weryfikacja: ['**Bit** już __leci__! Została tylko szybka **weryfikacja**!'] } },
  nauka: { nazwa: 'Nauka', slowa: 'szkol|nauk|klas[ay]|student|uczel|matur|korepet|kurs', emoji: '📚', kolor: '#14B8A6', tlo: 'siatka',
    role: [['🎓', 'Korepetytor', '#14B8A6', 'pomoc'], ['📖', 'Uczeń', '#38BDF8']], dzial: ['📚', 'Nauka', [['🧮', 'ścisłe'], ['📝', 'języki'], ['🧪', 'przyrodnicze'], ['📂', 'materiały']]],
    t: { tickety: ['**Zadanie** nie chce się __rozwiązać__? A może **masz pytanie** do **__ekipy__**?'], weryfikacja: ['**Dzwonek** już __zadzwonił__! Została tylko szybka **weryfikacja**!'] } },
  gaming: { nazwa: 'Gry', slowa: 'gaming|gier|\\bgry\\b|gracz|fortnite|cs2?\\b|csgo|valorant|roblox|league|\\blol\\b|esport|klan|apex', emoji: '🎮', kolor: '#6366F1', tlo: 'smugi',
    role: [['🏆', 'Esport', '#F5B700'], ['🎯', 'Ranked', '#EF4444']], dzial: ['🎮', 'Gierki', [['🎯', 'szukam składu'], ['🏆', 'turnieje', 'czytanie'], ['🎬', 'wasze klipy'], ['🕹️', 'inne gry']]],
    t: { tickety: ['**Ktoś** psuje Ci __gierkę__? A może **masz pytanie** do **__ekipy__**?'], weryfikacja: ['**Lobby** już się __zapełnia__! Została tylko szybka **weryfikacja**!'], produkty: ['**Brakuje Ci** __skina__ do kolekcji? A może **polujesz** na __tani klucz__?'] },
    produkty: [['Gry', 'pad', ['Klucz Steam', 'V-Bucksy', 'Robux']]] },
  spolecznosc: { nazwa: 'Społeczność', slowa: 'community|spolecz|znajom|gadani|ludzi|chill|polsk', emoji: '✨', kolor: '#8B5CF6', tlo: 'poswiata',
    role: [['🔥', 'Aktywna Osoba', '#F59E0B'], ['🎨', 'Kreatywna Dusza', '#EC4899']], dzial: ['🎈', 'Rozrywka', [['😂', 'memy'], ['📸', 'wasze zdjęcia'], ['🎵', 'polecajki']]],
    t: { tickety: ['**Masz pytanie** albo __problem__? A może **chcesz** zgadać się z **__ekipą__**?', '**Coś** Ci u nas __nie gra__? A może **masz sprawę** do **__ekipy__**?'], weryfikacja: ['**Fajni** ludzie i __dobre rozmowy__ są już **za drzwiami**, została tylko **weryfikacja**!'], opinie: ['**Dobrze** Ci u nas? **Napisz** innym, czy **__warto__** wpaść!'], klient: ['**Ciekawi Cię**, ile __kaski__ poszło już **u nas**? A może kto siedzi w __topce__?'] },
    produkty: [['Wsparcie', 'serce', ['Ranga VIP', 'Własna Rola']]] },
};

const lubi = (t, wzor) => new RegExp(wzor, 'i').test(t);
// pierwszy temat z największą liczbą trafień (lista ma kolejność od najbardziej konkretnych)
function rozpoznaj(opis) {
  const t = bezOgonkow(opis).toLowerCase();
  let [naj, ile] = ['spolecznosc', 0];
  for (const [k, v] of Object.entries(TYPY)) {
    const n = (t.match(new RegExp(v.slowa, 'gi')) || []).length;
    if (n > ile) [naj, ile] = [k, n];
  }
  // „sklep z kluczami do gier” to dalej sklep, nawet jak o grach jest w opisie więcej słów
  if (['gaming', 'spolecznosc', 'anime', 'muzyka', 'streamer'].includes(naj) && /sklep|\bshop|\w+shop\b|store\b|sprzeda|\bskup|\bmarket/.test(t)) return 'sklep';
  return naj;
}
// „nazwa: X”, „pod nazwą X”, „o nazwie X”, „nazywa się X”, „NitroLand” w cudzysłowie
function nazwaZOpisu(opis) {
  const m = /[„"“]([^„"”“]{2,28})["”]/.exec(opis) || /(?:nazw(?:a|ą|ie|ę)(?: serwera| to| bota)?|nazywa(?:ć)? si[eę])\s*[:=-]?\s*([\p{Lu}\d][\p{L}\d]*(?: [\p{Lu}\d][\p{L}\d]*){0,2})/u.exec(opis);
  return m ? m[1].trim().slice(0, 28) : null;
}
const cos = (lista, ziarno = 0) => lista[Math.abs(ziarno) % lista.length];
const motyw = (typ) => TYPY[typ] || TYPY.spolecznosc;
// zaczepka modułu pod temat serwera (albo null)
const zaczepka = (typ, modul, ziarno) => {
  const l = motyw(typ).t?.[modul];
  return l ? cos(l, ziarno) : null;
};
const chce = (opis, wzor) => lubi(bezOgonkow(opis).toLowerCase(), wzor);

module.exports = { TYPY, rozpoznaj, nazwaZOpisu, motyw, zaczepka, cos, chce, kolorZOpisu: kolorZTekstu };
