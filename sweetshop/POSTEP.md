# Postęp: Sweet Shop

Pełna instrukcja: `../PROMPT_bot_discord.md`. Każda sesja zaczyna od tego pliku i `CLAUDE.md`.

| Etap | Stan |
|---|---|
| 1. Plan (`PLAN.md`) | gotowy, produkty i płatności jak w BeachShop, reszta wg propozycji (bez sprzeciwu) |
| 2. Trzy kierunki wyglądu (`kierunki.html`) | gotowy, właściciel wybiera A / B / C (mój typ: C) |
| 3. System: `ui/kit.py`, emotki, banery, teksty, `podglad.html` | nie zaczęty |
| 4. Fundament: start, baza, uprawnienia, `/setup`, kopia bazy | nie zaczęty |
| 5. Funkcje z listy właściciela | nie zaczęty |
| 6. Szlif | nie zaczęty |
| 7. README i paczka na hosting | nie zaczęty |

## Lista funkcji od właściciela
Regulamin • Powitalnia • Zaproszenia • Oszuści • Blacklista • Tickety (wszystkie rodzaje) • Nasze produkty • Zaznacz reakcje • Dzienne LC • Statystyki i panel klienta. Do tego grafiki, różowe emotki (kształty jak w BeachShop) i układ serwera.

## Ustalone
- „No shop ogólnie to co w BeachShop”: ten sam katalog startowy (10 kategorii, `../beachshop/src/config.js` → `katalog.start`) i te same metody płatności z prowizjami.

## Pytania bez odpowiedzi
1. Który wygląd: A „Lukier”, B „Cukierenka”, C „Bombonierka”
2. Czy na hostingu da się wybrać Python 3.11+ (poprzednie boty chodziły na Node.js)
3. Które z 3 pomysłów zrobić: auto ping, weryfikacja, „Daj znać, jak wróci” (bez „tak” nie powstają)
4. ID serwera i token: dopiero przed etapem 4, prosto do `.env`

## Grafiki 3D
`tools/slodycze3d/` (Blender jako biblioteka `bpy`): lizak, cukierek, pączek, babeczka, czekoladki z symbolami i pudełko 5×2. Wynik ląduje w `render/` (poza gitem).
Przy wyborze C pudełko trzeba składać z osobnych czekoladek (kamera ortograficzna), żeby po zmianie kategorii bot rysował je sam.

## Sprawdzone
- discord.py 2.7.1 ma wszystko, czego wymaga prompt: `LayoutView`, `Container`, `Section`, `DynamicItem`, pola wyboru i wysyłanie plików w okienkach (`Label`, `Select`, `FileUpload`) oraz emotki aplikacji.
- Panel C (pudełko + 10 przycisków) składa się w discord.py: 15 komponentów z 40, 107 znaków tekstu.
