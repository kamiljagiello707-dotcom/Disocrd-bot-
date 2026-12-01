# 🌊︲WaveStudio

Bot Discord WaveStudio (dawniej Notharis Studio i MewaStudio), Components V2. Ma tickety, opinie, legit checki, blacklistę, rekrutację, konkursy, kadrę, Panel Klienta,
a od tego update’u także **portfolio**, **cennik z kolejką**, **Czy jesteśmy legit** i nową **powitalnię**.

## 🆕 Co nowego (update WaveStudio)
| Co | Jak działa |
|---|---|
| ✨ Smooth (czysty wygląd) | **Logo całe białe** (bez szarego cieniowania), **bielsze emotki**, białe banery. **Tickety, podsumowania ticketów i legit check zostają bez zmian** (pełny nagłówek, wszystkie pola, przyciski jeden pod drugim) – lista takich sekcji jest w `naglowekPelnyDla` w configu. Pozostałe panele są lżejsze: w nagłówku sam tytuł (`CENNIK`, `PANEL OWNERA`), a nazwa sklepu jest tylko w stopce. Wiersze z danymi nie mają emotek (`**Cena**︲\`60 PLN\``). **`︲` jest wszędzie** – w każdym przycisku, opcji menu i placeholderze (`💡︲Wybierz…`), bot dokleja go sam w jednym miejscu (wyłączysz przez `sepWszedzie: false`). Menu nie mają tej samej ikonki przy każdej opcji. **Cennik** to jedno zdanie i dwa menu (usługi + gotowe boty), bez listy, która dublowała menu. **Panel ownera** ma 5 wierszy danych i krótkie przyciski. **Rekrutacja ADM** pokazuje jedną linijkę na stanowisko. **Podania ADM** mają jedno menu „Co chcesz zrobić?” zamiast 6 przycisków. **Karta podania** ma głosy na przyciskach, a resztę (rozmowa, przyjmij, odrzuć, notatka, pełne odpowiedzi) w menu „Decyzja”. **Karta bota** pokazuje same nazwy modułów, a pełną listę pod **Funkcje**. Po starcie bot sam przemaluje stare panele (`WERSJA_WYGLADU = 'wave-2'`). Stary nagłówek z logo i nazwą wraca po ustawieniu `naglowek: 'pelny'` w configu |
| 🌊 Rebrand na WaveStudio | Nowe logo (białe „W” przecięte falą), **biały komplet emotek** (`ws_`, bot sam je wgra przy starcie), biały pasek przy panelach, wszystkie banery w nowym stylu, nagłówki z samym tytułem sekcji. Przy pierwszym starcie po update bot sam przemaluje wszystkie stare panele (`WERSJA_WYGLADU = 'wave-2'`). Nowe kategorie zakłada jako `« 🌊 ˈ WαvεStudιo • …`. Generator emotek ma domyślnie kolor biały |
| 🎨 Nowy wygląd | Logo, banery i nagłówki z samym tytułem (`CENNIK`). Stopka: `<logo>︲© 2026 WaveStudio™ × …` |
| 🔄 Samo się przemaluje | Przy pierwszym starcie bot sam znajduje stare panele MewaStudio (tickety, płatności, regulamin, legit…) i podmienia je na nowe. Nazwa bota zmienia się na `WaveStudio ヽ Bot`, a avatar na nowe logo |
| 📁 Nowe kanały | Bot sam zakłada `📌・zαznαczˑrεαkcjε→0`, `ǀ│🖼️・portfolιo` i `ǀ│💸・cεnnιk` (kategorie w `newChannels`) i wysyła na nie panele. Klienci je widzą, ale nie mogą tam pisać |
| 👋 Powitalnia | Układ jak AquaCode: powitanie z awatarem, przypomnienie o regulaminie, przyciski **Sprawdź Regulamin!** i **Nasze Portfolio** oraz szary przycisk „Jesteś naszym 1337. członkiem” |
| ✅ Czy jesteśmy legit | Bot sam dodaje reakcje ✅ i ❌. Liczba ✅ trafia do nazwy kanału, a inne emotki znikają. Każde ❌ to PV do tej osoby i wpis w logach z przyciskami **Przerwa 7 dni** / **Ma dowód – zostaw** (`czyLegit.autoPrzerwa: true` daje przerwę od razu) |
| 🖼️ Portfolio | `/portfolio dodaj` otwiera formularz: tytuł, usługa, opis, link i do 10 zdjęć. Praca ląduje na kanale, a panel z kategoriami zawsze wraca na dół. Klient przegląda prace ◀ ▶ i klika **Zamów podobne**, co otwiera ticket z wybraną usługą. Na karcie twórcy w kadrze widać liczbę prac i przycisk **Zobacz portfolio** |
| 💸 Cennik | Usługi z cenami i czasem realizacji (`price`, `time` w `tickets.services`) i kolejka zleceń, która odświeża się sama. Wybranie usługi otwiera formularz zamówienia |
| ⏸️ /studio | `/studio status:Przerwa info:Urlop do 10.12` blokuje zakupy (cennik, portfolio i tickety). `/studio status:Otwarte` je odblokowuje |
| 📊 Dzienne LC | Codziennie o 00:00 raport na `💜・dzιεnnεˑlc→N`: z jakiego dnia, ile legit checków, ile wydaliście, rekord LC i rekord kaski (z datą), „NOWY REKORD 🔥”. `/dzienne` wysyła raport od razu |
| 📈 Statystyki | Panel na `ǀ│📊・stαtystykι`, który sam się odświeża: legit checki, zlecenia, obrót, klienci, opinie, portfolio, zespół, kolejka i rekordy |
| 🏷️ Kody rabatowe | `/kod dodaj kod:ZIMA10 procent:10 [limit] [dni]`. Klient wpisuje kod w formularzu zakupu, a przy wycenie bot sam odejmuje rabat (w tickecie widać ~~starą cenę~~). `/kod lista` pokazuje użycia |
| 🧩 Etapy zlecenia | Ustawienia ticketa → **Zmień etap**: W kolejce → W realizacji → Poprawki → Gotowe do odbioru (pasek `▰▰▱▱`). Klient dostaje PV, a w Panelu Klienta ma opcję **Moje zlecenia** |
| 📢 Ogłoszenia | `/ogloszenie [ping] [rola] [kanal]` otwiera formularz (tytuł, treść, link, obrazek). Każda linia treści to osobny punkt |
| 🗳️ Ankiety | `/ankieta pytanie opcje:"A; B; C" czas:1d`. Głosuje się przyciskami, wyniki z paskami odświeżają się na żywo, a na koniec bot wybiera zwycięzcę 🏆 |
| 🔔 Powiadom sprzedawców | Gdy po **10 min** (`tickets.remindAfterMinutes`) żaden sprzedawca nie napisał w tickecie, pojawia się panel. Samo przejęcie się nie liczy. Klient klika → bot wysyła **PV** do sprzedawcy, który przejął ticket (a jak nikt – do wszystkich z ról ticketa, bez osób na „Offline”) i **oznacza** ich w tickecie |
| ⭐ Ocena obsługi | Po zamknięciu ticketa klient dostaje PV z przyciskami ⭐1–5 (działają w PV). Ocena trafia do logów i na kartę twórcy w kadrze |
| 🥇 Poziomy lojalności | 🌱 Nowy → 🥉 Brąz (100 zł, −3%) → 🥈 Srebro (300 zł, −5%) → 🥇 Złoto (700 zł, −8%) → 💎 Diament (1500 zł, −12%). Przy wycenie bot sam nalicza lepszy rabat: z kodu albo z poziomu. Awans = PV (opcjonalnie rola). `/poziom` i „Mój poziom” w Panelu Klienta |
| 💡 Propozycje | Kanał `ǀ│💡・propozycjε`: klient zgłasza pomysł, wszyscy głosują 👍/👎 (pasek %), zespół przyjmuje albo odrzuca, a autor dostaje PV |
| ❓ FAQ | Kanał `ǀ│❓・fαq`: pytania w menu, odpowiedź prywatnie jednym kliknięciem i przycisk do ticketa. Pytania zmieniasz w `faq` |
| 🟢 Dostępność zespołu | `/dostepnosc status:🟢/🟡/🔴 [info]` – widać w kadrze i na karcie twórcy. Osoby na „Offline” nie dostają PV z „Powiadom sprzedawców” |
| 🗒️ Notatki o klientach | `/notatka dodaj / lista / usun` oraz „Notatki o kliencie” w Ustawieniach ticketa. Widzi tylko zespół |
| 📝 Szablony odpowiedzi | `/szablon` albo „Wyślij szablon” w Ustawieniach ticketa. Gotowe wiadomości ({klient}, {kwota}, {usluga}) zmieniasz w `szablony` |
| 📋 Raport | `/raport okres:Dzisiaj/7 dni/30 dni`: obrót, zlecenia, tickety, LC, opinie, ocena obsługi, nowi klienci, hit usług i ranking sprzedawców 🥇🥈🥉 |
| 💤 Martwe tickety | Po 48 h ciszy ostrzeżenie z przyciskiem **Zostaw ticket otwarty**, a po kolejnych 24 h bez odzewu ticket zamyka się sam (z transkryptem). Czasy w `autoZamykanie` |
| `🔥` Emotki w ramce | Każda zwykła emotka w tekście bota jest zawsze w ramce `🔥` – bot robi to sam |
| 🤖 Gotowe boty w cenniku | Lista paczek (Bot Shop, Exchange, Community, Studio, Custom) + hosting. **Wybierz bota** otwiera kartę paczki: cena, hosting, `41+ funkcji w 7 modułach`, nazwy modułów w szarych „pigułkach” i miniaturka. Menu **Kup tego bota** (z hostingiem albo bez → ticket z „Do zapłaty” od razu, z rabatem) i jeden rząd przycisków: **Funkcje** (3 strony z opisem każdej funkcji), **Portfolio (N)** (prace z kategorii Bot Discord) i **Co przygotować**. Paczki, ceny i opisy zmieniasz w `botyDiscord` |
| 💵 Wyceń swojego bota | Klient wybiera bazę, zaznacza funkcje i hosting, a bot od razu pokazuje cenę od–do (±25%) i czas realizacji. **Zamów z tą wyceną** otwiera formularz z wpisaną wyceną, a w tickecie widać wycenę i funkcje. **Wyczyść** zeruje wybór. Ceny funkcji są w `botyDiscord.wycena` |
| 👑 Panel ownera | Kanał `ǀ│👑・pαnεlˑownεrα` (klika tylko właściciel). Pokazuje obrót i prowizję z miesiąca, ile zespół ma oddać, cel miesiąca z paskiem i zespół (dostępni, zajęci, offline). **Wybierz pracownika** otwiera kartę: finanse, oceny i ostrzeżenia, a do tego przyciski **Ustaw prowizję**, **Dodaj wpłatę**, **Premia**, **Ostrzeżenie**, **Wyślij zlecenie** (PV z „Przyjmij / Odrzuć”), **Zawieś / Odwieś** i **Usuń z kadry**. Na panelu są też: **Finanse**, **Zlecenia**, **Otwórz / Zamknij studio**, **Przypomnij o wpłatach**, **Nowy drop**, **Ogłoszenie do zespołu** i **Dodaj pracownika** |
| 💰 Rozliczenia | Kanał `ǀ│💰・rozlιczεnια`. Od każdego zrealizowanego zlecenia twórca oddaje studiu prowizję (`finanse.prowizja`, domyślnie 20%, każdemu możesz ustawić inną). Stawka zapisuje się przy zleceniu, więc jej zmiana nie rusza starych. Panel pokazuje, kto ile wisi. Masz przyciski **Dodaj wpłatę**, **Przypomnij o wpłatach** (PV) i **Historia wpłat**. Gdy twórca klika **Zgłoś wpłatę**, karta trafia tutaj z **Potwierdź / Odrzuć** |
| 🛠️ Panel twórców | Kanał `ǀ│🛠️・pαnεlˑtwórców` dla kadry, twórców i zespołu. Opcje: **Moje statystyki** (obrót, zarobek po prowizji, oceny), **Moje zlecenia**, **Wolne zlecenia** (z przyciskami „Biorę”), **Ranking zespołu**, **Moje rozliczenie** + **Zgłoś wpłatę**, **Zgłoś urlop** (dostajesz status Offline, owner dostaje info) i dostępność 🟢🟡🔴 |
| 📥 Giełda zleceń | Każde nowe zamówienie trafia na `ǀ│📥・zlεcεnια` z przyciskiem **Biorę to zlecenie** i na **PV** do twórców z pasującego działu (stanowisko albo rola, np. Bot Developer), bez osób na „Offline” i zawieszonych. Kto pierwszy kliknie (też na PV), ten przejmuje ticket. Karta sama zmienia się na „Wziął @…”, „Zrealizowane” albo „Zamknięte” |
| 🎁 Dropy | `/drop [procent] [ilosc] [minuty] [nagroda]` albo **Nowy drop** w panelu ownera. Pierwsze osoby, które klikną **Odbierz**, dostają jednorazowy kod `DROP-XXXXX` (od razu i na PV). Auto-drop wpada losowo co 6–12 h (`dropy.auto`) |
| 💎 Boosty | Za boosta bot daje rolę (Booster #1 / #2), jednorazowy kod rabatowy na PV i publiczne podziękowanie na `ǀ│💎・boostεrzy`. Panel boosterów z nagrodami i topką zawsze jest na dole. Bot dowiaduje się o boostach z kanału systemowego `ǀ│🤖・systεm` (już ustawiony w ustawieniach serwera) |
| 🧡 Podziękowania od bota | Po **Zrealizowano** klient dostaje PV „Dziękujemy” z kodem `DZIEKI-XXXXX` (−5% na następne, `podziekowania`), a twórca PV „Dobra robota” z kwotą, prowizją i swoim zarobkiem |
| 🤖 Wycena AI | **Wyceń z AI** w cenniku: klient opisuje bota, a AI (Claude, `claude-opus-5-5`) dobiera bazę i funkcje z `botyDiscord.wycena` plus do 5 dodatków (5–50 PLN). **Cenę liczy bot**, nie AI. Limit to 3 wyceny na godzinę na osobę i 100 dziennie (`ai`). Dostępne przyciski: **Zamów z tą wyceną** (ticket z wyceną AI) i **Popraw w kalkulatorze**. Bez klucza wycena idzie po słowach kluczowych |
| 🎨 Generator emotek | Tylko dla administracji. Działa na kanale `ǀ│🎨・gεnεrαtorˑεmotεk` albo przez `/emotki generuj / przemaluj / zestaw`. **Szukaj ikony** (po polsku albo angielsku, 1512 ikon) pokazuje galerię 8 narysowanych ikon. Po wyborze widać podgląd emotki w stylu bota (metaliczny gradient). Do tego **Zmień kolor** (8 kolorów albo własny hex), **Nazwa i hex**, **Wgraj na serwer**, **Wgraj do bota** (dostajesz gotowy kod `<:nazwa:id>` do configu) i **Pobierz PNG**. **Przemaluj obrazek** zamienia Twoją ikonkę na ten sam styl. **Zestaw do bota** robi ZIP z 54 emotkami pod klucze bota (z przedrostkiem, np. `vs_`), gotowy do `/emotki wgraj`. Rysuje bez przeglądarki (resvg w WebAssembly), więc hosting nic nie instaluje |
| 🛡️ Rekrutacja do administracji | Osobny system na **Pomocnika, Moderatora, Administratora i Zarząd** (Zarząd tylko z powołania). **Publiczny kanał** `ǀ│🛡️・rεkrutαcjαˑαdm`: stanowiska z opisem, wolnymi miejscami i wymaganiami (wiek, wiek konta, dni na serwerze, wiadomości, „tylko z Moderatora”). Bot sprawdza wymagania (✅/❌), a potem prowadzi przez **podanie w 3 krokach** (o Tobie → pytania pod stanowisko → potwierdzenie). Postęp zapisuje się sam. Kandydat ma **Moje podanie** (status, wycofanie) i dostaje PV przy każdej zmianie. **Kanał zarządu** `ǀ│📋・podαnιαˑαdm` pokazuje kartę podania z odpowiedziami, statystykami kandydata i historią jego podań. Zarząd ma **Za / Przeciw / Wstrzymuję się** (z progiem), **Notatkę**, **Pełne odpowiedzi**, **Zaproś na rozmowę** (prywatny kanał z pytaniami pomocniczymi), **Przyjmij** (rola + kadra + publiczne „Witamy w administracji!” + **okres próbny**) i **Odrzuć** (powód na PV + przerwa 14 dni). Po okresie próbnym bot pyta: **Zatwierdź / Przedłuż / Zdejmij**. Do tego **Powołaj** (osoba przyjmuje na PV albo „wpis do składu” dla obecnej ADM), **Awans**, **Degradacja**, **Zdejmij z ADM**, **Skład**, **Historia zmian** i otwieranie / zamykanie rekrutacji na stanowiska. To samo daje komenda `/adm`. Twórca, który wchodzi do ADM, w kadrze ma np. „Bot Developer • Pomocnik”, a po zdjęciu z ADM wraca do „Bot Developer”. Ustawienia są w `rekrutacjaAdm` |
| 🧩 Ping działu + „Wypisz funkcje” | Po otwarciu ticketa na usługę bot oznacza **rolę działu** w małym panelu (np. Bot Discord → `@Bot Developer`, Grafika → `@Grafik`). Reszta zespołu dostaje cichy ping jak wcześniej. Pod spodem jest mały panel **„Wypisz funkcje”**: klient zaznacza z listy, czego potrzebuje (dla bota funkcje z kalkulatora z **szacunkową ceną na żywo**, dla strony podstrony, dla grafiki rodzaje grafik…) albo dopisuje **własnymi słowami**. Panel zmienia się w miejscu, bez spamu, a wybór od razu widać w **podsumowaniu ticketa** i na **karcie w giełdzie zleceń**. Przy wycenie z kalkulatora / AI funkcje są zaznaczone od razu, a po „Zrealizowano” panel się blokuje. Listy zmieniasz w `tickets.szczegoly`, ping w `tickets.pingDzialu` |
| 🔤 Nazwy kanałów jak AquaCode | Kategorie `« 🌊 ˈ WαvεStudιo • Zαmów`, kanały `ǀ│🎫・stωórzˑtιckεt`, liczniki `🌊・lεgιtˑchεckι→3` (a→α, e→ε, i→ι, słowa łączone `ˑ`). Tak samo nazywa nowe tickety (`ǀ│🛒・botˑnick`) i kanały, które zakłada sam. Wszystko w `nazwyKanalow`: marka, litery, kreski `ǀ│`, kropka `・` (szeroka – wygląda jak „ • ” ze spacjami, których Discord w kanałach tekstowych nie przepuszcza) i łącznik `ˑ` |
| 🔒 Tylko nasz serwer | `dozwoloneSerwery` w `config.js`: bot działa wyłącznie na WaveStudio, a z każdego innego serwera **sam od razu wychodzi**. Do tego profil bota nie ma przycisku „Dodaj aplikację” |


## 🤖 Klucz do wyceny AI (opcjonalnie)
1. Wejdź na **console.anthropic.com** → zaloguj się → **API Keys** → **Create Key** → skopiuj klucz.
2. W pliku `.env` obok `index.js` dopisz linijkę `ANTHROPIC_API_KEY=twój_klucz`.
3. Zrestartuj bota. Jedna wycena kosztuje grosze, a limity z `config.ai` pilnują, żeby nikt nie nabił rachunku.

## Start (hosting Pterodactyl / NestHost)
1. Wgraj **zip** do głównego katalogu serwera i rozpakuj go tam (Unarchive). Paczek (`node_modules`) nie wgrywasz – hosting instaluje je sam z `package.json`.
2. Startup: **MAIN_FILE = `index.js`**, „Additional Node packages” – **puste**, Node 18 lub nowszy.
3. Token: plik `.env` obok `index.js` → `TOKEN=...` (albo `token: '...'` w `config.js`).
4. Plików `*.json` z danymi nie usuwaj – tam są tickety, opinie, zakupy itd.

Jeśli coś jest nie tak, bot pisze w konsoli dokładnie co (zły token, brak paczek, za stary Node, brak pliku, wyłączone intenty).

## Pliki
| Gdzie | Co |
|---|---|
| `index.js` | plik startowy – kontrola środowiska i ładowanie modułów po kolei |
| `config.js` | **ustawienia**: ID kanałów i ról, banery, płatności, usługi w ticketach, rekrutacja |
| `src/core/` | biblioteki, emotki bota, klient Discord, funkcje pomocnicze, zapis danych (`*.json`) |
| `src/systemy/` | wygląd i logika systemów: tickety, opinie, legit, blacklista, rekrutacja, konkursy, kadra… |
| `src/komendy/` | komendy slash i lista paneli dla `/panel` |
| `src/interakcje/` | przyciski / menu / formularze – każdy system ma swój plik, `router.js` je rozdziela |
| `src/zdarzenia/` | zdarzenia Discorda: start, nowa osoba, wiadomości, usunięty kanał, błędy |
| `src/start.js` | logowanie (sprawdza token, intenty, ponawia przy braku internetu) |
| `dane-startowe/` | (tylko w paczce na hosting) ID paneli – używane, gdy na hostingu nie ma jeszcze plików `*.json` |

Dane zapisują się atomowo (najpierw `.tmp`, potem podmiana), więc restart hostingu w trakcie zapisu ich nie psuje.

## Komendy
- `/panel typ:Panel Klienta` – Panel Klienta (menu: **Sprawdź ile wydałeś** / **Historia zakupów**)
- `/panel typ:Metody Płatności` – lista metod płatności z prowizjami (zmienisz je w `payments` w configu)
- `/panel typ:Nasza Kadra` – panel kadry z menu twórców (karta twórcy z avatarem i statystykami)
- `/kadra dodaj osoba stanowisko [od:dd.mm.rrrr]` / `/kadra usun osoba` – zarządzanie kadrą (panel odświeża się sam)
- `/panel typ:Opinie` – panel opinii (klient wybiera twórcę, ocenę ⭐1–5, zamówienie, treść)
- `/opinia usun numer` – usuwa opinię (np. spam) – numer jest w stopce opinii
- `/portfolio dodaj [tworca]` / `/portfolio usun numer` – prace w portfolio (kadra + administracja)
- `/studio status [info]` – przyjmujemy zamówienia / przerwa
- `/dzienne` – raport Dzienne LC teraz
- `/kod dodaj | usun | lista` – kody rabatowe
- `/ogloszenie` – ogłoszenie z obrazkiem i pingiem
- `/ankieta pytanie opcje [czas] [kanal]` – ankieta z przyciskami
- `/poziom [osoba]` – poziom lojalności
- `/dostepnosc status [info]` – Twoja dostępność (kadra)
- `/notatka dodaj | lista | usun` – notatki o klientach (zespół)
- `/szablon nazwa` – gotowa odpowiedź w tickecie (zespół)
- `/raport [okres]` – raport studia (administracja)
- `/panel typ:Propozycje | FAQ` – ręczne wysłanie paneli (normalnie bot robi to sam)
- `/panel typ:Czy jesteśmy legit | Portfolio | Cennik` – ręczne wysłanie nowych paneli (normalnie bot robi to sam)
- `/panel typ:Dołącz do zespołu` – panel rekrutacji (wybór stanowisk, portfolio, doświadczenie, czas → ticket)
- `/panel typ:Tickety` – panel ticketów (Montaż, Grafika, Bot, Strona, Server Design, Pomoc, Rekrutacja)
- `/panel typ:Regulamin` – regulamin z przyciskami „zapoznaj się” / „zgłoś problem”
- `/panel typ:Legit Check` – wzór legit checka (sam wraca na dół kanału `channels.legit`)
- `/emotki wgraj plik:<ZIP albo obrazek> [gdzie: Na serwer / Do bota]` – bot sam wgrywa emotki z folderu (spakuj go do ZIP).
  Nazwa emotki = nazwa pliku. Na serwer: limit miejsc (bez boosta 50 statycznych + 50 animowanych). Do bota: do 2000 (używa ich tylko bot).
- `/konkurs` – nowy konkurs (nagroda, liczba zwycięzców, koniec: `1d 12h` / `30.11.2026 20:00`)
- `/wystaw_bl` – formularz blacklisty (użytkownik / ID, powód, dowody) → wpis na kanale blacklisty + PV do osoby
- `/sprawdz_bl osoba` – sprawdza, czy ktoś jest na blackliście
- `/zakup dodaj klient kwota [opis]` – dodaje zakup klienta (sprzedawca = osoba, która wpisała komendę)
- `/zakup usun numer` – usuwa zakup dodany przez pomyłkę

Zakupy dodają administratorzy albo role z `sellerRoleIds`. Dane w `zakupy.json` i `kadra.json` (tworzą się same) – nie usuwaj.
Realizacje twórcy = zakupy, które dodał przez `/zakup dodaj`. Opinie (liczba + średnia) pokazują się na karcie twórcy.

## Tickety
Ticket `ǀ│🛒・montαzˑnick` / `ǀ│⚠️・rεklαmαcjαˑnick` / `ǀ│❓・pomocˑnick` z podsumowaniem (avatar, zlecenie, metoda płatności, budżet, **Do zapłaty**) i przyciskami
**Zamknij** (powód → PV z transkryptem HTML + log) / **Ustawienia** / **Przejmij ↔ Odprzejmij**.
Ustawienia: dodaj / usuń osobę, wezwij klienta (PV), **ustaw cenę**, **oznacz jako zrealizowane** →
zakup trafia do Panelu Klienta i realizacji twórcy, klient dostaje PV z wzorem legit checka.
Gdy klient wystawi legit check (`+rep …`) na kanale `channels.legit`, ticket **zamyka się sam** po 10 s (transkrypt na PV + log).
Ping przy otwarciu: rola działu (`recruit.positions[].roleId` dla `dept` kategorii) + `tickets.staffRoleIds`.
Po `tickets.remindAfterMinutes` bez odpowiedzi zespołu pojawia się „Zespół nie odpisuje?” z przyciskiem **Powiadom zespół**.
Liczniki w nazwach: kanał legit checków i opinii – nazwa musi kończyć się liczbą, np. `legit-checki→0`.
**Włącz Message Content Intent** (discord.com/developers → Bot), inaczej transkrypty będą bez treści wiadomości.

## Rekrutacja
Podanie tworzy ticket `ǀ│💼・rεkrutαcjαˑnick` (kategoria `recruit.categoryId` albo auto „« 🌊 ˈ WαvεStudιo • Rεkrutαcjα”)
z podsumowaniem i przyciskami: **Zamknij** (z powodem → PV), **Ustawienia** (dodaj/usuń osobę), **Przejmij**,
**Przyjmij do zespołu** (wybór stanowiska → wpis do **Nasza Kadra**, opcjonalnie rola z `recruit.positions[].roleId`, gratulacje na PV).
Stanowiska i emotki zmienisz w `recruit.positions`. Role zarządu: `recruit.staffRoleIds`.

## Blacklista
Wpis z avatarem osoby obok danych i 3 przyciskami pod sobą: **Usuń z Blacklisty** (administracja),
**Sprawdź Dodane Dowody** (administracja – screeny z formularza w galerii) i **Odwołaj Się** (tylko ta osoba).
Screeny wgrane w `/wystaw_bl` bot kopiuje na prywatny kanał `ǀ│📁・dowodyˑbl` (albo `channels.dowody`), żeby nie wygasły.
Odwołania trafiają na `channels.odwolania` (albo bot tworzy prywatny `ǀ│⚖️・odwołαnιαˑbl`) z przyciskami
**Uwzględnij i usuń BL** / **Odrzuć** (z uzasadnieniem). Decyzja idzie do osoby na PV.
Osoba z blacklisty nie może wystawiać opinii. Opcjonalnie: `blacklist.roleId` – rola nadawana osobom z BL.

## Emotki
Folder `emotki/` albo plik `emotki.zip` (jeden plik zamiast 57) – przy starcie bot sam wgrywa brakujące jako swoje emotki aplikacji (`ws_logo`, `ws_gwiazda`, `ws_e30`…) – **biały komplet WaveStudio**, razem z ikonkami płatności i kadry (dawniej emotki z serwera),
nie zajmują miejsc na emotki serwera. Gdyby się nie udało – używa zwykłych emoji.
Kanał opinii ustaw w `channels.opinie` – panel z przyciskiem zawsze wraca tam na dół.
Banery: `banner-*.jpg` – podmień na swoje (szeroki pasek 1800×500). Logo: `logo/logo.png` (bez tła) i `logo/logo-ikona.png` (ikona serwera / avatar).
Kanały paneli możesz ustawić w `channels` – wtedy `/panel` wyśle panel od razu na właściwy kanał.
