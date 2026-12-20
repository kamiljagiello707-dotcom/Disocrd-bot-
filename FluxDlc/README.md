# ❄ FluxDlc — Christmas Edition (Fabric 1.21.11)

Czarno‑biały, animowany, świąteczny wygląd Minecrafta. Ten etap to **tylko wizualia** (żadnych modułów walki).

## Co jest w środku
- **Ekran ładowania**: zamiast „Mojang Studios” jest nocna scena ze śniegiem, logo FluxDlc z pulsującą poświatą, gładki pasek postępu z płatkiem śniegu i lampki, które zapalają się razem z postępem.
- **Menu główne** (zastępuje ekran tytułowy):
  - płynne wejście: logo „wyskakuje” z błyskiem, przyciski wjeżdżają po kolei, postać wynurza się ze śniegu i macha na powitanie,
  - **postać 3D** gracza (twój skin) w **czapce Mikołaja**: głowa śledzi kursor, postać oddycha i lekko się obraca,
  - logo z połyskiem przesuwającym się po literach co kilka sekund,
  - przyciski z ikonami: najechanie odwraca kolory (biała pigułka), ikona się animuje (zębatka się kręci, ludzik podskakuje...), wysuwa się strzałka, a kliknięcie robi falę,
  - odliczanie do Wigilii (24–26 grudnia: „Wesołych Świąt!”), dymek „Witaj ponownie, <nick>”,
  - scena: gwiazdy, księżyc, poświata, trzy warstwy śniegu (kursor rozgania płatki), wzgórza z choinkami, zaspa i girlanda lampek.
- **Inne menu** (opcje, lista światów, serwery...) mają tę samą scenę w tle zamiast panoramy, a śnieg pada bez przerwy między ekranami.
- **Zero pikseli**: czcionki TrueType (Poppins, ikony Lucide) z wygładzaniem, kształty rysowane wektorowo z antyaliasingiem (krawędź = 1 fizyczny piksel), tekstury w kilku rozdzielczościach z filtrowaniem liniowym. Wszystko jest ostre przy każdej skali GUI.

## Budowanie
```
./gradlew build          # gotowy mod: build/libs/FluxDlc-1.0.0.jar
./gradlew runClient      # uruchomienie gry z modem
```
Wymaga: Minecraft 1.21.11, Fabric Loader ≥ 0.17, Fabric API.

## Grafiki
- `tools/gen_assets.py`: generuje logo, płatki, choinki, poświaty i teksturę czapki (Python + Pillow).
- `tools/subset_icons.py`: wycina potrzebne ikony z czcionki Lucide.
- Czcionki: Poppins (SIL OFL, `tools/fonts/OFL.txt`), Lucide (ISC, `tools/fonts/LUCIDE-LICENSE.txt`).
