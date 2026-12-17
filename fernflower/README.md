# FernFlower 2 – szklane GUI (makieta)

Makieta wyglądu menu FernFlower dla gry Rivals: szklany watermark, lista klawiszy, zakładki
**Combat**, **Players**, **Render** oraz część **Klient**: Profil, Licencje, Motyw, Ustawienia i Konfigi.

> Wszystkie funkcje to **atrapy**. Przełączniki, licencje, profil i konfigi zmieniają tylko tę stronę
> i zapisują się w przeglądarce (`localStorage`). Nic nie łączy się z grą ani z Robloxem.

## Uruchomienie

Otwórz `index.html` w przeglądarce (Chrome, Edge albo Firefox). Nie trzeba niczego instalować.

## Sterowanie

- **Prawy Shift**: pokaż lub ukryj menu (zmienisz w *Ustawienia → Klawisz menu*).
- **/**: szukaj funkcji. **Esc**: zamknij okienko, panel gracza albo wyszukiwanie.
- Watermark, Keybinds i menu przeciągasz za nagłówek. Pozycje się zapamiętują.
- „Zwiń panel” na dole paska bocznego zostawia same ikonki.
- Na karcie modułu:
  - litera ustawia klawisz (Backspace usuwa, Esc anuluje),
  - `Toggle` / `Hold` zmienia tryb,
  - strzałka zwija kartę.

## Licencje

Zakładka *Klient → Licencje*:

- **Nadaj licencję** konkretnej osobie: wpisz nick (podpowiada graczy) i wybierz plan:
  7 dni, 1 miesiąc, 3 miesiące, 6 miesięcy, 1 rok albo Lifetime. Przed zapisem widać datę końca.
  - Jeśli osoba ma już licencję, zostanie przedłużona (wygasła liczy się od dziś).
  - Lifetime zamienia plan na bezterminowy.
- **Wygeneruj sam klucz** tworzy klucz `FERN-XXXX-XXXX-XXXX` do rozdania. Czas liczy się od aktywacji
  w *Profil → Licencja → Aktywuj*.
- **Lista licencji** z filtrami (aktywne, wygasa, wygasłe, zawieszone, klucze) i wyszukiwaniem. Dla każdej licencji:
  - kopiowanie klucza,
  - przedłużanie (+7 dni … Lifetime),
  - zawieszanie i wznawianie (czas stoi),
  - usuwanie z potwierdzeniem.
- Kafelki ze statystykami, wykres planów i lista „Wygasają wkrótce” z przyciskiem +1 miesiąc.
- Twój plan widać w watermarku, w pasku stanu, w profilu (pierścień z dniami) i w panelu gracza.

## Profil gracza

- **Twój profil**: baner, avatar z kropką statusu, opis, licencja, statystyki z animacją, wykres 14 dni,
  ostatnie sesje i osiągnięcia.
  - *Edytuj profil* zmienia nick, opis, status, jeden z 6 avatarów i jeden z 6 banerów. Zmiany widać od razu w całym GUI.
- **Profil innego gracza**: kliknij gracza w *Players*. Wysuwa się panel z K/D, procentem wygranych, headshotami,
  ulubioną bronią, ostatnimi meczami i akcjami (priorytet, znajomy, obserwuj, kopiuj nick, nadaj licencję).

## Motyw (kolory GUI)

- 8 gotowych motywów: Paproć, Ocean, Sakura, Lawa, Lód, Złoto, Limonka, Mono. Kolory zmieniają się płynnie,
  a scena w tle dopasowuje się do motywu.
- Własne kolory (akcent, drugi akcent, odcień szkła) w wybieraku z polem barwy, suwakiem odcienia,
  kodem HEX i paletą.
- Krycie i rozmycie szkła, jasność krawędzi, zaokrąglenie, gęstość (Kompakt / Komfort).
- Szybkość animacji, wjazd kart przy zmianie strony, tło (Arena, Rozmyte, Ciemne).
- Kod motywu do skopiowania i wklejenia.

## Pliki

```
index.html   – struktura i ilustracja sceny w tle (SVG)
style.css    – wygląd: szkło, karty, kontrolki, przejścia, układ na telefon
app.js       – logika: moduły, licencje, profil, motyw, gracze, ESP, konfigi, powiadomienia
icons.js     – ikony Lucide (licencja ISC)
```
