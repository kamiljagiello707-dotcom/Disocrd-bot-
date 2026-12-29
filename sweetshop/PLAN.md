# 🍬 Sweet Shop: plan bota (etap 1)

Kod jeszcze nie powstaje. Najpierw sprawdzasz plan i piszesz **ok** albo co zmienić.

**Spis:** [Co przyjmuję](#co-przyjmuję) • [Karty funkcji](#karty-funkcji) • [Jak to się łączy](#jak-to-się-łączy) • [Serwer](#serwer) • [Kolejność prac](#kolejność-prac) • [3 pomysły ode mnie](#3-pomysły-ode-mnie)

---

## Co przyjmuję

| Pole | Wartość |
|---|---|
| Nazwa sklepu i bota | Sweet Shop |
| O czym jest serwer | Sklep na Discordzie z cyfrowymi produktami |
| Znak marki | 🍬 cukierek (własne logo) |
| Kolor | róż `#FF5FA2` |
| Klimat | słodki, ale czysty i dopracowany |
| Teksty | na luzie, krótko, na „Ty” |
| Emotki | te same kształty co ostatnio, w różu |
| Waluta | PLN |
| Kanały i role | stawia bot przez `/setup` |

**Rangi klientów** (bot daje je sam po zakupie):

| Ranga | Od kiedy |
|---|---|
| Cukierek | pierwszy zakup |
| Lizak | 100.00 PLN |
| Pączek | 300.00 PLN |
| Tort | 1000.00 PLN |

**Ekipa:**

| Rola | Co może |
|---|---|
| Właściciel | wszystko, w tym ceny i produkty |
| Administrator | tickety, blacklista, oszuści. Cen nie rusza |
| Sprzedawca | przejmuje i realizuje zakupy |
| Support | pomoc i reklamacje |

---

## Karty funkcji

### 1. Regulamin
- **Po co:** każdy w minutę wie, na co się zgadza.
- **Ścieżka:** wejście na kanał → pierwsze 4 punkty od razu widać → menu `Zakupy`, `Zwroty`, `Zachowanie` pokazuje resztę prywatnie.
- **Ekrany:** panel z banerem, karta działu, `Co się zmieniło` po edycji.
- **Zasady:** treść zmienia tylko Właściciel. Zapisuje się data ostatniej zmiany.
- **Co może pójść nie tak:** za długi punkt (bot go nie przyjmie i powie, ile skrócić), usunięty panel (wraca po `/setup`).
- **Lepiej niż zwykle:** krótkie działy zamiast ściany tekstu. Regulamin to wzór, a nie porada prawna.

### 2. Powitalnia
- **Po co:** nowa osoba od razu wie, gdzie kliknąć.
- **Ścieżka:** wejście → karta z awatarem, numerem osoby i kto zaprosił → przyciski `Produkty` i `Regulamin`.
- **Ekrany:** karta powitania, skrócona karta przy wielu wejściach naraz.
- **Zasady:** rola Członek nadaje się sama. Zwykłe wejście = 1 karta.
- **Co może pójść nie tak:** najazd kont (powyżej 10 wejść na minutę bot pisze jedną zbiorczą kartę i daje znać ekipie), rola wyżej niż bot (komunikat dla ekipy, co przesunąć), wyjście po sekundzie.
- **Lepiej niż zwykle:** przyciski prowadzą prosto na kanały, bez szukania.

### 3. Zaproszenia
- **Po co:** widać, kto naprawdę ściąga ludzi.
- **Ścieżka:** `Mój link` tworzy stały link → ktoś wchodzi → bot dopisuje zaproszenie → `Moje zaproszenia` pokazuje wynik.
- **Ekrany:** panel, mój wynik, topka 10, pusta topka, wpis o nowym wejściu.
- **Zasady:** liczy się osoba, która dalej jest na serwerze i ma konto starsze niż 7 dni. Wyjście odejmuje. Ta sama osoba liczy się raz.
- **Co może pójść nie tak:** wejście przez link serwera (zapis „link serwera”), usunięty link, wejścia w czasie, gdy bot był wyłączony (nie zgaduje, kto zaprosił).
- **Lepiej niż zwykle:** wynik rozbity na `ważne`, `wyszły` i `za młode konto`, więc nie ma kłótni o liczby.

### 4. Oszuści
- **Po co:** sprawdzasz osobę, zanim wyślesz jej kasę.
- **Ścieżka:** `Sprawdź osobę` → wybór osoby albo ID → odpowiedź w sekundę. `Zgłoś oszusta` → formularz ze zdjęciami → ekipa zatwierdza → karta na kanale.
- **Ekrany:** panel, „jest na liście”, „nie ma na liście”, formularz, karta oszusta, decyzja ekipy.
- **Zasady:** wpis dodaje tylko administracja i zawsze z dowodem. Jedno otwarte zgłoszenie na osobę.
- **Co może pójść nie tak:** złe ID, zgłoszenie samego siebie, osoba już na liście, zgłoszenie bez dowodu.
- **Lepiej niż zwykle:** gdy ktoś z listy wejdzie na serwer, ekipa od razu dostaje alert. „Nie ma na liście” nie udaje gwarancji, tylko mówi, żeby dalej uważać.
- **Prywatność:** dowody widzi tylko administracja, publicznie jest ID i krótki powód.

### 5. Blacklista
- **Po co:** osoby, którym sklep nie sprzedaje, nie zajmują czasu ekipie.
- **Ścieżka:** administracja dodaje osobę z powodem i czasem → bot blokuje jej zakupy → po terminie zdejmuje blokadę sam.
- **Ekrany:** panel, karta wpisu, `Sprawdź siebie`, odmowa przy zakupie z przyciskiem `Odwołaj się`.
- **Zasady:** blokada dotyczy zakupów. Odwołanie zawsze działa, raz na 7 dni.
- **Co może pójść nie tak:** próba dodania kogoś z ekipy, osoba spoza serwera (wpis po ID), wyjście i powrót (blokada zostaje).
- **Lepiej niż zwykle:** blokady czasowe same się kończą, a osoba wie, do kiedy.

### 6. Tickety
- **Po co:** każda sprawa trafia od razu do właściwych ludzi.
- **Rodzaje:** `Zakup`, `Pomoc`, `Reklamacja`, `Współpraca`, `Zgłoś oszusta`, `Odwołanie`.
- **Ścieżka zakupu:**
  1. Wybór z menu i krótki formularz.
  2. Kanał z podsumowaniem i pingiem działu, stan `Nowe`.
  3. Sprzedawca klika `Przejmij`, stan `Przejęte`. Klient widzi jego dane do płatności.
  4. Sprzedawca klika `Wydane`, stan `Wydane`.
  5. Klient klika `Mam to`. Na kanał wpada legit check, a ticket zamyka się sam.
- **Ekrany:** panel, formularze, podsumowanie, przejęcie, dane do płatności, prośba o potwierdzenie, przypomnienie o ciszy, zamknięcie, transkrypt.
- **Zasady:**
  - 1 otwarty ticket danego rodzaju na osobę.
  - Klient nie zamyka ticketów, robi to ekipa albo bot po potwierdzeniu.
  - Po 24 h ciszy od klienta przypomnienie, po następnych 24 h zamknięcie.
- **Co może pójść nie tak:** podwójne kliknięcie (powstaje jeden ticket), pełna kategoria 50 kanałów (bot otwiera następną), wyjście klienta (alert i pytanie, co dalej), dwie osoby przejmują naraz (wygrywa pierwsza), zamknięte PV (transkrypt zostaje w logach), restart w trakcie.
- **Lepiej niż zwykle:** jeden główny przycisk pokazuje zawsze następny krok, a stan widać w podsumowaniu.

### 7. Nasze produkty
- **Po co:** od „co macie?” do zamówienia w trzech kliknięciach.
- **Ścieżka:** kategoria z menu → lista z cenami i stanem → `Kup` → jedno okienko: ilość i płatność → karta z pełną kwotą razem z prowizją → `Zamawiam` → ticket z wpisanym zamówieniem.
- **Ekrany:** panel, lista (ze stronami), pusta kategoria, wyprzedane, podsumowanie kwoty, za mało sztuk, zarządzanie produktami.
- **Zasady:** sztuki rezerwują się przy zamówieniu i wracają po anulowaniu. Cena w zamówieniu jest zamrożona. Produkty, ceny i ilości Właściciel zmienia na Discordzie, bez plików.
- **Co może pójść nie tak:** ostatnia sztuka i dwie osoby naraz (dostaje pierwsza, druga widzi, że zabrakło), zmiana ceny w trakcie zamawiania (bot pokazuje nową i pyta), zła ilość.
- **Lepiej niż zwykle:** pełna kwota z prowizją jest widoczna **przed** zamówieniem, a panel odświeża się po każdej zmianie.

### 8. Zaznacz reakcje
- **Po co:** nowa osoba widzi, co sądzą o sklepie inni.
- **Ścieżka:** przyciski ✔ i ✖ z żywym licznikiem. Po ✖ bot prywatnie pyta, co poszło nie tak, i proponuje reklamację.
- **Ekrany:** panel z licznikami, podziękowanie, zmiana głosu, okienko po ✖.
- **Zasady:** 1 osoba = 1 głos, można go zmienić. Za ✖ **nie ma żadnej kary**.
- **Co może pójść nie tak:** szybkie klikanie w kółko, wyjście z serwera (głos zostaje, ale osoba go nie podbije drugi raz), młode konta (poniżej 7 dni nie głosują).
- **Lepiej niż zwykle:** osobno widać głosy osób, które naprawdę coś kupiły.

### 9. Dzienne LC
- **Po co:** widać, że sklep żyje dzisiaj, a nie rok temu.
- **Ścieżka:** klient potwierdza odbiór → legit check na kanale → dzisiejsza karta podbija się sama → o północy karta się zamyka i rusza nowa.
- **Ekrany:** karta dnia, dzień bez LC, zamknięty dzień, nowy rekord, karta legit checka.
- **Zasady:** 1 zamówienie = 1 LC. Liczą się tylko prawdziwe, potwierdzone zakupy, ręcznie nikt ich nie dopisze. Doba wg czasu polskiego.
- **Co może pójść nie tak:** bot wyłączony o północy (zamyka dzień po starcie z właściwą datą), usunięta karta (tworzy ją od nowa), wiele LC naraz (jedna zbiorcza aktualizacja).
- **Lepiej niż zwykle:** obok wyniku stoi wczoraj i rekord, więc liczba coś mówi.

### 10. Statystyki i panel klienta
- **Po co:** zakupy, ranga i zaproszenia w jednym miejscu.
- **Ścieżka:** menu → `Moje statystyki`, `Moje zamówienia`, `Topka klientów`. Odpowiedź widzi tylko klient.
- **Ekrany:** panel, statystyki (wydane, ranga, ile brakuje do następnej), lista zamówień ze stronami, szczegóły zamówienia, topka, wersja dla kogoś bez zakupów.
- **Zasady:** liczą się tylko zrealizowane zamówienia. W topce można ukryć swój nick.
- **Co może pójść nie tak:** brak zakupów (zamiast zer bot pokazuje, od czego zacząć), zwrot (kwota i ranga się cofają), najwyższa ranga (wiersz „ile brakuje” znika).
- **Lepiej niż zwykle:** przy każdym zamówieniu jest `Zamów ponownie`, a przy świeżym też `Reklamacja` z wpisanym już numerem.
- **Do tego** 3 liczniki na górze serwera: osoby, klienci, legit checki.

---

## Jak to się łączy

- **Produkt → ticket:** zamówienie wpisuje się samo, klient nic nie przepisuje.
- **Ticket → LC → Dzienne LC → ranga → statystyki:** wszystko rusza od jednego kliknięcia `Mam to`.
- **Zaproszenia → powitalnia:** karta powitania mówi, kto zaprosił.
- **Oszuści i blacklista → zakupy:** osoba z listy dostaje spokojną odmowę i `Odwołaj się`.
- **Odwołanie → listy:** decyzja na tickecie sama zdejmuje wpis.
- **Głos ✖ albo zamówienie → reklamacja:** numer zamówienia jest już wpisany.

---

## Serwer

Nazwy zwykłymi literami, żeby dało się je znaleźć w wyszukiwarce.

| Kategoria | Kanały |
|---|---|
| 📊 Liczniki | osoby, klienci, legit checki |
| 🍬 Start | powitalnia, regulamin, ogłoszenia, zaproszenia |
| 🛒 Sklep | nasze-produkty, tickety, panel-klienta |
| 💗 Zaufanie | legit-checki, dzienne-lc, zaznacz-reakcje |
| ⛔ Uwaga | blacklista, oszuści |
| 💬 Pogaduchy | czat, zdjęcia, 2 kanały głosowe |
| 🎫 Tickety | osobno zakupy, pomoc i zgłoszenia (ukryte, widzi je autor i dany dział) |
| 🔒 Ekipa | czat-ekipy, zarządzanie, dowody, transkrypty, logi |

`/setup` najpierw pokazuje listę zmian i czeka na zgodę. Odpalony drugi raz niczego nie dubluje i nie kasuje.

Bot działa tylko na Twoim serwerze. Dodany gdzie indziej od razu wychodzi.

---

## Kolejność prac

1. ~~Plan~~ (ten plik)
2. Trzy wyglądy do wyboru, pokazane na prawdziwych kartach
3. Emotki, banery, teksty i podgląd wszystkich kart
4. Fundament: start, baza, uprawnienia, `/setup`, kopia bazy
5. Funkcje: produkty → tickety → legit checki i dzienne LC → panel klienta → blacklista i oszuści → zaznacz reakcje → powitalnia i zaproszenia → regulamin
6. Szlif: 10 rzeczy, które zgrzytają
7. README krok po kroku i paczka na hosting

---

## 3 pomysły ode mnie

Bez Twojego „tak” nie powstaną.

1. **Auto ping:** po `Wydane` klient dostaje na sekundę ping na kanałach z legit checkami i reakcjami, tak jak w Beach Shop.
2. **Weryfikacja:** jeden przycisk przed wejściem, który zatrzymuje boty i fałszywe zaproszenia.
3. **Daj znać, jak wróci:** przycisk przy wyprzedanym produkcie, po dostawie bot pisze na PV.
