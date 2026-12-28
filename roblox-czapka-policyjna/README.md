# 🧢 Czapka policyjna 3D – Roblox R6

Zimowa czapka z prążkowanej dzianiny z podwiniętym brzegiem i haftowaną naszywką „POLICJA”.

![Podgląd](podglad.png)

| Plik | Do czego |
|---|---|
| `czapka-policyjna.fbx` | **to wgrywasz do Roblox Studio** (tekstury są w środku) |
| `zaloz-czapke.lua` | zakłada czapkę na postać i daje ją graczom |
| `czapka-policyjna.blend` | projekt do Blendera, jak chcesz coś zmienić (Blender 5.3 lub nowszy) |
| `tekstury/` | kolor, wypukłości (normal) i połysk (roughness), 2048×2048 |

**Dane:** 3888 trójkątów (limit Robloxa dla czapek to 4000), 1 siatka, rozmiar 1.35 × 0.88 × 1.37 studa, zaczep `HatAttachment`.

## Jak wgrać (Roblox Studio na komputerze)
1. Otwórz swoją grę i kliknij `File` → `Import` → wybierz `czapka-policyjna.fbx`.
2. Nic nie zmieniaj w ustawieniach (`World Forward` = Front, `World Up` = Top, `Scale Unit` = Stud) i kliknij `Import`.
3. Wciśnij `Ctrl + 9` – otworzy się Command Bar.
4. Otwórz `zaloz-czapke.lua` w Notatniku, skopiuj **całość**, wklej w Command Bar i wciśnij Enter.
5. `File` → `Avatar Settings` → `⋯` → `R6 Only`.
6. Kliknij `Play` – masz czapkę na głowie.

Chcesz ją zobaczyć bez odpalania gry? Zanim zrobisz krok 4, wstaw postać: `Avatar` → `Rig Builder` → `R6`.

## Jak coś nie gra
Zmień liczbę na górze `zaloz-czapke.lua` i wklej skrypt jeszcze raz. Nic się nie zdubluje.

| Problem | Co zmienić |
|---|---|
| czapka siedzi tyłem | `OBROC = 180` |
| siedzi za nisko / za wysoko | `WYZEJ = 0.05` / `WYZEJ = -0.05` |
| nie każdy ma ją dostać | `DLA_KAZDEGO = false` – czapka czeka w `ReplicatedStorage` |
| mają zostać włosy i inne czapki | `ZDEJMIJ_INNE = false` |

## Skąd co jest
Model i tekstury zrobione od zera (kod w `zrodla/`). Orzeł na naszywce to godło Polski z Wikimedia Commons (domena publiczna).
