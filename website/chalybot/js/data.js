/* ChalyBot: dane strony. Zmieniaj tutaj ceny, moduły, komendy i linki. */
window.CONFIG = {
  name: 'ChalyBot',
  // Link zaproszenia bota: podmień TWOJ_CLIENT_ID na ID aplikacji z Discord Developer Portal
  inviteUrl: 'https://discord.com/oauth2/authorize?client_id=TWOJ_CLIENT_ID&permissions=8&scope=bot%20applications.commands',
  // Zaproszenie na serwer wsparcia
  supportUrl: 'https://discord.gg/chalybot',
  // Adres API bota. Puste = tryb podglądu: tickety, ustawienia i licencje zapisują się tylko w przeglądarce.
  // Przykład: 'https://api.chalybot.pl' (endpointy: POST /tickets, POST /licenses/activate, PUT /guilds/:id/settings)
  apiUrl: '',
  supportHours: 'codziennie 10:00–22:00',
  yearlyDiscount: 20,
  // Kody rabatowe w koszyku licencji (procent). Przykładowe: zmień albo usuń.
  promoCodes: { START10: 10, CHALY20: 20 },
  // Metody płatności w koszyku licencji. 'ticket' = zamówienie przez ticket.
  payMethods: [
    { id: 'blik', name: 'BLIK', icon: 'smartphone', note: 'Kod z aplikacji banku' },
    { id: 'card', name: 'Karta płatnicza', icon: 'credit-card', note: 'Visa, Mastercard' },
    { id: 'paypal', name: 'PayPal', icon: 'wallet', note: 'Konto PayPal' },
    { id: 'transfer', name: 'Przelew online', icon: 'landmark', note: 'Szybki przelew z banku' },
    { id: 'psc', name: 'Paysafecard', icon: 'banknote', note: 'Kod PIN karty' },
    { id: 'crypto', name: 'Krypto', icon: 'bitcoin', note: 'BTC, USDT, LTC' },
    { id: 'ticket', name: 'Przez ticket', icon: 'ticket', note: 'Inna metoda, ustalamy w tickecie' }
  ]
};

window.CATS = [
  { id: 'all', name: 'Wszystkie' },
  { id: 'sklep', name: 'Sklep i obsługa' },
  { id: 'mod', name: 'Moderacja i ochrona' },
  { id: 'spol', name: 'Społeczność' },
  { id: 'narz', name: 'Narzędzia' }
];

window.TIERS = {
  free: { name: 'Darmowy', cls: 'free' },
  premium: { name: 'Premium', cls: 'prem' },
  business: { name: 'Business', cls: 'biz' }
};

window.MODULES = [
  { id: 'tickets', name: 'Tickety', icon: 'ticket', cat: 'sklep', tier: 'free',
    short: 'Panel z kategoriami, formularze, prywatne kanały i transkrypty HTML.',
    limit: 'Darmowo do 3 kategorii i transkrypty na 7 dni. Premium: bez limitów.',
    features: ['Panel z menu kategorii i formularzem dla każdej z nich', 'Prywatny kanał widoczny tylko dla klienta i obsługi', 'Przejmowanie, przypominanie, dodawanie i usuwanie osób', 'Transkrypt HTML w stylu Discorda na logi i w DM', 'Ocena obsługi 1–5 po zamknięciu', 'Limit otwartych ticketów na osobę i numeracja #0001'],
    commands: [['/panel', 'Wysyła panel ticketów na kanał', 'Administrator'], ['/ticket dodaj <osoba>', 'Dodaje osobę do ticketa', 'Obsługa'], ['/ticket usun <osoba>', 'Usuwa osobę z ticketa', 'Obsługa'], ['/ticket nazwa <nazwa>', 'Zmienia nazwę kanału ticketa', 'Obsługa'], ['/ticket przejmij', 'Przypisuje ticket do Ciebie', 'Obsługa'], ['/ticket zamknij [powód]', 'Zamyka ticket i wysyła transkrypt', 'Obsługa']] },
  { id: 'exchange', name: 'Exchange', icon: 'arrow-left-right', cat: 'sklep', tier: 'premium',
    short: 'Kursy, prowizje i zlecenia wymiany z kalkulatorem pod przyciskiem.',
    features: ['Pary metod: BLIK, PayPal, Revolut, PSC, przelew i krypto', 'Prowizja procentowa dla każdej pary osobno', 'Kalkulator: klient wpisuje kwotę i widzi, ile dostanie', 'Zlecenie otwiera ticket z wypełnionymi danymi', 'Statusy zlecenia: przyjęte, w realizacji, zakończone', 'Kwota minimalna i maksymalna oraz godziny pracy', 'Statystyki obrotu dla administracji'],
    commands: [['/exchange panel', 'Wysyła panel wymiany z kalkulatorem', 'Administrator'], ['/exchange kurs <z> <na>', 'Pokazuje kurs i prowizję pary', 'Wszyscy'], ['/exchange przelicz <kwota> <z> <na>', 'Liczy kwotę po prowizji', 'Wszyscy'], ['/exchange status <id> <status>', 'Zmienia status zlecenia', 'Obsługa'], ['/exchange statystyki', 'Obrót i liczba zleceń', 'Administrator']] },
  { id: 'shop', name: 'Sklep', icon: 'shopping-cart', cat: 'sklep', tier: 'premium',
    short: 'Katalog produktów z przyciskami, koszyk, kody rabatowe i stany.',
    features: ['Karty produktów z ceną, opisem i przyciskiem „Kup”', 'Koszyk i zamówienie zakończone ticketem', 'Kody rabatowe procentowe i kwotowe z limitem użyć', 'Stany magazynowe z oznaczeniem „brak”', 'Historia zamówień w profilu klienta', 'Powiadomienia o nowościach i promocjach'],
    commands: [['/sklep panel', 'Wysyła katalog produktów', 'Administrator'], ['/sklep produkt dodaj', 'Dodaje produkt przez formularz', 'Administrator'], ['/sklep kod <kod> <rabat>', 'Tworzy kod rabatowy', 'Administrator'], ['/sklep stan <produkt> <ilość>', 'Ustawia stan magazynowy', 'Obsługa'], ['/zamowienia [osoba]', 'Historia zamówień', 'Obsługa']] },
  { id: 'vouch', name: 'Opinie', icon: 'star', cat: 'sklep', tier: 'free',
    short: 'Opinie po transakcji z gwiazdkami, licznikiem legit i weryfikacją.',
    features: ['Formularz opinii z oceną 1–5 i komentarzem', 'Opinia tylko po zamkniętym tickecie lub zamówieniu', 'Kanał opinii z kartami i licznikiem', 'Średnia ocena sklepu i sprzedawcy w profilu', 'Ukrywanie zgłoszonych opinii'],
    commands: [['/opinia <sprzedawca>', 'Wystawia opinię', 'Wszyscy'], ['/opinie [osoba]', 'Opinie i średnia ocena', 'Wszyscy'], ['/opinie usun <id>', 'Usuwa opinię', 'Administrator']] },
  { id: 'moderation', name: 'Moderacja', icon: 'gavel', cat: 'mod', tier: 'free',
    short: 'Kary, ostrzeżenia, numerowane sprawy i progi automatycznych kar.',
    features: ['Ban, kick, wyciszenie i ostrzeżenia z powodem', 'Numerowane sprawy z pełną historią osoby', 'Progi: np. 3 ostrzeżenia = wyciszenie na 1 h', 'DM do ukaranej osoby z powodem i czasem kary', 'Czyszczenie wiadomości z filtrem osoby, botów i linków', 'Blokada kanału i tryb powolny jednym poleceniem'],
    commands: [['/ban <osoba> [czas] [powód]', 'Banuje, także czasowo', 'Moderator'], ['/kick <osoba> [powód]', 'Wyrzuca z serwera', 'Moderator'], ['/mute <osoba> <czas> [powód]', 'Wycisza (timeout)', 'Moderator'], ['/warn <osoba> <powód>', 'Daje ostrzeżenie', 'Moderator'], ['/warny <osoba>', 'Lista ostrzeżeń osoby', 'Moderator'], ['/case <numer>', 'Szczegóły sprawy', 'Moderator'], ['/clear <ilość> [osoba]', 'Usuwa wiadomości', 'Moderator'], ['/lock [kanał]', 'Blokuje kanał', 'Moderator'], ['/slowmode <czas>', 'Ustawia tryb powolny', 'Moderator']] },
  { id: 'automod', name: 'AutoMod', icon: 'shield-alert', cat: 'mod', tier: 'free',
    short: 'Filtry spamu, linków, zaproszeń, CAPS-a i wzmianek z karami.',
    limit: 'Darmowo: linki, zaproszenia i spam. Premium: wszystkie filtry.',
    features: ['Filtr linków z listą dozwolonych domen', 'Blokada zaproszeń na inne serwery', 'Spam: limit wiadomości w czasie i powtórzeń', 'CAPS, masowe wzmianki i zakazane słowa', 'Osobna kara dla każdego filtru', 'Wyjątki dla ról i kanałów'],
    commands: [['/automod status', 'Pokazuje aktywne filtry', 'Administrator'], ['/automod slowa dodaj <słowo>', 'Dodaje zakazane słowo', 'Administrator'], ['/automod wyjatek <rola|kanał>', 'Dodaje wyjątek', 'Administrator']] },
  { id: 'security', name: 'Anti-raid', icon: 'shield', cat: 'mod', tier: 'premium',
    short: 'Wykrywanie raidów, blokada serwera i ochrona przed nukowaniem.',
    features: ['Wykrywanie fali dołączeń i świeżych kont', 'Blokada całego serwera jednym przyciskiem', 'Limity usuwania kanałów i ról na minutę', 'Odebranie uprawnień podejrzanej osobie', 'Biała lista zaufanych administratorów i botów'],
    commands: [['/lockdown wlacz|wylacz', 'Blokuje wszystkie kanały', 'Administrator'], ['/antiraid ustawienia', 'Progi wykrywania', 'Administrator'], ['/whitelist dodaj <osoba>', 'Dodaje zaufaną osobę', 'Właściciel']] },
  { id: 'verify', name: 'Weryfikacja', icon: 'badge-check', cat: 'mod', tier: 'free',
    short: 'Przycisk weryfikacji, captcha i minimalny wiek konta.',
    features: ['Wiadomość z przyciskiem „Zweryfikuj się”', 'Captcha z kodem do wybrania', 'Minimalny wiek konta Discord', 'Rola nadawana po weryfikacji', 'Logi nieudanych prób'],
    commands: [['/weryfikacja panel', 'Wysyła panel weryfikacji', 'Administrator'], ['/weryfikacja reczna <osoba>', 'Weryfikuje ręcznie', 'Moderator']] },
  { id: 'welcome', name: 'Powitania', icon: 'door-open', cat: 'spol', tier: 'free',
    short: 'Powitania z kartą graficzną, wiadomości DM i autorole.',
    features: ['Karta powitalna z avatarem i numerem członka', 'Zmienne {user}, {server}, {count}', 'Wiadomość prywatna na start', 'Autorole dla ludzi i osobno dla botów', 'Pożegnania na wybranym kanale'],
    commands: [['/powitania test', 'Wysyła podgląd powitania', 'Administrator'], ['/autorola dodaj <rola>', 'Dodaje autorolę', 'Administrator']] },
  { id: 'roles', name: 'Role pod przyciskami', icon: 'mouse-pointer-click', cat: 'spol', tier: 'free',
    short: 'Panele ról z przyciskami lub menu, z limitami i wymaganiami.',
    features: ['Panel z przyciskami lub menu wyboru', 'Tryby: przełącz, tylko dodaj, jedna z grupy', 'Wymagana rola lub poziom do odebrania', 'Limit ról z jednego panelu', 'Edycja panelu bez wysyłania od nowa'],
    commands: [['/role panel', 'Tworzy panel ról', 'Administrator'], ['/role dodaj <panel> <rola>', 'Dodaje rolę do panelu', 'Administrator']] },
  { id: 'levels', name: 'Poziomy i profil', icon: 'trophy', cat: 'spol', tier: 'free',
    short: 'XP za pisanie i rozmowy, nagrody za poziomy i karta profilu gracza.',
    limit: 'Własne tło i kolor karty profilu w Premium.',
    features: ['XP za wiadomości i czas na kanałach głosowych', 'Rola za poziom, z usuwaniem poprzedniej', 'Karta /profil z poziomem, odznakami i statystykami', 'Ranking tygodniowy i ogólny', 'Własne tło i kolor karty', 'Mnożniki XP dla ról i kanałów'],
    commands: [['/profil [osoba]', 'Karta profilu gracza', 'Wszyscy'], ['/profil ustaw', 'Bio, kolor i tło karty', 'Wszyscy'], ['/ranking [typ]', 'Ranking serwera', 'Wszyscy'], ['/xp dodaj <osoba> <ilość>', 'Dodaje XP', 'Administrator']] },
  { id: 'economy', name: 'Ekonomia', icon: 'coins', cat: 'spol', tier: 'premium',
    short: 'Waluta serwera, nagrody dzienne, sklep ról i przelewy.',
    features: ['Waluta z własną nazwą', '/daily i /praca z limitem czasu', 'Sklep ról i przedmiotów za walutę', 'Przelewy między członkami z historią', 'Ranking najbogatszych'],
    commands: [['/saldo [osoba]', 'Stan konta', 'Wszyscy'], ['/daily', 'Nagroda dzienna', 'Wszyscy'], ['/praca', 'Zarobek co 4 godziny', 'Wszyscy'], ['/przelej <osoba> <kwota>', 'Przelew do innej osoby', 'Wszyscy'], ['/sklep-rol', 'Sklep za walutę serwera', 'Wszyscy']] },
  { id: 'giveaway', name: 'Konkursy', icon: 'gift', cat: 'spol', tier: 'free',
    short: 'Konkursy z przyciskiem udziału, wymaganiami i losowaniem.',
    features: ['Udział jednym przyciskiem', 'Wymagania: rola, poziom, liczba zaproszeń', 'Kilku zwycięzców i ponowne losowanie', 'Dodatkowe losy dla boosterów', 'Licznik uczestników na żywo'],
    commands: [['/giveaway start', 'Tworzy konkurs w formularzu', 'Moderator'], ['/giveaway koniec <id>', 'Kończy przed czasem', 'Moderator'], ['/giveaway reroll <id>', 'Losuje ponownie', 'Moderator']] },
  { id: 'invites', name: 'Zaproszenia', icon: 'user-plus', cat: 'spol', tier: 'premium',
    short: 'Kto kogo zaprosił, wykrywanie fałszywych kont i nagrody.',
    features: ['Licznik: prawdziwe, wyszli, fałszywe', 'Role za liczbę zaproszeń', 'Informacja, kto zaprosił nową osobę', 'Ranking zapraszających'],
    commands: [['/zaproszenia [osoba]', 'Liczba zaproszeń', 'Wszyscy'], ['/zaproszenia ranking', 'Najlepsi zapraszający', 'Wszyscy'], ['/zaproszenia reset', 'Zeruje liczniki', 'Administrator']] },
  { id: 'suggestions', name: 'Sugestie', icon: 'lightbulb', cat: 'spol', tier: 'free',
    short: 'Sugestie z głosowaniem przyciskami i statusami.',
    features: ['Głosowanie przyciskami za i przeciw', 'Wątek dyskusji pod każdą sugestią', 'Statusy: przyjęta, odrzucona, w realizacji', 'Sugestie anonimowe (opcjonalnie)'],
    commands: [['/sugestia <treść>', 'Dodaje sugestię', 'Wszyscy'], ['/sugestia status <id> <status>', 'Zmienia status', 'Moderator']] },
  { id: 'logs', name: 'Logi', icon: 'scroll-text', cat: 'narz', tier: 'free',
    short: 'Dziennik serwera: wiadomości, członkowie, role, kanały i kary.',
    features: ['Edycje i usunięcia wiadomości z treścią', 'Dołączenia, wyjścia, zmiany nicków i ról', 'Zmiany kanałów i uprawnień', 'Wejścia i wyjścia z kanałów głosowych', 'Osobny kanał dla każdej grupy zdarzeń'],
    commands: [['/logi ustaw <grupa> <kanał>', 'Kanał dla grupy zdarzeń', 'Administrator']] },
  { id: 'channels', name: 'Kanały', icon: 'hash', cat: 'narz', tier: 'free',
    short: 'Kanały głosowe na żądanie i kanały-liczniki statystyk.',
    features: ['„Dołącz, aby utworzyć”: własny kanał głosowy', 'Właściciel kanału ustawia limit, nazwę i blokadę', 'Liczniki: członkowie, online, boosty', 'Szablony nazw, np. „Członkowie: {count}”'],
    commands: [['/voice limit <liczba>', 'Limit osób na Twoim kanale', 'Wszyscy'], ['/voice zablokuj', 'Zamyka Twój kanał', 'Wszyscy'], ['/statystyki kanal <typ>', 'Tworzy kanał-licznik', 'Administrator']] },
  { id: 'embeds', name: 'Ogłoszenia', icon: 'megaphone', cat: 'narz', tier: 'free',
    short: 'Kreator wiadomości z przyciskami i zaplanowane ogłoszenia.',
    features: ['Kreator wiadomości w panelu z podglądem', 'Przyciski: link, rola, ticket, weryfikacja', 'Ogłoszenia o wybranej godzinie i cykliczne', 'Edycja wysłanej wiadomości bez usuwania'],
    commands: [['/ogloszenie <kanał>', 'Wysyła ogłoszenie z formularza', 'Administrator'], ['/embed edytuj <link>', 'Edytuje wiadomość bota', 'Administrator']] },
  { id: 'custom', name: 'Własne komendy', icon: 'terminal', cat: 'narz', tier: 'premium',
    short: 'Autoodpowiedzi i własne komendy z przyciskami.',
    features: ['Odpowiedź na słowo lub frazę', 'Własne komendy slash z treścią i przyciskami', 'Zmienne: osoba, kanał, licznik', 'Ograniczenie do ról i kanałów'],
    commands: [['/komenda dodaj', 'Tworzy własną komendę', 'Administrator'], ['/autoodpowiedz dodaj <fraza>', 'Dodaje autoodpowiedź', 'Administrator']] },
  { id: 'backup', name: 'Kopia serwera', icon: 'archive', cat: 'narz', tier: 'business',
    short: 'Kopia ról, kanałów i uprawnień z przywracaniem.',
    features: ['Kopia ról, kanałów, kategorii i uprawnień', 'Automatyczna kopia co 24 h', 'Przywracanie wybranych elementów', 'Przechowywanie kopii 30 dni'],
    commands: [['/backup utworz', 'Tworzy kopię serwera', 'Właściciel'], ['/backup lista', 'Lista kopii', 'Właściciel'], ['/backup przywroc <id>', 'Przywraca kopię', 'Właściciel']] },
  { id: 'whitelabel', name: 'Własny bot', icon: 'bot', cat: 'narz', tier: 'business',
    short: 'Twoja nazwa, avatar i status bota zamiast ChalyBota.',
    features: ['Własna nazwa i avatar bota', 'Własny status, np. „Obsługuję zamówienia”', 'Kolor i stopka wiadomości w barwach sklepu', 'Bez dopisku ChalyBot w wiadomościach'],
    commands: [['/bot wyglad', 'Nazwa, avatar i status bota', 'Właściciel']] }
];

window.CORE_COMMANDS = [
  ['/pomoc', 'Lista komend i linki', 'Wszyscy'],
  ['/ping', 'Opóźnienie bota', 'Wszyscy'],
  ['/licencja aktywuj <klucz>', 'Aktywuje licencję na serwerze', 'Właściciel'],
  ['/licencja status', 'Plan i data wygaśnięcia', 'Administrator'],
  ['/panel-www', 'Link do panelu w przeglądarce', 'Administrator']
];

window.PLANS = [
  { id: 'free', name: 'Darmowa', price: { m: 0, y: 0, l: 0 },
    desc: 'Na start i dla mniejszych serwerów. Nie wygasa.',
    points: ['Tickety do 3 kategorii', 'Moderacja, logi i weryfikacja', 'AutoMod: linki, zaproszenia, spam', 'Poziomy, konkursy, sugestie', 'Wsparcie przez ticket'] },
  { id: 'premium', name: 'Premium', price: { m: 19.99, y: 15.99, l: 349 }, popular: true,
    desc: 'Dla sklepów i exchange, które działają codziennie.',
    points: ['Wszystko z Darmowej, bez limitów', 'Exchange z kalkulatorem kursów', 'Sklep, koszyk i kody rabatowe', 'Anti-raid, ekonomia, zaproszenia', 'Własna karta profilu gracza', 'Priorytetowe wsparcie'] },
  { id: 'business', name: 'Business', price: { m: 49.99, y: 39.99, l: 899 },
    desc: 'Dla dużych sklepów i sieci serwerów.',
    points: ['Wszystko z Premium', 'Do 5 serwerów na jednej licencji', 'Własny bot: nazwa, avatar, status', 'Kopia serwera co 24 h', 'Statystyki z całego roku', 'Prywatny kanał z obsługą'] }
];

window.COMPARE = [
  ['Tickety, moderacja, logi, weryfikacja', true, true, true],
  ['Kategorie ticketów', '3', 'Bez limitu', 'Bez limitu'],
  ['Przechowywanie transkryptów', '7 dni', '1 rok', 'Bez limitu'],
  ['Filtry AutoMod', '3', 'Wszystkie', 'Wszystkie'],
  ['Exchange i kalkulator kursów', false, true, true],
  ['Sklep i kody rabatowe', false, true, true],
  ['Ekonomia i zaproszenia', false, true, true],
  ['Anti-raid i anti-nuke', false, true, true],
  ['Własne komendy', false, '25', 'Bez limitu'],
  ['Własna karta profilu', false, true, true],
  ['Kopia serwera', false, false, true],
  ['Własny bot (white-label)', false, false, true],
  ['Serwery na licencji', '1', '1', 'do 5'],
  ['Statystyki w panelu', '7 dni', '90 dni', '1 rok'],
  ['Wsparcie', 'Ticket', 'Priorytet', 'Kanał prywatny']
];

window.LICENSE_TYPES = [
  { icon: 'server', name: 'Licencja na serwer', text: 'Przypisana do jednego serwera. Przeniesiesz ją na inny raz na 30 dni w panelu.' },
  { icon: 'users', name: 'Licencja na konto', text: 'W planie Business: do 5 serwerów jednego właściciela na jednym kluczu.' },
  { icon: 'calendar', name: 'Okres rozliczenia', text: 'Miesięcznie, rocznie z rabatem albo raz na zawsze. Zmienisz okres przy odnowieniu.' },
  { icon: 'heart', name: 'Licencja partnerska', text: 'Premium za współpracę dla serwerów partnerskich. Wniosek składasz ticketem.' }
];

window.BENEFITS = [
  { icon: 'zap', name: 'Moduły bez limitów', text: 'Każda kategoria ticketów, każdy filtr AutoMod i pełne statystyki.' },
  { icon: 'life-buoy', name: 'Szybsze wsparcie', text: 'Twoje tickety są na górze kolejki, a w Business masz prywatny kanał.' },
  { icon: 'crown', name: 'Odznaka i rola', text: 'Odznaka Premium w profilu gracza i rola na serwerze wsparcia.' },
  { icon: 'rocket', name: 'Nowości wcześniej', text: 'Nowe moduły testujesz przed udostępnieniem wszystkim.' },
  { icon: 'repeat', name: 'Transfer licencji', text: 'Przenosisz licencję na inny serwer bez kontaktu z obsługą.' },
  { icon: 'percent', name: 'Rabat roczny', text: 'Płacąc za rok, oszczędzasz 20% względem płatności co miesiąc.' }
];

window.FAQ = [
  ['Czy ChalyBot jest darmowy?', 'Tak. Licencja darmowa nie wygasa i zawiera tickety, moderację, logi, weryfikację, powitania, poziomy, konkursy i sugestie. Płatne licencje odblokowują moduły dla sklepów i exchange oraz znoszą limity.'],
  ['Jak aktywować licencję?', 'Po zakupie dostajesz klucz w formacie CHALY-XXXX-XXXX-XXXX. Wpisz go w zakładce Licencje albo użyj na serwerze komendy /licencja aktywuj.'],
  ['Czy mogę przenieść licencję na inny serwer?', 'Tak, raz na 30 dni w panelu, w sekcji Licencja. W planie Business przypisujesz klucz do maksymalnie 5 serwerów.'],
  ['Jakich uprawnień potrzebuje bot?', 'Zarządzanie kanałami, rolami i wiadomościami, wysyłanie wiadomości i plików oraz czytanie historii. Rola bota musi być wyżej niż role, którymi ma zarządzać.'],
  ['Czy wiadomości wyglądają jak nowe wiadomości Discorda?', 'Tak. Bot używa nowego układu wiadomości (Components V2): kontenerów, separatorów, menu wyboru i przycisków.'],
  ['Jakie dane przechowuje bot?', 'Tylko to, czego potrzebują włączone moduły: ID serwera i użytkowników, ustawienia, historię kar i transkrypty przez czas zależny od licencji.'],
  ['Jak zgłosić błąd lub poprosić o funkcję?', 'Otwórz ticket w zakładce Wsparcie i wybierz kategorię „Zgłoszenie błędu”. Pomysły na nowe funkcje możesz dodać komendą /sugestia na serwerze wsparcia.']
];

window.SEGMENTS = [
  { icon: 'arrow-left-right', name: 'Exchange', text: 'Kursy i prowizje dla każdej pary metod. Klient liczy kwotę przyciskiem, a zlecenie trafia do ticketa.', mods: ['exchange', 'tickets', 'vouch'] },
  { icon: 'store', name: 'Sklepy', text: 'Katalog z przyciskami „Kup”, koszyk, kody rabatowe, stany magazynowe i opinie po zakupie.', mods: ['shop', 'tickets', 'vouch'] },
  { icon: 'users', name: 'Społeczności i gaming', text: 'Poziomy, karta profilu gracza, ekonomia, konkursy i role pod przyciskami.', mods: ['levels', 'economy', 'giveaway'] },
  { icon: 'shield-check', name: 'Każdy serwer', text: 'Moderacja z historią spraw, AutoMod, anti-raid, weryfikacja i pełne logi.', mods: ['moderation', 'automod', 'logs'] }
];

window.STEPS = [
  { icon: 'user-plus', name: 'Dodaj bota', text: 'Jedno kliknięcie i wybór serwera.' },
  { icon: 'layout-grid', name: 'Włącz moduły', text: 'Zaznaczasz w panelu tylko to, czego używasz.' },
  { icon: 'sliders-horizontal', name: 'Ustaw kanały i role', text: 'Listy wyboru zamiast wpisywania ID.' },
  { icon: 'send', name: 'Wyślij panele', text: 'Tickety, exchange, weryfikacja: jedno polecenie.' }
];

/* ---------- Przykładowe dane panelu i profilu (tryb podglądu) ---------- */
window.SAMPLE = {
  servers: [
    { id: 'hub', name: 'Exchange Hub', members: 2841, online: 412, plan: 'premium', color: '#F5C518',
      stats: { tickets: 14, actions: 37, orders: 126, volume: 48210 }, week: [1840, 2210, 1975, 2630, 2480, 3120, 2890] },
    { id: 'nova', name: 'NovaShop', members: 1260, online: 188, plan: 'business', color: '#7FB2FF',
      stats: { tickets: 6, actions: 12, orders: 54, volume: 19340 }, week: [720, 860, 910, 780, 1040, 1210, 990] },
    { id: 'pixel', name: 'Pixel Community', members: 534, online: 71, plan: 'free', color: '#FF8A65',
      stats: { tickets: 2, actions: 9, orders: 0, volume: 0 }, week: [410, 380, 520, 470, 600, 640, 590] },
    { id: 'test', name: 'Serwer testowy', members: 12, online: 3, plan: 'free', color: '#9D7BFF', nobot: true,
      stats: { tickets: 0, actions: 0, orders: 0, volume: 0 }, week: [0, 0, 0, 0, 0, 0, 0] }
  ],
  licenses: [
    { key: 'CHALY-7Q2K-M4PX-9TRA', plan: 'premium', period: 'm', servers: ['hub'], days: 23, sample: true },
    { key: 'CHALY-B8NV-2KQD-W7ZE', plan: 'business', period: 'y', servers: ['nova'], days: 211, sample: true }
  ],
  roles: ['@Właściciel', '@Administrator', '@Moderator', '@Obsługa', '@Exchanger', '@Klient', '@Zweryfikowany', '@Booster', '@VIP'],
  channels: ['#ogólny', '#ogłoszenia', '#logi-kar', '#logi-serwera', '#powitania', '#opinie', '#exchange', '#sklep', '#weryfikacja', '#sugestie', '#konkursy'],
  categories: ['TICKETY', 'EXCHANGE', 'SKLEP', 'ARCHIWUM'],
  voice: ['Utwórz kanał', 'Lobby', 'Poczekalnia'],
  methods: ['BLIK', 'PayPal', 'Revolut', 'Przelew', 'PSC', 'BTC', 'USDT', 'LTC'],
  activity: [
    ['ticket', 'Mati przejął ticket #0142 (Zamówienie)', '2 min'],
    ['shield-alert', 'AutoMod usunął zaproszenie od nowego konta', '9 min'],
    ['arrow-left-right', 'Zlecenie E-0381: BLIK → PayPal, 250 zł', '14 min'],
    ['star', 'Nowa opinia 5/5 dla @Ola.exchange', '31 min'],
    ['gavel', 'Sprawa #318: wyciszenie 1 h (spam)', '48 min'],
    ['user-plus', '12 nowych osób w ostatniej godzinie', '1 h']
  ],
  cases: [
    [318, 'Wyciszenie 1 h', 'nowy_user22', 'Spam na #ogólny', 'Mati', 'dziś'],
    [317, 'Ostrzeżenie', 'kris.pl', 'Reklama w DM', 'Ola', 'dziś'],
    [316, 'Ban', 'scam.exch', 'Próba oszustwa przy wymianie', 'Kuba', 'wczoraj'],
    [315, 'Kick', 'raid_acc_7', 'Konto z raidu', 'AutoMod', 'wczoraj'],
    [314, 'Ostrzeżenie', 'zenek99', 'Wulgaryzmy', 'Mati', '2 dni']
  ],
  profile: {
    name: 'Kuba', handle: 'kuba.trades', level: 27, xp: 6420, xpNext: 8000, rank: 14,
    joined: '12 mar 2025', bio: 'Wymiany BLIK ⇄ PayPal od 2023. Piszcie śmiało na ticket.',
    stats: [['messages', 'Wiadomości', '18 432'], ['voice', 'Na głosowym', '214 h'], ['tickets', 'Tickety', '23'], ['exchanges', 'Wymiany', '61'], ['vouch', 'Ocena', '4,9 / 5'], ['balance', 'Monety', '12 850'], ['invites', 'Zaproszenia', '17'], ['streak', 'Seria daily', '32 dni']],
    badges: [['badge-check', 'Zweryfikowany'], ['crown', 'Premium'], ['star', 'Zaufany sprzedawca'], ['flame', 'Seria 30 dni'], ['gem', 'Booster']]
  },
  achievements: [
    ['arrow-left-right', 'Pierwsza wymiana', 'Zakończ pierwsze zlecenie exchange', 1, 1],
    ['shopping-bag', 'Stały klient', '10 zamówień w sklepie', 10, 10],
    ['message-square', 'Gaduła', '10 000 wiadomości', 10000, 10000],
    ['star', 'Zaufany', '25 opinii z oceną 5', 25, 25],
    ['user-plus', 'Rekruter', '25 zaproszonych osób', 17, 25],
    ['headphones', 'Nocny marek', '50 h na głosowym po 22:00', 31, 50],
    ['coins', 'Skarbnik', '100 000 monet', 12850, 100000],
    ['trophy', 'Legenda', 'Poziom 50', 27, 50]
  ],
  history: [
    ['arrow-left-right', 'Wymiana BLIK → PayPal, 250 zł', '14 gru', 'Zakończone'],
    ['ticket', 'Ticket #0142, Zamówienie', '13 gru', 'Zamknięty'],
    ['shopping-bag', 'Konto Premium 30 dni', '10 gru', 'Dostarczone'],
    ['star', 'Opinia 5/5 od Mati', '10 gru', 'Opublikowana'],
    ['gift', 'Konkurs „Mikołajki”', '6 gru', 'Wygrana'],
    ['arrow-left-right', 'Wymiana PSC → BLIK, 100 zł', '2 gru', 'Zakończone']
  ],
  board: [
    ['Mati', 64, 2048000, 182000, 61, 5.0], ['Ola.exchange', 58, 1712000, 96500, 44, 4.9], ['Szymek', 51, 1320000, 51200, 38, 4.8],
    ['Nikola', 47, 1105000, 74300, 12, 4.9], ['Kacper_', 44, 968000, 22800, 29, 4.7], ['Zuzia', 41, 846000, 133900, 9, 5.0],
    ['Wiktor', 38, 702000, 18400, 51, 4.6], ['Lena', 35, 611000, 40250, 7, 4.9], ['Bartek', 31, 498000, 9800, 22, 4.8], ['Dawid', 29, 441000, 15600, 14, 4.7]
  ]
};

window.TICKET_CATS = [
  { id: 'help', name: 'Pomoc z konfiguracją', icon: 'settings' },
  { id: 'buy', name: 'Zakup licencji', icon: 'key-round' },
  { id: 'bug', name: 'Zgłoszenie błędu', icon: 'triangle-alert' },
  { id: 'partner', name: 'Partnerstwo', icon: 'heart' },
  { id: 'appeal', name: 'Odwołanie od kary', icon: 'hand' },
  { id: 'other', name: 'Inne', icon: 'circle-help' }
];

/* ---------- Dokumentacja: poradniki (moduły opisują się same z MODULES i SETTINGS) ---------- */
window.GUIDES = [
  { id: 'start', icon: 'rocket', name: 'Pierwsze kroki', intro: 'Od dodania bota do pierwszego ticketa w kilka minut.', body: [
    ['Dodaj bota', 'Kliknij „Dodaj bota”, wybierz serwer i zostaw zaznaczone uprawnienia. Bez nich część modułów nie zadziała.'],
    ['Zaloguj się do panelu', 'Zaloguj się przez Discorda. W zakładce Panel zobaczysz serwery, na których masz uprawnienie Zarządzanie serwerem.'],
    ['Włącz moduły', 'W sekcji Moduły zostaw tylko to, czego używasz. Wyłączony moduł ukrywa swoje komendy na serwerze.'],
    ['Ustaw kanały i role', 'Każdy moduł ma własną sekcję. Kanały i role wybierasz z listy, bez kopiowania ID.'],
    ['Zapisz zmiany', 'Na dole ekranu pojawi się pasek „Masz niezapisane zmiany”. Zapisz albo zresetuj. Skrót: Ctrl+S.'],
    ['Wyślij panele', 'Na serwerze użyj /panel (tickety), /exchange panel albo /weryfikacja panel. Własne wiadomości zrobisz w Kreatorze.']] },
  { id: 'perms', icon: 'shield-check', name: 'Uprawnienia bota', intro: 'Co bot musi mieć i po co.', table: [
    ['Zarządzanie kanałami', 'Tworzy kanały ticketów, kanały głosowe na żądanie i liczniki.'],
    ['Zarządzanie rolami', 'Nadaje role za weryfikację, poziomy, zakupy i panele ról.'],
    ['Zarządzanie wiadomościami', 'Usuwa spam, czyści kanały i przypina panele.'],
    ['Wyrzucanie i banowanie', 'Kary z modułu Moderacja i reakcje anti-raid.'],
    ['Wyciszanie członków', 'Wyciszenia (timeout) z AutoMod i Moderacji.'],
    ['Wysyłanie wiadomości i plików', 'Odpowiedzi, transkrypty HTML i karty graficzne.'],
    ['Czytanie historii', 'Transkrypty ticketów i logi usuniętych wiadomości.']],
    note: 'Rola ChalyBota musi być na liście ról wyżej niż role, które ma nadawać.' },
  { id: 'panel', icon: 'layout-dashboard', name: 'Panel w przeglądarce', intro: 'Jak działa zapisywanie, dziennik zmian i przenoszenie ustawień.', body: [
    ['Wybór serwera', 'W sekcji Moje serwery widać wszystkie serwery, którymi zarządzasz. Serwer bez bota ma przycisk „Dodaj bota”.'],
    ['Zapisywanie', 'Zmiany są lokalne, dopóki nie klikniesz Zapisz. Kropka przy module w menu oznacza niezapisane zmiany.'],
    ['Dziennik zmian', 'Każdy zapis trafia do dziennika: kto, kiedy i które moduły zmienił.'],
    ['Eksport i import', 'W sekcji Ogólne skopiujesz wszystkie ustawienia jako JSON i wkleisz je na innym serwerze.'],
    ['Domyślne ustawienia', 'Przycisk „Domyślne” w nagłówku modułu przywraca jego ustawienia fabryczne.']] },
  { id: 'licenses', icon: 'key-round', name: 'Licencje i płatności', intro: 'Zakup, aktywacja, przedłużenie i przeniesienie licencji.', body: [
    ['Zakup', 'W zakładce Licencje kliknij „Kup”. Wybierasz plan, okres, serwer i metodę płatności. Klucz pojawi się od razu po opłaceniu.'],
    ['Aktywacja', 'Klucz kupiony w koszyku aktywuje się sam. Klucz od obsługi wpisz w Licencje → Aktywuj klucz albo użyj /licencja aktywuj.'],
    ['Przedłużenie', 'W Konto → Licencje kliknij „Przedłuż”. Nowy okres doliczy się do obecnej daty ważności.'],
    ['Przeniesienie', 'Licencję na serwer przeniesiesz raz na 30 dni. Business obejmuje do 5 serwerów naraz.'],
    ['Zakup przez ticket', 'Jeśli wolisz inną metodę płatności, wybierz „Przez ticket”. Obsługa poda dane w tickecie.']] },
  { id: 'builder', icon: 'layout-template', name: 'Kreator wiadomości', intro: 'Bloki, limity Discorda i formatowanie tekstu.', body: [
    ['Bloki', 'Tekst, separator, rząd przycisków, menu wyboru, obraz i sekcja z przyciskiem. Kolejność zmienisz strzałkami albo przeciągając za uchwyt.'],
    ['Limity', 'Wiadomość może mieć najwyżej 40 komponentów, 5 przycisków w rzędzie i 25 opcji w menu. Licznik jest na górze kreatora.'],
    ['Szablony', 'Gotowe szablony: panel ticketów, weryfikacja, role, kantor, regulamin, ogłoszenie i konkurs. Własne zapiszesz przyciskiem „Zapisz szablon”.'],
    ['Cofanie', 'Ctrl+Z cofa zmianę, Ctrl+Shift+Z ją przywraca.'],
    ['JSON', 'Kopiuj JSON daje gotowy obiekt wiadomości (Components V2). Import przyjmuje ten sam format.']],
    md: [['**pogrubienie**', 'pogrubienie'], ['*kursywa*', 'kursywa'], ['__podkreślenie__', 'podkreślenie'], ['~~przekreślenie~~', 'przekreślenie'], ['`kod`', 'kod'], ['# Nagłówek', 'duży nagłówek'], ['## Nagłówek', 'średni nagłówek'], ['-# tekst', 'mały szary tekst'], ['- punkt', 'lista'], ['> cytat', 'cytat'], ['[tekst](https://…)', 'link']] }
];
