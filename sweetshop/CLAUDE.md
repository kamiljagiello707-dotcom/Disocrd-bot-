# Sweet Shop: zasady projektu

Wzór wyglądu i tekstów: `../WZORZEC-PANELI.md` → **punkt 0** (filmik właściciela z 29.12.2026). Z `../PROMPT_bot_discord.md` **nie korzystamy**.
Wiadomość właściciela wygrywa ze wszystkim, potem główny `../CLAUDE.md` (sekcje 18–21).

## Technika
- Node.js, discord.js v14 (Components V2), MongoDB. Baza kodu: `../beachshop/`. Kwoty w groszach.
- Wszystko, co zmienia właściciel (teksty, kanały, rangi, kolory, limity), siedzi w `src/config.js`. Wygląd: `src/style/ui.js`.
- Moduł = plik w `src/modules/`, ładuje się sam. Panel rejestrujesz przez `src/panels/registry.js`, wtedy odświeża się sam.
- Przed oddaniem: `npm run check` i testy na atrapie Discorda z prawdziwym MongoDB (każdy panel, przycisk, błąd i drugi start).
- Bot działa tylko na serwerze z `GUILD_ID`. Sekrety tylko w `.env`, nigdy w repo.

## Wygląd i teksty
- Mały nagłówek w ramce, w jednej linii i na środku → biały cytat (1–2 zdania) → pusta linia → szare `-#` „Wybierz… / Kliknij…” → menu albo przycisk → baner → stopka.
- Separator `︲` po ikonie. Emotki własne, różowe, z `emotki/`. W zdaniach, cenach i menu zwykłe litery.
- Baner tylko na stałych panelach i w ticketach. Każdy rodzaj ticketa ma swój.
- Ticket: bez „Opłacone”, „Zajmuje Się” i kart z potwierdzeniem płatności. **Ticketa nigdy nie zamyka klient.**
- Do klienta na „Ty”, bez form męskich i żeńskich. Kwoty z dwoma miejscami i walutą w `` `ramce` ``.

## Grafiki
- Słodycze i pralinki 3D: `tools/slodycze3d/` (Blender jako biblioteka: `pip install bpy numpy scipy pillow`).
- Polewa na banerze mówi, z jakiego działu jest panel: różowa = info i zaufanie, waniliowa = zakupy, czekoladowa = ekipa i ostrzeżenia.
