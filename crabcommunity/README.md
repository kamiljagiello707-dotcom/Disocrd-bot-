# 🦀 CrabCommunity – bot Discord dla społeczności

Poziomy, muszelki, liczenie, urodziny, ankiety, wydarzenia, konkursy, szukanie ekipy do gry, własne pokoje głosowe, tickety, rekrutacja,
partnerstwa, ekipa Media, wpłaty na projekt, FAQ, zaproszenia, kary, ochrona serwera i logi. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **50 ról, 64 kanały i 27 paneli**.

---

## 🎮 Dla ludzi
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#witamy`, `#regulamin`, `#faq` | powitanie z awatarem, zasady i gotowe odpowiedzi |
| `#wybierz-role`, `#wybierz-pingi` | w co grasz, na czym, ile masz lat + pingi tylko dla chętnych |
| `#poziomy`, `#topka-aktywności` | XP za pisanie i gadanie, rangi od Muszelki do Króla Oceanu, co poniedziałek **Krab Tygodnia** |
| `#muszelki` | waluta serwera: nagroda dnia, połów, rzut monetą, przelewy i sklepik (VIP, kolory nicku, podwójny XP) |
| `#czat` | rozmowy, a co jakiś czas skrzynia z muszelkami dla najszybszej osoby |
| `#zdjęcia`, `#memy` | tylko obrazki i filmy, bot sam dodaje 🔥. Mem z największą liczbą głosów wygrywa tydzień |
| `#liczenie` | liczycie razem od 1, rekord widać w nazwie kanału |
| `#urodziny` | życzenia, ranga i prezent w dniu urodzin |
| `#ankiety`, `#wydarzenia`, `#konkursy` | głosy, zapisy, przypomnienia i losowanie lecą same |
| `#szukam-do-gry` | wybierasz grę, a reszta dołącza przyciskiem |
| `Stwórz Pokój` | wchodzisz i masz własny kanał głosowy: nazwa, limit, blokada, wpuszczanie. Pusty sam znika |
| `#propozycje` | pomysły z głosowaniem |
| `#nagrody-za-boost`, `#strefa-vip` | co daje boost i VIP + czat i głosowy tylko dla nich |
| `#zaproszenia`, `#topka-zaproszeń` | kto kogo zaprosił, 100 muszelek za osobę (świeże konta i powroty się nie liczą) |
| `#nasze-filmy`, `#social-media` | filmy ekipy Media i linki do Waszych profili |

## 🎫 Pomoc i ekipa
| Kanał | Co tam jest |
|---|---|
| `#stwórz-ticketa`, `#zgłoś-osobę` | formularz → prywatny ticket. **Zamyka go tylko ekipa** |
| `#rekrutacja` | Pomocnik, Moderator, Realizator Partnerstw, Media. Bot sam sprawdza wiek i konto, a Ty klikasz `Przyjmij` albo `Odrzuć` |
| `#nasza-ekipa` | lista ekipy, odświeża się sama |
| `#partnerstwa` | przycisk otwiera ticket, reklamę wkleja Realizator Partnerstw, a panel wraca na dół |
| `#wpłaty-na-projekt` | dobrowolne wsparcie, cel zbiórki i topka wspierających |
| `#blacklista`, `#oszuści` | listy z powodem, dowodami i odwołaniem + `Sprawdź Osobę` |

**Tickety pilnują się same:** po 10 minutach bez odpowiedzi pojawia się `Powiadom Zespół`. Gdy milczy autor, bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket. Transkrypt leci na kanał i na PV.

## 👑 Dla administracji
| Kanał | Co tam jest |
|---|---|
| `#panel-administracji` | sprawdzanie osób, kary, ankiety, wydarzenia, konkursy, ogłoszenia, muszelki i XP, statystyki |
| `#panel-ownera` | ochrona, akcja „więcej XP”, rekrutacja, ekipa Media i partnerstwa, wpłaty, FAQ, linki do social mediów |
| Logi (9 kanałów) | transkrypty, dowody, tickety, wpłaty, ekipa, kary, wiadomości, wejścia, serwer |

## 🛡️ Ochrona serwera
Włączysz i wyłączysz ją na `#panel-ownera` → `Ochrona Serwera`.

| Co | Co robi |
|---|---|
| **Anty Link** | kasuje linki do obcych stron. GIF-y zostają, resztę dopisujesz w `Dozwolone Strony` |
| **Anty Reklama** | kasuje zaproszenia na inne serwery i `@everyone` |
| **Zakazane Słowa** | kasuje słowa z Twojej listy. `słow*` łapie też odmiany |
| **Anty RAID** | łapie spam i falę wejść (8 osób w 20 s): na 15 minut staje weryfikacja i zaproszenia, a świeże konta wylatują |

- **Kary na czacie:** 3 punkty w ciągu doby = 10 minut ciszy, 5 = godzina, 7 = doba.
- **Ostrzeżenia** (`/ostrzez`) liczą się 60 dni: 3 = godzina ciszy, 5 = doba, 7 = wyrzucenie.
- Ekipy bot nie rusza, a na ticketach linki są dozwolone.

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/poziom` `/topka` `/muszelki` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket` |
| **Moderacja** | `/ostrzez` `/wycisz` `/odcisz` `/wyrzuc` `/ban` `/odban` `/kary` `/czysc` `/ankieta` `/wydarzenie` `/blacklista` `/oszust` |
| **Administracja** | `/konkurs` `/ogloszenie` `/awans` `/degradacja` `/zmiana` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `CrabCommunity`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Avatar (animowany krab) bot ustawia sobie sam.

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi-serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już u Ciebie):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Wklej ten sam link. Bot trzyma dane w osobnej bazie `crabcommunity`, więc nic się nie pomiesza.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel-ownera` → `Social Media` i wklej linki. Do tego czasu panel pisze, że będą niedługo.
5. Chcesz wpłaty? `#panel-ownera` → `Wpłaty Na Projekt` → `Dodaj Dane`.

**Serwer ma już stare kanały?** `/setup` → `Usuń Stare Kanały`. Bot najpierw pokaże, co zniknie. Wiadomości z usuniętych kanałów przepadają na zawsze.

**Aktualizacja:** wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota.

---

## ✏️ Co ustawić pod siebie
| Co | Teraz | Gdzie w `src/config.js` |
|---|---|---|
| XP | 15-25 za wiadomość (co minutę), 6 za minutę na głosowym | `xp` |
| Rangi za poziomy | 5, 10, 20, 30, 45, 60, 100 | `xp.ranks` |
| Muszelki i sklepik | VIP 4000 na 7 dni, kolor nicku 2000 na 30 dni, podwójny XP 1200 na dobę | `shells` |
| Boost | 1000 muszelek i 1,5 raza więcej XP | `boosts` |
| Gry do wyboru | Minecraft, Fortnite, CS2, GTA V, Roblox, Valorant, LoL, EA FC | `games` |
| Weryfikacja | konto na Discordzie musi mieć 3 dni | `verify` |
| Regulamin i pytania z formularzy | ogólne | `rules`, `tickets`, `recruit` |

Teksty, nazwy kanałów, role i kolory też są w `src/config.js`, każda część opisana.

## 🎨 Grafiki
| Plik | Gdzie wrzucić |
|---|---|
| `logo/logo.png` | ikona serwera i avatar bota |
| `logo/logo-animowane.gif` | animowana ikona serwera (od 1. poziomu boostów). Nie chce się wgrać? Weź `logo-animowane-lekkie.gif` |
| `logo/emotka-animowana.gif` | animowana emotka na serwer, bez tła |
| `logo/logo-bez-tla.png`, `logo/logo-z-napisem.png` | na strony, reklamy i filmy |
| `serwer/baner-serwera.jpg` | baner serwera (od 2. poziomu boostów) |
| `serwer/baner-serwera-animowany.gif` | animowany baner serwera (od 3. poziomu boostów) |
| `serwer/baner-bota.jpg` | baner profilu bota (Developer Portal → Bot → Banner) |
| `banery/` | banery paneli **1500×500**. Podmieniasz plik i restartujesz bota, a wiszące panele same dostają nowy |
| `emotki/` | ikonki paneli. Bot sam wgrywa je jako emotki aplikacji |
| `ikony-rang/` | ikonki rang, działają od **2. poziomu** boostów. Niżej ranga ma zwykłe emoji w nazwie |
| `banery-sklep/` | 15 banerów, gdyby doszedł sklep (bot ich nie używa) |

**Nowy baner:** dopisz wiersz w `generator/lista.js` (nazwa pliku, napis, ikonka z [Phosphor Icons](https://phosphoricons.com)), a potem w folderze `generator/` wpisz `npm install` i `npm run banery`. Kolor marki: `#E0242C`.

Krab i tło są narysowane od zera. Ikonki: Phosphor Icons (MIT), napisy: font Bungee (SIL OFL) – obu możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
