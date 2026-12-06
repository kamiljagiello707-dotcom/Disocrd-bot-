// ❄️ WinterCode︲system stylu: header(), quote(), cta(), dane(), panel(), notice(), footer() – JEDYNE miejsce, gdzie powstają wiadomości bota
// Układ każdego panelu: NAGŁÓWEK → tekst → BANER → menu / przyciski → STOPKA (separator między każdą częścią)
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  MessageFlags,
} = require('../lib.js');
const config = require('../config.js');
const { SYM, fancyTitle, brandText } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x22c55e, err: 0xef4444, info: config.color };

// ───────────── emotki i drobiazgi ─────────────
const e = (klucz) => config.emojis[klucz] ?? klucz;
// zwykłe emoji z configu sprzed podmiany na własne (do nazw kanałów i placeholderów – tam własne <:x:id> nie działają)
const RAW = { ...config.emojis };
const raw = (klucz) => RAW[klucz] ?? klucz;
const sep = () => SYM.sep;
const rok = () => config.year || new Date().getFullYear();
// wstawki {nazwa} w tekstach z configu
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
// wartość w szarej pigułce `…` (bez psucia backticków)
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const code = (v) => `\`${clean(v) || '—'}\``;
const kwota = (n) => {
  const x = Math.round(Number(n || 0) * 100) / 100;
  return `${Number.isInteger(x) ? x : x.toFixed(2)} ${config.currency}`;
};
const now = () => Math.floor(Date.now() / 1000);
// czas z tekstu: „1d 12h”, „30m”, „2h”, „1tyg” → sekundy (sama liczba = godziny). Zły format → null
const JEDN = { tyg: 604800, w: 604800, dni: 86400, dzien: 86400, d: 86400, godz: 3600, h: 3600, g: 3600, min: 60, m: 60 };
function czasZ(tekst) {
  const s = String(tekst || '').toLowerCase().replace(/ń/g, 'n').replace(/,/g, '.').trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s) * 3600);
  const re = /(\d+(?:\.\d+)?)\s*(tyg|dni|dzien|godz|min|w|d|h|g|m)\b/g;
  let suma = 0;
  let ok = false;
  for (const m of s.matchAll(re)) {
    suma += Number(m[1]) * JEDN[m[2]];
    ok = true;
  }
  return ok && !s.replace(re, '').trim() ? Math.round(suma) : null;
}
// długość słownie (do „co ile”): 604800 → „tydzień”, 172800 → „2 dni”, 43200 → „12 godzin”, 129600 → „1d 12h”
function dlugosc(sek) {
  const n = Math.round(Number(sek) || 0);
  for (const [j, jeden, kilka, wiele] of [[604800, 'tydzień', 'tygodnie', 'tygodni'], [86400, 'dzień', 'dni', 'dni'], [3600, 'godzinę', 'godziny', 'godzin'], [60, 'minutę', 'minuty', 'minut']]) {
    if (n >= j && n % j === 0) return n === j ? jeden : odm(n / j, jeden, kilka, wiele);
  }
  const d = Math.floor(n / 86400);
  const h = Math.floor((n % 86400) / 3600);
  const m = Math.floor((n % 3600) / 60);
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m';
}
const ts = (unix, f = 'R') => `<t:${Math.floor(unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
// odmiana: odm(1,'zamówienie','zamówienia','zamówień') → „1 zamówienie”, 3 → „3 zamówienia”, 5 → „5 zamówień”
const odm = (n, jeden, kilka, wiele) => {
  const a = Math.abs(n);
  const forma = a === 1 ? jeden : a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 10 || a % 100 >= 20) ? kilka : wiele;
  return `${n} ${forma}`;
};
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
// lista w pigułkach w jednej linii: `A` . `B` . `C`
const pigulki = (lista) => lista.map(code).join(' . ');

// zwykłe emoji w ramce `🔥` – poza kodem (custom <:x:id> zostają bez ramki)
const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
// ⭐⭐⭐☆☆ – cała ocena w jednej ramce
const GWIAZDKI_I_EMOTKI = new RegExp(`[⭐☆]*⭐[⭐☆]*|${EMOTKA.source}`, 'gu');
const wRamce = (s) =>
  config.emojiWRamce === false
    ? String(s)
    : String(s)
        .split(/(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>)/)
        .map((kawalek, i) => (i % 2 ? kawalek : kawalek.replace(GWIAZDKI_I_EMOTKI, (m) => (/^[©®™➜]$/.test(m) ? m : `\`${m}\``))))
        .join('');

// emotka → obiekt do przycisków i menu (działa też z własnymi <:x:id> i <a:x:id>)
function parseEmoji(s) {
  if (!s) return undefined;
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(s) ? { name: s } : undefined;
}

// ───────────── klocki tekstu ─────────────
const text = (tresc) => new TextDisplayBuilder().setContent(tnij(wRamce(tresc), 4000));
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

// nagłówek: duży napis w ramce – 1. linia „❄️︲WinterCode™”, spacje spychają „× 𝗧𝗜𝗧𝗨𝗟” do 2. linii
function headerText(title) {
  const h = config.header || {};
  return `# \`\`\`${' '.repeat(h.pad ?? 6)}${config.brandEmoji}${SYM.sep}${brandText()}${SYM.tm}${' '.repeat(h.fill ?? 40)}${SYM.times} ${fancyTitle(title)}\`\`\``;
}
const header = (title) => new TextDisplayBuilder().setContent(headerText(title));

// akapit w cytacie: > emotka︲tekst (kolejne linie też w cytacie)
const quote = (emoji, tresc) => `> ${emoji ? `${emoji}${SYM.sep}` : ''}${String(tresc).replace(/\n/g, '\n> ')}`;
// wezwanie do akcji – osobny cytat, SZARY tekst (-#), zawsze ze strzałką »
const cta = (tresc, emoji = e('arrow')) => `> -# ${emoji}${SYM.sep}${String(tresc).replace(/\n/g, '\n> -# ')}`;
// wiersz danych (bez emotki): > **Etykieta**︲`wartość`
const dane = (etykieta, wartosc) => `> **${etykieta}**${SYM.sep}${wartosc}`;
// wiersz z emotką (logi, małe komunikaty): > emotka︲**Etykieta:** wartość
const row = (emoji, etykieta, wartosc) => quote(emoji, `**${etykieta}:** ${wartosc}`);
// wiersz danych: > 💵︲**Etykieta:** wartość – KAŻDY wiersz ma swoją emotkę (dobraną po etykiecie) i JEDNĄ wartość.
// Nie sklejamy „`100 zł` . `1 zamówienie`” w jednej linii – to są dwa wiersze: Wydał U Nas + Zamówienia.
const IKONY = {
  ping: 'bell', tag: 'pencil', 'id użytkownika': 'search', klient: 'user', 'wydał u nas': 'money', 'wydałeś u nas': 'money', wydał: 'money', zamówienia: 'package',
  'id ticketa': 'list', 'kategoria ticketa': 'ticket', kategoria: 'ticket', paczka: 'package', 'do zapłaty': 'card', status: 'refresh', 'wezwania klienta': 'bell',
  obsługuje: 'support', obsługiwał: 'support', realizował: 'support', metoda: 'card', kwota: 'money', tytuł: 'pencil', cena: 'price', hosting: 'www',
  funkcje: 'puzzle', moduły: 'list', 'czas realizacji': 'time', zrealizowane: 'ok', zamknął: 'lock', powód: 'info', wiadomości: 'chat', otwarty: 'calendar',
  zamknięty: 'time', wezwał: 'bell', 'wezwał cię': 'bell', 'odpisz do': 'time', realizacja: 'calendar', data: 'calendar', 'numer telefonu': 'blik',
  'numer konta': 'przelew', 'e-mail': 'paypal', 'e-mail paypal': 'paypal', 'kod psc': 'psc', odbiorca: 'user', 'adres portfela': 'ltc', 'adres portfela ltc': 'ltc',
  sieć: 'rocket', 'dane do wpłaty': 'info', ranga: 'crown', opinie: 'review',
  zamówienie: 'list', wiadomość: 'chat', ostatnio: 'time',
  serwer: 'discord', 'id serwera': 'search', właściciel: 'crown', członkowie: 'users',
  promocja: 'gift', 'do końca': 'time', rabat: 'price', nagroda: 'gift', uczestnicy: 'users',
  'zrealizowane zamówienia': 'package', 'średnia ocena': 'star', oceny: 'like', 'obsłużone tickety': 'ticket', 'ostatnia realizacja': 'time',
};
const ikonaWiersza = (etykieta) => IKONY[String(etykieta).toLowerCase().replace(/:$/, '').trim()] || 'arrow';
const listRow = (etykieta, wartosc, emoji) => `> ${emoji ? e(emoji) : e(ikonaWiersza(etykieta))}${SYM.sep}**${etykieta}:** ${wartosc}`;
// nagłówek sekcji w tickecie: ## 👤︲Informacje O Kliencie:
const sekcja = (emoji, tytul) => `${config.sekcja || '##'} ${emoji}${SYM.sep}${tytul}`;
// marka w tekście: **WinterCode™**
const marka = () => `**${brandText()}${SYM.tm}**`;
// stopka: [logo] © 2026 WinterCode™ × **Sekcja**
const footerText = (nazwa) => `-# ${e('logo')} ${SYM.copy} ${rok()} ${brandText()}${SYM.tm} ${SYM.times} **${nazwa}**`;
const footer = (nazwa) => text(footerText(nazwa));

// ───────────── banery ─────────────
function bannerOf(klucz) {
  const v = klucz && config.banners[klucz];
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const plik = path.join(ROOT, v);
  if (!fs.existsSync(plik)) return null;
  const nazwa = path.basename(plik);
  return { url: `attachment://${nazwa}`, file: new AttachmentBuilder(plik, { name: nazwa }) };
}

// ───────────── komponenty ─────────────
// etykieta przycisku / opcji menu zawsze z separatorem: „︲Zamów Bota” (emotka idzie osobno jako obiekt)
const etykieta = (l, max) => tnij(`${SYM.sep.trim()}${String(l).replace(new RegExp(`^\\s*${SYM.sep.trim()}\\s*`), '')}`, max);
// placeholder: „❌︲Nie wybrano żadnej opcji”
const placeholder = (p) => tnij(p || config.placeholder, 150);
// menu wyboru – max 25 opcji, label/description max 100, placeholder max 150
function select(customId, ph, opcje, { min, max, disabled } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(placeholder(ph));
  const lista = opcje.slice(0, 25).map((o) => {
    const opt = { label: etykieta(o.label, 100), value: String(o.value).slice(0, 100) };
    if (o.description && config.menuOpisy !== false) opt.description = tnij(o.description, 100);
    const em = parseEmoji(o.emoji);
    if (em) opt.emoji = em;
    if (o.default) opt.default = true;
    return opt;
  });
  m.addOptions(lista.length ? lista : [{ label: etykieta('Brak opcji', 100), value: 'brak' }]);
  if (min !== undefined) m.setMinValues(min);
  if (max !== undefined) m.setMaxValues(Math.min(max, lista.length || 1));
  if (disabled || !lista.length) m.setDisabled(true);
  return new ActionRowBuilder().addComponents(m);
}
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(customId, label, emoji, styl = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(STYLE[styl] ?? styl).setLabel(etykieta(label, 80)).setDisabled(disabled);
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(etykieta(label, 80));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
// max 4 przyciski w rzędzie (smooth)
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 4));
// przyciski jeden pod drugim (ticket, karta paczki – jak w AquaCode)
const stos = (...lista) => lista.filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

// ───────────── PANEL – każda wiadomość bota wygląda tak samo ─────────────
// blocks: tablica – string (akapit/y), { text, thumbnail } (sekcja z miniaturką) albo 'sep' (dodatkowa linia)
function panel({ title, blocks = [], rows = [], banner = null, footer: nazwaStopki, color = config.color, ephemeral = false, mentions, extra = [], media = null }) {
  const c = new ContainerBuilder().setAccentColor(color);
  c.addTextDisplayComponents(header(title));
  c.addSeparatorComponents(divider());
  for (const b of blocks.filter(Boolean)) {
    if (b === 'sep') c.addSeparatorComponents(divider());
    else if (typeof b === 'object' && b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
    else c.addTextDisplayComponents(text(typeof b === 'object' ? b.text : b));
  }
  for (const x of extra) c.addFileComponents(x); // np. transkrypt jako plik
  const files = [];
  // obrazek w treści (captcha, portfolio): { url } albo { name, buffer }
  if (media) {
    const url = media.buffer ? `attachment://${media.name}` : media.url;
    if (url) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(url)));
    if (media.buffer) files.push(new AttachmentBuilder(media.buffer, { name: media.name }));
  }
  const wiersze = rows.filter(Boolean).slice(0, 5);
  const dodajBaner = () => {
    const b = bannerOf(banner);
    if (!b) return;
    c.addSeparatorComponents(divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  };
  const dodajWiersze = () => {
    if (!wiersze.length) return;
    c.addSeparatorComponents(divider());
    for (const r of wiersze) c.addActionRowComponents(r);
  };
  if (config.bannerFirst !== false) {
    dodajBaner();
    dodajWiersze();
  } else {
    dodajWiersze();
    dodajBaner();
  }
  c.addSeparatorComponents(divider());
  c.addTextDisplayComponents(footer(nazwaStopki || title));
  return { components: [c], files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}

// mała odpowiedź (ephemeral): 1 zdanie, bez nagłówka i banera
function notice(tresc, typ = 'info') {
  const ikona = { ok: e('ok'), err: e('no'), info: e('info') }[typ] || e('info'); // własne emotki, nie zwykłe ✅/❌
  const c = new ContainerBuilder().setAccentColor(KOLORY[typ] ?? config.color).addTextDisplayComponents(text(`${ikona}${SYM.sep}${tresc}`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}
// krótka wiadomość na kanale (bez nagłówka i banera, np. „X przejął ticket”)
function info(linie, { color = config.color, mentions } = {}) {
  const c = new ContainerBuilder().setAccentColor(color).addTextDisplayComponents(text([].concat(linie).join('\n')));
  return { components: [c], flags: V2, allowedMentions: mentions || { parse: [] } };
}
// mały komunikat z jednym przyciskiem i stopką (np. „Nikt z zespołu jeszcze Ci nie odpisał?”)
function maly(linie, { rows = [], footer: nazwa, mentions } = {}) {
  const c = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(text([].concat(linie).join('\n')));
  const r = rows.filter(Boolean);
  if (r.length) {
    c.addSeparatorComponents(divider());
    for (const x of r) c.addActionRowComponents(x);
  }
  if (nazwa) {
    c.addSeparatorComponents(divider());
    c.addTextDisplayComponents(footer(nazwa));
  }
  return { components: [c], flags: V2, allowedMentions: mentions || { parse: [] } };
}
// edycja wiadomości bez ponownego wysyłania plików (baner zostaje)
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });
// podmiana całej treści (też obrazków): stare załączniki znikają, nowe pliki wchodzą – nawigacja w prywatnych wiadomościach
const naNowo = (p) => ({ components: p.components, files: p.files || [], attachments: [], flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });

module.exports = {
  ikonaWiersza,
  V2, EPH, KOLORY, e, raw, sep, rok, fill, odm, clean, code, kwota, now, czasZ, dlugosc, ts, tnij, stars, pigulki, wRamce, parseEmoji,
  text, divider, header, headerText, quote, cta, dane, row, listRow, sekcja, marka, footer, footerText, bannerOf,
  placeholder, select, button, linkButton, buttons, stos, panel, notice, info, maly, forEdit, naNowo,
};
