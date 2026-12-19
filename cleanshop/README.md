# 🫧 CleanShop · Bot weryfikacji

Panel weryfikacji do Discorda (discord.js v14, Components V2) w jasnym, „czystym” stylu: baner na górze, powitanie z logo, instrukcja w 3 krokach, lista korzyści i dwa przyciski. Zamiast samego kliknięcia użytkownik dostaje szybkie zadanie „znajdź przedmiot” (🧽 🧼 🫧 🧹 🪣…), które odsiewa boty.

<img src="assets/podglad.png" width="360" alt="Podgląd panelu weryfikacji CleanShop">

## ✦ Funkcje
- 🫧 **Zweryfikuj się** → zadanie „Znajdź i kliknij: gąbka” (5 emotek w losowej kolejności, 2 minuty, 3 próby)
- ⏳ Po 3 błędach blokada na minutę
- ✅ Po weryfikacji: rola, numer „Jesteś #124 osobą zweryfikowaną” i opcjonalny przycisk prowadzący na wybrany kanał
- ❔ **Po co to?** wyjaśnia, że nie zbieramy danych i nigdzie nikogo nie dodajemy
- 🚫 Opcjonalnie zabiera rolę „Niezweryfikowany”
- 📅 Opcjonalny minimalny wiek konta (blokuje świeże multikonta)
- 📤 Logi weryfikacji na wybranym kanale
- 🔁 Panel działa też po restarcie bota, wysyłasz go raz komendą `/weryfikacja [kanal]` (tylko administrator)

## ✦ Instalacja
1. Utwórz bota na <https://discord.com/developers/applications> (żadne specjalne intenty nie są potrzebne). Jako awatar możesz dać `assets/logo.png`.
2. Zaproś bota z uprawnieniami: **Manage Roles**, Send Messages, Attach Files, View Channel.
3. `cd cleanshop && npm install`
4. Skopiuj `.env.example` → `.env` i uzupełnij `TOKEN`, `CLIENT_ID`, `GUILD_ID`.
5. W `src/config.js` wpisz ID roli `verifiedRoleId`, a opcjonalnie też `unverifiedRoleId`, `logChannelId`, `startChannelId` i `minAccountAgeDays`.
6. `npm start`, a potem na kanale weryfikacji wpisz `/weryfikacja`.

> Rola bota musi być **wyżej** niż rola „Zweryfikowany” na liście ról.

## ✦ Wygląd i ustawienia (`src/config.js`)
- `captcha: false` przełącza na weryfikację jednym kliknięciem.
- `perks` to lista „Co odblokujesz?”.
- `emojis` możesz zamienić na emotki serwera, np. `'<:mydlo:123456789012345678>'`.
- `color` to kolor paska z lewej strony panelu.
- Grafiki to `assets/banner.png` i `assets/logo.png`. Ich źródła są w `assets/banner.html` i `assets/logo.html`: otwórz w przeglądarce, zmień i zrób zrzut. Możesz też podać linki w `bannerUrl` / `logoUrl`.
