# 🫧 CleanShop ˈ Bot weryfikacji

Panel weryfikacji do Discorda (discord.js v14, Components V2): kontener z paskiem w kolorze aqua, ramka nagłówka, przycisk, baner i stopka. Po kliknięciu bot nadaje rolę i wysyła potwierdzenie widoczne tylko dla klikającego.

<img src="assets/podglad.png" width="360" alt="Podgląd panelu weryfikacji CleanShop">

## ✦ Funkcje
- ✅ Przycisk **Kliknij, aby zweryfikować się na naszym serwerze!** nadaje rolę „Zweryfikowany”
- 🚫 Opcjonalnie zabiera rolę „Niezweryfikowany”
- ⏳ Opcjonalny minimalny wiek konta (blokuje świeże multikonta)
- 📤 Logi weryfikacji na wybranym kanale (kto, kiedy, wiek konta)
- 🔁 Przycisk działa też po restarcie bota, panel wysyłasz tylko raz
- ⚙️ Komenda `/weryfikacja [kanal]` (tylko administrator)

## ✦ Instalacja
1. Utwórz bota na <https://discord.com/developers/applications> (żadne specjalne intenty nie są potrzebne).
2. Zaproś bota z uprawnieniami: **Manage Roles**, Send Messages, Attach Files, View Channel.
3. `cd cleanshop && npm install`
4. Skopiuj `.env.example` → `.env` i uzupełnij `TOKEN`, `CLIENT_ID`, `GUILD_ID`.
5. W `src/config.js` wpisz ID roli `verifiedRoleId` (i opcjonalnie `unverifiedRoleId`, `logChannelId`, `minAccountAgeDays`).
6. `npm start`, a potem na kanale weryfikacji wpisz `/weryfikacja`.

> Rola bota musi być **wyżej** niż rola „Zweryfikowany” na liście ról.

## ✦ Wygląd
- Emotki w panelu (`emojis` w `src/config.js`) możesz zamienić na emotki serwera, np. `'<:fala:123456789012345678>'`.
- Kolor paska, tekst i styl przycisku też zmienisz w `src/config.js`.
- Baner to `assets/banner.png`. Jego źródło jest w `assets/banner.html` (otwórz w przeglądarce, zmień i zrób zrzut 1200×360) albo podaj link w `bannerUrl`.
