# Postęp: Sweet Shop

Pełna instrukcja: `../PROMPT_bot_discord.md`. Każda sesja zaczyna od tego pliku i `CLAUDE.md`.

| Etap | Stan |
|---|---|
| 1. Plan (`PLAN.md`) | gotowy, czeka na „ok” właściciela |
| 2. Trzy kierunki wyglądu (`kierunki.html`) | nie zaczęty |
| 3. System: `ui/kit.py`, emotki, banery, teksty, `podglad.html` | nie zaczęty |
| 4. Fundament: start, baza, uprawnienia, `/setup`, kopia bazy | nie zaczęty |
| 5. Funkcje z listy właściciela | nie zaczęty |
| 6. Szlif | nie zaczęty |
| 7. README i paczka na hosting | nie zaczęty |

## Lista funkcji od właściciela
Regulamin • Powitalnia • Zaproszenia • Oszuści • Blacklista • Tickety (wszystkie rodzaje) • Nasze produkty • Zaznacz reakcje • Dzienne LC • Statystyki i panel klienta. Do tego grafiki, różowe emotki (kształty jak w BeachShop) i układ serwera.

## Pytania bez odpowiedzi
1. Co sprzedaje sklep i w jakich cenach
2. Metody płatności i prowizje
3. „Statystyki panel klienta”: jeden panel + 3 liczniki?
4. Czy na hostingu da się wybrać Python 3.11+ (poprzednie boty chodziły na Node.js)
5. Które z 3 pomysłów zrobić
6. ID serwera i token: dopiero przed etapem 4, prosto do `.env`

## Sprawdzone
- discord.py 2.7.1 ma wszystko, czego wymaga prompt: `LayoutView`, `Container`, `Section`, `DynamicItem`, pola wyboru i wysyłanie plików w okienkach (`Label`, `Select`, `FileUpload`) oraz emotki aplikacji.
