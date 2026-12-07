/* ════════════════════════════════════════════════════════════════
   OVERHUB.PL – USTAWIENIA STRONY
   Wszystko, co zmieniasz na co dzień, jest tutaj: IP, Discord,
   tryby, produkty, ceny, płatności i dane do regulaminu.
   ════════════════════════════════════════════════════════════════ */
window.OVERHUB = {
  nazwa: 'OVERHUB',
  domena: '.PL',
  ip: 'overhub.pl',

  discord: {
    url: 'https://discord.gg/byWJvvs4WZ', // link zaproszenia na Discorda
    etykieta: 'discord.gg/byWJvvs4WZ',
    kod: 'byWJvvs4WZ', // kod zaproszenia – strona pokazuje z niego liczbę osób i online
  },

  waluta: 'zł',

  /* ───── Tryby (karty „Wybierz tryb”) i ich produkty ─────
     cena = za 1 sztukę • ilosc = suwak ilości (null = zawsze 1 szt.)
     otrzymujesz = co gracz dostanie na serwerze (tekst albo funkcja od ilości) */
  tryby: [
    {
      id: 'lifesteal',
      nazwa: 'OverHub Lifesteal',
      etykieta: 'Tryb główny',
      obrazek: 'assets/img/miecz.png',
      produkty: [
        {
          id: 'portfel',
          nazwa: 'Doładowanie wPLN',
          opis: 'Doładowanie portfela wPLN na serwerze OVERHUB.PL. Środki wydasz w /sklep na rangi, klucze i przedmioty.',
          ikona: 'assets/img/ikona-portfel.png',
          cena: 1.0,
          ilosc: { min: 2, max: 500, start: 10, krok: 1 },
          mnoznik: 1, // promocja: 2 = gracz dostaje x2 wPLN (pokazuje się plakietka „x2”)
          otrzymujesz: (ile, p) => `${ile * (p.mnoznik || 1)} wPLN`,
        },
      ],
    },
  ],

  /* ───── Metody płatności (prowizja w % doliczana do ceny) ───── */
  platnosci: [
    { id: 'blik', nazwa: 'BLIK/Przelew', operator: 'SimPay', prowizja: 0 },
    { id: 'psc', nazwa: 'Paysafecard', operator: 'PSC', prowizja: 0 },
  ],

  /* ───── Płatność ─────
     Adres Twojego backendu sklepu (np. SimPay / HotPay / własny plugin).
     Strona wyśle tam POST z JSON-em { tryb, produkt, ilosc, nick, email, metoda, kwota }
     i przekieruje gracza na adres z odpowiedzi { url }.
     Puste = zamiast płatności pokazuje się okienko z zamówieniem i przyciskiem „Zamów na Discordzie”. */
  checkout: { url: '' },

  /* ───── Dane na żywo ─────
     status: publiczne API statusu serwera (liczba graczy, wersja)
     zakupy: lista zakupów (plik assets/data/zakupy.json albo adres z Twojego backendu).
             Dopisz zakup → pojawi się w „Ostatnich zakupach”, a topka przeliczy się sama.
     top: osobny adres z topką (puste = topka liczona z zakupów). */
  api: {
    status: 'https://api.mcsrvstat.us/3/',
    zakupy: 'assets/data/zakupy.json', // format: [{ nick, produkt, kwota, czas: '2026-12-07T18:30:00Z' }]
    top: '', // format: [{ nick, kwota }] – puste = liczona z zakupów
    glowa: 'https://mc-heads.net/avatar/{nick}/64',
    skin: 'https://mc-heads.net/skin/{nick}',
  },

  /* ───── Regulamin – UZUPEŁNIJ dane sprzedawcy ───── */
  regulamin: {
    sprzedawca: '[Imię i nazwisko]',
    adres: '[Adres zamieszkania]',
    email: '[adres@email.pl]',
    aktualizacja: '7 grudnia 2026',
  },

  stopka: {
    od: 2025,
    design: '', // np. 'Design by malvi' – puste = nie pokazuje
  },
};
