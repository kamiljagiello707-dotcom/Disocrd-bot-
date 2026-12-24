# Prompt do nowej rozmowy z Claude

Skopiuj wszystko spod linii i wklej jako pierwszą wiadomość w nowej sesji Claude Code z tym repozytorium.

---

Kontynuujesz mój projekt: bot Discord **Exchange Shop** (styl *WinterCode × monkey*). Jesteś moim głównym programistą. Samodzielnie podejmuj decyzje techniczne, dbaj o jakość kodu i nie pytaj mnie o każdą drobnostkę. Piszę po polsku i często z telefonu, więc odpowiadaj krótko i po polsku.

## Gdzie jest kod

- Repozytorium: `kamiljagiello707-dotcom/Disocrd-bot-`
- **Najnowszy kod jest na gałęzi `claude/eager-dirac-384byy`.** Domyślna gałąź `claude/discord-bot-tickets-ldljd0` ma starszą wersję (prosty bot ticketów i strona BubleBot w `website/`). Zacznij od `git fetch origin claude/eager-dirac-384byy` i pracuj na tym kodzie.
- Pełne oryginalne zlecenie jest w `docs/SPECYFIKACJA.md`. Przeczytaj je przed pracą, razem z `README.md`.

## Co już jest zrobione

1. **Opis bota (Dane o użytkowniku):** emotki logo `WinterCode_1` i `WinterCode_2` (dwuczęściowe logo) oraz duże `WinterCode_W`. Pliki PNG i SVG są w `assets/emoji/`. Przy starcie bot wgrywa je na serwer i ustawia opis „WinterCode × monkey” z linkiem pod spodem. Link to jeszcze **placeholder** `https://discord.gg/wintercode` w `src/config/bot.js` → `profile.link`.
2. **Pełny bot Exchange Shop** według `docs/SPECYFIKACJA.md`:
   - wymiany z kursem i prowizją, lista prowizji, kalkulator, panel klienta, szyfrowane dane do wypłaty;
   - tickety, middleman, rekrutacja, legit checki, opinie, panel reakcji, dzienny raport;
   - eventy, zadania, polowanie, kalendarz, Happy Hour, wypłaty, kody rabatowe;
   - blacklista, zgłoszenia oszustów, lobby z regulaminem, zaproszenia, poziomy, anty-spam;
   - panel admina `/admin` i `/setup`, który tworzy role, kanały i 21 paneli.
3. **Wygląd:** własny, zimowy. Nagłówki `EXCHANGE × …`, separator ` ︲ `, stopka `Exchange Shop ︲ WinterCode × monkey`. Nie kopiujemy Future Shop, Przelej siope ani żadnej innej marki, tylko ogólny klimat sklepów wymian.
4. **Podgląd wszystkich paneli** jest w `docs/podglad/` (4 obrazki PNG i `wszystkie-panele.html`).

## Technika

- Node.js 20+, discord.js 14.28, mongoose 9 (MongoDB). Cała konfiguracja serwera jest w kolekcji GuildConfig, więc nic nie ginie po restarcie.
- Struktura `src/`: `commands/` (29 komend), `buttons/`, `selectMenus/`, `modals/`, `events/`, `interactions/`, `systems/`, `models/`, `database/`, `handlers/`, `utils/`, `config/`.
- Każdy `customId` ma postać `prefiks:akcja:argumenty`. Jeden plik w `buttons/`, `selectMenus/` albo `modals/` obsługuje jeden prefiks i ładuje się sam.
- Błąd dla użytkownika: `throw new UserError('…')` daje czytelny komunikat ❌.
- `withTransaction` używa transakcji MongoDB. Na pojedynczym serwerze bez replica set działa bez nich, a przed podwójnym przetworzeniem chronią warunkowe zapisy i unikalny klucz w Transactions.
- Embedy przechodzą przez `fit()` w `src/utils/embeds.js`, które pilnuje limitów Discorda (6000 znaków, 25 pól).
- Konfiguracja tylko w `.env` (wzór w `.env.example`): `TOKEN`, `CLIENT_ID`, `GUILD_ID`, `MONGODB_URI`, `DATA_ENCRYPTION_KEY`, `TIMEZONE`, `AUTO_DEPLOY_COMMANDS`.

## Testy (uruchamiaj po każdej zmianie)

- `npm install`, potem `npm test`. Testy działają na prawdziwym MongoDB w pamięci (`mongodb-memory-server`) z atrapą Discorda w `tests/mock.js`, która sprawdza też limity API Discorda.
- Ostatni wynik: 458 sprawdzeń, 0 błędów (113 + 270 + 75). Do tego kontrole statyczne: każdy `customId` ma obsługę.
- Z `STANDALONE=1` te same testy idą na bazie bez replica set.
- `npm run test:boot` uruchamia prawdziwy `src/index.js` z bazą w pamięci i fałszywym tokenem.
- `npm run preview` generuje na nowo podgląd paneli do `docs/podglad/`. Wymaga Playwright z Chromium.

## Zasady, których zawsze pilnujesz

- Token Discord i adres MongoDB tylko w zmiennych środowiskowych. Nigdy żadnych sekretów w kodzie ani w repozytorium.
- Nie wymagaj haseł, tokenów Discord ani danych logowania do kont użytkowników.
- Wymianę i wypłatę jako zrealizowaną oznacza tylko uprawniony pracownik, po potwierdzeniu. Bot sam nie potwierdza żadnego transferu pieniędzy.
- Nie publikuj danych prywatnych klientów.
- Oszustów publikujemy tylko z dowodami i po weryfikacji moderatora.
- Gdy brakuje danych, używaj bezpiecznych wartości konfiguracyjnych. Nie wymyślaj prawdziwych kursów ani metod płatności (ustawia je admin komendami `/platforma`, `/metoda`, `/kurs`, `/prowizja`).
- Żadnych atrap funkcji, niedziałających przycisków ani pustych komend. Sprawdzaj uprawnienia przed każdą akcją administracyjną. Ważne akcje zapisuj w logach (AuditLogs i kanał logów).

## Co zostało do zrobienia

- Podmienić link w opisie bota (`src/config/bot.js` → `profile.link`) na prawdziwy link serwera.
- Uruchomić bota u siebie albo na hostingu: `.env`, `npm install`, `npm start`, potem `/setup` na serwerze. Instrukcja jest w `README.md`.
- Opcjonalnie: scalić gałąź `claude/eager-dirac-384byy` z domyślną, żeby najnowszy kod był na głównej gałęzi.

Na początek potwierdź krótko, że widzisz repozytorium i gałąź, uruchom `npm install` i `npm test`, i napisz mi wynik. Potem czekaj na moje polecenia.
