# Specyfikacja projektu (oryginał)

Pełna treść zlecenia, na podstawie której powstał bot. Zapisana bez zmian, żeby nic nie zginęło.

**Uwaga dopisana przez właściciela do zlecenia:**

> Możesz trochę pozmieniać jak chcesz na swój wygląd i nie wzoruj się na Tym future shop tylko np na Przelej siope itd

Wygląd bota jest więc własny (zimowy styl, nagłówki `EXCHANGE × …`, stopka *WinterCode × monkey*). Nie kopiujemy żadnego istniejącego sklepu ani marki.

---

❄️ MASTER PROJECT — EXCHANGE SHOP DISCORD BOT

👨‍💻 TWOJA ROLA

Jesteś moim głównym programistą, architektem systemów Discord oraz specjalistą od tworzenia profesjonalnych botów Exchange Shop.

Masz samodzielnie zaprojektować, zaprogramować i wdrożyć kompletny system Exchange Shop na Discordzie.

Nie chcę prostego bota z kilkoma komendami. Chcę rozbudowany, nowoczesny i automatyczny system, który będzie obsługiwał klientów, wymiany, prowizje, middlemanów, wypłaty, opinie, statystyki i administrację.

Technologie:

- Node.js.
- JavaScript.
- Discord.js v14.
- MongoDB jako główna baza danych.
- Slash Commands.
- Embeds, Buttons, Select Menus, Modals.
- Obsługa zdarzeń Discord.

Cała konfiguracja ma być zapisywana w MongoDB. Bot musi pamiętać wszystkie dane po restarcie.

---

🎨 1. DESIGN I STYL WIADOMOŚCI

To bardzo ważny element projektu.

Wzoruj się na profesjonalnych botach Exchange Shop, które mają estetyczne, dopracowane wiadomości.

Nie pisz długich, niepotrzebnych opisów.

Zasady tworzenia Embedów:

- Dynamiczne, eleganckie nagłówki.
- Starannie dobrane emoji do każdej funkcji.
- Estetyczne separatory i symbole.
- Krótkie, konkretne informacje.
- Najważniejsze dane mają być dobrze widoczne.
- Spójna kolorystyka całego bota.
- Czytelne rozmieszczenie informacji.
- Ładnie przygotowane stopki.
- Profesjonalne przyciski i menu wyboru.

Przykładowy styl:

❄️ EXCHANGE SHOP × WYMIANA

«💸 ︲ Kwota wymiany: "100 PLN"
💱 ︲ Kurs wymiany: "Konfigurowalny"
💰 ︲ Prowizja: "Konfigurowalna"
🎯 ︲ Otrzymasz: "Wyliczona kwota"»

Nie kopiuj tego samego układu wszędzie. Dobieraj wygląd do funkcji.

---

💱 2. SYSTEM WYMIAN

Główna funkcja całego bota.

Klient może otworzyć wymianę poprzez przycisk lub odpowiedni panel.

Przykładowy komunikat:

❄️ EXCHANGE × NOWA WYMIANA

«Witaj! Chcesz wymienić swoje środki?
Wybierz odpowiednie opcje, a nasz system przygotuje dla Ciebie zgłoszenie.»

Formularz wymiany:

1. Co chcesz wymienić?
2. Jaką kwotę chcesz wymienić?
3. Z jakiego serwera / platformy pochodzą środki?
4. Jaką metodę płatności wybierasz?
5. Na jaką metodę chcesz otrzymać środki?

Po wypełnieniu formularza bot automatycznie:

- Oblicza prowizję.
- Pobiera aktualny kurs.
- Wylicza kwotę końcową.
- Tworzy zgłoszenie wymiany.
- Przekazuje zgłoszenie do odpowiedniej administracji.

Embed wymiany:

💱 EXCHANGE × SZCZEGÓŁY WYMIANY

«👤 ︲ Klient: @Użytkownik
🆔 ︲ ID: "Discord ID"
💸 ︲ Kwota: "100 PLN"
💱 ︲ Kurs: "Aktualny kurs"
📉 ︲ Prowizja: "Obliczona prowizja"
💰 ︲ Do otrzymania: "Kwota końcowa"
💳 ︲ Metoda płatności: "Wybrana metoda"
📍 ︲ Platforma: "Wybrana platforma"»

Statusy:

- Oczekuje na obsługę.
- W trakcie realizacji.
- Oczekuje na potwierdzenie.
- Zrealizowana.
- Anulowana.

Każda zmiana statusu ma być zapisywana w bazie.

Nie oznaczaj wymiany jako zrealizowanej automatycznie bez potwierdzenia uprawnionego pracownika.

---

📊 3. SYSTEM PROWIZJI

Kanały:

- ❄️・lista-prowizji
- 🏔️・oblicz-prowizje

Lista prowizji

Bot publikuje estetyczny panel przedstawiający:

- Dostępne platformy.
- Aktualne kursy.
- Prowizje.
- Minimalną kwotę wymiany.
- Maksymalną kwotę wymiany.
- Dodatkowe warunki.

Administrator może edytować wszystko bez zmiany kodu.

Oblicz prowizję

Klient klika przycisk:

"🧮 Oblicz prowizję"

Następnie wybiera:

- Platformę.
- Kwotę.
- Kierunek wymiany.

Bot pokazuje:

«💸 Kwota początkowa: "100 PLN"
📉 Prowizja: "5%"
💰 Kwota po prowizji: "95 PLN"»

Wartości powyżej są wyłącznie przykładem.

Obliczenia muszą być wykonywane na podstawie konfiguracji administratora.

---

👤 4. PANEL KLIENTA

Kanał:

- 🚠・panel-klienta

Stwórz elegancki panel klienta.

❄️ EXCHANGE × PANEL KLIENTA

«Chcesz sprawdzić swoje statystyki?
Zobacz historię wymian, wydane środki i swoje osiągnięcia.»

Menu wyboru:

1. 👤 Mój profil.
2. 📜 Historia wymian.
3. 💱 Moje wymiany.
4. 🏆 Ranking klientów.
5. 🎁 Moje zniżki.

Mój profil

Wyświetl:

- Nick Discord.
- ID użytkownika.
- Ilość wykonanych wymian.
- Łączna wartość wymian.
- Ilość wystawionych opinii.
- Aktualna ranga.
- Postęp do kolejnej rangi.

Historia wymian

Wyświetl historię użytkownika:

- Numer wymiany.
- Data.
- Kwota.
- Platforma.
- Status.
- Pracownik obsługujący.

Historia ma być prywatna. Użytkownik widzi tylko swoje dane.

---

📝 5. SYSTEM DODAWANIA DANYCH

Kanał:

- ☃️・dodaj-dane

Utwórz bezpieczny formularz umożliwiający klientowi uzupełnienie danych potrzebnych do obsługi wymiany.

Dane mają być:

- Walidowane.
- Zapisywane w MongoDB.
- Dostępne tylko dla uprawnionego personelu.
- Edytowalne przez użytkownika.

Nie wymagaj haseł, tokenów Discord ani danych logowania do kont użytkowników.

---

🎟️ 6. SYSTEM TICKETÓW

Kanały:

- 🎄・stwórz-ticket
- 🎄・stwórz-middleman
- 🎄・rekrutacja

Zwykły ticket

Klient wybiera kategorię zgłoszenia:

- 💱 Wymiana.
- ❓ Pomoc.
- 📝 Inne.

Bot tworzy prywatny kanał.

W tickecie wyświetla:

❄️ EXCHANGE × NOWE ZGŁOSZENIE

«👤 Klient: @Użytkownik
🏷️ Kategoria: Wymiana
🆔 ID: "Discord ID"
📅 Data utworzenia: "Data"»

Przyciski:

- 🔒 Zamknij ticket.
- 👥 Dodaj użytkownika.
- 📋 Przejmij ticket.
- 📄 Zapisz transkrypt.

Middleman

Osobny system zgłoszeń dla wymian wymagających pośrednika.

Funkcje:

- Zgłoszenie zapotrzebowania na middlemana.
- Wybór dostępnego pracownika.
- Przypisanie pracownika.
- Informacje o wymianie.
- Historia działań.
- Potwierdzenie zakończenia przez uprawnione strony.

Nie pozwalaj botowi samodzielnie potwierdzać transferu pieniędzy bez weryfikacji.

Rekrutacja

Formularz rekrutacyjny:

- Nick.
- Wiek (opcjonalnie, zgodnie z polityką serwera).
- Doświadczenie.
- Stanowisko.
- Dlaczego chcesz dołączyć?

Zgłoszenie trafia do administracji.

---

🏆 7. SYSTEM ZAUFANIA

Kanały:

- ✅・legit-checks
- 🌟・opinie-klientów
- 📌・zaznacz-reakcje
- 🔥・dzienne-lc
- 💰・wymiany-klientów

Legit Checks

Po zrealizowaniu wymiany bot wysyła klientowi prywatną wiadomość z prośbą o wystawienie legit checka.

Klient może:

- Wystawić legit check.
- Pominąć prośbę.

Publikacja następuje w odpowiednim kanale.

Bot zapisuje:

- Autora.
- Datę.
- Numer wymiany.
- Status weryfikacji.

Jeden legit check na jedną wymianę.

Opinie klientów

Panel:

⭐ EXCHANGE × WYSTAW OPINIĘ

«Wystawiając nam opinię, pomagasz innym klientom poznać jakość naszej obsługi.
Będziemy wdzięczni za każdą szczerą opinię!»

Przycisk: "📝 Wystaw opinię"

Formularz:

- Ocena 1–5.
- Treść opinii.
- Opcjonalna sugestia.

Opinie trafiają do kanału opinii.

Zaznacz reakcje

Stwórz panel reakcji z konfigurowalnymi reakcjami.

Bot może aktualizować liczniki reakcji.

Dzienne LC

Codzienny automatyczny raport:

📊 EXCHANGE × PODSUMOWANIE DNIA

«💱 Zrealizowane wymiany: "X"
💰 Łączna kwota: "X PLN"
⭐ Wystawione LC: "X"»

«Zespół Exchange dziękuje wszystkim klientom za zaufanie!»

Raport generowany automatycznie raz dziennie.

Wymiany klientów

Publikuj potwierdzone wymiany w odpowiednim kanale.

Nie publikuj danych prywatnych klientów.

---

🎉 8. SYSTEM EVENTÓW

Kanały:

- 🚠・event-glowny-panel
- 🎅・zadania
- 🦌・polowanie
- ❄️・kalendarz
- 🗓️・happy-hour
- 💰・wypłaty

Event główny

Panel zarządzania wydarzeniami.

Administrator może:

- Utworzyć event.
- Edytować event.
- Ustawić termin.
- Ustawić nagrodę.
- Uruchomić wydarzenie.
- Zakończyć wydarzenie.

Zadania

System zadań dla społeczności.

Przykładowe zadania:

- Zaproś nowych członków.
- Aktywnie uczestnicz w społeczności.
- Wykonaj określoną liczbę wymian.

Każde zadanie ma warunki, nagrodę i status.

Polowanie

Stwórz system wydarzeń społecznościowych oparty na zadaniach i punktach.

Kalendarz

Wyświetl nadchodzące eventy i terminy.

Happy Hour

Administrator ustawia:

- Godzinę rozpoczęcia.
- Godzinę zakończenia.
- Specjalną prowizję.
- Dostępne platformy.

Po zakończeniu Happy Hour bot automatycznie przywraca standardową konfigurację.

Wypłaty

Panel zarządzania wypłatami dla uprawnionego personelu.

Statusy:

- Oczekuje.
- Zatwierdzona.
- Zrealizowana.
- Odrzucona.

Każda operacja musi mieć historię i potwierdzenie pracownika.

---

🎁 9. SYSTEM ZNIŻEK

Kanał:

- 🚀・zniżki

Stwórz system kodów rabatowych.

Funkcje:

- Tworzenie kodów.
- Edycja kodów.
- Usuwanie kodów.
- Określanie wartości rabatu.
- Limit użyć.
- Data ważności.
- Ograniczenie do określonych platform.
- Historia wykorzystania.

Klient może sprawdzić dostępne zniżki w panelu klienta.

---

🛡️ 10. SYSTEM BEZPIECZEŃSTWA

Kanały:

- 🚨・blacklista
- 🚫・oszuści

Blacklista

Administrator może:

- Dodać użytkownika.
- Usunąć użytkownika.
- Dodać powód.
- Zobaczyć historię wpisów.

Oszuści

Kanał informacyjny dotyczący zweryfikowanych zgłoszeń.

Wymagaj dowodów i moderacyjnej weryfikacji przed publikacją.

Nie publikuj prywatnych danych osobowych.

---

👋 11. SYSTEM LOBBY

Kanały:

- 👋・nowi
- 📜・regulamin
- 📩・zaproszenia

Powitalnia

Po wejściu użytkownika bot wysyła:

❄️ WITAMY NA EXCHANGE SHOP!

«👋 Hej! Widzę, że do nas wpadłeś!
Rozgość się i zapoznaj z naszym regulaminem.
Mamy nadzieję, że zostaniesz z nami na dłużej i nie skończy się na jednej wymianie!»

Regulamin

Automatyczna publikacja regulaminu z przyciskiem akceptacji.

Zaproszenia

System śledzenia zaproszeń:

- Kto zaprosił użytkownika.
- Ilość zaproszeń.
- Ranking zapraszających.

---

💬 12. COMMUNITY

Kanał:

- ☃️・chat

Bot może obsługiwać:

- Podstawowe komendy społecznościowe.
- Informacje o serwerze.
- Statystyki społeczności.
- System poziomów (opcjonalnie).
- Moderację spamu.

---

⚙️ 13. PANEL ADMINISTRACYJNY

To jeden z najważniejszych elementów projektu.

Stwórz kompletny system zarządzania botem przez Discord.

Administrator może zarządzać:

- Kursami.
- Prowizjami.
- Minimalnymi kwotami.
- Maksymalnymi kwotami.
- Platformami wymiany.
- Metodami płatności.
- Ticketami.
- Middlemanami.
- Rangami.
- Zniżkami.
- Eventami.
- Wypłatami.
- Legit Checkami.
- Statystykami.
- Kanałami.
- Rolami.

Nie wymagaj edytowania plików źródłowych przy każdej zmianie konfiguracji.

Każda ważna czynność administracyjna ma być zapisywana w logach.

---

🗄️ 14. MONGODB — BAZA DANYCH

Używaj MongoDB jako głównej bazy danych.

Zaprojektuj osobne kolekcje dla:

- Users.
- Exchanges.
- Tickets.
- MiddlemanRequests.
- Reviews.
- LegitChecks.
- Commissions.
- Rates.
- Discounts.
- Events.
- Tasks.
- Payouts.
- Blacklist.
- Invites.
- Transactions.
- GuildConfig.
- AuditLogs.

Wymagania:

- Poprawne indeksy.
- Unikalne identyfikatory.
- Walidacja danych.
- Obsługa błędów.
- Bezpieczne zapisywanie informacji.
- Brak utraty danych po restarcie.
- Obsługa ponownych prób operacji.
- Transakcje bazodanowe tam, gdzie są potrzebne.

---

📁 15. ORGANIZACJA PROJEKTU

Nie umieszczaj całego kodu w jednym pliku.

Przygotuj profesjonalną strukturę:

src/

- commands/
- events/
- interactions/
- buttons/
- modals/
- selectMenus/
- systems/
- database/
- models/
- handlers/
- utils/
- config/

Dodatkowo:

- package.json
- .env.example
- README.md
- deploy-commands.js

Token Discord i MongoDB URI mają znajdować się w zmiennych środowiskowych.

Nigdy nie umieszczaj sekretów w kodzie ani repozytorium.

---

🚀 16. NAJWAŻNIEJSZE ZASADY PROGRAMOWANIA

1. Nie twórz atrap funkcji.
2. Nie zostawiaj niedziałających przycisków.
3. Nie twórz pustych komend.
4. Wszystkie interakcje muszą działać.
5. Wszystkie dane mają być zapisywane w MongoDB.
6. Bot ma działać po restarcie.
7. Sprawdzaj uprawnienia przed każdą operacją administracyjną.
8. Obsługuj błędy Discord API.
9. Nie pozwalaj na wielokrotne przetwarzanie tej samej transakcji.
10. Zadbaj o czytelny, modułowy kod.

🏁 CEL KOŃCOWY

Chcę otrzymać profesjonalnego Exchange Bota, który będzie centrum zarządzania całym serwerem.

Bot ma automatyzować obsługę klientów, wymiany, prowizje, middlemanów, opinie, legit checki, eventy, wypłaty i statystyki.

Nie ograniczaj się do samych przykładów. Implementuj rzeczywiste funkcje.

Jeśli masz dostęp do plików projektu, najpierw przeanalizuj istniejący kod i zachowaj działające elementy.

Pracuj etapami, ale doprowadź każdy etap do działającego stanu. Po zakończeniu testuj wszystkie komendy, przyciski, modale i integrację z MongoDB.

Pamiętaj: jesteś moim głównym programistą tego projektu. Samodzielnie podejmuj decyzje techniczne, dbaj o jakość kodu i nie pytaj mnie o każdą drobnostkę. Gdy brakuje kluczowych danych, używaj bezpiecznych wartości konfiguracyjnych zamiast wymyślać prawdziwe kursy lub metody płatności.
