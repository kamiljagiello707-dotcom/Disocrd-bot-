# Sweet Shop: zasady projektu

Najpierw przeczytaj `POSTEP.md`, potem `PLAN.md`. Pełna instrukcja: `../PROMPT_bot_discord.md` (wygrywa z głównym `CLAUDE.md` repo, a wiadomość właściciela wygrywa ze wszystkim).

## Praca
- Jeden etap naraz. Po etapach 1, 2 i 3 stop i czekanie na zgodę właściciela.
- Tylko funkcje z listy właściciela. Własnych pomysłów najwyżej 3, bez „tak” nie powstają.
- Zero `TODO`, atrap i przycisków, które nic nie robią. „Działa” piszesz tylko o tym, co było uruchomione.

## Wygląd
- Kierunek: **jeszcze nie wybrany** (etap 2). Kolor marki róż `#FF5FA2`, znak 🍬, emotki o kształtach z `../beachshop/emotki` w różu.
- Components V2, każda wiadomość to `Container`. Tytuł → treść → działanie, zawsze w tej kolejności.
- Jeden główny przycisk, stoi pierwszy. Groźne akcje z boku i z potwierdzeniem.
- Panel publiczny ma baner z własnym motywem. Odpowiedzi prywatne i logi bez banera.
- Najpierw telefon (350 px), potem komputer (600 px). Kreska tylko tam, gdzie coś dzieli.
- Bez ozdobnych liter w zdaniach, cenach, kodach, komendach i nazwach do wyszukiwania.
- Bez kart rysowanych jako obrazek zamiast tekstu i bez tabel obok tekstu panelu.

## Teksty (`texts/pl.yml`)
- Tytuł 1–3 słowa • panel 15–35 słów • karta z danymi 3–6 linii • przycisk 1–3 słowa • opis w menu 3–7 słów • PV 2–4 linie • błąd 1–2 zdania z podpowiedzią, co zrobić.
- Na „Ty”, na luzie, formy neutralne płciowo, poprawna odmiana liczebników, polskie znaki.
- Kwoty z dwoma miejscami i walutą w `` `kodzie` ``, daty jako `<t:…>`.
- Na tickecie stan `Nowe › Przejęte › Wydane`. Bez napisu „Opłacone” i kart „płatność przyjęta”.

## Technika
- Python 3.11+, discord.py ≥ 2.7.1, SQLite przez `aiosqlite` z migracjami. Kwoty w groszach, czas w UTC.
- `defer` przed bazą i kanałami, modal jako pierwsza odpowiedź. Stałe `custom_id`, `timeout=None`, `DynamicItem`, timery z bazy.
- Blokada na użytkownika, unikalne klucze i transakcje. Uprawnienia sprawdzane przy każdym kliknięciu.
- `validate()` przed wysłaniem: 40 komponentów, 4000 znaków.
- `/setup` pokazuje zmiany, czeka na zgodę, tworzy tylko braki.
- Bot działa tylko na serwerze z `GUILD_ID`. Ticketa nigdy nie zamyka klient.
- Sekrety tylko w `.env`. Token, baza, transkrypty i dowody poza gitem.

## Uczciwość
- Legit checki, liczniki i głosy tylko z prawdziwych zdarzeń. Bez kar za głos na nie.
- Publicznie nigdy: IP, telefony, maile, adresy, dowody, treść prywatnych rozmów.
