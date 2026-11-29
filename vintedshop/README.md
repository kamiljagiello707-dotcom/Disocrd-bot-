# 🛍️ Vinted Shop – bot Discord

Bot sklepu (Components V2, zwykłe emotki):
- katalog produktów ze zdjęciami,
- tickety z osią statusu zamówienia i przypomnieniami,
- panel klienta z poziomami lojalności,
- opinie, blacklista, zgłoszenia oszustów,
- regulamin z weryfikacją,
- konkursy,
- `/setup`, który sam buduje serwer.

discord.js jest **wbudowany** (`src/core/discordjs.js`), więc hosting nic nie instaluje.

## Start
1. **discord.com/developers** → Twoja aplikacja → **Bot**:
   - skopiuj token,
   - włącz **Server Members Intent** i **Message Content Intent**.
2. Zaproś bota (wstaw ID aplikacji):
   `https://discord.com/oauth2/authorize?client_id=ID_APLIKACJI&permissions=8&scope=bot%20applications.commands`
3. Wgraj zip na hosting i rozpakuj w głównym folderze (Unarchive). W Startup ustaw:
   - **MAIN_FILE = `index.js`**,
   - Node 18 lub nowszy,
   - „Additional Node packages” puste.
4. W pliku `.env` wpisz `TOKEN=twój_token` i kliknij **Start**.
5. Na serwerze wpisz **`/setup`**. Bot zrobi role, kanały z uprawnieniami i wszystkie panele.
6. Przeciągnij rolę bota **nad** role sklepu i daj zespołowi rolę **🛠️ Obsługa**.

## Systemy
| System | Co robi |
|---|---|
| 📦 **Panel produktów** (zespół) | Dodaj / edytuj / status / usuń. Produkt: nazwa, cena, marka \| rozmiar \| stan, opis, do 10 zdjęć, link do Vinted. |
| 👕 **Karta produktu** | Galeria zdjęć, cena, szczegóły, przyciski **Kupuję** / **Zapytaj** / **Zobacz na Vinted**, ping roli 🔔 Dropy. |
| 🛍️ **Katalog** | Menu z produktami na stanie → podgląd ze zdjęciami. Odświeża się sam. Przycisk powiadomień o dropach. |
| 🎫 **Tickety** | Zakup / Pytanie / Problem z zamówieniem / Współpraca – każdy ma swój formularz. **Kupuję** otwiera ticket z produktem. |
| 🧾 **Zamówienie w tickecie** | Cena → opłacone → wysłane (przewoźnik + numer + link do śledzenia, PV) → zrealizowane (zakup do panelu klienta, produkt „sprzedany”, rola Klient, prośba o opinię). |
| ⏰ **Przypomnienia** | Klient czeka bez odpowiedzi → przycisk „Zawołaj obsługę”. Klient milczy → przypomnienie + PV, potem ostrzeżenie i auto-zamknięcie. Przypomnienie o płatności. Własne przypomnienia (menu w tickecie albo `/przypomnij`). |
| 🔒 **Zamknięcie** | Transkrypt HTML na PV klienta i na kanał logów, ocena obsługi ⭐1–5. |
| 👤 **Panel klienta** | Moje zamówienia, podsumowanie wydatków, poziom lojalności (🌱→🥉→🥈→🥇→💎 z rabatami), status paczek. |
| ⭐ **Opinie** | Panel ze średnią i rozkładem ocen (zawsze na dole), opinia ze zdjęciem zakupu, znaczek „zweryfikowany zakup”, licznik w nazwie kanału. |
| ⛔ **Blacklista** | Na zawsze albo na 7/14/30/90 dni, dowody, PV. Blokuje tickety, opinie i konkursy. Przycisk „Sprawdź osobę”. |
| 🚨 **Oszuści** | Zgłoszenie z dowodami → zespół zatwierdza / odrzuca → ostrzeżenie na kanale, PV do zgłaszającego. Wyszukiwanie po ID / nicku / linku Vinted. |
| 📜 **Regulamin** | Akceptacja daje rolę ✅ Zweryfikowany i odblokowuje serwer. Powitania z banerem. |
| 🎉 **Konkursy** | Dołącz / wypisz się, lista uczestników, automatyczne losowanie, reroll. |

## Komendy
- `/setup`: buduje serwer (można powtórzyć, nic się nie dubluje).
- `/panel typ`: wysyła wybrany panel na bieżący kanał.
- `/produkt dodaj | edytuj | status | usun` (podpowiada produkty po nazwie).
- `/zakup dodaj | usun | historia`.
- `/blacklista dodaj | usun`.
- `/sprawdz osoba`: dla wszystkich.
- `/opinia usun`.
- `/przypomnij za tresc [osoba]`.
- `/konkurs nowy | zakoncz | reroll`.

## Pliki
- `config.js`: nazwa sklepu, kolory, płatności, dostawy, kategorie ticketów, czasy przypomnień, poziomy lojalności, regulamin. Kanały i role zostaw puste, ustawi je `/setup`.
- `banery/`: banery paneli (1600×480). Możesz podmienić na swoje o tych samych nazwach.
- `dane/`: zapis danych (tworzy się sam). Zapis jest atomowy, więc restart hostingu go nie psuje. **Nie usuwaj** tego folderu.
- `src/core`: rdzeń.
- `src/systemy`: jeden plik na system.
- `src/komendy.js`, `src/zdarzenia.js`, `src/harmonogram.js`: komendy, zdarzenia i sprawdzanie co 30 s.
