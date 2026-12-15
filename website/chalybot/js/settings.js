/* ChalyBot: ustawienia każdego modułu w panelu.
   Format: SETTINGS[idModułu] = [[tytuł grupy, ikona, [pola]]]
   Pole: k klucz, t typ, l etykieta, h opis, d wartość domyślna.
   Typy: toggle, select, num, range, text, area, pick, tags, color, filter, logrow, rows. */
const _R = SAMPLE.roles, _C = SAMPLE.channels, _K = SAMPLE.categories, _M = SAMPLE.methods;
const _PUN = ['Usuń', 'Usuń i ostrzeż', 'Wycisz 10 min', 'Wycisz 1 h', 'Wyrzuć', 'Zbanuj'];
const _NONE = r => ['Brak', ...r];

window.SETTINGS = {
  general: [
    ['Bot na serwerze', 'bot', [
      { k: 'lang', t: 'select', l: 'Język bota', h: 'Język odpowiedzi, przycisków i opisów komend.', o: ['Polski', 'English', 'Deutsch', 'Українська'], d: 'Polski' },
      { k: 'tz', t: 'select', l: 'Strefa czasowa', h: 'Używana w logach, ogłoszeniach i konkursach.', o: ['Europe/Warsaw', 'Europe/London', 'Europe/Berlin', 'UTC'], d: 'Europe/Warsaw' },
      { k: 'nick', t: 'text', l: 'Nick bota na serwerze', h: 'Puste pole zostawia nazwę ChalyBot.', d: '' },
      { k: 'color', t: 'color', l: 'Kolor wiadomości', h: 'Pasek kontenera we wszystkich wiadomościach bota.', d: '#F5C518' },
      { k: 'ephemeral', t: 'toggle', l: 'Odpowiedzi widoczne tylko dla wywołującego', h: 'Błędy i potwierdzenia widzi tylko osoba, która użyła komendy.', d: true },
      { k: 'dateFmt', t: 'select', l: 'Format daty', o: ['15.12.2026', '15 gru 2026', '2026-12-15'], d: '15.12.2026' }]],
    ['Dostęp do panelu', 'key-round', [
      { k: 'admins', t: 'pick', l: 'Role z dostępem do panelu', h: 'Poza właścicielem i osobami z uprawnieniem Administrator.', o: _R, d: ['@Administrator'] },
      { k: 'audit', t: 'toggle', l: 'Zapisuj zmiany w dzienniku', h: 'Każdy zapis panelu trafi do sekcji Dziennik zmian.', d: true },
      { k: 'botLog', t: 'select', l: 'Kanał komunikatów bota', h: 'Informacje o aktualizacjach i błędach konfiguracji.', o: _C, d: '#logi-serwera' }]],
    ['Tryb konserwacji', 'wrench', [
      { k: 'maint', t: 'toggle', l: 'Wyłącz komendy dla członków', h: 'Komendy działają wtedy tylko dla ról z dostępem do panelu.', d: false },
      { k: 'maintMsg', t: 'text', l: 'Komunikat dla członków', d: 'Trwa przerwa techniczna. Wracamy za chwilę.' }]]
  ],
  tickets: [
    ['Ogólne', 'ticket', [
      { k: 'category', t: 'select', l: 'Kategoria na kanały ticketów', h: 'Nowe kanały pojawią się w tej kategorii Discorda.', o: _K, d: 'TICKETY' },
      { k: 'staff', t: 'pick', l: 'Role obsługi', h: 'Widzą wszystkie tickety i mogą je przejmować.', o: _R, d: ['@Obsługa', '@Moderator'] },
      { k: 'limit', t: 'range', l: 'Otwarte tickety na osobę', h: 'Po przekroczeniu bot poprosi o zamknięcie starego.', min: 1, max: 5, u: '', d: 2 },
      { k: 'format', t: 'text', l: 'Nazwa kanału', h: 'Zmienne: {kategoria}, {nick}, {numer}.', d: '{kategoria}-{nick}', pv: 'chan' },
      { k: 'cats', t: 'rows', l: 'Kategorie w panelu', h: 'Każda kategoria ma własny formularz z pytaniami.', max: 25, freeMax: 3,
        cols: [{ k: 'n', t: 'text', l: 'Nazwa' }, { k: 'd', t: 'text', l: 'Opis' }, { k: 'q', t: 'num', l: 'Pytania', min: 0, max: 5, w: 96 }],
        add: { n: 'Nowa kategoria', d: 'Opis kategorii', q: 2 },
        d: [{ n: 'Zamówienie', d: 'Zakup produktu lub usługi', q: 3 }, { n: 'Exchange', d: 'Wymiana środków', q: 4 }, { n: 'Pomoc', d: 'Pytania i problemy', q: 2 }, { n: 'Reklamacja', d: 'Problem z zamówieniem', q: 3 }] }]],
    ['Zachowanie', 'sliders-horizontal', [
      { k: 'claim', t: 'toggle', l: 'Przejmowanie ticketów', h: 'Po przejęciu reszta obsługi widzi, kto prowadzi sprawę.', d: true },
      { k: 'pingStaff', t: 'select', l: 'Powiadom przy nowym tickecie', h: 'Kogo bot oznaczy w nowym kanale.', o: ['Nikogo', '@Obsługa', '@here'], d: '@Obsługa' },
      { k: 'autoClose', t: 'select', l: 'Zamknij nieaktywny ticket po', h: 'Liczone od ostatniej wiadomości klienta.', o: ['Nigdy', '12 h', '24 h', '48 h', '7 dni'], d: '24 h' },
      { k: 'remind', t: 'toggle', l: 'Przypomnienie przed zamknięciem', h: 'Bot napisze do klienta 2 h przed automatycznym zamknięciem.', d: true },
      { k: 'closeReason', t: 'toggle', l: 'Wymagaj powodu zamknięcia', d: false },
      { k: 'hours', t: 'text', l: 'Godziny pracy obsługi', h: 'Poza nimi klient zobaczy informację o dłuższym czasie odpowiedzi.', d: '10:00–22:00' }]],
    ['Po zamknięciu', 'archive', [
      { k: 'transcripts', t: 'toggle', l: 'Transkrypt HTML', h: 'Cała rozmowa w stylu Discorda, z avatarami i załącznikami.', d: true },
      { k: 'tLog', t: 'select', l: 'Kanał transkryptów', o: _C, d: '#logi-serwera' },
      { k: 'tDm', t: 'toggle', l: 'Transkrypt w DM do klienta', d: true },
      { k: 'ratings', t: 'toggle', l: 'Prośba o ocenę obsługi', h: 'Gwiazdki 1–5 w wiadomości prywatnej.', d: true },
      { k: 'rateCh', t: 'select', l: 'Kanał ocen', o: _C, d: '#opinie' }]]
  ],
  exchange: [
    ['Pary i prowizje', 'percent', [
      { k: 'pairs', t: 'rows', l: 'Pary metod', h: 'Prowizja jest odejmowana od kwoty, którą wysyła klient.', max: 40,
        cols: [{ k: 'f', t: 'select', l: 'Wysyłam', o: _M }, { k: 'to', t: 'select', l: 'Dostaję', o: _M }, { k: 'fee', t: 'num', l: 'Prowizja %', min: 0, max: 50, step: 0.5, w: 110 }],
        add: { f: 'BLIK', to: 'PayPal', fee: 8 },
        d: [{ f: 'BLIK', to: 'PayPal', fee: 8 }, { f: 'PayPal', to: 'BLIK', fee: 10 }, { f: 'PSC', to: 'BLIK', fee: 18 }, { f: 'BLIK', to: 'USDT', fee: 5 }, { f: 'Revolut', to: 'BLIK', fee: 4 }, { f: 'BTC', to: 'BLIK', fee: 6 }] }]],
    ['Limity', 'gauge', [
      { k: 'min', t: 'num', l: 'Kwota minimalna', u: 'zł', min: 1, max: 100000, d: 20 },
      { k: 'max', t: 'num', l: 'Kwota maksymalna', u: 'zł', min: 1, max: 1000000, d: 5000 },
      { k: 'daily', t: 'num', l: 'Dzienny limit na klienta', h: '0 oznacza brak limitu.', u: 'zł', min: 0, max: 1000000, d: 0 },
      { k: 'round', t: 'select', l: 'Zaokrąglanie wyniku', o: ['Do grosza', 'Do złotówki w dół', 'Do złotówki w górę'], d: 'Do grosza' }]],
    ['Obsługa zleceń', 'arrow-left-right', [
      { k: 'channel', t: 'select', l: 'Kanał panelu wymiany', o: _C, d: '#exchange' },
      { k: 'hours', t: 'text', l: 'Godziny pracy', h: 'Poza nimi przycisk „Złóż zlecenie” jest nieaktywny.', d: '10:00–23:00' },
      { k: 'role', t: 'pick', l: 'Role exchangerów', h: 'Dostają powiadomienie o nowym zleceniu.', o: _R, d: ['@Exchanger'] },
      { k: 'verifiedOnly', t: 'toggle', l: 'Tylko dla zweryfikowanych', h: 'Zlecenie złoży tylko osoba z rolą weryfikacji.', d: true },
      { k: 'vouchAfter', t: 'toggle', l: 'Prośba o opinię po zleceniu', d: true },
      { k: 'stats', t: 'toggle', l: 'Dzienny raport obrotu', h: 'Podsumowanie dnia na kanale komunikatów bota.', d: true }]]
  ],
  shop: [
    ['Katalog', 'shopping-bag', [
      { k: 'products', t: 'rows', l: 'Produkty', h: 'Każdy produkt dostaje kartę z przyciskiem „Kup”.', max: 50,
        cols: [{ k: 'n', t: 'text', l: 'Produkt' }, { k: 'p', t: 'num', l: 'Cena (zł)', min: 0, max: 100000, step: 0.01, w: 116 }, { k: 's', t: 'num', l: 'Stan', min: 0, max: 99999, w: 92 }],
        add: { n: 'Nowy produkt', p: 10, s: 10 },
        d: [{ n: 'Konto Premium 30 dni', p: 24.99, s: 18 }, { n: 'Pakiet 1000 monet', p: 9.99, s: 250 }, { n: 'Grafika na zamówienie', p: 49, s: 0 }] },
      { k: 'channel', t: 'select', l: 'Kanał katalogu', o: _C, d: '#sklep' },
      { k: 'currency', t: 'select', l: 'Waluta', o: ['PLN', 'EUR', 'USD'], d: 'PLN' },
      { k: 'showStock', t: 'toggle', l: 'Pokazuj stan magazynu', h: 'Produkt ze stanem 0 dostaje oznaczenie „brak”.', d: true }]],
    ['Zamówienia', 'shopping-cart', [
      { k: 'cart', t: 'toggle', l: 'Koszyk', h: 'Klient dodaje kilka produktów i zamawia je w jednym tickecie.', d: true },
      { k: 'ticketCat', t: 'select', l: 'Zamówienie otwiera ticket w', o: _K, d: 'SKLEP' },
      { k: 'buyerRole', t: 'select', l: 'Rola po pierwszym zakupie', o: _NONE(_R), d: '@Klient' },
      { k: 'lowStock', t: 'num', l: 'Alert niskiego stanu', h: 'Powiadomienie dla obsługi, gdy stan spadnie do tej liczby.', min: 0, max: 1000, d: 3 }]],
    ['Kody rabatowe', 'badge-percent', [
      { k: 'codes', t: 'rows', l: 'Kody', h: 'Klient wpisuje kod w koszyku.', max: 50,
        cols: [{ k: 'c', t: 'text', l: 'Kod' }, { k: 'v', t: 'num', l: 'Rabat %', min: 1, max: 100, w: 100 }, { k: 'u', t: 'num', l: 'Limit użyć', min: 0, max: 99999, w: 110 }],
        add: { c: 'NOWYKOD', v: 10, u: 50 }, d: [{ c: 'START10', v: 10, u: 100 }, { c: 'VIP20', v: 20, u: 25 }] }]]
  ],
  vouch: [
    ['Opinie', 'star', [
      { k: 'channel', t: 'select', l: 'Kanał opinii', o: _C, d: '#opinie' },
      { k: 'requireTx', t: 'toggle', l: 'Tylko po transakcji', h: 'Opinię wystawi osoba z zamkniętym ticketem lub zamówieniem.', d: true },
      { k: 'minLen', t: 'range', l: 'Minimalna długość komentarza', min: 0, max: 200, u: ' znaków', z: 'Bez limitu', d: 20 },
      { k: 'cooldown', t: 'select', l: 'Jedna opinia na sprzedawcę co', o: ['Bez limitu', '24 h', '7 dni', '30 dni'], d: '7 dni' },
      { k: 'anon', t: 'toggle', l: 'Anonimowe opinie', d: false }]],
    ['Licznik i nagrody', 'award', [
      { k: 'counter', t: 'toggle', l: 'Licznik w nazwie kanału', h: 'Np. „opinie-1248”. Odświeżany co 10 minut.', d: true },
      { k: 'rewardRole', t: 'select', l: 'Rola za 25 opinii 5/5', o: _NONE(_R), d: '@VIP' },
      { k: 'notifySeller', t: 'toggle', l: 'DM do sprzedawcy o nowej opinii', d: true }]]
  ],
  moderation: [
    ['Ogólne', 'settings', [
      { k: 'modRoles', t: 'pick', l: 'Role moderacji', h: 'Mogą używać komend kar.', o: _R, d: ['@Moderator', '@Administrator'] },
      { k: 'logChannel', t: 'select', l: 'Kanał logów kar', o: _C, d: '#logi-kar' },
      { k: 'dm', t: 'toggle', l: 'Wiadomość do ukaranej osoby', h: 'Powód, czas kary i numer sprawy w DM.', d: true },
      { k: 'reason', t: 'toggle', l: 'Wymagaj powodu kary', h: 'Komenda bez powodu nie zadziała.', d: true },
      { k: 'appeal', t: 'toggle', l: 'Przycisk odwołania w DM', h: 'Ukarany może otworzyć ticket odwołania.', d: true },
      { k: 'hideMod', t: 'toggle', l: 'Ukryj moderatora w DM', d: false }]],
    ['Progi ostrzeżeń', 'gavel', [
      { k: 'warnMute', t: 'range', l: 'Wyciszenie po', min: 1, max: 10, u: ' ostrz.', d: 3 },
      { k: 'muteTime', t: 'select', l: 'Czas wyciszenia', o: ['10 min', '1 h', '6 h', '12 h', '24 h', '7 dni'], d: '1 h' },
      { k: 'warnKick', t: 'range', l: 'Wyrzucenie po', min: 2, max: 15, u: ' ostrz.', d: 5 },
      { k: 'warnBan', t: 'range', l: 'Ban po', min: 3, max: 20, u: ' ostrz.', d: 7 },
      { k: 'warnExpire', t: 'select', l: 'Ostrzeżenia wygasają po', o: ['7 dni', '30 dni', '90 dni', 'Nigdy'], d: '30 dni' }]],
    ['Czyszczenie i kanały', 'eraser', [
      { k: 'clearMax', t: 'range', l: 'Maksimum wiadomości w /clear', min: 10, max: 500, u: '', d: 100 },
      { k: 'slowDefault', t: 'select', l: 'Domyślny tryb powolny', o: ['5 s', '10 s', '30 s', '1 min', '5 min'], d: '10 s' },
      { k: 'lockMsg', t: 'text', l: 'Komunikat blokady kanału', d: 'Kanał jest tymczasowo zablokowany.' }]]
  ],
  automod: [
    ['Filtry i kary', 'shield-alert', [
      { k: 'links', t: 'filter', l: 'Linki', h: 'Poza dozwolonymi domenami', d: { on: true, a: 'Usuń' } },
      { k: 'invites', t: 'filter', l: 'Zaproszenia Discord', h: 'Linki do innych serwerów', d: { on: true, a: 'Usuń i ostrzeż' } },
      { k: 'spam', t: 'filter', l: 'Spam', h: 'Za dużo wiadomości w krótkim czasie', d: { on: true, a: 'Wycisz 10 min' } },
      { k: 'caps', t: 'filter', l: 'CAPS LOCK', h: 'Wiadomości pisane wielkimi literami', prem: 1, d: { on: false, a: 'Usuń' } },
      { k: 'mentions', t: 'filter', l: 'Masowe wzmianki', h: 'Wiele oznaczeń w jednej wiadomości', prem: 1, d: { on: true, a: 'Wycisz 1 h' } },
      { k: 'words', t: 'filter', l: 'Zakazane słowa', h: 'Lista słów poniżej', prem: 1, d: { on: true, a: 'Usuń i ostrzeż' } },
      { k: 'emoji', t: 'filter', l: 'Nadmiar emoji', h: 'Więcej niż 10 emoji w wiadomości', prem: 1, d: { on: false, a: 'Usuń' } },
      { k: 'newAcc', t: 'filter', l: 'Linki od nowych kont', h: 'Konta młodsze niż 3 dni', prem: 1, d: { on: true, a: 'Usuń' } }]],
    ['Progi', 'sliders-horizontal', [
      { k: 'spamCount', t: 'range', l: 'Spam: wiadomości w 5 s', min: 3, max: 15, u: '', d: 6 },
      { k: 'capsPct', t: 'range', l: 'CAPS: udział wielkich liter', min: 50, max: 100, u: '%', d: 70 },
      { k: 'mentionLimit', t: 'range', l: 'Limit wzmianek w wiadomości', min: 2, max: 20, u: '', d: 5 }]],
    ['Listy', 'list', [
      { k: 'wordList', t: 'tags', l: 'Zakazane słowa', h: 'Enter dodaje słowo.', d: ['scam', 'free nitro'] },
      { k: 'domains', t: 'tags', l: 'Dozwolone domeny', h: 'Linki do nich zawsze przechodzą.', d: ['youtube.com', 'tenor.com'] },
      { k: 'exempt', t: 'pick', l: 'Role bez filtrów', o: _R, d: ['@Moderator', '@Administrator'] },
      { k: 'exemptCh', t: 'pick', l: 'Kanały bez filtrów', o: _C, d: [] }]],
    ['Zachowanie', 'settings', [
      { k: 'escalate', t: 'toggle', l: 'Eskalacja kar', h: 'Kolejne naruszenie w ciągu 1 h dostaje surowszą karę.', d: true },
      { k: 'notify', t: 'toggle', l: 'Krótka informacja na kanale', h: 'Znika po 5 sekundach.', d: true },
      { k: 'ignoreBots', t: 'toggle', l: 'Pomijaj boty', d: true }]]
  ],
  security: [
    ['Wykrywanie raidu', 'shield', [
      { k: 'joins', t: 'range', l: 'Dołączenia uznane za raid', h: 'Liczba nowych osób w ciągu 10 sekund.', min: 3, max: 50, u: ' osób', d: 10 },
      { k: 'accAge', t: 'select', l: 'Minimalny wiek konta', o: ['Bez limitu', '1 dzień', '3 dni', '7 dni', '30 dni'], d: '3 dni' },
      { k: 'action', t: 'select', l: 'Reakcja na raid', o: ['Tylko powiadom', 'Wyrzuć nowe konta', 'Zbanuj nowe konta', 'Włącz lockdown'], d: 'Włącz lockdown' },
      { k: 'alert', t: 'pick', l: 'Powiadom role', o: _R, d: ['@Administrator'] }]],
    ['Anti-nuke', 'shield-off', [
      { k: 'chDel', t: 'range', l: 'Usunięte kanały na minutę', h: 'Po przekroczeniu sprawca traci uprawnienia.', min: 1, max: 20, u: '', d: 3 },
      { k: 'roleDel', t: 'range', l: 'Usunięte role na minutę', min: 1, max: 20, u: '', d: 3 },
      { k: 'bans', t: 'range', l: 'Bany na minutę', min: 1, max: 30, u: '', d: 5 },
      { k: 'punish', t: 'select', l: 'Kara dla sprawcy', o: ['Odbierz uprawnienia', 'Wyrzuć', 'Zbanuj'], d: 'Odbierz uprawnienia' },
      { k: 'whitelist', t: 'tags', l: 'Zaufane osoby i boty', h: 'Nazwy lub ID. Limity ich nie dotyczą.', d: ['Kuba', 'Mati'] }]],
    ['Lockdown', 'lock', [
      { k: 'lockCh', t: 'pick', l: 'Kanały do zablokowania', h: 'Brak zaznaczenia oznacza wszystkie kanały tekstowe.', o: _C, d: ['#ogólny', '#exchange', '#sklep'] },
      { k: 'lockMsg', t: 'text', l: 'Komunikat', d: 'Serwer jest chwilowo zablokowany z powodu ataku.' },
      { k: 'autoUnlock', t: 'select', l: 'Automatyczne odblokowanie po', o: ['Ręcznie', '10 min', '30 min', '1 h'], d: '30 min' }]]
  ],
  verify: [
    ['Weryfikacja', 'badge-check', [
      { k: 'channel', t: 'select', l: 'Kanał weryfikacji', o: _C, d: '#weryfikacja' },
      { k: 'role', t: 'select', l: 'Rola po weryfikacji', o: _R, d: '@Zweryfikowany' },
      { k: 'remove', t: 'select', l: 'Rola do zdjęcia', h: 'Np. rola „Niezweryfikowany”.', o: _NONE(_R), d: 'Brak' },
      { k: 'method', t: 'select', l: 'Metoda', o: ['Sam przycisk', 'Captcha z kodem', 'Pytanie z odpowiedzią'], d: 'Captcha z kodem' },
      { k: 'attempts', t: 'range', l: 'Liczba prób', min: 1, max: 10, u: '', d: 3 },
      { k: 'accAge', t: 'select', l: 'Minimalny wiek konta', o: ['Bez limitu', '1 dzień', '7 dni', '30 dni'], d: '7 dni' },
      { k: 'failAction', t: 'select', l: 'Po nieudanych próbach', o: ['Nic', 'Wyrzuć', 'Wycisz na 1 h'], d: 'Wyrzuć' },
      { k: 'dm', t: 'toggle', l: 'Potwierdzenie w DM', d: false }]]
  ],
  welcome: [
    ['Powitania', 'door-open', [
      { k: 'on', t: 'toggle', l: 'Wysyłaj powitania', d: true },
      { k: 'channel', t: 'select', l: 'Kanał', o: _C, d: '#powitania' },
      { k: 'msg', t: 'area', l: 'Treść', h: 'Zmienne: {user}, {server}, {count}.', d: 'Hej {user}, witaj na {server}! Jesteś {count}. osobą na serwerze.' }]],
    ['Karta graficzna', 'image', [
      { k: 'card', t: 'toggle', l: 'Karta z avatarem', d: true },
      { k: 'color', t: 'color', l: 'Kolor karty', d: '#F5C518' },
      { k: 'cardText', t: 'text', l: 'Napis na karcie', h: 'Zmienna: {user}.', d: 'Witaj, {user}!' }]],
    ['Wiadomość prywatna', 'send', [
      { k: 'dm', t: 'toggle', l: 'DM po dołączeniu', d: false },
      { k: 'dmMsg', t: 'area', l: 'Treść DM', d: 'Dzięki za dołączenie! Zajrzyj na #regulamin.' }]],
    ['Pożegnania', 'log-out', [
      { k: 'bye', t: 'toggle', l: 'Wysyłaj pożegnania', d: false },
      { k: 'byeCh', t: 'select', l: 'Kanał pożegnań', o: _C, d: '#ogólny' },
      { k: 'byeMsg', t: 'text', l: 'Treść', h: 'Zmienne: {user}, {count}.', d: '{user} opuścił(a) serwer. Zostało nas {count}.' }]],
    ['Autorole', 'user-check', [
      { k: 'autoroles', t: 'pick', l: 'Role dla nowych osób', o: _R, d: ['@Klient'] },
      { k: 'botRoles', t: 'pick', l: 'Role dla botów', o: _R, d: [] },
      { k: 'delay', t: 'select', l: 'Opóźnienie nadania', h: 'Chroni przed kontami, które od razu wychodzą.', o: ['Od razu', '1 min', '5 min', '10 min'], d: 'Od razu' }]]
  ],
  roles: [
    ['Panel ról', 'mouse-pointer-click', [
      { k: 'channel', t: 'select', l: 'Kanał panelu', o: _C, d: '#ogólny' },
      { k: 'type', t: 'select', l: 'Rodzaj', o: ['Przyciski', 'Menu wyboru'], d: 'Przyciski' },
      { k: 'mode', t: 'select', l: 'Tryb', h: '„Jedna z grupy” zdejmuje poprzednią rolę z tego panelu.', o: ['Przełącz', 'Tylko dodaj', 'Jedna z grupy'], d: 'Przełącz' },
      { k: 'items', t: 'rows', l: 'Role w panelu', max: 25,
        cols: [{ k: 'l', t: 'text', l: 'Etykieta' }, { k: 'r', t: 'select', l: 'Rola', o: _R }, { k: 's', t: 'select', l: 'Kolor', o: ['Niebieski', 'Szary', 'Zielony', 'Czerwony'], w: 130 }],
        add: { l: 'Nowa rola', r: '@VIP', s: 'Szary' },
        d: [{ l: 'Promocje', r: '@Klient', s: 'Niebieski' }, { l: 'Exchange', r: '@Exchanger', s: 'Zielony' }, { l: 'VIP', r: '@VIP', s: 'Szary' }] }]],
    ['Zasady', 'list-checks', [
      { k: 'maxRoles', t: 'range', l: 'Limit ról z panelu', min: 0, max: 25, u: '', z: 'Bez limitu', d: 0 },
      { k: 'req', t: 'select', l: 'Wymagana rola', o: _NONE(_R), d: '@Zweryfikowany' },
      { k: 'confirm', t: 'toggle', l: 'Potwierdzenie po kliknięciu', h: 'Prywatna odpowiedź „Dodano rolę …”.', d: true }]]
  ],
  levels: [
    ['XP', 'trophy', [
      { k: 'xpMin', t: 'range', l: 'Minimalne XP za wiadomość', min: 5, max: 50, u: ' XP', d: 15 },
      { k: 'xpMax', t: 'range', l: 'Maksymalne XP za wiadomość', min: 5, max: 100, u: ' XP', d: 25 },
      { k: 'cooldown', t: 'select', l: 'Odstęp między nagrodami', h: 'Chroni przed nabijaniem XP spamem.', o: ['30 s', '60 s', '2 min', '5 min'], d: '60 s' },
      { k: 'voice', t: 'toggle', l: 'XP za czas na głosowym', d: true },
      { k: 'voiceXp', t: 'range', l: 'XP za minutę na głosowym', min: 1, max: 20, u: ' XP', d: 5 }]],
    ['Awans', 'sparkles', [
      { k: 'lvlMsg', t: 'select', l: 'Wiadomość o awansie', o: ['Na kanale', 'W DM', 'Wyłączona'], d: 'Na kanale' },
      { k: 'lvlCh', t: 'select', l: 'Kanał awansów', o: _C, d: '#ogólny' },
      { k: 'lvlText', t: 'text', l: 'Treść', h: 'Zmienne: {user}, {level}.', d: 'GG {user}, masz poziom {level}!' }]],
    ['Nagrody', 'gift', [
      { k: 'rewards', t: 'rows', l: 'Rola za poziom', max: 50,
        cols: [{ k: 'lv', t: 'num', l: 'Poziom', min: 1, max: 500, w: 100 }, { k: 'r', t: 'select', l: 'Rola', o: _R }],
        add: { lv: 30, r: '@VIP' }, d: [{ lv: 5, r: '@Klient' }, { lv: 10, r: '@VIP' }, { lv: 25, r: '@Exchanger' }] },
      { k: 'stack', t: 'toggle', l: 'Zostawiaj poprzednie role-nagrody', d: false }]],
    ['Mnożniki i wyjątki', 'percent', [
      { k: 'mult', t: 'rows', l: 'Mnożniki XP', max: 20,
        cols: [{ k: 'r', t: 'select', l: 'Rola', o: _R }, { k: 'x', t: 'num', l: 'Mnożnik', min: 1, max: 5, step: 0.1, w: 100 }],
        add: { r: '@VIP', x: 1.5 }, d: [{ r: '@Booster', x: 1.5 }] },
      { k: 'noXp', t: 'pick', l: 'Kanały bez XP', o: _C, d: ['#ogłoszenia'] },
      { k: 'noXpRoles', t: 'pick', l: 'Role bez XP', o: _R, d: [] }]],
    ['Karta profilu', 'id-card', [
      { k: 'cardColor', t: 'color', l: 'Domyślny kolor karty', d: '#F5C518' },
      { k: 'customCards', t: 'toggle', l: 'Członkowie zmieniają wygląd karty', h: 'Kolor, tło i opis w /profil ustaw.', prem: 1, d: true },
      { k: 'showRank', t: 'toggle', l: 'Pokazuj miejsce w rankingu', d: true }]]
  ],
  economy: [
    ['Waluta', 'coins', [
      { k: 'name', t: 'text', l: 'Nazwa waluty', d: 'monety' },
      { k: 'start', t: 'num', l: 'Saldo startowe', min: 0, max: 1000000, d: 100 },
      { k: 'daily', t: 'num', l: 'Nagroda /daily', min: 0, max: 1000000, d: 250 },
      { k: 'streak', t: 'toggle', l: 'Bonus za serię daily', h: '+10% za każdy dzień serii, najwyżej +100%.', d: true },
      { k: 'work', t: 'num', l: 'Maksymalny zarobek /praca', min: 0, max: 1000000, d: 400 },
      { k: 'workCd', t: 'select', l: 'Odstęp /praca', o: ['1 h', '2 h', '4 h', '8 h'], d: '4 h' },
      { k: 'msgCoins', t: 'range', l: 'Monety za wiadomość', min: 0, max: 20, u: '', z: 'Wyłączone', d: 1 }]],
    ['Przelewy', 'send', [
      { k: 'transfers', t: 'toggle', l: 'Przelewy między członkami', d: true },
      { k: 'tax', t: 'range', l: 'Podatek od przelewu', min: 0, max: 30, u: '%', z: 'Bez podatku', d: 5 },
      { k: 'minTransfer', t: 'num', l: 'Minimalny przelew', min: 1, max: 1000000, d: 10 }]],
    ['Sklep ról', 'store', [
      { k: 'items', t: 'rows', l: 'Przedmioty', max: 50,
        cols: [{ k: 'n', t: 'text', l: 'Nazwa' }, { k: 'r', t: 'select', l: 'Rola', o: _NONE(_R) }, { k: 'p', t: 'num', l: 'Cena', min: 0, max: 10000000, w: 116 }],
        add: { n: 'Nowy przedmiot', r: 'Brak', p: 1000 }, d: [{ n: 'Rola VIP na 30 dni', r: '@VIP', p: 25000 }, { n: 'Kolor nicku', r: 'Brak', p: 8000 }] }]]
  ],
  giveaway: [
    ['Konkursy', 'gift', [
      { k: 'channel', t: 'select', l: 'Domyślny kanał', o: _C, d: '#konkursy' },
      { k: 'managers', t: 'pick', l: 'Role tworzące konkursy', o: _R, d: ['@Moderator'] },
      { k: 'ping', t: 'select', l: 'Oznaczenie przy starcie', o: ['Brak', '@here', '@everyone'], d: '@here' },
      { k: 'dmWinner', t: 'toggle', l: 'DM do zwycięzców', d: true },
      { k: 'claim', t: 'select', l: 'Czas na odebranie nagrody', o: ['Bez limitu', '24 h', '48 h', '7 dni'], d: '48 h' }]],
    ['Wymagania domyślne', 'list-checks', [
      { k: 'reqRole', t: 'select', l: 'Wymagana rola', o: _NONE(_R), d: '@Zweryfikowany' },
      { k: 'reqLevel', t: 'range', l: 'Minimalny poziom', min: 0, max: 50, u: '', z: 'Bez wymagań', d: 0 },
      { k: 'reqInv', t: 'range', l: 'Minimalne zaproszenia', min: 0, max: 50, u: '', z: 'Bez wymagań', d: 0 },
      { k: 'accAge', t: 'select', l: 'Wiek konta', o: ['Bez limitu', '7 dni', '30 dni'], d: '7 dni' }]],
    ['Dodatkowe losy', 'sparkles', [
      { k: 'bonus', t: 'rows', l: 'Losy dla ról', max: 10,
        cols: [{ k: 'r', t: 'select', l: 'Rola', o: _R }, { k: 'x', t: 'num', l: 'Losy', min: 1, max: 10, w: 90 }],
        add: { r: '@VIP', x: 2 }, d: [{ r: '@Booster', x: 2 }] }]]
  ],
  invites: [
    ['Liczenie', 'user-plus', [
      { k: 'channel', t: 'select', l: 'Kanał informacji', o: _C, d: '#powitania' },
      { k: 'msg', t: 'text', l: 'Treść', h: 'Zmienne: {user}, {inviter}, {invites}.', d: '{user} dołączył(a) z zaproszenia {inviter} ({invites}).' },
      { k: 'fakeAge', t: 'select', l: 'Fałszywe, gdy konto młodsze niż', o: ['1 dzień', '3 dni', '7 dni'], d: '3 dni' },
      { k: 'leaveSub', t: 'toggle', l: 'Odejmuj osoby, które wyszły', d: true }]],
    ['Nagrody', 'gift', [
      { k: 'rewards', t: 'rows', l: 'Rola za zaproszenia', max: 30,
        cols: [{ k: 'n', t: 'num', l: 'Zaproszenia', min: 1, max: 1000, w: 130 }, { k: 'r', t: 'select', l: 'Rola', o: _R }],
        add: { n: 50, r: '@VIP' }, d: [{ n: 5, r: '@Klient' }, { n: 25, r: '@VIP' }] }]]
  ],
  suggestions: [
    ['Sugestie', 'lightbulb', [
      { k: 'channel', t: 'select', l: 'Kanał sugestii', o: _C, d: '#sugestie' },
      { k: 'thread', t: 'toggle', l: 'Wątek dyskusji pod sugestią', d: true },
      { k: 'anon', t: 'toggle', l: 'Sugestie anonimowe', d: false },
      { k: 'staffCh', t: 'select', l: 'Kanał decyzji obsługi', o: _C, d: '#logi-serwera' },
      { k: 'autoAccept', t: 'range', l: 'Automatyczna akceptacja przy', min: 0, max: 100, u: ' głosach', z: 'Wyłączona', d: 0 },
      { k: 'dmAuthor', t: 'toggle', l: 'DM do autora o zmianie statusu', d: true }]]
  ],
  logs: [
    ['Grupy zdarzeń', 'scroll-text', [
      { k: 'msg', t: 'logrow', l: 'Wiadomości', h: 'Edycje i usunięcia', d: { on: true, ch: '#logi-serwera' } },
      { k: 'members', t: 'logrow', l: 'Członkowie', h: 'Dołączenia, wyjścia, nicki', d: { on: true, ch: '#logi-serwera' } },
      { k: 'roles', t: 'logrow', l: 'Role', h: 'Nadania i zmiany ról', d: { on: true, ch: '#logi-serwera' } },
      { k: 'channels', t: 'logrow', l: 'Kanały', h: 'Tworzenie, zmiany, uprawnienia', d: { on: false, ch: '#logi-serwera' } },
      { k: 'voice', t: 'logrow', l: 'Kanały głosowe', h: 'Wejścia i wyjścia', d: { on: false, ch: '#logi-serwera' } },
      { k: 'mod', t: 'logrow', l: 'Moderacja', h: 'Kary i sprawy', d: { on: true, ch: '#logi-kar' } },
      { k: 'invites', t: 'logrow', l: 'Zaproszenia', h: 'Tworzenie i użycie zaproszeń', d: { on: false, ch: '#logi-serwera' } },
      { k: 'server', t: 'logrow', l: 'Serwer', h: 'Nazwa, ikona, emoji, boosty', d: { on: true, ch: '#logi-serwera' } }]],
    ['Opcje', 'settings', [
      { k: 'ignoreCh', t: 'pick', l: 'Pomijaj kanały', o: _C, d: [] },
      { k: 'ignoreBots', t: 'toggle', l: 'Pomijaj boty', d: true },
      { k: 'attach', t: 'toggle', l: 'Zachowuj załączniki usuniętych wiadomości', h: 'Przez czas zależny od licencji.', d: true }]]
  ],
  channels: [
    ['Kanały głosowe na żądanie', 'volume-2', [
      { k: 'voice', t: 'select', l: 'Kanał „Dołącz, aby utworzyć”', o: SAMPLE.voice, d: 'Utwórz kanał' },
      { k: 'voiceName', t: 'text', l: 'Nazwa nowego kanału', h: 'Zmienna: {user}.', d: 'Kanał {user}', pv: 'voice' },
      { k: 'voiceLimit', t: 'range', l: 'Domyślny limit osób', min: 0, max: 25, u: '', z: 'Bez limitu', d: 0 },
      { k: 'deleteEmpty', t: 'select', l: 'Usuń pusty kanał po', o: ['Od razu', '1 min', '5 min'], d: 'Od razu' },
      { k: 'ownerPerms', t: 'pick', l: 'Właściciel kanału może', o: ['Zmienić nazwę', 'Ustawić limit', 'Zablokować', 'Wyrzucać', 'Przekazać kanał'], d: ['Zmienić nazwę', 'Ustawić limit', 'Zablokować', 'Wyrzucać', 'Przekazać kanał'] }]],
    ['Kanały-liczniki', 'chart-column', [
      { k: 'counters', t: 'rows', l: 'Liczniki', h: 'Zmienne: {members}, {online}, {boosts}.', max: 10,
        cols: [{ k: 't', t: 'text', l: 'Szablon nazwy' }, { k: 'type', t: 'select', l: 'Typ kanału', o: ['Głosowy', 'Tekstowy'], w: 140 }],
        add: { t: 'Boty: {bots}', type: 'Głosowy' }, d: [{ t: 'Członkowie: {members}', type: 'Głosowy' }, { t: 'Online: {online}', type: 'Głosowy' }, { t: 'Boosty: {boosts}', type: 'Głosowy' }] },
      { k: 'refresh', t: 'select', l: 'Odświeżanie', h: 'Discord pozwala zmienić nazwę kanału 2 razy na 10 minut.', o: ['10 min', '15 min', '30 min'], d: '10 min' }]]
  ],
  embeds: [
    ['Ogłoszenia', 'megaphone', [
      { k: 'channel', t: 'select', l: 'Domyślny kanał', o: _C, d: '#ogłoszenia' },
      { k: 'ping', t: 'select', l: 'Domyślne oznaczenie', o: ['Brak', '@here', '@everyone'], d: 'Brak' },
      { k: 'publish', t: 'toggle', l: 'Publikuj na kanałach ogłoszeń', h: 'Wiadomość trafi też na serwery obserwujące kanał.', d: true }]],
    ['Harmonogram', 'calendar-clock', [
      { k: 'scheduled', t: 'rows', l: 'Zaplanowane ogłoszenia', max: 25,
        cols: [{ k: 'n', t: 'text', l: 'Nazwa' }, { k: 'when', t: 'text', l: 'Kiedy', w: 140 }, { k: 'rep', t: 'select', l: 'Powtarzaj', o: ['Raz', 'Codziennie', 'Co tydzień', 'Co miesiąc'], w: 150 }],
        add: { n: 'Nowe ogłoszenie', when: 'pt 18:00', rep: 'Co tydzień' },
        d: [{ n: 'Promocje weekendowe', when: 'pt 18:00', rep: 'Co tydzień' }, { n: 'Przypomnienie o regulaminie', when: '1. dzień 12:00', rep: 'Co miesiąc' }] }]]
  ],
  custom: [
    ['Własne komendy', 'terminal', [
      { k: 'cmds', t: 'rows', l: 'Komendy', h: 'Nazwa bez ukośnika, małymi literami.', max: 50, freeMax: 0,
        cols: [{ k: 'n', t: 'text', l: 'Nazwa', w: 150 }, { k: 'r', t: 'text', l: 'Odpowiedź' }, { k: 'v', t: 'select', l: 'Widzi', o: ['Wszyscy', 'Tylko wywołujący'], w: 170 }],
        add: { n: 'nowa', r: 'Treść odpowiedzi', v: 'Wszyscy' }, d: [{ n: 'cennik', r: 'Aktualny cennik znajdziesz na #sklep.', v: 'Wszyscy' }, { n: 'platnosci', r: 'Przyjmujemy BLIK, PayPal, PSC i krypto.', v: 'Tylko wywołujący' }] }]],
    ['Autoodpowiedzi', 'message-square', [
      { k: 'auto', t: 'rows', l: 'Frazy', max: 50,
        cols: [{ k: 'p', t: 'text', l: 'Fraza' }, { k: 'r', t: 'text', l: 'Odpowiedź' }, { k: 'm', t: 'select', l: 'Dopasowanie', o: ['Zawiera', 'Dokładnie', 'Zaczyna się od'], w: 160 }],
        add: { p: 'fraza', r: 'Odpowiedź', m: 'Zawiera' }, d: [{ p: 'jaki kurs', r: 'Aktualne kursy znajdziesz na #exchange.', m: 'Zawiera' }] },
      { k: 'cd', t: 'select', l: 'Odstęp między odpowiedziami', o: ['Brak', '10 s', '30 s', '1 min'], d: '30 s' }]]
  ],
  backup: [
    ['Kopie', 'archive', [
      { k: 'auto', t: 'toggle', l: 'Automatyczna kopia', d: true },
      { k: 'freq', t: 'select', l: 'Częstotliwość', o: ['Co 12 h', 'Co 24 h', 'Co tydzień'], d: 'Co 24 h' },
      { k: 'keep', t: 'range', l: 'Przechowuj ostatnie', min: 1, max: 30, u: ' kopii', d: 14 },
      { k: 'what', t: 'pick', l: 'Zakres kopii', o: ['Role', 'Kanały', 'Uprawnienia', 'Ustawienia ChalyBota', 'Bany'], d: ['Role', 'Kanały', 'Uprawnienia', 'Ustawienia ChalyBota'] }]]
  ],
  whitelabel: [
    ['Wygląd bota', 'bot', [
      { k: 'name', t: 'text', l: 'Nazwa bota', d: 'NovaShop Bot' },
      { k: 'status', t: 'select', l: 'Status', o: ['Dostępny', 'Zaraz wracam', 'Nie przeszkadzać'], d: 'Dostępny' },
      { k: 'actType', t: 'select', l: 'Rodzaj aktywności', o: ['Gra w', 'Ogląda', 'Słucha', 'Własny'], d: 'Własny' },
      { k: 'activity', t: 'text', l: 'Aktywność', d: 'Obsługuję zamówienia' },
      { k: 'color', t: 'color', l: 'Kolor wiadomości', d: '#5B9BFF' },
      { k: 'footer', t: 'text', l: 'Stopka wiadomości', d: 'NovaShop · szybkie zamówienia' }]]
  ]
};
