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
    url: 'https://discord.gg/overhub', // ← wklej swój link zaproszenia
    etykieta: 'dc.overhub.pl',
    kod: '', // kod zaproszenia (np. 'overhub') – strona pokaże wtedy liczbę osób i online z Discorda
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
          nazwa: 'Doładowanie portfela',
          opis: 'Doładowanie portfela wPLN na serwerze OVERHUB.PL. Środki wydasz w /sklep na rangi, klucze i przedmioty.',
          ikona: 'assets/img/ikona-portfel.png',
          cena: 1.0,
          ilosc: { min: 2, max: 500, start: 10, krok: 1 },
          mnoznik: 1, // promocja: 2 = gracz dostaje x2 wPLN (pokazuje się plakietka „x2”)
          otrzymujesz: (ile, p) => `${ile * (p.mnoznik || 1)} wPLN`,
        },
        {
          id: 'vip',
          nazwa: 'Ranga VIP',
          opis: 'Kolorowy nick, /kit vip co 24 h, 3 dodatkowe domy i pierwszeństwo przy wejściu na pełny serwer. Ważna 30 dni.',
          ikona: 'assets/img/ikona-ranga.png',
          cena: 14.99,
          ilosc: null,
          otrzymujesz: () => 'VIP • 30 dni',
        },
        {
          id: 'svip',
          nazwa: 'Ranga SVIP',
          opis: 'Wszystko z VIP-a, do tego /kit svip, /feed, /craft i 6 dodatkowych domów. Ważna 30 dni.',
          ikona: 'assets/img/ikona-ranga.png',
          cena: 29.99,
          ilosc: null,
          otrzymujesz: () => 'SVIP • 30 dni',
        },
        {
          id: 'klucze',
          nazwa: 'Klucz Over',
          opis: 'Klucz do skrzyni Over na spawnie – w środku serca, rubinowy sprzęt i rzadkie przedmioty.',
          ikona: 'assets/img/ikona-klucz.png',
          cena: 2.49,
          ilosc: { min: 1, max: 64, start: 5, krok: 1 },
          otrzymujesz: (ile) => `${ile} × Klucz Over`,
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
     zakupy / top: adresy JSON z Twojego sklepu. Puste = strona pokazuje przykładowe dane poniżej. */
  api: {
    status: 'https://api.mcsrvstat.us/3/',
    zakupy: '', // oczekiwany format: [{ nick, produkt, kwota, czas: '2026-12-07T18:30:00Z' }]
    top: '', // oczekiwany format: [{ nick, kwota }]
    glowa: 'https://mc-heads.net/avatar/{nick}/64',
    skin: 'https://mc-heads.net/skin/{nick}',
  },

  /* ───── Przykładowe dane (do czasu podpięcia API sklepu) ───── */
  demo: {
    zakupy: [
      { nick: 'Ruby_Slayer', produkt: 'Doładowanie Do Portfela', kwota: 10, minutTemu: 14 },
      { nick: 'xMati_LF', produkt: 'Ranga SVIP', kwota: 29.99, minutTemu: 63 },
      { nick: 'Krwawy_Kuba', produkt: 'Klucz Over x5', kwota: 12.45, minutTemu: 180 },
      { nick: 'OverPvP_', produkt: 'Doładowanie Do Portfela', kwota: 20, minutTemu: 1440 + 95 },
    ],
    top: [
      { nick: 'Ruby_Slayer', kwota: 742.5 },
      { nick: 'xMati_LF', kwota: 518.0 },
      { nick: 'Krwawy_Kuba', kwota: 401.99 },
    ],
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
