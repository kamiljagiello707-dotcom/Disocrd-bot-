# Styl stron – wzorzec z analizy xayezreps.pl

Ten plik opisuje, jak budować strony dla tego klienta. Wzorcem jest xayezreps.pl
(analiza z 16.12.2026). Nie kopiujemy marki, logo, tekstów ani zdjęć tej strony:
bierzemy z niej **sposób projektowania**. Gotowa strona demonstracyjna z wszystkimi
elementami poniżej jest w `website/wzorzec/index.html`.

---

## 1. Na czym to jest zrobione

| Warstwa | Co używa wzorzec | Co robię ja |
|---|---|---|
| Framework | Next.js (App Router, Turbopack, SSR) | Next.js przy dużych serwisach, przy landingach jeden plik HTML |
| Style | Tailwind CSS v4, własne tokeny w `@theme` | Tailwind v4 albo czysty CSS na tych samych zmiennych |
| Fonty | `next/font`: Geist, Geist Mono, Instrument Serif | to samo (Google Fonts, licencja OFL) |
| Obrazki | `next/image` + własny CDN, `.webp` | `.webp`, `loading="lazy"`, wymiary podane |
| Ochrona | Cloudflare (sprawdzanie przeglądarki) | do dodania przy wdrożeniu |

Strona jest **tylko ciemna** (`color-scheme: dark`, `<meta name="theme-color" content="#111112">`).

---

## 2. Kolory (tokeny)

Paleta jest prawie szara, z bardzo małym udziałem koloru. Kolor pojawia się tylko
jako akcent: zielona kropka „na żywo”, niebieskie cyfry, żółty znak, sezonowy pomarańcz.

```css
--color-bg:          #111112;  /* tło strony */
--color-card:        #18181b;  /* karty, panele, header */
--color-card-hover:  #1d1d21;
--color-line:        #252528;  /* ramki 1px */
--color-line-strong: #333338;  /* ramka po najechaniu, ringi przycisków */
--color-fg:          #ececee;  /* tekst główny, a zarazem tło przycisku głównego */
--color-muted:       #8f8f94;  /* opisy, linki w menu */
--color-dim:         #5f5f66;  /* placeholdery, drobny tekst */
--color-brand:       #3b82f6;  /* zaznaczenie tekstu, akcent */
--color-brand-bright:#60a5fa;
--color-gl:          #10b981;  /* zielony „online / nowy / zaufanie” */
--color-lcd:         #0b0b0d;  /* wnętrze wyświetlaczy */
--color-xy:          #ffda1a;  /* żółty znak firmowy */
footer: #0d0d0e;               /* stopka ciemniejsza od strony */
```

Zasady:
- Tekst nigdy nie jest czysto biały: `#ececee`. Biały `#fff` dopiero na hover przycisku głównego.
- `::selection { background: var(--color-brand); color:#fff }`
- Motywy sezonowe przez `data-season="christmas|halloween"` na `<html>`: zmieniają tylko zmienne (`--color-brand`, `--color-gl`) i włączają dekoracje. Ten sam pomysł działa dla sekcji „dla niej” (`.women-section` podmienia brand na róż).

---

## 3. Typografia: to najważniejszy wyróżnik

**Podpis stylu: zdanie z grubego bezszeryfowego fontu, potem dokończenie kursywą szeryfową w kolorze muted.**

```html
<h1>Sprawdzone findy. <span class="fancy">Zero zgadywania.</span></h1>
<h2>Dołącz do <span class="fancy">społeczności.</span></h2>
logo: <span class="fancy">xayez</span><b>reps</b>
```

```css
.fancy { font-family: "Instrument Serif"; font-style: italic; font-weight: 400;
         letter-spacing: -.01em; font-size: 1.1em; color: var(--color-muted); }
```

| Element | Ustawienia |
|---|---|
| H1 | Geist 600, `clamp(2.75rem, 6vw, 4.25rem)`, `line-height:1.02`, `letter-spacing:-0.035em` |
| Duże H2 (CTA) | `clamp(2rem, 4.2vw, 3rem)`, 600, `-0.035em`, `line-height:1.05` |
| H2 sekcji | 20px (`text-xl`), 600, `-0.02em` |
| Tytuł karty | 14px, 500, `-0.01em`, `line-height:1.3`, `line-clamp:2` |
| Tekst prowadzący | 17px, `leading-relaxed`, muted, `text-wrap: pretty`, max ~30rem |
| Ceny, liczby, kody | Geist Mono, `font-variant-numeric: tabular-nums` |
| Teksty prawne | 10px, dim, `opacity:.6` |

Kursywa szeryfowa pojawia się też w drobnych miejscach: „Pusto na wadze.”, numerki kroków
w poradniku, podpis na wyświetlaczu. Zawsze w kolorze muted albo dim.

---

## 4. Panele szklane: gdzie i jak

**Najważniejsza zasada: szkło tylko na elementach, które pływają nad treścią.**
Zwykłe karty sekcji NIE są szklane, tylko pełne (`bg-card` + ramka 1px). Szkło ma sens
tylko wtedy, gdy coś pod nim przewija się albo widać zdjęcie.

### 4a. Pływający header w kształcie pigułki
```html
<header class="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4 pointer-events-none">
  <div class="pointer-events-auto w-full max-w-[76rem] rounded-[28px] border border-line
              bg-card/80 backdrop-blur-xl
              transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-out-soft">
    <div class="flex h-14 items-center gap-3 pl-4 pr-2"> logo · menu · ikony · koszyk </div>
  </div>
</header>
```
- Tło karty 80% + `blur(24px)`: treść pod spodem jest rozmyta, ale header ma ten sam kolor co karty.
- Wrapper `pointer-events:none`, a tylko pigułka `auto`: kliknięcia obok headera trafiają w stronę.
- Linki menu: `rounded-full px-3.5 py-2 text-muted`, hover `bg-white/[0.06] text-fg`.
- Koszyk po prawej to pigułka w pigułce: ikona, napis, licznik w mono w ciemnym kółku.
- Przy przewijaniu JS zmienia `max-width` i tło: header się zwęża, płynnie (500 ms).

### 4b. Szklane etykiety na zdjęciach
```css
bg-black/50  ring-1 ring-white/10  backdrop-blur-md (12px)  rounded-full  text-[11px] text-white
```
Liczba zdjęć QC w lewym dolnym rogu, pionowa pigułka z ♡ i + w prawym górnym
(dwa przyciski 32px przedzielone kreską `h-px w-3.5 bg-white/15`).

### 4c. Strzałki karuzeli
`size-9/10 rounded-full bg-card/90 ring-1 ring-line-strong backdrop-blur` (8px),
albo `border-white/30 bg-[#111112]/80`. Wystają poza krawędź listy (`-right-4`).

### 4d. Modale
```css
dialog::backdrop { backdrop-filter: blur(6px); background: #04060bb8; }
@keyframes modal-in { from { opacity:0; transform: translateY(14px) scale(.96) } }
/* otwarcie .32s ease-out-soft, zamknięcie .2s ease-in */
```
Natywny `<dialog>`, scrollowany w środku, bez widocznego paska przewijania.

---

## 5. Karty, ramki, cienie, zaokrąglenia

- **Ramka 1px wszędzie**: `border-line`, po najechaniu `border-line-strong` i `bg-card-hover`.
- **Karta w karcie (bento)**: zewnętrzna `rounded-xl border bg-card p-3`, w środku panel
  `rounded-lg bg-bg` z miniaturowym podglądem narzędzia (np. pole z linkiem, mini wykres,
  kroki 1–6 w kółkach), pod spodem ikona, tytuł, opis i strzałka ↗ w rogu.
- Zaokrąglenia: 14px zdjęcia produktów · 12px (`rounded-xl`) przyciski i karty ·
  16px (`rounded-2xl`) karty promo · 28px header · `rounded-full` pigułki i ikony.
- Cienie miękkie i głębokie, z ujemnym rozproszeniem, żeby nie było szarej poświaty:
  `0 24px 60px -24px rgb(0 0 0/.85)`, `0 40px 100px -30px rgb(0 0 0/.9)`.
- Połysk krawędzi: `inset 0 1px 0 rgb(255 255 255/.15)`.
- Wgłębienie (wyświetlacz): `inset 0 2px 10px rgb(0 0 0/.8)`.

---

## 6. Przyciski

| Rodzaj | Klasy |
|---|---|
| Główny | `h-11 px-5 rounded-xl bg-fg text-bg text-sm font-medium hover:bg-white` |
| Drugi | `h-11 px-5 rounded-xl border border-line bg-card hover:border-line-strong hover:bg-card-hover` |
| Ikona okrągła | `size-11 rounded-full ring-1 ring-line text-muted hover:text-fg hover:ring-line-strong` |
| Wyślij (strzałka) | biały krąg `bg-fg`, `active:scale-[0.94]`, strzałka „przelatuje” (wylatuje w prawo, wraca z lewej) |
| Kod do skopiowania | `border-dashed border-line-strong`, kod w mono, w środku chip „Kopiuj” na `bg-bg` |
| Link „Zobacz wszystkie →” | `text-sm font-medium text-fg/70 hover:text-fg` |

---

## 7. Układ

- Kontener `max-w-7xl` (80rem), marginesy `px-4 sm:px-6 lg:px-8`, sekcje `py-8 sm:py-10`.
- Nagłówek sekcji: H2 po lewej, „Zobacz wszystkie →” po prawej, w jednej linii.
- **Karuzele poziome zamiast siatek**: `flex gap-3 overflow-x-auto snap-x snap-mandatory`,
  ukryty pasek, ujemny margines (lista dochodzi do krawędzi ekranu), karty 176/200/218px,
  strzałka po prawej.
- Hero: dwie kolumny (`lg:grid-cols-2`), `pt-32 sm:pt-40` (miejsce na pływający header).
- Kotwice: `[id] { scroll-margin-top: 8rem }`, żeby header nie zasłaniał nagłówka sekcji.
- Mobile: header ma logo, ikony i hamburger. H1 łamie się na 3 linie, karuzele zostają.

---

## 8. Hero krok po kroku

1. **Słowa wjeżdżają od dołu**: każde słowo w `overflow:hidden`, w środku `translateY(110%) → 0`,
   opóźnienie przez zmienną: `style="--d:60ms"`, `--d:150ms`...
2. **Linia kursywą „pisze się”**: `clip-path: inset(-20% 100% -30% -10%) → inset(-20% -10% -30%)`,
   .95 s.
3. Opis i reszta: `opacity 0 + translateY(12px)` → normalnie, kolejne opóźnienia (560, 660, 1000 ms).
4. **Wyszukiwarka bez ramki**: tylko linia pod spodem; przy fokusie druga, jasna linia
   rozwija się od lewej (`scale-x-0 → 100`). Placeholder sam się pisze, z migającym kursorem.
   Obok okrągły przycisk aparatu i biały przycisk ze strzałką.
5. **Dowód zaufania**: zielona kropka z pulsującą falą (`animate-ping`) + „Zaufało nam 200 000+”,
   nakładające się okrągłe miniatury i licznik jak licznik kilometrów (cyfry przewijają się w kolumnach).
6. Po prawej **karuzela promo**: karty 2:1 ułożone w stos, spod przedniej wystają tylne
   (inny kolor, lekko obrócone), kropki paginacji i okrągłe strzałki pod spodem.
   Tekst karty skaluje się z kontenerem: `@container` + `clamp(1.05rem, 5.2cqw, 1.65rem)`.

Pod hero: rząd kategorii jako wycięte zdjęcia (PNG/WebP bez tła) z podpisem, bez ramek.

---

## 9. Ruch

```css
--ease-out-soft: cubic-bezier(.2, .9, .25, 1);   /* główna krzywa, wszędzie */
```
- **Każda animacja w `@media (prefers-reduced-motion: no-preference)`**.
- Najechanie na produkt: zdjęcie (wycięte, bez tła) podnosi się i obraca:
  `translateY(-10px) rotate(-2.5deg) scale(1.12)`, cień rośnie
  (`drop-shadow(0 30px 22px #000a)` + 0,6px jasnej obwódki). Czas .45 s.
- `float`: 6 s, góra-dół o 8px. `marquee`: 90 s, pauza po najechaniu.
- Połysk tekstu: gradient + `background-clip:text` + przesuwane `background-position`.
- Etykiety „wbijane” jak pieczątka: skala z odbiciem `cubic-bezier(.3,1.6,.5,1)`, obrót -5°.

---

## 10. Stopka

- Tło `#0d0d0e`, nad nim **siatka linii** 56px (`white/4%`), zanikająca maską ku górze.
- Duże CTA: „Dołącz do *społeczności.*”, opis, przyciski główny i drugi, przycisk z kodem.
- Siatka linków `1.3fr + 3×1fr`, nagłówki kolumn 14px 600, linki muted → fg.
- **Gigantyczny napis z nazwą** na dole: `clamp(4.5rem, 20vw, 17.5rem)`, `tracking -0.06em`,
  wypełnienie gradientem `white/.2 → white/.02`, przesunięty w dół i ucięty przez `overflow:hidden`.
- Na samym dole drobny tekst prawny (10px, dim, opacity .6).

---

## 11. Rzeczy, które robią różnicę (łatwo pominąć)

- Link „Przejdź do treści” dla klawiatury, `sr-only` etykiety przy ikonach, role `carousel/slide`.
- `:focus-visible { outline: 2px solid var(--color-fg); outline-offset: 2px }`.
- `scrollbar-width: thin; scrollbar-color: var(--color-line-strong) var(--color-bg)`.
- `-webkit-font-smoothing: antialiased`, `overflow-x: clip` na body.
- `100dvh` w modalach, wariant `short:` dla niskich ekranów (`max-height: 40rem`).
- Elementy z charakterem zamiast zwykłych formularzy: kalkulator paczki jako **waga**
  z wyświetlaczem 7-segmentowym (wygaszone „8.8.8.8” w tle, aktywne cyfry świecą na niebiesko)
  i paskiem postępu.
- Tryby sezonowe: śnieg, lampki, kalendarz adwentowy z drzwiczkami otwieranymi w 3D (`rotateY(-105deg)`).

---

## 12. Lista kontrolna dla każdej nowej strony

- [ ] Ciemne tło `#111112`, karty `#18181b`, ramki 1px `#252528`, tekst `#ececee`
- [ ] Geist + Instrument Serif (kursywa) + Geist Mono; nagłówek z dokończeniem kursywą
- [ ] Pływający szklany header-pigułka (`card/80` + `blur 24px`, promień 28px)
- [ ] Szkło tylko na elementach nad treścią; karty pełne
- [ ] Przyciski: biały główny, ciemny drugi z ramką, okrągłe ikony z ringiem
- [ ] Hero z wejściem słów, „pisaną” kursywą i opóźnieniami `--d`
- [ ] Ceny i liczby w mono z `tabular-nums`
- [ ] Karuzele ze snapem i strzałką, karty bento „karta w karcie”
- [ ] Stopka z siatką linii i ogromnym napisem z gradientem
- [ ] `ease-out-soft`, wszystkie animacje wyłączane przez `prefers-reduced-motion`
- [ ] Dostępność: skip link, `sr-only`, `focus-visible`, `aria-label`
- [ ] Sprawdzone na 1440px i na telefonie (zrzut ekranu przed oddaniem)
