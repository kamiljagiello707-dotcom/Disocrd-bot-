# OVERHUB.PL – strona serwera Minecraft

Gotowa strona w czystym HTML/CSS/JS. Nie trzeba niczego budować ani instalować, wystarczy wrzucić pliki na hosting.

## Co jest w środku

| Strona | Co robi |
|---|---|
| `index.html` | Hero z postacią 3D: obracasz ją myszką, a po kliknięciu skacze i macha. Do tego status serwera na żywo (gracze, wersja), pływające kostki 3D, karta trybu, baner Discorda (z liczbą osób i online), ostatnie zakupy i podium „Top wspierających” z postaciami 3D (skiny graczy). |
| `sklep.html` | Doładowanie wPLN. Wpisujesz nick (główka gracza pokazuje się na żywo) i e-mail, ustawiasz ilość (suwak, −/+ albo szybkie przyciski) i wybierasz metodę płatności. Obok jest podsumowanie, zgody i przycisk „Kupuję i płacę”. |
| `regulamin.html` | 14 paragrafów z wyszukiwarką: podświetla wyniki i działa też bez polskich znaków. Ma spis § i zaznacza paragraf, który właśnie czytasz. |
| `404.html` | Strona błędu. Ustaw ją na hostingu jako stronę 404. |

## Jak zmieniać treści – `assets/js/config.js`

Wszystko, co zmieniasz na co dzień, jest w jednym pliku:

- **`ip`** to adres serwera. Strona sama sprawdza status i liczbę graczy.
- **`discord.url`** to link zaproszenia na Discorda (teraz `discord.gg/pRjuUUyft`). Z **`discord.kod`** baner pokazuje liczbę osób i ile jest online.
  - ⚠️ To zaproszenie wygasa 5 stycznia 2027. Zrób na Discordzie link „bez wygasania” i podmień `url` i `kod`.
- **`tryby[].produkty`** – w sklepie jest jeden produkt: doładowanie wPLN. `cena` to cena za 1 wPLN, a `ilosc` ustawia suwak (min, max, start).
  - **`mnoznik: 2`** włącza promocję x2 na doładowania (pokazuje się plakietka „x2”).
- **`platnosci`** to metody płatności. Prowizja w % dolicza się do sumy.
- **`regulamin`** – ⚠️ **uzupełnij dane sprzedawcy** (imię i nazwisko, adres, e-mail). Do tego czasu w regulaminie są puste pola `[…]`.
- **`stopka.design`** to opcjonalny podpis w stopce.

## Płatności i dane na żywo

- **`checkout.url`** to adres Twojego backendu płatności (SimPay, HotPay, własny plugin).
  - Strona wysyła tam `POST` z JSON-em `{ tryb, produkt, ilosc, nick, email, metoda, kwota }` i czeka na `{ url }`. Pod ten adres przekierowuje gracza.
  - Dopóki pole jest puste, po kliknięciu „Kupuję i płacę” pokazuje się okienko z zamówieniem. Gracz może je skopiować i wkleić na tickecie na Discordzie.
  - ⚠️ Kwotę zawsze licz po stronie serwera. Kwota z przeglądarki jest tylko informacyjna.
- **Ostatnie zakupy i topka pokazują się dopiero po prawdziwych zakupach.** Dopóki nikt nic nie kupił, w tych sekcjach jest napis „Bądź pierwszy”.
  - Zakupy są w pliku **`assets/data/zakupy.json`**. Po każdej realizacji dopisz linijkę (albo niech robi to Twój backend lub plugin):
    ```json
    [
      { "nick": "Steve", "produkt": "Doładowanie wPLN", "kwota": 10, "czas": "2026-12-07T18:30:00Z" }
    ]
    ```
  - Topka liczy się sama: sumuje kwoty każdego gracza i bierze 3 najlepszych na podium. Strona sprawdza zmiany co 30 sekund.
  - Zamiast pliku możesz podać w **`api.zakupy`** adres JSON ze swojego backendu (ten sam format). W **`api.top`** możesz podać osobną topkę `[{ nick, kwota }]`.
- Status serwera bierze się z `api.mcsrvstat.us`, a główki i skiny graczy z `mc-heads.net`. Oba działają bez klucza.

## Hosting

Wrzuć cały folder na dowolny hosting statyczny: Netlify, Vercel, GitHub Pages, Cloudflare Pages albo zwykły FTP. Główny plik to `index.html`.

Lokalny podgląd: `python3 -m http.server` w tym folderze, potem wejdź na http://localhost:8000.

## Grafiki

Wszystko jest w `assets/img/`:

- logo i favikony z logo klienta;
- własny skin postaci (`skin-overhub.png`);
- miecz, ikonki produktów, tekstury kostek i `og.jpg` do podglądu linku.

Postacie 3D robi biblioteka [skinview3d](https://github.com/bs-community/skinview3d) (licencja MIT, plik w `assets/vendor/`).
