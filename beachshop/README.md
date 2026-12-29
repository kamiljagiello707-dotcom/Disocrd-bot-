# 🌴 BeachShop – bot Discord dla sklepu

Nasze produkty, tickety, legitki z przyciskiem **Potwierdzam Odebranie Produktu**, opinie, kadra, rekrutacja, ekipa Media, wpłaty na projekt, FAQ, panel klienta,
sprzedawcy i ownera, losowanie zniżek, restock, rozliczenia LTC, konkursy, zaproszenia, blacklista, oszuści, weryfikacja i logi.
Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **21 ról, 69 kanałów, 20 kategorii i 29 paneli**. Ustawia też nazwę `🌴ヽBεɑchShop™ヽNa Fali Najlepszych Cen`, a jak serwer nie ma ikony, to wrzuca logo.

---

## 🛒 Jak lecą zakupy
1. Klient na `#nasze-produkty` wybiera kategorię, potem ofertę i widzi produkty z ceną. Może też wpisać nazwę na `#wyszukaj-produkt`.
2. Klika `Kup Teraz` i produkt **wpisuje się sam**. Zostaje ilość, metoda płatności i kod z losowania zniżek, jeśli go ma. Kwota liczy się sama.
   - **Zakup przez `#stwórz-ticketa`:** okienko jest puste i klient sam wpisuje, czego chce. Wpisze coś z oferty (np. `netflix`) → bot sam dobierze produkt i cenę. Wpisze coś innego → sprzedawca po przejęciu klika `Ustaw Cenę`, a klient od razu dostaje dane do wpłaty.
3. Powstaje ticket. Sprzedawca klika `Przejmij Ticketa`, ticket wskakuje do jego kategorii `〜 🐙︲BεɑchShop • Nick 〜`, a klient dostaje dane do wpłaty z przyciskami `Kopiuj` i `Ping`.
4. Wpłatę sprzedawca sprawdza u siebie. Jak produkt jest wysłany: `Ustawienia Ticketa` → `Zrealizowano`.
5. Na ticket leci [**Ticket Rozliczony**](#-ticket-rozliczony), a pod nim **Potwierdź Odbiór**.
6. Sprzedawca klika `Zamknij Ticketa` i **musi wpisać, ile na nim zarabia**. Bez tego ticket się nie zamknie.

**Klient nigdy nie zamknie ticketa.** Sprzedawca zamyka tylko swój i dopiero po `Zrealizowano`, a administracja każdy.

## 🧾 Ticket Rozliczony
Klient widzi na nim:
- **Twoje Zakupy:** co kupił, za ile i czym, jaką ma rangę i ile brakuje do następnej. Od drugiego zakupu dochodzi `Razem U Nas`.
- **Warto Wiedzieć:** zasady legit checka i wpłat, żeby nikomu nie wysyłał kodów, i gdzie zgłosić, że produkt padł.

| Przycisk | Co robi |
|---|---|
| `Wystaw Opinię` | okienko z opinią od razu na tickecie |
| `Kup Ponownie` | nowe zamówienie na ten sam produkt. Znika, gdy produktu nie ma już w ofercie |
| `Coś Nie Działa` | klient wpisuje, co się dzieje, a sprzedawca dostaje ping i PV. Zaplanowane zamknięcie ticketa się odwołuje, a przy pierwszym zgłoszeniu czas na potwierdzenie odbioru leci od nowa |
| `Zamknij Ticketa` | tylko dla ekipy |

`Coś Nie Działa` można kliknąć raz na 10 minut (`src/config.js` → `tickets.problemEveryMin`).

## 💵 Zarobki sprzedawców
- Sprzedawca może wpisać zarobek od razu. Ticket zamknie się wtedy sam, gdy klient potwierdzi odbiór albo miną 2 godziny.
- Nie zamyka ticketa? Co 6 godzin dostaje przypomnienie na PV.
- Każdy wpis widać na `#logi-finansów`, a podsumowanie na `#panel-ownera` → `Zarobki Sprzedawców` (dzisiaj, tydzień, miesiąc, łącznie). Klient nigdzie tego nie widzi.
- Gdy ticket zamyka administracja, pole może zostać puste. W logach jest wtedy „Nie wpisany”.
- Zwrot kasuje zarobek z podsumowania.
- **Na blackliście bot sam nikogo nie umieszcza.** Robisz to przez `/blacklista`.
- Nie chcesz pytania o zarobek? `src/config.js` → `tickets.askProfit: false`.

## 🌊 Jak działają legitki
Po `Zrealizowano` na tickecie ląduje **Potwierdź Odbiór** z zielonym przyciskiem.

| Co robi klient | Co leci na `#legit-checki` |
|---|---|
| klika **Potwierdzam Odebranie Produktu** | karta z dopiskiem **Zakup został potwierdzony** |
| nie klika przez **2 godziny** | ta sama karta, ale z dopiskiem **Zakup nie został potwierdzony** |

- Przycisk działa tylko u osoby, która kupiła. Po godzinie bot raz jej przypomina.
- Po potwierdzeniu ticket zamyka się minutę później (o ile sprzedawca wpisał już zarobek), a transkrypt leci na kanał i na PV klienta.
- **Klient napisał, że coś nie gra?** Karta i tak poleci jako niepotwierdzona, ale ticket zostaje otwarty. Jak klient kliknie później, karta sama zmieni się na potwierdzoną.
- **Zwrot** (`/zwrot`) usuwa kartę z kanału, z liczników i ze statystyk.
- Na `#legit-checki` pisze tylko bot, więc nikt nie wrzuci fałszywej legitki.

Czas zmienisz w `src/config.js` → `lc.confirmH`.

## 🔔 Auto Ping po zakupie
Klikasz `Zrealizowano`, a klient **w tej samej chwili** dostaje ping na 4 kanałach: `#legit-checki`, `#opinie-klientów`, `#zaznacz-reakcje` i `#czy-legit`. Po **1 sekundzie** pingi znikają, więc na kanałach nic nie zostaje, a klient od razu widzi, gdzie ma wejść.

- **Inne kanały albo wyłączenie:** `#panel-ownera` → `Auto Ping`. Do wyboru jest 18 kanałów, a `Sprawdź Na Sobie` pokaże Ci, jak to działa.
- Ping leci raz na zamówienie. Bot padł akurat w tej sekundzie? Po starcie sam posprząta.
- **Czas:** `src/config.js` → `autoPing.seconds`.

## 🔥 Promocje
`#panel-ownera` → `Promocje` → `Nowa Promocja`:
1. Wybierz, co ma być tańsze: cała oferta, kategoria albo jedna oferta.
2. Wpisz nazwę, zniżkę w % i czas, np. `24h` albo `3d`.

Bot sam przelicza ceny (na produktach, w tickecie i na restocku) i wrzuca kartę z pingiem na `#promocje`. Po czasie ceny **same wracają do normy**, a karta zmienia się na „Promocja Zakończona”. Skończyć wcześniej? To samo miejsce → `Zakończ Promocję Teraz`.

- Kto złożył zamówienie w trakcie promocji, płaci cenę z promocji, nawet jak ta się skończy.
- Wylosowana zniżka działa razem z promocją. Nie chcesz tak? `src/config.js` → `promo.withCodes: false`.

## ⭐ Zniżka za opinię
Na start jest **wyłączona**. Włączasz ją na `#panel-ownera` → `Zniżka Za Opinię`: wpisz, ile procent i ile dni ma działać kod. `0` = wyłączone.

Klient wystawia opinię po zakupie i od razu dostaje kod na następne zamówienie. Jeden zakup = jeden kod, więc nikt nie nabije ich opiniami.

## 💰 Jak zmienić ceny i produkty
Wszystko na `#panel-ownera` → `Ceny I Produkty`, bez grzebania w plikach:
1. Wybierz kategorię, ofertę i produkt.
2. Zmień cenę, nazwę, opis albo sztuki. `Zmień Ceny` poprawia całą ofertę naraz.
3. `Dodaj Produkt` dorzuca nowy. Możesz od razu wrzucić do **5 zdjęć**.

- **Opis** pisz po przecinku, np. `1 miesiąc, Osobny profil`. Czas trwania bot pokaże w osobnym wierszu.
- **Sztuki:** puste pole = bez limitu, `0` = wyprzedane. Po zakupie schodzą same.
- **Restock leci sam:** wyprzedany produkt znowu ma sztuki → ogłoszenie z pingiem na `#restock`. Ręcznie wrzucisz je przez `/restock`.
- **Powiadom Mnie:** przy wyprzedanym produkcie klient klika ten przycisk i po dostawie dostaje PV. Drugi klik go wypisuje.

**Ceny i produkty na start są przykładowe** – przejrzyj je, zanim otworzysz serwer.

## 💻 Jak lecą rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto ze sprzedawców ma do zapłaty **5 PLN**.
2. Sprzedawca klika `Zapłać LTC` i dostaje adres z dokładną kwotą, a po przelewie `Podaj TXID` (numer transakcji z portfela).
3. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
4. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Właściciel domyślnie nie płaci. Zmienisz to na `#panel-rozliczeń` → `Wybierz, kto płaci`.

## 💼 Jak leci rekrutacja
1. Na `#rekrutacja` ktoś wybiera stanowisko i wypełnia krótkie okienko.
2. Bot sam sprawdza wymagania. Za mało legitek, lat, obserwujących albo za świeże konto = podanie nie przechodzi, a próba trafia na logi ekipy.
3. Powstaje prywatny ticket. Widzi go tylko ta osoba, administracja i właściciele.
4. Klikasz `Przyjmij` albo `Odrzuć`. Ranga, karta na `#awanse` albo `#zmiany` i PV lecą same, a ticket zamyka się po 10 minutach.

| Stanowisko | Wymagania na start | Co dostaje po przyjęciu |
|---|---|---|
| **Pomocnik** | 14 lat, konto Discord 14 dni | rangę **Pomocnik** albo **Okres Próbny** (wybierasz) |
| **Sprzedawca** | **50 legit checków**, 16 lat, konto Discord 30 dni + screeny legitek | rangę **Sprzedawca** i limit, który bot podpowiada z liczby legitek |
| **Media** | **100 obserwujących**, 14 lat, konto Discord 14 dni + link do profilu | rangę **Media** i dostęp do Strefy Media |

- **Liczbę legitek kandydat wpisuje sam**, więc przed przyjęciem zerknij na screeny i link. Kopia screenów zostaje na `#dowody`.
- **Media:** liczbę obserwujących też wpisuje kandydat. Link do profilu na tickecie da się kliknąć, więc sprawdzisz to w sekundę.
- Przy przyjmowaniu na Media możesz wpisać, co ta osoba dostaje, np. `Nitro za 3 filmy w tygodniu`. Widać to tylko na tickecie, na PV i w logach.
- **Zmiana wymagań:** `#panel-ownera` → `Rekrutacja`. Tam też zamkniesz stanowisko albo wpiszesz, ile osób szukasz (po ostatniej zamknie się samo).
- Po odrzuceniu następne podanie można wysłać za 7 dni.
- Pytania, limity i czasy: `src/config.js` → `recruit`.

## 🎬 Ekipa Media
1. Osoba z rangą **Media** wybiera na `#panel-media` → `Dodaj Film` i wkleja link oraz tytuł.
2. Film leci na `#nasze-filmy` z przyciskiem `Obejrzyj Film` i pingiem dla chętnych (`#wybierz-pingi` → `Filmy`).
3. Przy filmie z YouTube bot sam bierze miniaturkę. Przy innych stronach można dodać własne zdjęcie.

- Pasują linki z TikToka, YouTube, Instagrama, Twitcha i Kicka. Ten sam film nie wejdzie drugi raz, a między filmami jednej osoby jest 30 minut przerwy.
- Usuniesz kartę filmu? Zniknie też z liczb i z licznika w nazwie kanału.
- **Kto ile nagrywa:** `#panel-ownera` → `Ekipa Media`. Tam też dodasz i usuniesz osobę bez podania.
- Strony i przerwa: `src/config.js` → `media`.

## 🍹 Strefa VIP
`#oferty-vip`, `#czat-vip` i głosowy widzą rangi **Stały Klient**, **VIP** i **Legenda**, czyli od 150 PLN wydanych w sklepie.

- Ofertę tylko dla nich wrzucisz przez `/ogloszenie` → `Oferty VIP`.
- Blacklista zabiera te rangi. Po zdjęciu z listy wracają same, a rangę Media dajesz od nowa.
- Kto tam wchodzi: `src/config.js` → `vipZone`.

## 💛 Wpłaty na projekt
Kto chce, może dorzucić się do rozwoju serwera. To dobrowolne wsparcie, a nie zakup, więc nie liczy się do sprzedaży ani rang za wydatki.

**Ustaw raz:** `#panel-ownera` → `Wpłaty Na Projekt`
1. `Dodaj Dane` – numer BLIK, PayPal, adres LTC i reszta. Klient widzi potem tylko metody, do których są dane (i PSC, bo tam wystarczy kod).
2. `Ustaw Cel` (opcjonalnie) – np. `Boosty na serwer` i `200`. Na panelu widać wtedy, ile już jest, a po dobiciu do celu bot sam to ogłasza.

**Jak to leci:**
1. Ktoś klika `Wesprzyj Projekt`, wpisuje kwotę, metodę i wiadomość. Może też wpłacić **anonimowo**.
2. Powstaje ticket, który widzi tylko administracja, a bot od razu wysyła na niego dane do wpłaty.
3. Sprawdzasz u siebie, czy kaska doszła, i klikasz `Potwierdź Wpłatę` (może to tylko właściciel i współwłaściciel).
4. Na `#wpłaty-na-projekt` wpada karta z podziękowaniem, osoba dostaje rangę **Wspierający**, a ticket zamyka się sam.

- Kaska przyszła poza ticketem? `Dodaj Wpłatę` w tym samym panelu.
- Zwrot albo pomyłka? Usuń kartę z kanału – wpłata zniknie z liczb i z topki.
- Najmniejsza i największa kwota: `src/config.js` → `donate`.

## ❓ FAQ
Na `#faq` klient wybiera pytanie z listy i od razu dostaje odpowiedź, którą widzi tylko on. Nie ma jego pytania? `Mam Inne Pytanie` otwiera ticket.

**Twoje pytania:** `#panel-ownera` → `FAQ`. Tam dodasz, zmienisz i usuniesz pytanie (zmieści się 25), a pod odpowiedź możesz dać przycisk do kanału. Na start jest 13 pytań, które pasują do ustawień bota. Zmienisz potem regulamin albo progi rang? Zerknij też tutaj.

## 🛟 Serwer zapasowy
Drugi serwer na wypadek, gdyby ten zniknął. Klienci dołączają do niego z `#serwer-zapasowy`.
1. Na drugim serwerze zrób zaproszenie: `Zaproś` → `Edytuj Link` → **Nigdy nie wygasa** i bez limitu użyć.
2. `#panel-ownera` → `Serwer Zapasowy` → wklej link.

Bot sam pokazuje, ile osób już tam jest. Link przestanie działać? Bot zdejmie go z panelu i napisze na `#logi-serwera`. Bot na drugi serwer nie wchodzi, pokazuje tylko link.

## 👑 Jak wyglądają rangi
Nazwa to `ヽBεɑchShop™ • Właściciel`, a na końcu stoi ikonka.

- **Ikonki rang działają od 2. poziomu boostów (7 boostów)** – to zasada Discorda. Niżej bot daje na końcu nazwy zwykłe emoji: `ヽBεɑchShop™ • Właściciel 👑`.
- Serwer wbije 2. poziom → bot w minutę sam wrzuci ikonki i zdejmie emoji. Spadnie z poziomu → emoji wraca.
- **Booster:** tę rangę Discord robi sam po pierwszym booście, a bot daje jej nazwę i ikonkę w tym samym stylu.
- **Własna ikonka?** Podmień plik w `ikony-rang/` (128×128, PNG do 256 KB) i wpisz `/setup`. Ikonki ustawionej ręcznie na Discordzie bot nie rusza.
- Nazwę zmienisz w `src/config.js` → `roleStyle`, a rangi i kolory w `roles`.

## 📶 Limity i zawieszenia sprzedawców
- **Limit** to największe zamówienie, jakie sprzedawca może wziąć. Bot sam dopisuje go do nicku: `Nick [LIMIT 100]`, a bez limitu `Nick [LIMIT ∞]`.
- Ustawisz go przy dodawaniu osoby, na `#panel-ownera` → `Zmień Limit Sprzedawcy` albo przez `/sprzedawca limit`.
- **Zawieszony** sprzedawca nie przejmie żadnego ticketa. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

---

## 🛡️ Ochrona serwera
Wszystko działa od razu po starcie. Włączasz, wyłączasz i podglądasz to na `#panel-ownera` → `Ochrona Serwera`, a alarmy lecą na `#logi-ochrony` (przy ataku także na PV do założyciela serwera).

**Gdy ktoś atakuje od środka** (przejęte konto administratora, zły człowiek w ekipie albo obcy bot):

| Co | Co robi |
|---|---|
| **Anty Nuke** | ktoś masowo usuwa kanały i rangi, banuje, wyrzuca albo robi kanały i webhooki → bot od razu zabiera mu wszystkie rangi (kwarantanna) |
| **Auto Naprawa** | po ataku bot sam stawia usunięte kanały i rangi z tymi samymi uprawnieniami, oddaje rangi ludziom, wysyła panele, odtwarza otwarte tickety, zdejmuje bany i usuwa śmieci |
| **Anty Bot** | bot dodany przez kogoś innego niż założyciel i Zaufani wylatuje. Na alarmie jest przycisk `Wpuść Bota` |
| **Straż Serwera** | cofa pojedyncze groźne zmiany: `Administrator` dołożony do rangi, ranga zarządu dana ręcznie, obcy webhook, zmieniona nazwa albo ikona serwera |

**Gdy ktoś atakuje z zewnątrz:**

| Co | Co robi |
|---|---|
| **Anty Scam** | na każdym kanale kasuje podróbki Discorda, Steama i PayPala, strony zbierające IP, linki schowane pod innym adresem i pliki typu `.exe`. Gdy ktoś w minutę wrzuca to samo na 3 kanały, uznaje konto za przejęte: klient dostaje dobę przerwy, a ktoś z ekipy kwarantannę |
| **Anty Podszywanie** | ktoś spoza ekipy ma nick jak sklep, właściciel albo sprzedawca (także `B3achShop`) → bot zmienia mu nick. Zwykłe imię, np. „Kacper”, tylko trafia do logów |
| **Anty RAID** | łapie falę wejść (8 osób w 20 s) i spam na czacie |
| **Anty Link** | kasuje linki do obcych stron. GIF-y z Tenora i Giphy zostają, resztę dopisujesz w `Dozwolone Strony` |
| **Anty Reklama** | kasuje zaproszenia na inne serwery (także `discord . gg / kod`), teksty typu „wbijajcie na mój serwer” i `@everyone`. Zaproszenie na Twój serwer zostaje |
| **Czat To Nie Rynek** | trzyma kartę z zasadami na `#czat` i kasuje oferty typu „sprzedam … 20 zł, pisz pw” |

**Przyciski w panelu:**
- **Sprawdź Serwer** szuka dziur w ustawieniach (rola bota, uprawnienia rang, widoczne kanały ekipy, 2FA, AutoMod Discorda, obce webhooki…), a `Napraw` od razu łata to, co się da.
- **Kopia Serwera** robi się sama co 6 godzin i bot trzyma 10 ostatnich. Możesz ją zrobić ręcznie i przywrócić to, czego brakuje.
- **Zaufani** to osoby i boty, których ochrona nigdy nie zatrzyma. Listę ustawia tylko założyciel serwera.
- **Zamknij Serwer** blokuje pisanie, głosowe, zaproszenia i weryfikację. Tickety działają dalej, a `Otwórz Serwer` oddaje dokładnie te uprawnienia, które były.
- **Tryb RAID** trwa 15 minut: stoją zaproszenia, weryfikacja i PV między osobami z serwera, a konta młodsze niż 7 dni bot od razu wyrzuca (mogą potem wrócić). Włącza się sam przy fali wejść albo z przycisku.
- **Kwarantanna** pokazuje się, gdy ktoś w niej siedzi. Tam oddajesz rangi. Ręcznie: `/kwarantanna daj` i `/kwarantanna zdejmij`.

**Od kiedy to jest atak** (w minutę / w godzinę):

| Co | Limit |
|---|---|
| Usunięte kanały | 3 / 10 |
| Usunięte rangi | 2 / 6 |
| Bany albo wyrzucone osoby | 4 / 15 |
| Nowe kanały | 6 / 25 |
| Webhooki | 3 / 6 |
| Próby zmiany groźnych uprawnień | 3 / 5 |

**Dobrze wiedzieć:**
- Limity obowiązują całą administrację, także rangę Właściciel. Komu ufasz w 100%, tego dodaj do `Zaufani`.
- Masz inne boty, które robią albo usuwają kanały (np. prywatne głosowe)? Też dodaj je do `Zaufani`.
- Mocne zabezpieczenia wyłącza, serwer otwiera, a kopię przywraca tylko założyciel i Zaufani.
- Wiadomości z usuniętych kanałów Discord kasuje na zawsze. Wracają kanały, uprawnienia i panele, a osoby po zdjęciu bana muszą wejść same.
- **Kary na czacie:** link i oferta to 1 punkt, reklama, `@everyone`, spam i zły plik po 2. Za 3 punkty w ciągu doby jest 10 minut przerwy, za 5 godzina, za 7 cała doba. Za spam przerwa jest od razu, a za scam to od razu doba.
- Ekipa może wrzucać linki, a na ticketach zwykłe linki są dozwolone. Scam bot kasuje wszędzie i każdemu poza założycielem i Zaufanymi.
- Liczby zmienisz w `src/config.js` → `guard`, `automod` i `raid`.

---

## ✨ Co umie

### 🏄 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#powitalnia`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin` | ogólny i zakupów, strony przełączasz przyciskami |
| `#faq` | najczęstsze pytania z gotowymi odpowiedziami |
| `#nasze-produkty`, `#wyszukaj-produkt` | kategorie → oferty → produkty z przyciskiem `Kup Teraz`, `Bestsellery` z 30 dni i wyszukiwarka |
| `#stwórz-ticketa` | zakup, pomoc, coś nie działa, współpraca, odbiór nagrody, zgłoszenie oszusta |
| `#promocje` | karty z trwającymi promocjami: nowe ceny, stare ceny i ile zostało czasu |
| `#metody-płatności` | czym można zapłacić, jaka jest prowizja i kalkulator `Policz Kwotę` |
| `#legit-checki`, `#opinie-klientów` | karty z zakupów i opinie z trzema ocenami. Liczbę widać w nazwie kanału |
| `#czy-legit` | żywe liczby: potwierdzone zakupy i średnia ocena + przyciski do dowodów |
| `#zaznacz-reakcje` | głosowanie, czy jesteście legit. Reakcja „nie” bez dowodu przez 10 min = przerwa na 7 dni |
| `#dzienne-statystyki`, `#statystyki` | dzisiejszy dzień, rekordy i liczby całego sklepu, odświeżane co 5 min |
| `#nasza-kadra` | karta każdego sprzedawcy: ilość legitek, przyjęta kasa, zrealizowane zamówienia i 5 ostatnich legitek, a pod przyciskiem opinie. Zarobku nie widać |
| `#rekrutacja` | podania na Pomocnika, Sprzedawcę i Media |
| `#partnerstwa` | przycisk otwiera ticket o współpracę, a reklamy partnerów wklejasz tu ręcznie. Panel sam wraca na dół |
| `#wpłaty-na-projekt` | dobrowolne wsparcie serwera, cel zbiórki i topka wspierających |
| `#serwer-zapasowy` | zaproszenie na drugi serwer i ile osób już tam jest |
| `#nasze-filmy` | filmy o sklepie od ekipy Media, liczbę widać w nazwie kanału |
| `#oferty-vip`, `#czat-vip` | strefa dla stałych klientów |
| `#czat`, `#wasze-zdjęcia`, `#memy`, `#szukam-do-gry` + 3 głosowe | miejsce dla ludzi |
| `#panel-klienta` | statystyki (wydatki, ranga, ile brakuje do następnej, aktywna zniżka, ostatnie zakupy), historia ze szczegółami każdego zakupu i przyciskiem `Kup Ponownie`, topka, ukrywanie rang, przenoszenie konta |
| `#wylosuj-zniżkę` | raz na dobę losowanie kodu na tańsze zakupy (od 3% do 15%) |
| `#restock`, `#konkursy`, `#ogłoszenia`, `#wybierz-pingi` | pingi tylko dla chętnych |
| `#topka-zaproszeń`, `#propozycje` | ranking zapraszających i pomysły z głosowaniem |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i odwołaniem; `Sprawdź Osobę` mówi od razu, czy ktoś na nich jest, a `Zgłoś Oszusta` otwiera ticket |

Czatu pilnuje [ochrona serwera](#️-ochrona-serwera), a karta „Czat to nie rynek” wraca na dół co 30 minut, gdy ktoś pisze.

### 🐙 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel-media`, `#czat-media` | dodawanie filmów, `Moje Filmy`, `Topka Media` i czat dla nagrywających |
| `#panel-sprzedawcy` | obrót, ostatnie zamówienia, `Topka Sprzedawców` z tego miesiąca, `Co Sprzedaję` (to widać w kadrze) i dane do płatności |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe osoby, limity, zawieszenia, awanse i degradacje |

### 👑 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel-ownera` | ceny i produkty, promocje, zniżka za opinię, auto ping, metody płatności, sprzedawcy, limity, zawieszenia, zarobki sprzedawców, ekipa Media, rekrutacja, wpłaty na projekt, FAQ, serwer zapasowy, ochrona serwera, wstrzymanie zamówień |
| `#panel-rozliczeń` | kto wisi, odhaczanie i darowanie opłat, kwota i termin, adres LTC, historia |
| Logi (12 kanałów) | transkrypty zamówień i pomocy, dowody, tickety, LC, finanse, ekipa, ochrona, kary, wiadomości, wejścia, serwer |

**Raport dnia:** zaraz po północy właściciel serwera dostaje na PV sprzedaż, zamówienia, legitki i nowe osoby z wczoraj (to samo leci na `#logi-finansów`). Bez PV: `src/config.js` → `raport.pv: false`.

**Tickety pilnują się same:** po 5 minutach bez odpowiedzi klient dostaje przycisk `Powiadom Zespół`. Gdy to klient milczy, bot
przypomina po 12 i 24 godzinach, a po 48 zamyka ticket. Wyjątek: klient kliknął `Ping` pod danymi do wpłaty – wtedy zamyka już tylko ekipa.

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` `/dane` `/restock` |
| **Moderacja** | `/blacklista` `/oszust` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/sprzedawca` `/zawieszenie` `/zmiana` `/ogloszenie` `/konkurs` `/zaproszenia bonus` `/kwarantanna daj, zdejmij` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `BeachShop`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Avatar (ten animowany) bot ustawia sobie sam z `assets/avatar.gif`.

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi-serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już na Twoim serwerze):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Wklej dokładnie ten sam link. Bot sam trzyma dane w osobnej bazie `beachshop`, więc nic się nie pomiesza.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który sprzedawcy płacą rozliczenia |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `beachshop` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang i nie zatrzyma ataku).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Z konta założyciela serwera daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans` (rangi zarządu dane ręcznie przez kogoś innego bot cofa).
4. `#panel-ownera` → `Ceny I Produkty` i ustaw swoje produkty i ceny.
5. Sprzedawcy: `#panel-ownera` → `Dodaj Sprzedawcę`. Każdy wpisuje swój BLIK itd. na `#panel-sprzedawcy` → `Moje Dane Do Płatności`.
6. `#panel-ownera` → `Ochrona Serwera` → `Zaufani` (wspólnik, inne boty), a potem `Sprawdź Serwer` i `Napraw`.
7. Włącz **2FA dla moderacji** w Ustawieniach Serwera i na swoim koncie. To najlepsza ochrona przed przejęciem konta.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam zmieni nazwy rang, dołoży nowe kanały i odświeży panele, `/setup` nie trzeba. Rola bota musi stać nad resztą rang. Produkty i ceny siedzą w bazie, więc zostają.

### 8. Czysty start: stare kanały won, nowe stają
1. Wpisz `/setup` i kliknij `Usuń Stare Kanały`.
2. Bot pokaże, ile kanałów zniknie, które są spoza bota i co zostaje. Dopóki nie klikniesz dalej, nic się nie dzieje.
3. `Usuń I Postaw Nowe` usuwa stare i stawia świeże. `Usuń Tylko Te Spoza Bota` czyści resztki po starym serwerze, a kanały bota zostawia.

**Uwaga:** wiadomości z usuniętych kanałów przepadają na zawsze. Listę zostawianych kanałów zmienisz w `src/config.js` → `oldChannels`.

---

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Produkty i ceny | przykładowe: Nitro, Robux, streamingi, VPN, konta, gry, klucze, AI | `#panel-ownera` → `Ceny I Produkty` |
| Metody płatności | PSC 15%, MyPSC 20% (od 30 PLN), reszta 0%. Kod Blik i Przelew są wyłączone | `#panel-ownera` → `Metody Płatności` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Losowanie zniżek | 3% / 5% / 10% / 15%, połowa losów pusta, kod ważny 72 h | `src/config.js` → `drop` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 150, VIP 400, Legenda 1000 | `src/config.js` → `clientRanks` |
| Rekrutacja | Pomocnik: 14 lat. Sprzedawca: 16 lat i 50 legit checków. Media: 14 lat i 100 obserwujących | `#panel-ownera` → `Rekrutacja` |
| Serwer zapasowy | bez linku | `#panel-ownera` → `Serwer Zapasowy` |
| Wpłaty na projekt | od 5 do 10 000 PLN, bez celu i bez danych do wpłat | `#panel-ownera` → `Wpłaty Na Projekt` |
| FAQ | 13 pytań na start | `#panel-ownera` → `FAQ` |
| Weryfikacja | konto na Discordzie musi mieć 3 dni | `src/config.js` → `verify` |
| Regulamin | ogólny i zakupów | `src/config.js` → `rules` |

## 🎨 Grafiki i wygląd
- **Folder `grafiki/`:**

| Plik | Gdzie wrzucić |
|---|---|
| `ikona-serwera.png` | ikona serwera. Od **1. poziomu** boostów wrzuć swoje animowane logo z paczki z grafikami |
| `baner-serwera.jpg` | baner serwera, działa od **2. poziomu** boostów. Od **3. poziomu** wejdzie Twój animowany |
| `baner-zaproszenia.jpg` | tło zaproszenia, działa od **1. poziomu** boostów |
| `logo-bez-tla.png` | samo logo bez tła, do czego chcesz |

- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1500×500**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Emotki:** bot przy starcie sam wgrywa 105 ikonek z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze. Podmienisz plik i zrestartujesz bota? Nowa ikonka wejdzie sama, także do wiszących paneli.
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Literki `ɑ ε ι`:** są w nagłówkach, tytułach i nazwach wierszy, a zdania, przyciski, menu i dane mają zwykłe litery, żeby dobrze się czytało. Ustawisz to w `src/config.js` → `letters`: `'nazwy'`, `'zawsze'` (też w zdaniach) albo `false` (tylko nazwa sklepu).
- **Nagłówek na środku:** bot sam dolicza odstęp pod komputer. Gdy zmienisz nazwę sklepu na dużo dłuższą, popraw `src/config.js` → `headerWidth`.
- **Emotka przy „Wybierz…” w menu:** `src/config.js` → `menuEmoji` (teraz 🌴). Same teksty menu, zaczepki i dopisek pod „Nasze Produkty” są w `src/config.js` → `texts`.
- **Skąd grafiki:** logo, tło i 16 banerów to Twoje grafiki. Brakujące 24 dorobiłem na Twoim tle, z napisem fontem Kaushan Script (SIL OFL). Symbole na złotych ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT). Obu możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB (także kopie serwera i kwarantanna), kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
