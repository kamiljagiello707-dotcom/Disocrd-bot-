// 🌴 BeachShop︲system stylu. Panel = duży nagłówek, zaczepka, szare „Wybierz…”, menu albo przycisk, baner i stopka.
// Między każdą częścią stoi kreska: nagłówek ─ treść ─ menu ─ baner ─ stopka.
// Panel z banerem ma duży nagłówek, a wiadomość bez banera (tickety, odpowiedzi prywatne, PV, logi) i legitka – mniejszy.
// JEDYNE miejsce, gdzie powstają wiadomości bota – dzięki temu każdy panel, odpowiedź i log wygląda tak samo.
const { randomInt } = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, FileBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags,
  ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, FileUploadBuilder, UserSelectMenuBuilder,
} = require('../lib.js');
const config = require('../config.js');
const { SYM, brandText, naglowek, litery, etykieta: napis, doslownie } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x2ecc71, err: 0xff4757, info: config.color };
const MAX_TEKSTU = 4000; // limit Discorda na wszystkie teksty w jednej wiadomości V2

// ───────────── drobiazgi ─────────────
const e = (klucz) => config.emojis[klucz] ?? klucz;
// emotka + separator: „»︲Tekst” (jedno miejsce – tak samo w tekście, nagłówku, przyciskach i menu)
const S = (ikona) => (ikona ? `${ikona}${SYM.sep}` : '');
const SEP_RE = new RegExp(` *${SYM.sep} *`, 'g');
const ciasno = (s) => String(s ?? '').replace(SEP_RE, SYM.sep);
const rok = () => config.year || new Date().getFullYear();
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').replace(/\n+/g, ' ').trim();
// „50.00 PLN” czy „1x @everyone” nie łamie się na telefonie w połowie (twarda spacja); numery i adresy do skopiowania zostają bez zmian
const twarda = (s) => (s.length <= 13 && /^[+\d][\d.,]*[x%]? \D+$/.test(s) ? s.replace(/ /g, '\u00a0') : s);
const code = (v) => `\`${twarda(clean(v)) || '—'}\``;
// „14 Boostów, 1 miesiąc” → `14 Boostów` `1 miesiąc`
const pigulki = (lista) => String(lista ?? '').split(',').filter((x) => x.trim()).map(code).join(' ');
const gruby = (v) => `**${code(v)}**`; // pogrubiona pigułka (prowizje, wzór LC, rozliczenia, treść opinii)
const kwota = (n) => `${Number(n || 0).toFixed(2)} ${config.currency}`;
const zl = (gr) => kwota(Number(gr || 0) / 100); // grosze (setne części waluty) → „25.00 PLN”
const now = () => Math.floor(Date.now() / 1000);
const ts = (unix, f = 'R') => `<t:${Math.floor(unix instanceof Date ? unix.getTime() / 1000 : unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
// polska odmiana: odm(3, 'osoba', 'osoby', 'osób') → „3 osoby”
const forma = (n, jeden, kilka, wiele) => {
  const a = Math.abs(Math.trunc(n));
  if (a === 1) return jeden;
  return a % 10 >= 2 && a % 10 <= 4 && !(a % 100 >= 12 && a % 100 <= 14) ? kilka : wiele;
};
const odm = (n, jeden, kilka, wiele) => `${n} ${forma(n, jeden, kilka, wiele)}`;
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
// „12.50”, „12,5 PLN”, „€12” → setne części waluty (null = zła kwota)
const WALUTY = [...new Set(['pln', 'zł', 'zl', 'eur', 'euro', 'usd', 'gbp', '€', '\\$', '£', config.currency.toLowerCase()])].join('|');
const KWOTA_RE = new RegExp(`^\\s*(?:${WALUTY})?\\s*(\\d{1,3}(?:\\s\\d{3})+|\\d{1,7})(?:[.,](\\d{1,2}))?\\s*(?:${WALUTY})?\\s*$`, 'i');
const grosze = (txt) => {
  const m = KWOTA_RE.exec(String(txt ?? ''));
  return m ? Number(m[1].replace(/\s/g, '')) * 100 + Number((m[2] || '0').padEnd(2, '0')) : null;
};
// „24h”, „3d”, „90m”, „2d 12h” → milisekundy (sama liczba = godziny; null = zły zapis)
const czas = (txt) => {
  const t = String(txt || '').toLowerCase().replace(/\s+/g, '');
  const MIN = 60 * 1000;
  if (/^\d{1,5}$/.test(t)) return Number(t) * 60 * MIN || null;
  const kawalki = [...t.matchAll(/(\d{1,5})(min|d|h|m)/g)];
  const ms = kawalki.reduce((x, m) => x + Number(m[1]) * { d: 24 * 60, h: 60, m: 1, min: 1 }[m[2]] * MIN, 0);
  return kawalki.map((m) => m[0]).join('') === t && ms > 0 ? ms : null;
};
// dzień w strefie serwera: „2026-12-15” (do bazy) i „15.12.2026” (do tekstu)
const dzien = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const dataTxt = (d = new Date()) => new Intl.DateTimeFormat('pl-PL', { timeZone: config.timezone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
// „2026-12-24” → środek tego dnia i „2026-12-24” + n dni (bez godzin, więc zmiana czasu niczego nie przesunie)
const naDate = (d) => new Date(`${d}T12:00:00Z`);
const plusDni = (d, n) => new Date(naDate(d).getTime() + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
// północ w strefie serwera
const poczatekDnia = (d = new Date()) => {
  const utc = new Date(`${dzien(d)}T00:00:00Z`);
  const przesuniecie = new Date(utc.toLocaleString('en-US', { timeZone: config.timezone })) - new Date(utc.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(utc.getTime() - przesuniecie);
};
// kody bez znaków, które łatwo pomylić (0/O, 1/l): zwykły (tickety) i wielkimi literami (promocje, nagrody, klucze…)
const losowy = (n, znaki) => Array.from({ length: n }, () => znaki[randomInt(znaki.length)]).join('');
const losowyKod = (n = 10) => losowy(n, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
const kodDuzy = (n = 6) => losowy(n, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');

// ile coś trwało: „1 min”, „2 h 15 min”, „3 dni 4 h”
const trwanie = (ms) => {
  const min = Math.max(1, Math.round(ms / 60000));
  const [d, h, m] = [Math.floor(min / 1440), Math.floor(min / 60) % 24, min % 60];
  return [d && odm(d, 'dzień', 'dni', 'dni'), h && `${h} h`, !d && m && `${m} min`].filter(Boolean).join(' ');
};

// zwykłe emoji w ramce `🔥` i ozdobne litery w nazwach (symbols.js → litery) – poza kodem, wzmiankami i własnymi emotkami <:x:id>
const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
const GW = new RegExp(`[⭐☆]*⭐[⭐☆]*|${EMOTKA.source}`, 'gu');
const wRamce = (s) =>
  litery(s)
    .split(/(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>)/)
    .map((k, i) => (i % 2 ? k : k.replace(GW, (m) => (/^[©®™➜➔»]$/.test(m) ? m : `\`${m}\``))))
    .join('');

function parseEmoji(s) {
  if (!s) return undefined;
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(s) ? { name: s } : undefined;
}

// reakcja: nasza emotka (gdy jest wgrana), a jak nie – zwykłe emoji z configu
const reakcja = (klucz, zapas) => (/^<a?:\w+:\d+>$/.test(config.emojis[klucz] || '') ? config.emojis[klucz] : zapas);

// ───────────── klocki tekstu ─────────────
const tekst = (tresc) => ciasno(wRamce(tresc)); // treść w ostatecznej postaci (emoji w ramkach, separatory bez spacji)
const wyswietl = (gotowy) => new TextDisplayBuilder().setContent(gotowy);
const text = (tresc) => wyswietl(tnij(tekst(tresc), MAX_TEKSTU));
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

// nagłówek: „# ```      🌴︲BεɑchShop™ × Stwórz Tιckεtɑ      ```”, a mniejszy (small) tak samo, tylko z „##”.
// Spacje z przodu ustawiają go na środku (na komputerze; na telefonie napis przechodzi do następnej linii, jak u innych shopów).
// (w ramce z kodem działają tylko zwykłe emoji – własne <:x:id> widać tam jako tekst)
const KLEJ = '\u2060'; // niewidoczny znak – emotka marki nie zostaje sama w linii
const headerText = (title, small = false) => {
  const napisy = `${brandText()} ${SYM.times} ${title}`;
  const zostaje = (small ? config.headerWidth?.small : config.headerWidth?.big) - S(config.brandEmoji).length - napisy.length;
  return `${small ? '##' : '#'} \`\`\`${' '.repeat(Math.max(0, Math.floor(zostaje / 2) || 0))}${[...S(config.brandEmoji)].join(KLEJ)}${KLEJ}${naglowek(napisy)}\`\`\``;
};

// linia w cytacie: > ikonka︲tekst
const linia = (ikona, tresc) => `> ${S(ikona)}${String(tresc).replace(/\n/g, '\n> ')}`;
// akapit: każda linia z ikonką (domyślnie »)
const quote = (tresc, ikona = e('strzalki')) =>
  String(tresc)
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => linia(ikona, l))
    .join('\n');
// szare wezwanie do akcji
const cta = (tresc, ikona = e('strzalki')) => `> -# ${S(ikona)}${String(tresc).replace(/\n/g, '\n> -# ')}`;
// wiersz danych: > »︲**Etykieta:** wartość
const row = (etykieta, wartosc, ikona = e('strzalki')) => `> ${S(ikona)}**${etykieta}:** ${wartosc}`;
// wiersz listy: > »︲tekst
const li = (tresc, ikona = e('strzalki')) => linia(ikona, tresc);
// ponumerowana lista (ostatnie legitki, zamówienia, wpłaty): > »︲**Tytuł:** i szare > -# **1.** …
const numery = (tytul, lista) => [linia(e('strzalki'), `**${tytul}:**`), ...lista.map((x, n) => `> -# **${n + 1}.** ${x}`)].join('\n');
// kupiona rzecz w jednej linii, jak w legitce: x1 Nitro Gift [25.00 PLN] [Blik]
const pozycja = (ile, nazwa, gr, metoda) => `x${ile || 1} ${tnij(clean(nazwa).replace(/https?:\/\/\S+|[*_~|`[\]]/g, '').trim() || 'Zakup', 70)} [${zl(gr)}]${metoda ? ` [${metoda}]` : ''}`;
// nagłówek sekcji: ### 👤︲Informacje O Użytkowniku:
const sekcja = (ikona, tytul, poziom = 3) => `${'#'.repeat(poziom)} ${S(ikona)}${tytul}`;
// stopka: „logo • © 2026 BεɑchShop™ × Nazwa” albo sama marka (footer: MARKA)
const MARKA = Symbol('marka');
const footerText = (nazwa) => `-# ${e('logo')} • ${SYM.copy} ${rok()} ${brandText()}${nazwa === MARKA ? '' : ` ${SYM.times} ${nazwa}`}`;
// zaczepka na górze + pusta linia + szare „Wybierz… / Kliknij…” (układ KAŻDEGO panelu)
const zaczepka = (tx, ikona, ...srodek) => {
  const dane = srodek.filter(Boolean); // puste wiersze (null / '') pomijamy
  return [quote(tx.body, e(ikona)), '', ...(dane.length ? [...dane, ''] : []), tx.cta ? cta(tx.cta) : null].filter((x) => x !== null).join('\n').trimEnd();
};

// panel z danymi: zaczepka • kreska • dział „### ikonka︲Tytuł:” z wierszami, szarym „Wybierz…” i dużą ikonką z prawej (assets/ikony-paneli/<ikona>.jpg)
// dane = { tytul, wiersze, ikona (duża, domyślnie ta sama co przy zaczepce) }; nie ma ani jednego wiersza → zwykła zaczepka
const uklad = (tx, ikona, ...dzialy) => {
  const pelne = dzialy.map((d) => d && { ...d, wiersze: [].concat(d.wiersze).filter(Boolean) }).filter((d) => d?.wiersze.length);
  if (!pelne.length) return [zaczepka(tx, ikona)];
  return [
    quote(tx.body, e(ikona)),
    ...pelne.flatMap((d, n) => {
      const ostatni = n === pelne.length - 1;
      const tresc = [sekcja(e(d.znak || d.ikona || ikona), `${d.tytul}:`), ...d.wiersze, ...(ostatni && tx.cta ? ['', cta(tx.cta)] : [])].join('\n');
      return ['sep', n ? tresc : { text: tresc, ikona: d.ikona || ikona }];
    }),
  ];
};

// ───────────── banery i duże ikonki ─────────────
// duża ikonka panelu z assets/ikony-paneli (brak pliku = panel bez niej)
function ikonaPanelu(klucz) {
  const plik = klucz && path.join(ROOT, 'assets', 'ikony-paneli', `${klucz}.jpg`);
  return plik && fs.existsSync(plik) ? { url: `attachment://ikona-${klucz}.jpg`, file: new AttachmentBuilder(plik, { name: `ikona-${klucz}.jpg` }) } : null;
}
function bannerOf(klucz) {
  const v = klucz && fill(config.banners[klucz], { rok: rok() });
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const plik = path.join(ROOT, v);
  if (!fs.existsSync(plik)) return null;
  const nazwa = path.basename(plik);
  return { url: `attachment://${nazwa}`, file: new AttachmentBuilder(plik, { name: nazwa }) };
}

// ───────────── komponenty ─────────────
const etykieta = (l, max) => tnij(napis(`${SYM.sep}${String(l).replace(new RegExp(`^\\s*${SYM.sep}\\s*`), '')}`), max);
// opcja menu: z ikoną „🛒︲Etykieta”, a z opisem pod spodem sama etykieta; bez ikony (lista osób, nagród) i w okienku – tekst bez zmian
function opcja(o, wPanelu = true) {
  const tx = o.emoji && wPanelu ? napis : String;
  const opt = { label: o.emoji && wPanelu && !o.description ? etykieta(o.label, 100) : tnij(tx(o.label), 100), value: String(o.value).slice(0, 100) };
  if (o.description) opt.description = tnij(wPanelu ? napis(o.description) : o.description, 100);
  const em = parseEmoji(o.emoji);
  if (em) opt.emoji = em;
  if (o.default) opt.default = true;
  return opt;
}
// menu – max 25 opcji, label/description 100, placeholder 150; placeholder: „🌴︲Wybierz…”
function select(customId, placeholder, opcje, { min, max, emoji = config.menuEmoji } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(tnij(napis(`${S(emoji)}${ciasno(placeholder)}`), 150));
  const lista = opcje.slice(0, 25).map((o) => opcja(o));
  m.addOptions(lista.length ? lista : [{ label: 'Pusto', value: 'none' }]);
  if (min !== undefined) m.setMinValues(min);
  if (max !== undefined) m.setMaxValues(Math.max(1, Math.min(max, lista.length || 1)));
  if (!lista.length) m.setDisabled(true);
  return new ActionRowBuilder().addComponents(m);
}
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(customId, label, emoji, styl = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(STYLE[styl] ?? styl).setLabel(etykieta(label, 80)).setDisabled(Boolean(disabled));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
// wynik na całą szerokość panelu (jak „Zakup został potwierdzony.” na legitkach): wyłączony przycisk rozepchnięty niewidocznymi znakami.
// Z przodu jest ich mało, żeby na telefonie zmieścił się cały tekst, a nie samo „Za…”.
const PUSTY = '\u2800';
function wynik(customId, label, emoji) {
  const przed = PUSTY.repeat(Math.max(1, Math.round((32 - label.length) / 2)));
  return button(customId, label, emoji, 'gray', true).setLabel(tnij(przed + label, 80).padEnd(80, PUSTY));
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(etykieta(label, 80));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));
// przyciski jeden pod drugim – każdy w swoim rzędzie
const stack = (...lista) => lista.filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

// te same klocki, ale wprost w wiadomości (bez ramki z kolorowym paskiem)
const bezRamki = (out) => {
  const dodaj = (...x) => out.push(...x.flat());
  return { addTextDisplayComponents: dodaj, addSeparatorComponents: dodaj, addMediaGalleryComponents: dodaj, addSectionComponents: dodaj, addActionRowComponents: dodaj, addFileComponents: dodaj };
};

// ───────────── PANEL ─────────────
// blocks: string (akapit), { text, thumbnail } (sekcja z miniaturką), { text, ikona } (z dużą ikonką z assets/ikony-paneli), { text, button } (sekcja z przyciskiem obok), { row } (przyciski w środku),
//         { gallery: [url…] } (zdjęcia, np. dowody), { file: { attachment, name } } (plik do pobrania W ŚRODKU ramki – sam trafia do załączników), 'sep' (linia)
// rows: rzędy przycisków i menu pod treścią, 'sep' między nimi = kreska
// top: tekst NAD ramką (np. ping „@Sprzedawca | @klient”) • pod: tekst POD ramką (dopisek) • banner: obrazek na dole
// small: mniejszy nagłówek (domyślnie wtedy, gdy panel nie ma banera ani zdjęć)
// footer: MARKA = sama marka z rokiem • title: null / footer: false = bez nagłówka i stopki (samo „Wybierz z listy…” z menu)
function panel({ title, blocks = [], rows = [], banner = null, footer: nazwaStopki, color = config.color, ephemeral = false, small, mentions, top, pod, frame = true }) {
  const obraz = ephemeral ? null : bannerOf(banner);
  const glowa = title === null ? '' : headerText(title, small ?? !obraz);
  const stopka = nazwaStopki === false ? '' : tekst(footerText(nazwaStopki || title));
  const klocki = [].concat(blocks).filter(Boolean).map((b) => (typeof b === 'string' && b !== 'sep' ? { text: b } : { ...(b === 'sep' ? { sep: true } : b) }));
  // limit 4000 znaków na wiadomość: gdy ktoś wklei ścianę tekstu, skracamy najdłuższy klocek (panel zawsze się wyśle)
  const teksty = klocki.filter((b) => b.text !== undefined);
  for (const b of teksty) b.text = tekst(b.text);
  let nadmiar = glowa.length + stopka.length + (top?.length || 0) + (pod?.length || 0) + teksty.reduce((n, b) => n + b.text.length, 0) - (MAX_TEKSTU - 20);
  while (nadmiar > 0 && teksty.length) {
    const b = teksty.reduce((a, x) => (x.text.length > a.text.length ? x : a));
    const przed = b.text.length;
    b.text = tnij(b.text, Math.max(20, przed - nadmiar));
    nadmiar -= przed - b.text.length;
    if (przed === b.text.length) break;
  }

  const out = [];
  if (top) out.push(wyswietl(top));
  const c = frame ? new ContainerBuilder().setAccentColor(color) : bezRamki(out);
  const files = [];
  const wstaw = (b) => {
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  };
  if (glowa) {
    c.addTextDisplayComponents(wyswietl(glowa));
    if (frame) c.addSeparatorComponents(divider());
  }
  for (const b of klocki) {
    const duza = b.ikona && ikonaPanelu(b.ikona);
    if (duza) {
      b.thumbnail = duza.url;
      files.push(duza.file);
    }
    if (b.sep) c.addSeparatorComponents(divider());
    else if (b.row) c.addActionRowComponents(b.row);
    else if (b.file) {
      c.addFileComponents(new FileBuilder().setURL(`attachment://${b.file.name}`));
      files.push(b.file);
    }
    else if (b.gallery) {
      if (b.gallery.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...b.gallery.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
    } else if (b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
    else if (b.button) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setButtonAccessory(b.button));
    else c.addTextDisplayComponents(wyswietl(b.text));
  }
  const wiersze = rows.flat().filter(Boolean);
  if (wiersze.length) {
    if (frame) c.addSeparatorComponents(divider());
    for (const r of wiersze.slice(0, 9)) r === 'sep' ? c.addSeparatorComponents(divider()) : c.addActionRowComponents(r);
  }
  if (obraz) {
    c.addSeparatorComponents(divider());
    wstaw(obraz);
  }
  if (stopka) {
    if (frame) c.addSeparatorComponents(divider());
    c.addTextDisplayComponents(wyswietl(stopka));
  }
  if (frame) out.push(c);
  if (pod) out.push(wyswietl(tekst(pod)));
  return { components: out, files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}

// odpowiedź prywatna w tym samym stylu: nagłówek, jedno zdanie i stopka
const TYTULY = { ok: 'Gotowe', err: 'Uwaga', info: 'Informacja' };
function notice(tresc, typ = 'info', tytul, rows = []) {
  const ikona = { ok: e('tak'), err: e('nie'), info: e('info') }[typ] || e('info');
  return panel({ title: tytul || TYTULY[typ] || TYTULY.info, blocks: [quote(tresc, ikona)], rows, ephemeral: true, color: KOLORY[typ] ?? config.color });
}
// mały komunikat na kanale („Ticket Przejęty”, „Powiadomienie”…): nagłówek, treść, przyciski i stopka
function info(linie, { title, color = config.color, mentions, footer: stopka = 'Powiadomienie', rows = [], top, banner = null } = {}) {
  return panel({ title: title || stopka, blocks: [[].concat(linie).filter((x) => x !== null && x !== undefined).join('\n')], rows, footer: stopka, color, mentions, top, banner });
}
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });
// po deferReply wiadomość nie ma jeszcze plików – muszą iść razem z treścią
const forReply = (p) => ({ ...forEdit(p), files: p.files || [] });
// edycja bez ponownego wysyłania banera; wiadomość nie ma tego pliku (baner ma już inną nazwę) → druga próba razem z nim
const edytuj = (msg, p) => msg.edit(forEdit(p)).catch((err) => (p.files?.length ? msg.edit({ ...p, attachments: [] }) : Promise.reject(err)));

// ───────────── formularze (okienka) ─────────────
// pole: { id, label, placeholder, style:'paragraph', required, max, min, value, type:'select'|'file'|'user', options:[{label,value,emoji,description}], description }
function pole(q) {
  const l = new LabelBuilder().setLabel(tnij(q.label, 45));
  if (q.description) l.setDescription(tnij(q.description, 100));
  // pliki (screeny, dowody) – Discord sam pokazuje okienko „Dodaj pliki”
  if (q.type === 'file') {
    const f = new FileUploadBuilder().setCustomId(q.id).setRequired(q.required !== false).setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(10, q.maxValues || 5));
    return l.setFileUploadComponent(f);
  }
  if (q.type === 'user') {
    const u = new UserSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz osobę...', 150)).setRequired(q.required !== false);
    if (q.maxValues) u.setMinValues(q.required === false ? 0 : 1).setMaxValues(q.maxValues);
    if (q.value) u.setDefaultUsers([].concat(q.value));
    return l.setUserSelectMenuComponent(u);
  }
  if (q.type === 'select') {
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz z listy...', 150)).setRequired(q.required !== false);
    m.addOptions((q.options || []).slice(0, 25).map((o) => opcja(o, false)));
    if (q.maxValues) m.setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(q.maxValues, (q.options || []).length || 1));
    return l.setStringSelectMenuComponent(m);
  }
  const dlugie = q.style === 'paragraph';
  const max = q.max || (dlugie ? 1000 : 200);
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(dlugie ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.required !== false)
    .setMaxLength(max);
  if (q.min) input.setMinLength(q.min);
  if (q.placeholder) input.setPlaceholder(tnij(q.placeholder, 100));
  const wpisane = String(q.value ?? '').slice(0, max);
  if (wpisane && wpisane.length >= (q.min || 0)) input.setValue(wpisane); // za krótkiej wartości Discord nie przyjmie
  return l.setTextInputComponent(input);
}
const modal = (customId, tytul, pola) =>
  new ModalBuilder()
    .setCustomId(customId)
    .setTitle(tnij(tytul, 45))
    .addLabelComponents(...pola.filter(Boolean).slice(0, 5).map(pole));
// odczyt pola z okienka (tekst albo wybór z menu)
function wartosc(interaction, id) {
  try {
    const v = interaction.fields.getStringSelectValues(id);
    if (v) return v.length > 1 ? v : v[0] ?? '';
  } catch {}
  try {
    return (interaction.fields.getTextInputValue(id) || '').trim();
  } catch {
    return '';
  }
}
// pliki z okienka (FileUpload) → [{ url, name, contentType, size }]
function pliki(interaction, id) {
  try {
    const kolekcja = interaction.fields.getUploadedFiles(id, false);
    return kolekcja ? [...kolekcja.values()].map((a) => ({ url: a.url, name: a.name, contentType: a.contentType, size: a.size })) : [];
  } catch {
    return [];
  }
}
// osoby z okienka (UserSelect) → [id…]
function osoby(interaction, id) {
  try {
    const kolekcja = interaction.fields.getSelectedUsers(id, false);
    return kolekcja ? [...kolekcja.keys()] : [];
  } catch {
    return [];
  }
}

module.exports = {
  V2, EPH, KOLORY, MARKA, e, S, fill, clean, code, pigulki, gruby, kwota, zl, rok, now, ts, tnij, forma, odm, stars, grosze, czas, dzien, dataTxt, naDate, plusDni, poczatekDnia, losowyKod, kodDuzy, trwanie,
  doslownie, reakcja, text, divider, linia, quote, cta, row, li, numery, pozycja, sekcja, zaczepka, uklad, bannerOf,
  select, button, wynik, linkButton, buttons, stack, panel, notice, info, forEdit, forReply, edytuj, modal, wartosc, pliki, osoby,
};
