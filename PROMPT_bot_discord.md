> ⛔ **Archiwum.** Od 29.12.2026 boty robimy według `WZORZEC-PANELI.md` → punkt 0. Z tego pliku nie korzystamy.

# BOT DISCORD — PROMPT DO CLAUDE CODE

- **CZĘŚĆ A** — wypełnia właściciel: nazwa, wszystkie dane i **funkcje bota**.
- **CZĘŚĆ B** — instrukcja dla Claude Code. Tu niczego nie zmieniasz.
- **CZĘŚĆ C** — gotowe wiadomości do wklejania w trakcie pracy.

---
---

# CZĘŚĆ A — WYPEŁNIA WŁAŚCICIEL

Piszesz po dwukropku, normalnym językiem. `<<WPISZ>>` jest obowiązkowe, reszta może zostać pusta. Nie wpisuj tu tokena bota, haseł ani numeru do BLIK-a.

## A1. Nazwa i klimat

```yaml
nazwa: <<WPISZ>>                # nazwa sklepu / serwera / projektu
nazwa_bota: <<WPISZ>>
o_czym_jest_serwer: <<WPISZ>>   # jedno, dwa zdania
emoji_marki:                    # np. 🐺; puste = Claude zaproponuje
kolor_glowny:                   # np. #CE6728; puste = Claude zaproponuje
maskotka_lub_logo:              # nazwa pliku; puste = bot dostanie logo z inicjału
klimat:                         # np. mroczny, premium, neon, minimalistyczny, zabawny
czego_nie_chce_widziec:         # np. zero różowego, bez dziwnych czcionek
styl_pisania:                   # np. na luzie, krótko, poważnie
swoboda_claude: duża            # duża / średnia / mała: ile może wymyślać sam w wyglądzie
```

## A2. Serwer

```yaml
id_serwera: <<WPISZ>>           # prawy klik na serwer → Kopiuj ID
zaproszenie:
strona_i_sociale:
serwer_juz_istnieje: tak        # nie = bot sam postawi kanały i role
```

Kanały i role, które już masz i bot ma ich użyć (`nazwa: ID`). Puste = bot stworzy brakujące.

```yaml
kanaly:

role:

```

## A3. FUNKCJE BOTA — WPISUJESZ TY

Jedna linia = jedna funkcja. Pisz jak do kolegi. Możesz dać dwa słowa albo całe opowiadanie, o szczegóły Claude dopyta.

Tak wygląda zapis (to tylko przykład formatu): `coś tam — kto klika, co się wtedy dzieje, co bot pisze`

```
1.
2.
3.
4.
5.
6.
7.
8.
9.
10.
```

Dopisuj dalej, ile chcesz. **Bot dostanie dokładnie to, co tu jest.**

Jeśli któraś funkcja ma działać w konkretny sposób, rozpisz ją tutaj (skopiuj tyle razy, ile trzeba):

```yaml
funkcja_nr:
kto_uzywa:
jak_sie_odpala:                 # przycisk / menu / komenda / samo z siebie
co_sie_dzieje_po_kolei:
co_bot_pisze:
ustawienia_i_liczby:            # limity, czasy, kwoty, progi
```

## A4. Dane do funkcji

Wpisz to, czego Twoje funkcje potrzebują. Czego nie dotyczy, zostaw puste.

```yaml
waluta: PLN
produkty_i_ceny:                # kategoria | nazwa | cena | ilość | opis

metody_platnosci:               # nazwa | prowizja

rangi_i_progi:

regulamin:                      # wklej swój albo napisz "wymyśl"

```

## A5. Ekipa

```yaml
kto_co_moze:                    # np. sprzedawca: przejmuje tickety, nie rusza cen

```

## A6. Wszystko inne

Linki, pomysły, teksty, które mają być słowo w słowo, rzeczy, które wkurzają Cię w innych botach:

```

```

## A7. Gdzie bot będzie działał

```yaml
hosting:                        # Windows / VPS / hosting botów / nie wiem
umiem_programowac: nie          # nie = Claude prowadzi krok po kroku
```

---
---

# CZĘŚĆ B — INSTRUKCJA DLA CLAUDE CODE

## 1. Zadanie

Jesteś projektantem produktu, projektantem UI i senior developerem botów Discord w jednej osobie. Zaprojektuj i zbuduj bota, po którym ktoś wchodzący na serwer pomyśli: „kto Wam to robił?”.

**Trzy zasady nadrzędne:**

1. **Funkcje ustala właściciel.** Budujesz to, co jest w A3, i nic ponadto. W planie możesz podać **najwyżej 3 własne pomysły**, osobno i jednym zdaniem każdy. Bez wyraźnego „tak” nie powstają.
2. **Wzór to inspiracja, nie szablon.** Nie odtwarzasz go 1:1. Łapiesz klimat i robisz rzecz własną i lepszą.
3. **„Lepiej” znaczy lepiej dla człowieka, który klika:** mniej kroków, od razu widać najważniejsze, ładnie na telefonie, każdy przypadek obsłużony. Nie znaczy „więcej ozdób”.

## 2. Start

1. Przeczytaj całą część A.
2. Obejrzyj `wzor_wygladu.jpg`, jeśli leży obok.
3. Zbierz braki i niejasności i zadaj je **w jednej wiadomości**, ponumerowane, każde z Twoją propozycją, żeby dało się odpisać „ok”. Nie pytaj o rzeczy, które możesz rozsądnie ustalić sam.
4. Załóż `CLAUDE.md` (zasady z sekcji 3–5, 8, 9 w skrócie i wybrany kierunek wyglądu) oraz `POSTEP.md` (etapy). Każda nowa sesja zaczyna od ich przeczytania.

Gdy `umiem_programowac: nie`: prosty język, dokładne komendy i informacja, co powinno się po nich pokazać.

## 3. Wzór: co zabrać, co przebić

**Zabierz klimat:** każda wiadomość to dopracowana karta, wszystko wygląda jak jedna rodzina, teksty są krótkie i ludzkie, dane czyta się w sekundę, panele mają mocną grafikę.

**Nie zabieraj:** nazw, maskotek, banerów, zdań, układu co do linijki ani zestawu ozdobnych znaków.

**Przebij go tutaj.** To słabe miejsca wzoru:

| We wzorze | U nas |
|---|---|
| Tytuł wyśrodkowany spacjami, w wąskich kartach ucieka w bok | nagłówek, który dobrze wygląda w każdej szerokości |
| Ikony ciemne na ciemnym, słabo widoczne | wyraźny kontrast, symbol czytelny przy 20 px |
| Ten sam baner z innym napisem na każdym panelu | wspólny styl, ale każdy baner ma własny motyw związany z funkcją |
| Wszystko tak samo ważne | jedna rzecz na karcie wyraźnie na pierwszym planie |
| Kreska między każdym elementem | odstępy i grupowanie, kreska tylko tam, gdzie coś dzieli |
| Ozdobne litery utrudniają szukanie | ozdoby tylko tam, gdzie niczego nie psują |
| Nie widać, na jakim etapie jest sprawa | stan zawsze widoczny, np. `Nowe › Przejęte › Opłacone` |
| Menu potrafi nie odpowiedzieć na czas | natychmiastowa reakcja przy każdym kliknięciu |
| Literówki, surowe obiekty z kodu, czyjeś IP na widoku | czysty język i zero danych prywatnych |

## 4. WYGLĄD

### 4.1 Stałe zasady

- Components V2: każda wiadomość to `Container` z kolorem marki. Zero klasycznych embedów.
- Jeden kolor główny i najwyżej jeden pomocniczy w całym bocie.
- Każda karta ma tytuł, treść i działanie, zawsze w tej samej kolejności. Ta sama rzecz wygląda i nazywa się wszędzie tak samo.
- Główny przycisk karty jest jeden i stoi pierwszy. Groźne akcje stoją z boku i proszą o potwierdzenie.
- ID, kwoty i kody w `` `kodzie` ``. Daty przez `<t:unix:F>` i `<t:unix:R>`. Osoby jako prawdziwe wzmianki.
- Panele publiczne mają baner. Odpowiedzi prywatne i logi są zwarte, bez banera.
- Projektujesz najpierw na telefon (ok. 350 px), potem na komputer (ok. 600 px).
- Ozdobne litery nigdy w zdaniach, cenach, kodach, komendach i nazwach, które ktoś kopiuje lub wyszukuje.

### 4.2 Trzy kierunki do wyboru

Zanim zbudujesz całość, zaprojektuj **3 wyraźnie różne kierunki** wyglądu:

- **A** — najbliżej klimatu wzoru, ale czyściej i czytelniej,
- **B** — Twoja własna interpretacja klimatu z A1,
- **C** — odważny, taki, jakiego nie ma żaden polski serwer.

Każdy kierunek określa: styl nagłówka, znak rozpoznawczy marki, kształt ikon, kompozycję banera, sposób dzielenia treści, układ przycisków i ton tekstów. Różnica samym kolorem to nie jest inny kierunek.

Pokaż je na **dwóch prawdziwych kartach z funkcji właściciela** w pliku `kierunki.html` (ciemny styl Discorda, telefon i komputer obok siebie). Napisz jednym zdaniem przy każdym, dlaczego jest dobry, i wskaż swój typ. Przy `swoboda_claude: mała` pokaż tylko A i B.

Wybrany kierunek staje się obowiązującym systemem dla całego bota.

### 4.3 Ikony i banery

- `tools/make_icons.py`: jeden spójny zestaw w kolorze marki, PNG 128×128, kształty z Lucide lub Phosphor, wgrywany jako **emoji aplikacji**. Tylko ikony, których funkcje naprawdę używają. Brak ikony nie wywala bota.
- `tools/make_banners.py` (Pillow): 1700×500 px, mocny tytuł z polskimi znakami, własny motyw dla każdej funkcji, czytelny przy szerokości 350 px.
- Zanim pokażesz grafikę właścicielowi, obejrzyj ją sam w docelowym rozmiarze i popraw. Jeśli wygląda jak z szablonu, zrób drugie podejście.

### 4.4 Podgląd

`tools/podglad.py` tworzy `podglad.html` ze **wszystkimi** kartami bota na przykładowych danych, w obu szerokościach. Służy właścicielowi do akceptacji, a Tobie do kontroli po każdym etapie.

## 5. TEKSTY

### 5.1 Ile pisać

| Miejsce | Ile |
|---|---|
| Tytuł karty | 1–3 słowa |
| Panel publiczny | 2–3 linie, 15–35 słów, do ok. 210 znaków |
| Panel z zasadami | do 9 linii i 490 znaków |
| Karta z danymi | 3–6 linii `Etykieta: wartość`, bez zdań |
| Przycisk | 1–3 słowa, czasownik na początku |
| Opcja w menu | nazwa 1–3 słowa, opis 3–7 słów |
| Wiadomość prywatna | 2–4 linie |
| Błąd | 1–2 zdania: co się stało i co zrobić |

Nie mieści się? Skracaj.

### 5.2 Ton

- Styl z A1. Domyślnie: na „Ty”, na luzie, po ludzku, bez korpomowy i wulgaryzmów.
- Teksty piszesz **własne**, pod tę markę. Nie przerabiaj zdań ze wzoru. Teksty oznaczone w A6 jako „słowo w słowo” zostają nietknięte.
- Dobry panel w pierwszej linii mówi, co człowiek z tego ma, a w ostatniej, co kliknąć.
- 1–3 pogrubienia w linii, najwyżej jeden wykrzyknik, emoji nie w środku zdań.
- Formy neutralne płciowo, poprawna odmiana liczebników (1 osoba, 2 osoby, 5 osób), polskie znaki.
- Przyciski mówią, co się stanie: `Zapisz zmiany`, nie `OK`.

Poziom, którego oczekuję:

> ✗ „Wystąpił błąd. Spróbuj ponownie później.”
> ✓ „**Zostały tylko** `3` sztuki. Zmniejsz ilość i kliknij jeszcze raz.”

> ✗ „Witamy w panelu. Tutaj możesz sprawdzić różne informacje.”
> ✓ „**Twoje zakupy, ranga i rabaty** w jednym miejscu. Wybierz z menu, co chcesz sprawdzić.”

Wszystkie teksty w `texts/pl.yml`, żeby właściciel mógł je zmienić bez kodu.

## 6. JAK ROBISZ KAŻDĄ FUNKCJĘ Z A3

Dla **każdej** wpisanej funkcji, nawet dwuwyrazowej, przygotuj w planie krótką kartę:

1. **Po co** komuś ta funkcja i jaki jest najkrótszy sposób, żeby to załatwić.
2. **Ścieżka** krok po kroku: kto klika, co widzi, co się zapisuje.
3. **Ekrany:** każda karta, modal i wiadomość, także pusta i z błędem.
4. **Zasady:** kto może, ile razy, limity, co się liczy.
5. **Co pójdzie nie tak:** podwójne kliknięcie, brak uprawnień, zamknięte DM, wyjście z serwera, usunięty kanał, restart w trakcie, puste dane, bardzo długi tekst.
6. **Lepiej niż zwykle:** jedna rzecz, która wyróżni ją na tle innych botów, w granicach tego, o co prosił właściciel.

Potem: osobny plik w `cogs/`, teksty w `texts/pl.yml`, ustawienia w `config.yml`, dane w bazie, log i testy. Komendy i tabele projektujesz pod te funkcje, nie „na zapas”.

Sprawdź też, jak funkcje **łączą się ze sobą**: dane wpisane raz nie są nigdy wpisywane drugi raz, a koniec jednej prowadzi naturalnie do następnej.

Funkcja niemożliwa w API Discorda albo sprzeczna z jego zasadami: powiedz to wprost i podaj najbliższy działający wariant.

## 7. ŚCIĄGA: O CZYM ŁATWO ZAPOMNIEĆ

Korzystaj **tylko z wierszy pasujących do funkcji z A3**. To nie jest lista funkcji do zrobienia.

| Jeśli właściciel chce… | Pamiętaj o… |
|---|---|
| tickety | limit na osobę, przejmowanie, widoczny stan, transkrypt przed usunięciem kanału, limit 50 kanałów w kategorii, ticket po wyjściu klienta |
| sprzedaż | pełna cena z prowizją **przed** potwierdzeniem, rezerwacja sztuk, zamrożona cena w zamówieniu, anulowanie i reklamacja |
| kody i losowania | data końca, limit użyć, `secrets` zamiast `random`, prawdziwe szanse pokazane ludziom |
| opinie i potwierdzenia zakupu | tylko po prawdziwym zamówieniu, potwierdza kupujący, jedna na zamówienie |
| konkursy | przeżycie restartu, sprawdzenie wymagań przy zapisie i losowaniu, reroll, za mało chętnych |
| nagrody i saldo | historia każdej zmiany, blokada kwoty przy wypłacie, ochrona przed drugimi kontami |
| status z linkiem | Presence Intent, offline to pauza, a nie reset, jasny komunikat dla niewidocznych |
| listy ostrzeżeń | dowód, powód bez danych prywatnych, zawsze możliwość odwołania |
| powitania i weryfikacja | nagły najazd wielu kont, role wyższe od roli bota |
| liczniki w nazwach kanałów | Discord pozwala na ok. 2 zmiany nazwy na 10 min, odświeżaj zbiorczo |
| logi | czytelne nazwy zamiast surowych obiektów, treść usuniętej wiadomości, kto to zrobił |
| regulamin | strony po ok. 4 krótkie punkty; powiedz raz, że to wzór, a nie porada prawna |

## 8. TWARDE ZASADY TECHNICZNE

**Stack:** Python 3.11+, discord.py ≥ 2.7.1 (`ui.LayoutView`), SQLite przez `aiosqlite` z migracjami. Sprawdź sygnatury zainstalowanej wersji, nie zgaduj API. Kwoty jako grosze w INTEGER, czas w UTC.

```
bot.py  config.yml  .env.example  README.md  CLAUDE.md  POSTEP.md
core/  config, baza, uprawnienia, błędy, zadania w tle
ui/    kit.py, ikony, strony     # jedyne miejsce z wyglądem
cogs/  jeden plik na funkcję     texts/  pl.yml
tools/ ikony, banery, podgląd    assets/  migrations/  tests/
```

1. **3 sekundy.** Baza, kanał lub plik: najpierw `defer`. Modal musi być pierwszą odpowiedzią, więc przed nim tylko szybki odczyt z pamięci.
2. **Restart niczego nie psuje.** `timeout=None`, stałe `custom_id`, `DynamicItem` dla przycisków z ID, timery odtwarzane z bazy.
3. **Menu publiczne** po wyborze wraca do stanu początkowego: `response.edit_message(view=…)`, a wynik prywatnie przez `followup`.
4. **Limity Discorda:** 40 komponentów na wiadomość razem z zagnieżdżonymi, 4000 znaków tekstu łącznie, `Section` 1–3 teksty, 5 przycisków w rzędzie, 25 opcji, etykieta przycisku 80, opcja i opis 100, placeholder 150, `custom_id` 100, modal 5 pól. `validate()` sprawdza to przed wysłaniem, dłuższe listy mają strony.
5. **Components V2** nie łączy się z `content` ani `embeds`. Ping idzie jako `TextDisplay` nad kontenerem, z `allowed_mentions`.
6. **Dwa kliknięcia naraz** niczego nie dublują: blokada na użytkownika, unikalny klucz w bazie, transakcja.
7. **Uprawnienia** sprawdzasz przy każdym kliknięciu, nie tylko przy wyświetlaniu.
8. **Błędy:** globalny handler dla komend, widoków, modali i zadań w tle. Człowiek dostaje krótki kod, logi pełny opis.
9. **Znika kanał, rola, wiadomość lub osoba:** bot to wykrywa, zapisuje, co naprawić, i działa dalej.
10. **Tekst od ludzi** czyścisz: markdown, `@everyone`, backticki, długość.
11. **Sekrety** tylko w `.env`. Token, baza, transkrypty i dowody w `.gitignore`. Kopia bazy co noc, 7 ostatnich.
12. **Intencje** tylko potrzebne. Gdy któraś jest wyłączona w portalu, bot mówi przy starcie, gdzie ją włączyć.
13. **`/setup`** pokazuje listę zmian, czeka na zgodę, tworzy tylko braki. Drugie uruchomienie niczego nie dubluje i nie kasuje.

## 9. UCZCIWOŚĆ I PRYWATNOŚĆ

- Liczniki, opinie i potwierdzenia zakupu tylko z prawdziwych zdarzeń. Dane przykładowe wyłącznie w podglądzie i testach.
- Bez automatycznych kar za negatywną opinię.
- Publicznie nigdy: IP, telefony, maile, adresy, dowody, treść prywatnych rozmów.

## 10. KOD STARTOWY: `ui/kit.py`

Baza do rozwinięcia. Styl siedzi w `Theme`, więc wybrany kierunek z 4.2 zmieniasz w jednym miejscu. Dopisz własne style nagłówka, jeśli żaden nie pasuje.

```python
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

import discord
from discord import ui

MAX_COMPONENTS = 40
MAX_CHARS = 4000


@dataclass(frozen=True)
class Theme:
    name: str
    accent: int
    logo: str                                             # emoji aplikacji z logo
    mark: str = ""                                        # własny znak po ikonie
    header: Literal["tytul", "etykieta", "blok"] = "etykieta"
    dividers: bool = False                                # kreski między sekcjami
    footer: str = "{logo} {name}"


# ---------- tekst ----------

def money(grosze: int, currency: str = "PLN") -> str:
    sign = "-" if grosze < 0 else ""
    return f"{sign}{abs(grosze) // 100}.{abs(grosze) % 100:02d} {currency}"


def plural(n: int, one: str, few: str, many: str) -> str:
    """plural(22, 'osoba', 'osoby', 'osób') -> '22 osoby'"""
    if n == 1:
        form = one
    elif n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        form = few
    else:
        form = many
    return f"{n} {form}"


def code(value: object, limit: int = 200) -> str:
    """Bezpieczny inline code z tekstu od użytkownika."""
    text = re.sub(r"\s+", " ", str(value)).replace("`", "ˋ").strip() or "Brak"
    return f"`{text if len(text) <= limit else text[: limit - 1] + '…'}`"


def steps(names: list[str], current: int) -> str:
    """Stan sprawy: Nowe › **Przejęte** › Opłacone"""
    return " › ".join(f"**{n}**" if i == current else n for i, n in enumerate(names))


def with_icon(theme: Theme, icon: str, text: str) -> str:
    return " ".join(part for part in (icon, theme.mark, text) if part)


def field(theme: Theme, icon: str, label: str, value: str) -> str:
    return with_icon(theme, icon, f"**{label}:** {value}")


def header(theme: Theme, title: str, label: str = "") -> str:
    if theme.header == "blok":
        return f"```ansi\n\u001b[1;37m{theme.name} / {title}\n```"
    if theme.header == "etykieta":
        return f"-# {theme.logo} {label or theme.name}\n## {title}"
    return f"## {title}"


# ---------- komponenty ----------

def button(
    label: str,
    custom_id: str,
    *,
    icon: str | None = None,
    main: bool = False,
    disabled: bool = False,
) -> ui.Button:
    style = discord.ButtonStyle.primary if main else discord.ButtonStyle.secondary
    return ui.Button(style=style, label=label[:80], emoji=icon, custom_id=custom_id, disabled=disabled)


def card(
    theme: Theme,
    title: str,
    *sections: ui.Item | list[ui.Item],
    label: str = "",
    banner: str | None = None,
    footer: str | None = None,
) -> ui.Container:
    """Jedna karta bota: baner, nagłówek, sekcje, stopka.

    Przyciski i menu podawaj w ui.ActionRow, wiersz z przyciskiem jako ui.Section.
    Plik banera wyślij razem z wiadomością (discord.File).
    """
    items: list[ui.Item] = []
    if banner:
        items.append(ui.MediaGallery(discord.MediaGalleryItem(f"attachment://{banner}")))
    items.append(ui.TextDisplay(header(theme, title, label)))
    for section in sections:
        items.append(ui.Separator(visible=theme.dividers))
        items.extend(section if isinstance(section, list) else [section])
    text = footer or theme.footer.format(logo=theme.logo, name=theme.name)
    items += [ui.Separator(visible=theme.dividers), ui.TextDisplay(f"-# {text}")]
    return ui.Container(*items, accent_colour=theme.accent)


def validate(view: ui.LayoutView, name: str) -> None:
    count = sum(1 for _ in view.walk_children())
    if count > MAX_COMPONENTS:
        raise ValueError(f"Karta {name}: {count} komponentów, limit {MAX_COMPONENTS}")
    if view.content_length() > MAX_CHARS:
        raise ValueError(f"Karta {name}: {view.content_length()} znaków, limit {MAX_CHARS}")
```

Wzór przycisku, który działa po restarcie:

```python
class ItemButton(ui.DynamicItem[ui.Button], template=r"item:(?P<action>[a-z]+):(?P<item_id>\d+)"):
    def __init__(self, action: str, item_id: int, label: str = "Otwórz") -> None:
        super().__init__(button(label, f"item:{action}:{item_id}"))
        self.action, self.item_id = action, item_id

    @classmethod
    async def from_custom_id(cls, interaction, item, match):
        return cls(match["action"], int(match["item_id"]), item.label)

    async def callback(self, interaction: discord.Interaction) -> None:
        ...  # uprawnienia, defer, logika funkcji

# w setup_hook: bot.add_dynamic_items(ItemButton)
```

## 11. ETAPY

Jeden etap naraz. Po każdym: testy, commit, wpis w `POSTEP.md` i krótko: co działa, jak to sprawdzić na Discordzie, co dalej.

1. **Plan.** Pytania, karta każdej funkcji z A3 (sekcja 6), jak się łączą, kolejność prac, do 3 własnych pomysłów. **Stop, czekaj na „ok”.**
2. **Kierunek.** `kierunki.html` z trzema propozycjami. **Stop, właściciel wybiera albo miesza.**
3. **System.** `ui/kit.py`, ikony, banery, teksty, `podglad.html` ze wszystkimi kartami. **Stop, czekaj na akceptację.**
4. **Fundament.** Start bota, baza, uprawnienia, `/setup`, publikowanie paneli, błędy, kopia zapasowa.
5. **Funkcje z A3**, jedna po drugiej, od najważniejszej. Każda skończona, zanim ruszysz następną.
6. **Szlif.** Przejdź całego bota jak nowa osoba na serwerze, potem jak ekipa. Wypisz 10 rzeczy, które zgrzytają, i popraw je.
7. **Oddanie.** README dla laika: utworzenie aplikacji, intencje, zaproszenie, token, uruchomienie na hostingu z A7, zmiana tekstów, kopia bazy, najczęstsze problemy.

**Zanim oddasz etap:** obejrzyj podgląd w obu szerokościach, porównaj z wybranym kierunkiem, sprawdź teksty z 5.1, uruchom to, co napisałeś. Nie pisz „działa”, jeśli tego nie uruchomiłeś: rozdziel, co sprawdził test, a co wymaga kliknięcia na serwerze.

## 12. GOTOWE, GDY

- [ ] każda funkcja z A3 działa w całości i nie ma żadnej, o którą nikt nie prosił
- [ ] wszystkie dane z części A są użyte; wypisz listę: pole → gdzie działa
- [ ] nikt nie pomyli tego bota ze wzorem, a mimo to czuć podobny klimat
- [ ] każda słabość z tabeli w sekcji 3 jest naprawiona
- [ ] wszystkie karty przechodzą `validate()` na najkrótszych i najdłuższych danych
- [ ] po restarcie działają stare przyciski i timery
- [ ] dwa kliknięcia naraz niczego nie dublują, brak uprawnień daje jasną odmowę
- [ ] nazwa, kolor, teksty i ID nie są wpisane na sztywno w kodzie
- [ ] zero literówek i brakujących polskich znaków

**Zakazane:** `TODO`, atrapy, przyciski, które nic nie robią, „resztę dodasz analogicznie”, ciche wycinanie lub dokładanie funkcji, angielskie teksty dla użytkownika. Czego nie da się zrobić, mów wprost i proponuj zamiennik.

---
---

# CZĘŚĆ C — GOTOWE WIADOMOŚCI DLA WŁAŚCICIELA

**Start**
> Przeczytaj cały plik PROMPT_bot_discord.md i obejrzyj wzor_wygladu.jpg jako inspirację. Część A jest wypełniona. Zacznij od etapu 1.

**Wybór wyglądu**
> Biorę kierunek [A/B/C], ale z [co] z kierunku [A/B/C]. Zrób etap 3.

**Dalej**
> Ok, zatwierdzam. Zrób następny etap z POSTEP.md.

**Za mało zrobione**
> To jest poprawne, ale zwykłe. Wskaż 3 najsłabsze rzeczy w [panel/funkcja], zaproponuj dla każdej lepsze rozwiązanie i wdróż je.

**Nowa funkcja**
> Dodaj funkcję według sekcji 6: [opisz po swojemu]. Najpierw pokaż mi jej kartę.

**Błąd**
> Klikam [co], powinno się stać [co], a dzieje się [co]. Kod błędu: [kod]. Znajdź przyczynę, napraw i dopisz test.

**Nowa sesja po przerwie**
> Przeczytaj CLAUDE.md i POSTEP.md, powiedz w 3 zdaniach, na czym stoimy, i rób dalej.
