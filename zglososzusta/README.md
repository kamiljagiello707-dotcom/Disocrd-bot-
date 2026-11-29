# 🚨 Zgłoś Oszusta – bot Discord

Styl smooth (Components V2). discord.js jest wbudowany, więc hosting nic nie instaluje.

## Funkcja: 🔍 Sprawdź osobę
- **Panel** z przyciskiem i statystykami (oszustów w bazie, sprawdzeń łącznie / dzisiaj). Statystyki odświeżają się same.
- **Sposoby sprawdzania**:
  - przycisk w panelu → formularz,
  - prawy klik na osobę → **Aplikacje → Sprawdź osobę**,
  - komenda `/sprawdz [osoba] [dane]`.
- **Szukanie po**:
  - osobie z Discorda,
  - ID,
  - nicku (także fragmencie),
  - linku do profilu (Vinted, OLX, Allegro…),
  - numerze telefonu (np. BLIK, w dowolnym zapisie),
  - numerze konta (z PL albo bez),
  - e-mailu.
- **Wynik** widzi tylko osoba, która sprawdza:
  - werdykt: ✅ Brak zgłoszeń / ⚠️ Uważaj / 🚨 OSZUST,
  - wiek konta i data dołączenia na serwer,
  - **ryzyko w %** z powodami: nowe konto, brak zdjęcia, nick pasuje do zgłoszenia…,
  - zgłoszenia z bazy z przyciskiem **Szczegóły i dowody**.

## Baza (zespół)
- `/baza dodaj`: osoba z Discorda i/lub dane (nick, link, telefon, konto, e-mail), opis, kwota, do 6 screenów dowodów. Dowody trafiają na prywatny kanał `📁︲dowody`.
- `/baza usun numer`
- `/baza lista`

Zespół to administratorzy oraz role z `staffRoleIds` w `config.js`.

## Start
1. Na discord.com/developers skopiuj token bota.
2. Zaproś bota: `https://discord.com/oauth2/authorize?client_id=ID_APLIKACJI&permissions=8&scope=bot%20applications.commands`
3. Wgraj zip na hosting, w Startup ustaw **MAIN_FILE = `index.js`**, w `.env` wpisz `TOKEN=...` i kliknij **Start**.
4. Na wybranym kanale wpisz `/panel typ: Sprawdź osobę`.
