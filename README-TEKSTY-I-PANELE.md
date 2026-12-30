# 📖 TEKSTY I PANELE

> Tutaj jest zapisane, **jakie teksty** ma pisać bot, **który panel jest do czego** i **jak to wygląda**.
> Wszystkie przykłady są wzięte żywcem z OrangeStore, bo to najnowsza wersja, poprawiona po Twoich uwagach.

> 🏖️ **Najnowszy wygląd (30.12.2026): jak BeachShop™, ale menu i przyciski stoją POD banerem.** Wzór w kodzie: `beachshop/` (wygląd i teksty) i `leafcode/` (układ z menu pod banerem).
> `WZORZEC-PANELI.md` → punkt 0 dalej pomaga przy ilości tekstu, ale przy wyglądzie wygrywa ten plik.

**Jak z tego korzystać**
- **Nowy bot:** układ i długość zostają takie same, a słowa zmieniasz pod tematykę. Gotowe pomysły są w [punkcie 12](#12-ta-sama-funkcja-inna-tematyka).
- **Zmiana tekstu w bocie:** wszystkie teksty paneli siedzą w jednym pliku, `src/config.js`, w części `texts`.
- **Coś się kłóci z innym plikiem?** Najważniejsze jest to, co piszesz na czacie, potem ten plik, potem `WZORZEC-PANELI.md`, a na końcu `CLAUDE.md`.

**Spis**
1. [Z czego składa się panel](#1-z-czego-składa-się-panel)
2. [Co się dzieje → co wysyła bot](#2-co-się-dzieje--co-wysyła-bot)
3. [Znaczki: co do czego służy](#3-znaczki-co-do-czego-służy)
4. [Jak pisać zdania](#4-jak-pisać-zdania)
5. [Panele na kanałach](#5-panele-na-kanałach)
6. [Ticket od początku do końca](#6-ticket-od-początku-do-końca)
7. [Karty, które bot sam wrzuca](#7-karty-które-bot-sam-wrzuca)
8. [Odpowiedzi prywatne](#8-odpowiedzi-prywatne)
9. [Wiadomości na PV](#9-wiadomości-na-pv)
10. [Panele dla ekipy](#10-panele-dla-ekipy)
11. [Nazwy kanałów, kategorii i rang](#11-nazwy-kanałów-kategorii-i-rang)
12. [Ta sama funkcja, inna tematyka](#12-ta-sama-funkcja-inna-tematyka)
13. [Tego nie robimy](#13-tego-nie-robimy)
14. [Lista przed oddaniem](#14-lista-przed-oddaniem)

---

## 1. Z czego składa się panel

Zawsze ta sama kolejność, a między częściami stoi cienka kreska:

```
┃ NAGŁÓWEK      🍊︲OrɑngεStorε™ × Stwórz Tιckεtɑ
┃ ───────────
┃ ZACZEPKA      biała, 1–2 pytania do klienta
┃ (pusta linia)
┃ WEZWANIE      szare, „Wybierz…” albo „Kliknij…”
┃ ───────────
┃ BANER         szeroki obrazek
┃ ───────────
┃ MENU          albo przyciski, zawsze POD banerem
┃ ───────────
┃ STOPKA        🍊 • © 2026 OrɑngεStorε™ × Panel Ticketów
```

![Menu pod banerem](podglad-teksty-i-panele/0-menu-pod-banerem.jpg)

<details><summary>Starszy układ z OrangeStore (menu nad banerem) – już tak nie robimy</summary>

![Panele na kanałach](podglad-teksty-i-panele/1-panele.jpg)

</details>

- **Dane w środku** (prowizje, wymagania, pingi) dostają własny cytat między zaczepką a wezwaniem. Tylko tam, gdzie są naprawdę potrzebne.
- **Menu i przyciski są zawsze pod banerem**, tuż nad stopką. Dotyczy to też podsumowania ticketa i ogłoszeń z przyciskiem. Paska u góry nie dajemy.
- **Nagłówek w ramce** (`# ```…````), przesunięty spacjami na środek. Najwyżej **11 spacji** z przodu (mały nagłówek: 14), bo przy większej liczbie na telefonie robi się pusta linijka.
- **Awatar po prawej** jest wtedy, gdy wiadomość dotyczy konkretnej osoby.
- **Kolor paska z lewej:** zawsze kolor sklepu. W odpowiedzi prywatnej zielony = udało się, czerwony = nie da się.

---

## 2. Co się dzieje → co wysyła bot

| Co się dzieje | Co wysyła bot | Nagłówek | Baner | Awatar | Kto widzi |
|---|---|---|---|---|---|
| Stoi na kanale na stałe | **panel** | duży | ✅ | ❌ | wszyscy |
| Ktoś wchodzi, kupuje, ocenia, rusza konkurs | **karta** z wierszami danych | duży | ✅ | gdy o osobie | wszyscy |
| Otwiera się ticket | **podsumowanie**, przypięte | duży | ✅ | ✅ | klient i ekipa |
| Coś się zmienia na tickecie | **mały komunikat** | mały | ❌ | ❌ | klient i ekipa |
| Sprzedawca klika `Zrealizowano` | **auto ping**: samo `@klient` na legit checkach, opiniach, zaznacz reakcje i czy legit, znika po 1 sekundzie | – | ❌ | ❌ | klient dostaje powiadomienie |
| Klient sprawdza swoje dane albo sprzedawcę | **karta osoby** | mały | ❌ | ✅ | tylko klient |
| Klient przegląda ofertę | **lista produktów** | mały | ❌ | ❌ | tylko klient |
| Klient coś kliknął i się udało | **Gotowe**, 1 zdanie, zielony | mały | ❌ | ❌ | tylko klient |
| Klient czegoś nie może | **Uwaga**, 1 zdanie, czerwony | mały | ❌ | ❌ | tylko klient |
| Klient nie siedzi na serwerze, a musi coś wiedzieć | **PV**, 1 zdanie + przycisk | mały | ❌ | ❌ | tylko klient |
| Ekipa ma mieć ślad | **log** z pełnymi danymi | mały | ❌ | ✅ | administracja |

Duży nagłówek ma w kodzie `#`, mały ma `##`. Wyjątki:
- **Legit check** ma mały nagłówek, ale baner zostaje.
- **Propozycja, nowy film, wpłata, blacklista i oszust** to małe karty bez banera, bo jest ich dużo na jednym kanale.
- **Transkrypt na PV** ma duży nagłówek i baner, bo to pożegnanie z klientem.

---

## 3. Znaczki: co do czego służy

| Znaczek | Kiedy go używasz | Przykład |
|---|---|---|
| `**pogrubienie**` | pierwsze słowo zdania i słowa, które niosą sens | `**Kliknij** przycisk` |
| `__podkreślenie__` | miejsce albo rzecz | `coś z naszej __oferty__` |
| `**__oba naraz__**` | najważniejsze słowo, raz na zdanie | `**__poniżej__**` |
| `` `pigułka` `` | każda liczba, kwota, kod, data wpisana tekstem | `` `30.00 PLN` `` |
| `>` | każda linia treści, stąd kreska z lewej | `> tekst` |
| `-#` | szary tekst: wezwanie i dopiski | `> -# tekst` |
| `︲` | po każdej ikonce, **bez spacji** | `🎫︲Tekst` |
| `»` (strzałki) | wezwanie i wiersze danych, które nie mają swojej ikonki | `»︲**Produkt:**` |
| `###` | tytuł działu w tickecie i transkrypcie | `### 👤︲Informacje O Użytkowniku:` |
| `×` | między nazwą sklepu a tytułem | `OrangeStore™ × Opinia` |
| `™` | za nazwą sklepu w nagłówku i stopce | `OrangeStore™` |
| `[ ]` | kwota i metoda na liście legitek i zakupów | `x1 Nitro Gift [25.00 PLN] [Blik]` |
| znacznik czasu | każda data i „za ile”, Discord liczy to sam | `<t:…:R>` → „za 2 godziny” |

**Ozdobne literki** `ɑ ε ι` są tylko w: nagłówku, nazwie sklepu, nazwach danych (`**Cεnɑ:**`), tytułach działów i nazwach kanałów.
Zdania, przyciski i menu mają zwykłe litery, żeby dało się to normalnie czytać. W tym pliku wszystko jest zapisane zwykłymi, bo bot podmienia je sam.

**Wielkie Litery Na Początku Słów** mają: tytuły, nazwy danych, menu i krótkie przyciski (`Zamknij Ticketa`).
Przycisk-zdanie na panelu piszesz normalnie: `Kliknij, aby wystawić opinię!`.

---

## 4. Jak pisać zdania

### Zaczepka (góra, biała)
Pytasz o to, **czego klient chce**, a nie jak działa bot.
1. Pierwsze pytanie: czego mu brakuje albo na co ma ochotę.
2. Drugie, jeśli pasuje: „A może…” i druga rzecz, którą załatwi w tym samym miejscu.
3. Wrzuć **jedno słowo z klimatu sklepu** (u nas: sad, świeże, zbiory, zrywasz los).

### Wezwanie (dół, szare)
Jedno zdanie: **co ma kliknąć + po co**. Zaczyna się od `**Wybierz**` przy menu albo `**Kliknij**` przy przycisku. Kończy się `!`.
- Menu: `**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!`
- Przycisk: `**Kliknij** przycisk **__poniżej__** i oceń swoje __zakupy__!`

### Ile tekstu

| Gdzie | Ile |
|---|---|
| Panel | zaczepka + wezwanie, razem do ok. 15 słów |
| Odpowiedź prywatna, błąd, PV | 1 zdanie |
| Mały komunikat na tickecie | 1–3 krótkie linie |
| Karta osoby | 3–4 wiersze + lista 5 ostatnich |
| Opis opcji w menu | 3–6 słów |
| Punkt regulaminu | 3–8 słów |

### Ton
- Na „Ty”, z wielkiej litery: Ci, Cię, Twój, Tobie.
- Luźno, ale nie na siłę. Pasują: *masz chrapkę, śmiga, zgarniasz, wpadaj, spokojnie*.
- Bez zgadywania płci. Zamiast „kupiłeś” piszesz `Twój zakup`, zamiast „pierwszy raz tu wszedłeś” piszesz `Pierwszy raz u nas`. Zostaje tylko `Wydałeś U Nas` w statystykach.
- Zero: „Uprzejmie informujemy”, „W celu”, „Użytkownik proszony jest”.

| ❌ Nie tak | ✅ Tak |
|---|---|
| Aby utworzyć zgłoszenie, wybierz kategorię z listy. | **Wybierz** kategorię **poniżej**, a my **zajmiemy się resztą**! |
| Bot automatycznie policzy Twoje zaproszenia. | **Kto** ściąga do nas najwięcej osób? Może to właśnie **Ty**? |
| Nie posiadasz uprawnień do tej czynności. | To jest **tylko dla administracji**. |
| Wystąpił nieoczekiwany błąd systemu. | Ups, **coś się wysypało**! Spróbuj za chwilę. |
| Status: W trakcie realizacji (etap 2/4) | *(nic nie piszesz, nikt o to nie pytał)* |

---

## 5. Panele na kanałach

Przy każdym: **Góra** = zaczepka, **Dół** = szare wezwanie. Gwiazdki i podkreślniki są po to, żeby było widać, co jest pogrubione.

### Zakupy

**🎫 Stwórz Ticketa** – jedyne miejsce, gdzie klient pisze do ekipy
- Góra: `**Masz chrapkę** na coś z naszej __oferty__? A może **zakup** __nie śmiga__ tak, jak **powinien**?`
- Dół: `**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!`
- Menu `Wybierz Kategorię Ticketa!`:
  - Chcę Coś Kupić – Nitro, streamingi i cała reszta
  - Potrzebuję Pomocy – Masz pytanie? Wbijaj śmiało!
  - Produkt Nie Działa – Wygasł za szybko? Wymienimy!
  - Chcę Współpracować – Masz pomysł na wspólną akcję?
  - Odbieram Nagrodę – Konkurs wygrany? Zgarnij swoje!
  - Zgłaszam Oszusta – Ktoś Cię naciął? Zajmiemy się tym!

**🛒 Nasze Produkty** – kategoria → oferta → produkt → `Kup Teraz`
- Góra: `**Brakuje Ci** __Nitro__ albo miejsca na **seansik**? A może **polujesz** na __tani klucz__ do gry? U nas **__wszystko świeżutkie__**!`
- Dół: `**Wybierz** kategorię produktu, który Cię **__interesuje__**!`
- Menu `Wybierz Kategorię Produktu!`, a w opisie kategorii jest to, co ma w środku
- Dopisek pod panelem: `**Nie widzisz** swojego produktu? Wpisz go na #wyszukaj-produkt!` i `**Świeże dostawy** wpadają na #restock!`

**🔎 Wyszukaj Produkt** – dla kogoś, kto wie, czego chce
- Góra: `**Nie chce Ci się** przebijać przez __całą ofertę__? **Wpisz**, czego szukasz, a my to __znajdziemy__!`
- Dół: `**Kliknij** przycisk **__poniżej__** i podaj __nazwę__!`
- Przycisk: `Kliknij, aby wyszukać produkt!`

**💳 Metody Płatności** – lista metod i prowizji, bez menu
- Góra: `**BLIK, krypto** czy __PayPal__? Płacisz tak, jak Ci **__wygodnie__**!`
- Środek: ``**Blik** - `0%` ``, ``**PSC** - `15%` ``, ``**MyPSC** - `20%` (min. `30.00 PLN`)``
- Dół: `**Wybierz** coś na #nasze-produkty i __leć__ na **ticket**!`

### Dla klienta

**👛 Panel Klienta** – wydatki, ranga, historia
- Góra: `**Ile PLN-ów** poszło już u nas na __świeże zakupy__? A może **chcesz podejrzeć** __topkę__ **klientów**?`
- Dół: `**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!`
- Menu `Wybierz, Co Chcesz Sprawdzić!`:
  - Moje Statystyki – Wydatki, ranga i ostatnie zakupy
  - Historia Zakupów – Twoje zakupy ze szczegółami
  - Topka Klientów – Kto wydał najwięcej i które masz miejsce?
  - Ukryj Rangi – Zostaje samo Klient
  - Odkryj Rangi – Pokaż znowu wszystkie rangi
  - Przenieś Dane Klienta – Klucz na nowe konto

**🎲 Wylosuj Zniżkę** – raz na 24 h
- Góra: ``**Czujesz** dziś __szczęście__? Raz na **`24h`** zrywasz los i **zgarniasz** zniżkę na __dowolny__ **produkt**!``
- Dół: `**Kliknij** przycisk **__poniżej__** i sprawdź, co __spadnie z drzewa__!`
- Przycisk: `Kliknij, aby wylosować zniżkę!`, a pod nim wyłączony licznik `Losuje z nami już 86 osób!`

**🏆 Topka Zaproszeń** – kto zaprasza najwięcej
- Góra: `**Kto** ściąga do nas __najwięcej osób__? Może to właśnie **Ty** siedzisz na __szczycie__?`
- Dół: `**Kliknij** przycisk **__poniżej__** i zobacz swoje __miejsce__!`
- Przycisk: `Kliknij i sprawdź zaproszenia!`

**🔔 Wybierz Pingi** – klient sam bierze role do powiadomień
- Góra: `**Nie chcesz** przespać __restocku__ albo darmowego **Nitro**? Weź swoje __pingi__ **poniżej**!`
- Środek: nazwa pinga i pod nią jedno szare zdanie, np. **Konkursy** → `**Darmowe** nagrody smakują __najlepiej__!`
- Bez dołu, bo wezwanie jest już w zaczepce. Menu `Wybierz Swoje Pingi!`

**💡 Propozycje** – pomysły i głosowanie
- Góra: `**Czegoś** Ci u nas __brakuje__? **Podrzuć** pomysł, a reszta serwera na niego **__zagłosuje__**!`
- Dół: `**Kliknij** przycisk **__poniżej__** i opisz swój __pomysł__!`
- Przycisk: `Kliknij, aby dodać propozycję!`

### Zaufanie

**⭐ Wystaw Opinię** – zawsze stoi na dole kanału z opiniami
- Góra: `**Smakowały** Ci zakupy __u nas__? **Napisz** innym, czy **__warto__** wpaść!`
- Dół: `**Kliknij** przycisk **__poniżej__** i oceń swoje __zakupy__!`
- Przycisk: `Kliknij, aby wystawić opinię!`

**👥 Nasza Kadra** – kto sprzedaje i czy można mu ufać
- Góra: `**Ciekawi Cię**, kto __pakuje__ Twoje **zamówienia**? Sprawdź __zamówienia__, **legitki** i __opinie__ każdej osoby!`
- Dół: `**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!`
- Przycisk: `Kliknij, aby poznać naszą kadrę!`

**🛡️ Czy Legit** – dla kogoś, kto jest pierwszy raz
- Góra: `**Pierwszy raz** u nas i __nie wiesz__, czy warto **zaufać**? Zerknij, co mówią __inni__!`
- Środek: Potwierdzone Zakupy, Średnia Ocena, Głosy Na Legit (wiersz pojawia się, dopiero gdy jest co pokazać)
- Dół: `**Kliknij** przycisk **__poniżej__** i sprawdź __dowody__!`
- Przyciski: `Legit Checki` • `Opinie Klientów` • `Zaznacz Reakcję`

**📌 Zaznacz Reakcje** – głosowanie ✔ / ✖
- `**Uważasz**, że **jesteśmy __LEGIT__**? Zostaw reakcję ✔ __pod__ **tą wiadomością**!`
- `**Twierdzisz**, że __nie__ **jesteśmy __LEGIT__**? Zareaguj ✖ __pod__ **tą wiadomością**!`
- Pod kreską: ``**Reakcja** ✖ __bez dowodu__ przez `10 min` = **przerwa na 7 dni**!``

**⛔ Blacklista** i **🥷 Oszuści**
- Blacklista, góra: `**Ktoś** proponuje Ci __deal__, a Ty **nie masz** __pewności__? Zobacz, czy nie siedzi na **naszej liście**!`
- Blacklista, dół: `**Kliknij** przycisk **__poniżej__** i sprawdź tę __osobę__!`
- Oszuści, góra: `**Ktoś** wziął __kasę__ i **zniknął**? Zgłoś go, zanim __natnie__ **następną osobę**!`
- Oszuści, dół: `**Kliknij** przycisk **__poniżej__** i sprawdź albo __zgłoś__ osobę!`
- Przyciski: `Sprawdź Osobę`, a na oszustach jeszcze `Zgłoś Oszusta`

### Start i informacje

**🌱 Weryfikacja** – pierwsze, co widzi nowa osoba
- Góra: `**Świeże** __promki__ i **soczyste** ceny? Wszystko masz już __za rogiem__, została tylko **weryfikacja**!`
- Dół: `**Kliknij** przycisk **__poniżej__** i wbijaj do środka!`
- Przycisk: `Kliknij, aby się zweryfikować!`

**📜 Regulamin Serwera** – sam panel jest krótki, punkty otwierają się prywatnie
- Góra: `**Zanim** coś u nas __zgarniesz__, rzuć okiem na **zasady** - to __minutka__, a oszczędza **nerwów**!`
- Dół: `**Wybierz** regulamin z listy **__poniżej__**!`
- Menu `Wybierz Regulamin Z Listy!`: Regulamin Ogólny – Zasady na całym serwerze • Regulamin Zakupów – Płatność, odbiór i reklamacje
- Punkty są krótkie: `Szanuj __innych__ - bez wyzwisk i prowokacji.` • `Reklama na PV = __ban__.` • `Cofnięta wpłata = __blacklista__.`

**❓ FAQ** – żeby nie odpowiadać 10 razy na to samo
- Góra: `**Coś** Cię __zastanawia__? Spokojnie, na **najczęstsze pytania** mamy już __gotowe odpowiedzi__!`
- Dół: `**Wybierz** pytanie z listy **__poniżej__**!`
- Menu to same pytania (`Jak Coś Kupić?`), a odpowiedź ma 1–2 linie. Na dole przycisk `Mam Inne Pytanie`

**💼 Rekrutacja**
- Góra: `**Lubisz** __pomagać__, **sprzedajesz** albo **nagrywasz** __filmiki__? Szukamy właśnie **__Ciebie__**!`
- Środek: każde stanowisko osobno, pod nim wymagania w pigułkach, np. **Sprzedawca** - **Szukamy** → `16+ lat` . `50+ LC` . `konto 30+ dni`
- Dół: `**Wybierz** stanowisko z listy **__poniżej__**!`
- Nikogo nie szukacie? Zamiast menu stoi wyłączony przycisk `Na razie nikogo nie szukamy.`

**🤝 Partnerstwa**
- Góra: `**Masz** swój serwer i szukasz __nowych ludzi__? **Wymieńmy się** **__reklamą__**!`
- Dół: `**Kliknij** przycisk **__poniżej__** i opowiedz o __swoim serwerze__!`
- Przycisk: `Kliknij, aby zgłosić partnerstwo!`

**💛 Wpłaty Na Projekt**
- Góra: `**Podoba Ci się** w __naszym sadzie__? **Dorzuć** się do projektu i pomóż nam **__rosnąć__**!`
- Środek, gdy jest cel: **Zbieramy Na** i **Zebrane**
- Dół: `**Kliknij** przycisk **__poniżej__** i wesprzyj __projekt__!`
- Przyciski: `Wesprzyj Projekt` • `Topka Wspierających`

**🚫 Czat To Nie Rynek** – bot sam przypomina na czacie, bez banera
- Pierwsza linia: `**Na czacie __nie handlujemy__ - ani kupno, ani sprzedaż**`
- Trzy punkty: oferty znikają • za reklamę i podbieranie klientów leci przerwa albo ban • `__Chcesz__ **coś zgarnąć**? Wpadaj na #stwórz-ticketa!`

---

## 6. Ticket od początku do końca

![Ticket](podglad-teksty-i-panele/2-ticket.jpg)

**1. Okienko.** Pytania zależą od kategorii, a podpowiedź w polu do pisania zaczyna się od „np.”.

| Kategoria | O co pyta |
|---|---|
| Zamówienie | Produkt • Ilość • Metoda Płatności (lista) • Wylosowana Zniżka (Opcjonalnie) • Coś Dla Sprzedawcy? (Opcjonalnie) |
| Pomoc | W Czym Możemy Pomóc? |
| Reklamacja | Co Nie Działa? • Kiedy Kupione? • Co Się Dzieje? |
| Współpraca | Co Proponujesz? • Gdzie Działasz? |
| Odbiór Nagrody | Jaka Jest Nagroda? • Skąd Jest? |
| Zgłoś Oszusta | Kto Oszukał? (Nick Albo ID) • Co Się Stało? |

**2. Sukces** (prywatnie): `Utworzono ticket #kanał.`

**3. Podsumowanie Ticketa** (przypięte). Ticketów **nie skracamy**, mają pełny wygląd:
- **Informacje O Użytkowniku:** Ping • TAG • ID Użytkownika, a po prawej awatar
- **Informacje O Tickecie:** ID Ticketa • Kategoria Ticketa • odpowiedzi z okienka • Do Zapłaty
- przyciski **jeden pod drugim**: `Zamknij Ticketa` • `Ustawienia Ticketa` • `Przejmij Ticketa`

**4. Nikt nie odpisuje** (po 5 min):
- `**Nikt** z naszego zespołu jeszcze Ci __nie odpisał__?`
- `**Kliknij** przycisk __**poniżej**__, a **damy im znać**!` + przycisk `Powiadom Zespół`

**5. Przejęcie:** `Ticket **przejęty** przez @sprzedawca.` Potem lecą dane do płatności w ramce do skopiowania i szare
``**Wyślij** dokładnie `30.00 PLN`, a potem **kliknij** __Ping__!`` + przyciski `Kopiuj` i `Ping`.

**6. Klient milczy:**
- wezwanie: `**Halo, jesteś tam?** Czekamy na Twoją __odpowiedź__!`
- przypomnienie: `**Halo, jesteś tam?** Ticket zamknie się __sam__ za 24 godziny.` i szare `**Odpisz**, żeby został __otwarty__!`

**7. Zrealizowano** – lecą dwie wiadomości:
- **Ticket Rozliczony:** `@klient, Twój zakup jest już **__rozliczony__**. Dzięki za **zaufanie**!`, a pod kreską 3 krótkie zasady:
  - `**Niepotwierdzony** legit check = __blacklista__.`
  - `**Cofnięta** wpłata = __blacklista__.`
  - `**Produkt** padnie? Zgłoś to na #stwórz-ticketa.`
- **Ticket Rozliczony, dłuższa wersja** (BeachShop, właściciel chciał tu więcej tekstu i funkcji). Kolejność, każda część za kreską:
  - podziękowanie z pingiem klienta, 1–2 zdania pod klimat sklepu;
  - `Twoje Zakupy:` – `Kupione`, `Kwota` + metoda, `Razem U Nas` (dopiero od 2. zakupu), `Twoja Ranga`, `Do Następnej Rangi`;
  - `Warto Wiedzieć:` – zasady z góry + `**Kody i dane** z zakupu są __tylko Twoje__. Nie wysyłaj ich **nikomu**.`;
  - szare wezwanie, potem przyciski klienta `Wystaw Opinię`, `Kup Ponownie`, `Coś Nie Działa`, a w osobnym rzędzie `Zamknij Ticketa` (tylko ekipa).
- **Coś Nie Działa** (po kliknięciu klient wpisuje, co się dzieje): `@sprzedawca, u @klient coś **__nie działa__**. Rzuć na to okiem!` + wiersz `Co Się Dzieje`. Zaplanowane zamknięcie ticketa się wtedy odwołuje.
- To jedyne miejsce, gdzie dajemy tyle tekstu. Panele zostają krótkie: zaczepka na górze, szare „Wybierz…” na dole.
- **Potwierdź Odbiór:** ile jest czasu (2 h) i co się stanie bez kliknięcia. Zielony przycisk `Potwierdzam Odebranie Produktu`

**8. Po kliknięciu:** `Dziękujemy @klient! Odbiór **__potwierdzony__**.` i link do legit checka.

**9. Zamknięcie:** `**Zamykamy** ten ticket za 5 sekund. Dzięki, że jesteś __z nami__!` Klient dostaje transkrypt na PV, a ekipa na swój kanał.

> ⚠️ **Ticket zamyka tylko ekipa.** Klient, który kliknie, dostaje: `Ticket zamyka **tylko __nasza ekipa__**.`
> ⚠️ W tickecie **nie piszemy** „Opłacone”, „Zajmuje Się” ani „Wpłata potwierdzona”.

---

## 7. Karty, które bot sam wrzuca

![Karty](podglad-teksty-i-panele/3-karty.jpg)

| Karta | Co na niej jest | Przyciski | Awatar |
|---|---|---|---|
| **Legit Check** | Produkt • Ilość • Cena • Metoda Płatności ─ Kupujący • Sprzedający | wyłączony: `Zakup został potwierdzony.` albo `Zakup nie został potwierdzony.` | ❌ |
| **Opinia** | Twórca Opinii • Sprzedawca • Treść • Co możemy poprawić ─ 3 oceny w gwiazdkach | brak, bot sam dodaje reakcje | ✅ |
| **Witamy** | 2 linie powitania, szare o regulaminie, sekcja „Sprawdź nasz regulamin” | `Otwórz` + wyłączony `Witamy w sadzie! Osoba nr 5` | ✅ |
| **Zaproszenie** | kto wszedł, kto zaprosił i ile ma zaproszeń | `Otwórz` | ✅ |
| **Konkurs** | Nagroda • Zwycięzcy • Koniec | `Kliknij, aby dołączyć do konkursu!` + wyłączony licznik osób | ❌ |
| **Restock** | zaczepka ─ Produkt • Cena • Sztuki | `Złóż Zamówienie` • `Otrzymuj Pingi` | ❌ |
| **Propozycja** | Autor • Propozycja, potem Decyzja i Odpowiedź | 👍 i 👎 z liczbą głosów • `Decyzja` | ✅ |
| **Nowy Film** | Twórca • Tytuł • Platforma | `Obejrzyj Film` • `Otrzymuj Pingi` | ✅ |
| **Nowa Wpłata** | Od • Kwota • Wiadomość + szare podziękowanie | brak | ✅ (anonimowo ❌) |
| **Blacklista / Oszust** | Osoba • ID • Data • Powód | `Sprawdź Dodane Dowody` • `Odwołaj Się` • `Usuń Blacklistę` albo `Usuń Oszusta` (działa tylko u ekipy) | ✅ |
| **Dzienne Statystyki** | Dzień • Nowe Osoby • Wyszło • Saldo ─ Tickety • Legit Checki • Sprzedaż ─ rekordy | brak | ❌ |

**Gotowe zdania z kart**
- Witamy: `**Siemka @osoba**! Fajnie, że **wpadasz** do __naszego sadu__!`
- Witamy: `**Rozejrzyj się** na #nasze-produkty - __świeże zbiory__ już na Ciebie **czekają**!`
- Zaproszenie: `**Mamy nadzieję**, że **__zostaniesz__** z nami na __dłużej__!`
- Restock: `**Świeża dostawa** prosto z __sadu__! Bierz, zanim ktoś Cię **__wyprzedzi__**!`
- Koniec konkursu: `**Gratulujemy** @osoba! **Zgłoś się** na #stwórz-ticketa w __tickecie__ po **odbiór nagrody**!`
- Nikt się nie zapisał: `**Nikt** się tu nie __zapisał__. Następnym razem **wbijajcie**!`
- Rekord dnia: ``**Mamy nowy rekord!** Dzisiaj wpadło już `12 legit checków`!``
- Wpłata: `**Dzięki!** Z takim wsparciem __rośniemy__ jeszcze **szybciej**!`

---

## 8. Odpowiedzi prywatne

### Karta osoby
To układ z Twojego przykładu: wiersze ze strzałkami, awatar po prawej, a pod kreską 5 ostatnich pozycji szarym tekstem.

![Karty osób](podglad-teksty-i-panele/4-osoby.jpg)

```
»︲Sprzedawca: @Fala                          »︲Wydałeś U Nas: 250.00 PLN
»︲Ilość Legitek: 15 legitek                  »︲Twoja Ranga: @Stały Klient
»︲Przyjęta Kasa: 5371.00 PLN                 »︲Do Następnej: 150.00 PLN
»︲Zrealizowane: 16 zamówień                  ───────────
───────────                                   »︲Ostatnie Zakupy:
»︲Ostatnie Legitki:                          1. x1 Nitro Gift [60.00 PLN] [Blik]
1. +rep @Fala x1 Netflix [25.00 PLN] [Blik]
```

- Nowy sprzedawca bez sprzedaży: `**Świeżo** w ekipie, __pierwsze zamówienie__ jeszcze **przed nami**!`
- Klient z najwyższą rangą: `To już **__najwyższa__ ranga**!`
- Zarobku sprzedawcy klient nigdy nie widzi. Jest tylko `Przyjęta Kasa`.

### Oferta i produkty
Każdy produkt ma obok przycisk `Kup Teraz`. Wyprzedany ma wyłączony przycisk `Wyprzedane`.

![Oferta i krótkie odpowiedzi](podglad-teksty-i-panele/5-prywatne.jpg)

### Krótkie odpowiedzi (zawsze 1 zdanie)

**✅ Gotowe**
- `**Dzięki** za __opinię__!`
- `**Dzięki!** Twoja __propozycja__ już zbiera **głosy**.`
- `**Bierzesz udział!** Trzymamy __kciuki__!`
- `**Gotowe!** Widzisz już wszystkie __kanały__.`
- `**Zespół** już o Tobie __wie__!`

**ℹ️ Informacja** (nic złego, po prostu nie ma co zrobić)
- `**Nie masz** jeszcze żadnych __zakupów__.`
- `**Na razie** jest tu __pusto__. Zajrzyj __za chwilę__!`
- `To jest już **nieaktualne**. Zajrzyj na __nowy panel__!`
- `**Tym razem** __pusto__. Następne losowanie za 24 godziny!`

**❌ Uwaga** (mówisz, co jest nie tak albo co poprawić)
- Brak uprawnień: `To jest **tylko dla __administracji__**.`
- Cudzy przycisk: `Odbiór potwierdza **tylko __osoba kupująca__**.`
- Zły wpis: `Wpisz **kwotę** jako liczbę, np. __50.00__.`
- Za szybko: `**Wolniej!** Możesz znowu za 5 minut.`
- Wyprzedane: `**Wyprzedane!** Gdy wpadnie __nowa dostawa__, napiszemy na #restock.`
- Sklep zamknięty: `**Nowe zamówienia** są na chwilę __wstrzymane__.`
- Coś padło: `Ups, **coś się wysypało**! Spróbuj __za chwilę__.`

> Przy złym wpisie w okienku dawaj przycisk `Popraw`. Otwiera okienko z tym, co klient już wpisał, więc nie zaczyna od nowa.

---

## 9. Wiadomości na PV

Tylko wtedy, gdy klient albo ktoś z ekipy musi coś zrobić. Jedno zdanie i przycisk, który prowadzi na miejsce.

| Kiedy | Tekst | Przycisk |
|---|---|---|
| Ekipa czeka na klienta | `**Czekamy** na Ciebie na __tickecie__!` | Przejdź Do Ticketa |
| Trzeba potwierdzić odbiór | `**Produkt** czeka na __odbiór__! Sprawdź go i **potwierdź** na tickecie do 16:40!` | Przejdź Do Ticketa |
| Ticket zamknięty | `**Hejka** @klient! Twój ticket został **__zamknięty__**. Dzięki za __zaufanie__ i **do następnego razu**!` | plik z transkryptem |
| Nowa ranga | `**Gratulacje!** Wpada Ci ranga __VIP__!` | brak |
| Wygrany konkurs | `**Gratulacje!** To Ty __zgarniasz__ **50 PLN BLIK**!` | Odbierz Nagrodę |
| Klient czeka (do sprzedawcy) | `@klient **czeka** na Twoją __odpowiedź__!` | Przejdź Do Ticketa |
| Rozliczenie (do sprzedawcy) | ``**Czeka** na Ciebie __rozliczenie__: `5.00 PLN` `` | Zapłać Rozliczenie |
| Podanie przyjęte | `**Gratulacje!** Od teraz jesteś w __naszej ekipie__ jako **Sprzedawca**!` | brak |
| Podanie odrzucone | `**Dzięki** za podanie, ale tym razem __się nie udało__.` | brak |

---

## 10. Panele dla ekipy

Ten sam wygląd, tylko więcej konkretów, bo ekipa potrzebuje danych.

**🧺 Panel Sprzedawcy**
- Góra: `**Ciekawi Cię**, ile już __sprzedane__? A może **trzeba zmienić** __dane__ do płatności?`
- Dół: `**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!`
- Menu: Moja Sprzedaż • Ostatnie Zamówienia • Co Sprzedaję • Moje Dane Do Płatności

**👑 Panel Ownera**
- Góra: `**Wjechała** nowa __dostawa__ do oferty? A może **chcesz dodać** kogoś do **__naszej ekipy__**?`
- Dół: taki sam jak wyżej
- Menu: Ceny I Produkty • Metody Płatności • Dodaj / Usuń / Zawieś Sprzedawcę • Zmień Limit • Zarobki Sprzedawców • Ekipa Media • Rekrutacja • Wpłaty • FAQ • Ochrona Serwera • Wstrzymaj Zamówienia

**🎥 Panel Media**
- Góra: `**Masz** nowy film o __OrangeStore__? **Pokaż go** całemu **__serwerowi__**!`
- Menu: Dodaj Film • Moje Filmy • Topka Media

**🧾 Rozliczenia** – lista osób: ✔ zapłacone, ✖ czeka, a pod nickiem szare ``Obrót: `120.00 PLN` • Do zapłaty: `5.00 PLN` ``

**Logi** są jedynym miejscem, gdzie piszesz **wszystko**: kto, co, ile, kiedy, ID ticketa i link do wiadomości.

---

## 11. Nazwy kanałów, kategorii i rang

| Co | Wzór |
|---|---|
| Serwer | `🍊ヽOrɑngεStorε™ヽŚwieże Oferty` |
| Nick bota | `OrɑngεStorε™ヽBot` |
| Kategoria | `«· 🍊︲OrɑngεStorε • Zɑkupkι ·»` |
| Kanał | `🎫ヽstwórz·tιckεtɑ` |
| Kanał z licznikiem | `🧃ヽlεgιt·chεckι➔165` |
| Licznik na głosowym | `💸ヽWydɑno: 8396.50 PLN` |
| Ranga | `ヽOrɑngεStorε™ • Sprzedawca` + ikonka |
| Ticket | `🛒︲zakup-nick`, po przejęciu z `🔒` na początku |
| Kategoria sprzedawcy | `«· 🧺︲OrɑngεStorε • Fala ·»` |
| Nick sprzedawcy | `Fala [LIMIT 500]`, bez limitu `[LIMIT ∞]` |

Każdy kanał ma **inną emotkę** i pasuje ona do klimatu sklepu. W OrangeStore są owoce i soki: 🧃 legit checki, 🍯 opinie, 🍹 panel klienta, 🧺 sprzedawcy.

---

## 12. Ta sama funkcja, inna tematyka

Układ zostaje, zmieniają się słowa. To są prawdziwe zaczepki z Twoich botów.

**🎫 Tickety**
- Konta Fortnite (VanilaStore): `**Upatrzone** już jakieś __konto__? A może **coś nie śmiga** i szukasz __pomocy__?`
- Boty i strony (FluxCode): `**Masz pomysł** na __bota__ albo **stronę**? A może **coś przestało działać** i szukasz __pomocy__?`
- Wymiana kasy (Wymień Kaskę): `**Masz PSC**, a potrzebujesz __BLIKA__? A może **coś nie gra** i szukasz __pomocy__?`
- Kasa z Minecrafta (AnarchiaShop): `**Brakuje Ci** __kaski__ na **Anarchii**? A może **potrzebujesz pomocy** od __administracji__?`
- Zwykły serwer (CrabCommunity): `**Napisz** do nas, a ktoś z ekipy zaraz __podpłynie__!`

**🛒 Produkty / cennik**
- Konta Fortnite: `**Szukasz** konta z __grubą szafką__? A może **brakuje Ci** __V-Bucksów__ na nowego **skina**?`
- Boty i strony: `**Potrzebujesz** bota na swój __serwer__? A może **marzy Ci się** własna __strona__ albo świeże **grafiki**?`
- Magiczny sklep (WizardShop): `**Masz ochotę** na serial? A może wolisz __pograć__ albo **odpicować** swój __profil__? U nas **__wyczarujesz wszystko__**, czego Ci **trzeba**!`
- Wymiana kasy: `**Zastanawiasz się**, ile __zostaje__ dla Ciebie **po wymianie**? Nasze __prowizje__ masz **czarno na białym**!`

**👛 Panel klienta**
- Konta Fortnite: `**Ile kaski** poszło już u nas na __skiny__? A może **ciekawi Cię**, kto jest w __topce__ **klientów**?`
- Boty i strony: `**Ciekawi Cię**, ile __kaski__ poszło już u nas na **kod**? A może kto jest w __topce__ **klientów**?`
- Wymiana kasy: `**Ile kaski** już przez nas __przepłynęło__? A może **ciekawi Cię**, kto jest w __topce__ **klientów**?`

**⭐ Opinia**
- Konta Fortnite: `**Konto** __śmiga__ jak trzeba? **Powiedz** innym, jak **__Ci się u nas__** podobało!`
- Boty i strony: `**Projekt** __śmiga__ jak trzeba? **Powiedz** innym, jak **__Ci się z nami__** pracowało!`
- Wymiana kasy: `**Wymiana** poszła __gładko__? **Powiedz** innym, jak **__Ci się u nas__** podobało!`

**🎲 Zniżka**
- Magiczny sklep: ``**Czujesz** dziś __szczęście__? Raz na **`24h`** możesz **wyczarować** zniżkę na __dowolny__ **produkt**!``
- Wymiana kasy (woda): ``**Złapiesz** dziś __grubą rybę__? Raz na **`24h`** możesz **wyłowić** niższą __prowizję__!``

**Słowa z klimatu** – wybierz 5–6 i wrzucaj po jednym na panel:

| Klimat | Słowa |
|---|---|
| Owoce / sad | świeże, soczyste, zbiory, sad, zrywasz, spadnie z drzewa |
| Magia | wyczarować, zaklęcie, kociołek, magiczne zakupy |
| Woda / morze | wpływasz, wyłowić, gruba ryba, zarzuć wędkę, przepłynęło |
| Boty / kod | zakoduje, projekt, wdrażamy, śmiga, pakiet |
| Minecraft | kaska, anarchia, itemki, kilof, skrzynia |
| Święta | prezent, choinka, Mikołaj, worek, śnieg |

---

## 13. Tego nie robimy

Wszystko z Twoich uwag:

- ❌ **Rysowane karty zamiast tekstu.** Kadra i statystyki to zwykłe wiersze z awatarem po prawej.
- ❌ **Baner albo pasek na górze** panelu.
- ❌ **Menu nad banerem.** Zawsze pod.
- ❌ **Nagłówek bez ramki i suche zdania oznajmujące.** Pierwszy LeafCode tak wyglądał i poszedł do poprawy.
- ❌ **Etapy, paski postępu i statusy** typu „W trakcie”, „Czeka na…”.
- ❌ **„Opłacone”, „Zajmuje Się” i potwierdzenia wpłat** w tickecie.
- ❌ **Tłumaczenie, jak działa bot** („bot sam policzy…”).
- ❌ **To samo dwa razy**: lista opcji w tekście i jeszcze raz w menu.
- ❌ **Puste wiersze**: „Brak”, „0”, „Nie ustawiono”. Wiersz pojawia się, gdy jest co pokazać. Wyjątek: nowy klient widzi `0.00 PLN` i `Brak rangi`.
- ❌ **Zamykanie ticketa przez klienta.**
- ❌ **Za dużo ozdobnych literek.** Zdania zawsze zwykłymi.
- ❌ **Skracanie ticketów.** Podsumowanie zostaje pełne.
- ❌ **Cudze logo, maskotki, banery i teksty 1:1.** Podpatrujemy układ, a piszemy swoje.

---

## 14. Lista przed oddaniem

- [ ] Kolejność: nagłówek → zaczepka → szare wezwanie → baner → **menu/przycisk pod banerem** → stopka
- [ ] Zaczepka pyta o potrzebę klienta i ma słowo z klimatu sklepu
- [ ] Wezwanie zaczyna się od „Wybierz” albo „Kliknij” i kończy `!`
- [ ] Panel ma do ok. 15 słów, odpowiedź prywatna 1 zdanie
- [ ] Panel to tylko zaczepka i wezwanie, **bez tabelek z liczbami i dużej ikonki obok** (próbowaliśmy na BeachShop, nie przyjęło się)
- [ ] Po `Zrealizowano` klient dostaje **auto ping na 1 sekundę** na legit checkach, opiniach, zaznacz reakcje i czy legit
- [ ] `︲` po każdej ikonce, bez spacji
- [ ] Liczby, kwoty i kody w pigułkach, kwoty jak `30.00 PLN`
- [ ] Awatar po prawej, gdy wiadomość jest o osobie
- [ ] Opcje menu mają ikonkę, nazwę i opis 3–6 słów
- [ ] Ticket: sukces → podsumowanie → powiadomienie → przejęcie → rozliczony → potwierdzenie → transkrypt
- [ ] Ticket zamyka tylko ekipa
- [ ] Błędy mówią, co poprawić
- [ ] Zero literówek i zero tekstów skopiowanych z innego sklepu
- [ ] Podgląd sprawdzony na komputerze **i na telefonie**

---

## 15. Ton firmowy (wzór: LeafCode)

Dla firmy, studia albo usług bot pisze **grzeczniej**, bez „chapnąć” i „halo”. Wygląd i budowa zdań zostają **dokładnie jak w BeachShop**, zmieniają się tylko słowa.

**Tak samo jak w sklepie:**
- Góra panelu to **pytanie do klienta**: „**Masz pomysł** na __bota__ albo **stronę**?”
- Dół to szare „**Kliknij** przycisk **__poniżej__**…!”
- Pogrubienia i podkreślenia na zmianę, wykrzyknik na końcu.
- Przyciski `Kliknij, aby wystawić opinię!`, menu `Wybierz Kategorię Ticketa!`, wiersze `Metoda Płatności:`.

**Inaczej niż w sklepie:**
- **Zero slangu:** bez „kaska”, „śmiga”, „wbijaj”, „ziomek”, „halo”, „ups”, „chapnąć”.
- **Zero żartów przy błędach:** co jest nie tak i co zrobić, jednym zdaniem.
- **Formy bez płci:** „Zmienia: @osoba”, „dołącza do nas”, nie „zmienił”, „dołączył”.

| Sytuacja | Sklep | Studio |
|---|---|---|
| Brak uprawnień | Hola hola, to tylko dla ekipy! | To jest **tylko dla __naszego zespołu__**. |
| Zwykły błąd | Ups, coś się wysypało! | **Coś poszło** __nie tak__! Spróbuj **za chwilę**. |
| Powitanie | Siema, wpadaj na zakupy! | **Cześć @osoba**! Miło Cię __widzieć__! |
| Projekt gotowy | Twoja kaska już leci! | @osoba, Twój projekt jest już **__gotowy__**! |
| Koniec ticketa | Dzięki, że wpadasz! | Dziękujemy za __zaufanie__ i do zobaczenia! |
| Handel na czacie | Czat to nie rynek! | **czat** to __nie rynek__! Zamówienia składasz na **tickecie**. |

**Serwer (LeafCode):**

| Co | Wzór |
|---|---|
| Serwer | `🍂ヽLεɑfCodε™ヽBoty, Strony I Grafika` |
| Kategoria | `〜 🍂︲LεɑfCodε • Strεfɑ Zɑmówιεń 〜` |
| Kanał | `🍁ヽstwórz·tιckεt`, licznik `✅ヽlεgιt·chεckι➔0` |
| Ranga | `ヽLεɑfCodε™ • Developer` + ikonka |

Emotki kanałów pasują do **funkcji i klimatu**: 🍁 ticket, 💻 cennik, 🐿️ panel klienta, 🌰 losowanie rabatu, 🍯 oferty VIP.

### Cennik clean (poprawka właściciela, 30.12.2026)
Tak robimy cennik od teraz: **mało przycisków, emotki w `[ ]`, po nazwie dwukropek**.

**Znaczki w cenniku** (tylko tu i w kalkulatorze, reszta bota zostaje przy `︲`):
- Emotka w nawiasach kwadratowych zamiast `emotka︲`: `` > [🤖] **Bot Shop:** `30.00 PLN` ``.
- Po nazwie zawsze `:`, a po nim jedna krótka pigułka (dwie łamią się na telefonie).
- **Na panelu nie ma cen ani „od … PLN”.** Ceny klient widzi dopiero po wybraniu kategorii.

**Ile czego w każdym widoku:**

| Widok | Co jest w środku | Co można kliknąć |
|---|---|---|
| Panel na kanale | zaczepka, ogólny przegląd bez cen („Boty Discord: 4 usługi”), szare „Wybierz…” | **1 menu**, zero przycisków |
| Kategoria | wszystkie usługi z cenami pod nazwami pakietów | **1 menu** z usługami, ostatnia opcja: „Inna kategoria” |
| Usługa | Cena, Czas realizacji, Zakres, Wolne terminy, zdjęcia | **2 przyciski**: „Zamów” i „Wróć” |
| Wyniki wyszukiwania | znalezione usługi z cenami | 1 menu i „Wyszukaj ponownie” |

- „Najczęściej wybierane” to opcja w menu, a nie osobny przycisk.
- Nigdy: rząd „Zamów”, „Zamów”, „Zamów” przy każdej usłudze ani strzałki stron.
- `[✔]` = są wolne terminy, `[✖]` = zajęte. Promocja: `` `16.00 PLN` zamiast ~~`20.00 PLN`~~ ``.

### Formularz zamówienia (poprawka właściciela, 30.12.2026)
`Zamówienie usługi` na ticketach **od razu** otwiera formularz, bez odsyłania do cennika:
1. **Menu `Co chcesz zamówić?`** z usługami z cennika. Pod nazwą cena i czas: `30.00 PLN, do 3 dni`. Są tam też `Bot Custom`, `Strona Custom` i `Grafika Custom` z dopiskiem `Wycena indywidualna`.
2. Opis projektu.
3. Oczekiwany termin (opcjonalnie).
4. Metoda płatności (menu).
5. Kod rabatowy (opcjonalnie).

`Zamów` w cenniku otwiera ten sam formularz z usługą już zaznaczoną. Usług bez wolnych terminów nie ma w menu.

### Utwórz middlemana
- **Kanał:** `🛡️ヽutwórz·mιddlεmɑnɑ`, zaraz pod ticketami.
- **Zaczepka:** `**Nie znasz** drugiej strony? **Middleman** __dopilnuje__ transakcji!`
- **Dół:** `**Kliknij** przycisk **__poniżej__**!`, przycisk `Kliknij, aby utworzyć middlemana!`.
- **Ticket:** Kupuje, Sprzedaje, Przedmiot, Kwota, Prowizja, Do Wpłaty. Pod nim mała karta `Warunki transakcji` z jednym przyciskiem dla drugiej strony.
- **Kończy tylko middleman albo administracja**, nigdy żadna ze stron.

### Mniej tekstu w panelach (poprawka właściciela, 30.12.2026)
„Popraw panele mniej tekstu” – od teraz panel ma **ok. 10–15 słów**, a nie 25.

- **Góra:** jedno pytanie, max ok. 10 słów. Bez drugiego zdania, które tłumaczy pierwsze.
- **Dół:** 3–4 słowa: „**Wybierz** kategorię **__poniżej__**!”, „**Kliknij** przycisk **__poniżej__**!”. Bez „…i sprawdź swój projekt”, bo to jest już na przycisku.
- **Środek** tylko wtedy, gdy bez niego panel nie ma sensu (prowizje, cennik, statystyki). Reszta idzie do **opisów w menu**: wymagania na rekrutacji, co daje który ping.
- **Jeden wiersz = jedna rzecz.** „Projekty w realizacji: 0/12” wystarczy, „Wolne miejsca: 12” już nie.
- **Powiadomienia i PV:** 1 zdanie + 2–3 wiersze.

| Było | Jest |
|---|---|
| Masz pomysł na bota albo stronę? A może potrzebujesz pomocy z gotowym projektem? | **Masz pomysł** na __projekt__ albo potrzebujesz **pomocy**? |
| Ciekawi Cię, ile już u nas wydajesz? A może chcesz zobaczyć topkę naszych najlepszych klientów? | **Ciekawi Cię**, ile już u nas __wydajesz__? |
| Wybierz kategorię poniżej, a my zajmiemy się resztą! | **Wybierz** kategorię **__poniżej__**! |

### Hosting (układ ze screenów właściciela, wygląd LeafCode)
- **`🌐ヽhosting`:** `### Cennik Pakietów:` → wiersze `**1 Miesiąc:** \`10.00 PLN\` (30 dni)` → szare „**Wybierz** z listy **__poniżej__**!” → kreska → `Płatność LTC` z przyciskiem `Opłać` **po prawej** → baner → menu: Zakup, Przedłuż, Sprawdź.
- **`⚠️ヽhosting·wygasa`:** ping, „**Hosting** niedługo się __skończy__!”, `### Szczegóły Serwera:` (Nazwa, Właściciel, Pozostały Czas, Wygasa), przycisk `Przedłuż Hosting`.
- **`🚨ヽhosting·wygasł`:** „**Hosting** został __zawieszony__!”, te same szczegóły ze statusem, na dole „**Bez opłacenia** serwer i dane __znikną__ za 7 dni!”.
- **`🗑️ヽhosting·usunięto`:** „**Serwer** i dane bota zostały __usunięte__.”, szczegóły z Server ID i UUID, bez przycisku.
- Te trzy karty są **bez banera**. Na jeden hosting jest zawsze jedna karta: nowa zastępuje starą, a po przedłużeniu karta znika.
