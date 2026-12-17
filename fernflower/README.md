# FernFlower – szklane GUI (makieta)

Makieta wyglądu menu FernFlower dla gry Rivals: szklany watermark, lista klawiszy i okno z zakładkami
**Combat**, **Players**, **Render** oraz częścią **Klient** (profil, ustawienia, konfigi).

> Wszystkie funkcje to **atrapy**. Przełączniki, suwaki i klawisze zmieniają tylko tę stronę.
> Nic nie łączy się z grą ani z Robloxem.

## Uruchomienie

Otwórz `index.html` w przeglądarce (Chrome, Edge albo Firefox). Nie trzeba niczego instalować.

## Sterowanie

- **Prawy Shift**: pokaż lub ukryj menu (klawisz zmienisz w *Ustawienia → Klawisz menu*).
- Okna (watermark, Keybinds, menu) przeciągasz myszą za nagłówek. Pozycja się zapamiętuje.
- Na karcie modułu:
  - przycisk z literą ustawia klawisz (kliknij i naciśnij klawisz; Backspace usuwa, Esc anuluje),
  - `Toggle` / `Hold` zmienia tryb (przełącz / trzymaj).
- Wyszukiwarka u góry menu filtruje funkcje ze wszystkich zakładek.

## Co jest w środku

- **Watermark**: logo, nick, gra, FPS na żywo, ping i zegar. Pola wybierasz w ustawieniach.
- **Keybinds**: przypisane klawisze z trybem. Aktywne moduły świecą.
- **Combat**: Aimbot, Silent Aim, Triggerbot, Broń, Hitbox Expander.
- **Players**: lista graczy (filtr, zdrowie, odległość), karta gracza (priorytet, znajomy, obserwuj, kopiuj nick),
  oraz Cele, Ruch, Fly i Noclip.
- **Render**: ESP (ramka 2D / rogi / 3D, nick, zdrowie, odległość, broń, linie, szkielet), Chams, Świat
  (fullbright, mgła, pole widzenia, klimat) i własny celownik. Podgląd ESP na żywo w karcie i na scenie w tle.
- **Profil**: avatar, licencja Lifetime, statystyki, wykres aktywności z 14 dni, ostatnie sesje,
  HWID do odsłonięcia i osiągnięcia.
- **Ustawienia**: kolor akcentu, rozmycie i jasność szkła, zaokrąglenie, szybkość animacji, widoczność okien.
- **Konfigi**: gotowe zestawy (Domyślny, Legit, Rage, Streamer), zapis własnych, nadpisywanie,
  usuwanie z potwierdzeniem i kopiowanie jako JSON.
- **Powiadomienia** w prawym dolnym rogu przy każdym przełączeniu.

Stan, konfigi i pozycje okien zapisują się w `localStorage` przeglądarki.

## Pliki

```
index.html   – struktura i ilustracja sceny w tle (SVG)
style.css    – wygląd: szkło, karty, kontrolki, animacje, układ na telefon
app.js       – logika: moduły, kontrolki, klawisze, gracze, ESP, profil, konfigi, powiadomienia
icons.js     – ikony Lucide (licencja ISC)
```
