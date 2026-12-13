// 🏴‍☠️ PiratShop︲system stylu: header(), quote(), panel(), notice(), footer() – JEDYNE miejsce, gdzie powstają wiadomości bota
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
const { SYM, headerTitle, brandFancy, brandText } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x22c55e, err: 0xef4444, info: config.color };

// ───────────── emotki i drobiazgi ─────────────
const e = (klucz) => config.emojis[klucz] ?? klucz;
// zwykłe emoji z configu sprzed podmiany na własne (do nazw kanałów – tam własne <:x:id> nie działają)
const RAW = { ...config.emojis };
const raw = (klucz) => RAW[klucz] ?? klucz;
const sep = () => SYM.sep;
// separator bez spacji (config.sepTight): „Emotka ︲ Tekst” → „Emotka︲Tekst” – JEDNO miejsce, przez które przechodzi każdy tekst bota
const SEP_RE = new RegExp(`[ \u00a0]*${SYM.sep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ \u00a0]*`, 'g');
const tight = (s) => (config.sepTight ? String(s ?? '').replace(SEP_RE, SYM.sep) : String(s ?? ''));
const rok = () => config.year || new Date().getFullYear();
// wstawki {nazwa} w tekstach z configu
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
// wartość w szarej pigułce `…` (bez psucia backticków)
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const code = (v) => `\`${clean(v) || '—'}\``;
const kwota = (n) => `${Number(n || 0).toFixed(2)} ${config.currency}`;
// kwota z bazy (grosze, liczba całkowita) → „25.00 PLN”
const zl = (gr) => kwota(Number(gr || 0) / 100);
const now = () => Math.floor(Date.now() / 1000);
const ts = (unix, f = 'R') => `<t:${Math.floor(unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
// odmiana: odm(1,'zaproszenie','zaproszenia','zaproszeń') → „1 zaproszenie”, 3 → „3 zaproszenia”, 5 → „5 zaproszeń”
const odm = (n, jeden, kilka, wiele) => {
  const a = Math.abs(n);
  const forma = a === 1 ? jeden : a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 10 || a % 100 >= 20) ? kilka : wiele;
  return `${n} ${forma}`;
};
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
const pasek = (frac, n = 10) => '▰'.repeat(Math.round(Math.max(0, Math.min(1, frac)) * n)) + '▱'.repeat(n - Math.round(Math.max(0, Math.min(1, frac)) * n));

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
// tekst wiadomości: emotki w ramce + limit 4000 znaków (Discord)
const text = (tresc) => new TextDisplayBuilder().setContent(tnij(tight(wRamce(tresc)), 4000));
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

// nagłówek w ramce:
// 'linia' (domyślnie, jak FoxShop) = mała ramka z kodem, napis wyśrodkowany: „      💙 ˈ ꜱᴛɪᴄʜꜱʜᴏᴘ™ × ᴛɪᴄᴋᴇᴛʏ”
// 'duzy' = duży napis w ramce (# ```…```) • 'blok' = emotka w 1. linii, MARKA™ × TYTUŁ w 2.
const szerokosc = (s) => [...String(s)].reduce((a, ch) => a + (/\p{Extended_Pictographic}/u.test(ch) ? 2 : /[\u0300-\u036f\ufe0f\u200d]/.test(ch) ? 0 : 1), 0);
function headerText(title) {
  const h = config.header || {};
  const t = headerTitle(title);
  // 'fality' = **```👤PiratShop × PANEL KLIENTA```** – emotka zależy od panelu (config.header.emojis), bez ™
  if (h.tryb === 'fality') {
    const em = h.emojis?.[String(title ?? '').toLowerCase()] || config.brandEmoji;
    return `**\`\`\`${em}${brandText()} ${SYM.times} ${t}\`\`\`**`;
  }
  if (h.tryb === 'blok') {
    const l1 = `${' '.repeat(h.pad ?? 22)}${config.brandEmoji} ${SYM.sep}`;
    return '```\n' + [l1, `${brandFancy()}  ${SYM.times}  ${t}`].join('\n') + '\n```';
  }
  // 'leaf' (jak LeafShop) = duży napis w ramce, który sam łamie się do 2. linii: „💎︲MARKA™  ×” / „PANƐL  KLIƐNTA”
  if (h.tryb === 'leaf') {
    const gap = ' '.repeat(h.gap ?? 2);
    return `# \`\`\`${config.brandEmoji} ${SYM.sep} ${brandFancy()}${gap}${SYM.times}${gap}${t.split(/\s+/).join(gap)}\`\`\``;
  }
  if (h.tryb === 'duzy') return `# \`\`\`${' '.repeat(h.pad ?? 9)}${config.brandEmoji} ${SYM.sep}${' '.repeat(h.fill ?? 40)}${brandFancy()}  ${SYM.times}  ${t}\`\`\``;
  const napis = `${config.brandEmoji} ${SYM.sep} ${brandFancy()} ${SYM.times} ${t}`;
  const pad = Number.isInteger(h.pad) ? h.pad : Math.max(0, Math.floor(((h.width || 46) - szerokosc(napis)) / 2));
  return '```\n' + ' '.repeat(pad) + napis + '\n```';
}
const header = (title) => new TextDisplayBuilder().setContent(tight(headerText(title)));

// linia w cytacie: > emotka︲tekst (kolejne linie też w cytacie)
const linia = (emoji, tresc) => `> ${emoji ? `${emoji} ${SYM.sep} ` : ''}${String(tresc).replace(/\n/g, '\n> ')}`;
// akapit: config.quoteArrow = każda linia akapitu zaczyna się strzałką (jak „> strzałka︲Wystawiając nam opinię…”)
const quote = (emoji, tresc) =>
  config.quoteArrow
    ? String(tresc)
        .split('\n')
        .map((l) => linia(e('strzalka'), l))
        .join('\n')
    : linia(emoji, tresc);
// wezwanie do akcji – ostatnia linia akapitu (config.ctaGray = szary tekst -#)
const cta = (tresc, emoji = e(config.quoteArrow ? 'strzalka' : 'arrow')) =>
  config.ctaGray === false ? linia(emoji, tresc) : `> -# ${emoji} ${SYM.sep} ${String(tresc).replace(/\n/g, '\n> -# ')}`;
// „Psst…” – mała, szara linia pod akapitem
const psst = (tresc) => `> -# ${e('strzalka')} ${SYM.sep} ${String(tresc).replace(/\n/g, '\n> -# ')}`;
// wiersz danych: > emotka︲**Etykieta:** wartość (własna ikonka, nie strzałka)
const row = (emoji, etykieta, wartosc) => linia(emoji, `**${etykieta}:** ${wartosc}`);
// wiersz listy w tickecie: > - » ˈ **Etykieta:** wartość
const listRow = (etykieta, wartosc) => `> - ${e('arrow')} ${SYM.sep} **${etykieta}:** ${wartosc}`;
// nagłówek sekcji: ## 👤 ˈ Informacje O Użytkowniku:
const sekcja = (emoji, tytul) => `${config.sekcja || '##'} ${emoji} ${SYM.sep} ${tytul}`;
// marka w tekście: **JunglɛExchangɛ™**
const marka = () => `**${brandText()}${SYM.tm}**`;
// stopka: 'fality' = [logo]・PiratShop © 2026 • 'leaf' = [logo] • Marka™ © 2026 (+ „| wystawione przez …”) • 'aqua' = [logo] © 2026 Marka™ × Nazwa Panelu
const footerText = (nazwa, dopisek) =>
  config.footerMode === 'fality'
    ? `${config.footerSmall ? '-# ' : ''}${e('logo')}${SYM.kat}${brandText()} ${SYM.copy} ${rok()}${dopisek ? ` | ${dopisek}` : ''}`
    : config.footerMode === 'leaf'
    ? `${config.footerSmall ? '-# ' : ''}${e('logo')} ${SYM.bullet} ${brandText()}${SYM.tm} ${SYM.copy} ${rok()}${dopisek ? ` | ${dopisek}` : ''}`
    : `${config.footerSmall ? '-# ' : ''}${e('logo')} ${SYM.copy} ${rok()} ${brandText()}${SYM.tm} ${SYM.times} ${nazwa}${dopisek ? ` | ${dopisek}` : ''}`;
const footer = (nazwa, dopisek) => text(footerText(nazwa, dopisek));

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
const etykieta = (l, max) => tnij(tight(`${SYM.sep} ${String(l).replace(new RegExp(`^${SYM.sep}\\s*`), '')}`), max);
// menu wyboru – max 25 opcji, label/description max 100, placeholder max 150
function select(customId, placeholder, opcje, { min, max, disabled } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(tnij(tight(placeholder), 150));
  const lista = opcje.slice(0, 25).map((o) => {
    const opt = { label: o.plain ? tnij(o.label, 100) : etykieta(o.label, 100), value: String(o.value).slice(0, 100) }; // plain = bez „ˈ” (np. nicki)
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
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));

// ───────────── PANEL – każda wiadomość bota wygląda tak samo ─────────────
// blocks: tablica – string (akapit/y), { text, thumbnail } (sekcja z miniaturką), { row } (przyciski w środku) albo 'sep' (linia)
function panel({ title, blocks = [], rows = [], banner = null, footer: nazwaStopki, footerExtra, color = config.color, ephemeral = false, mentions, extra = [] }) {
  const c = new ContainerBuilder().setAccentColor(color);
  c.addTextDisplayComponents(header(title));
  c.addSeparatorComponents(divider());
  for (const b of blocks.filter(Boolean)) {
    if (b === 'sep') c.addSeparatorComponents(divider());
    else if (typeof b === 'object' && b.row) c.addActionRowComponents(b.row);
    else if (typeof b === 'object' && b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
    else c.addTextDisplayComponents(text(typeof b === 'object' ? b.text : b));
  }
  for (const x of extra) c.addFileComponents(x); // np. transkrypt jako plik
  const files = [];
  const wiersze = rows.filter(Boolean);
  if (wiersze.length) {
    c.addSeparatorComponents(divider());
    for (const r of wiersze.slice(0, 5)) c.addActionRowComponents(r);
  }
  const b = bannerOf(banner);
  if (b) {
    c.addSeparatorComponents(divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  }
  c.addSeparatorComponents(divider());
  c.addTextDisplayComponents(footer(nazwaStopki || title, footerExtra));
  return { components: [c], files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}

// mała odpowiedź prywatna jak w FoxShop: jedna linia „❌ ˈ Najpierw **zrób X**”, kolor paska = typ (bez nagłówka, banera i stopki)
function notice(tresc, typ = 'info') {
  const ikona = { ok: e('ok'), err: e('no'), info: e('info') }[typ] || e('info');
  const c = new ContainerBuilder().setAccentColor(KOLORY[typ] ?? config.color).addTextDisplayComponents(text(`${ikona} ${SYM.sep} ${tresc}`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}
// krótka wiadomość na kanale (bez nagłówka i banera, np. „X przejął ticket”) + stopka
function info(linie, { color = config.color, mentions, footer: stopka = 'Powiadomienie' } = {}) {
  const c = new ContainerBuilder().setAccentColor(color).addTextDisplayComponents(text([].concat(linie).join('\n')));
  c.addSeparatorComponents(divider()).addTextDisplayComponents(footer(stopka));
  return { components: [c], flags: V2, allowedMentions: mentions || { parse: [] } };
}
// mała odpowiedź prywatna z menu/przyciskiem (bez nagłówka i stopki), np. „Wybierz sprzedawcę z listy poniżej!” + menu
function mini(linie, rows = [], { color = config.color, ephemeral = true } = {}) {
  const c = new ContainerBuilder().setAccentColor(color).addTextDisplayComponents(text([].concat(linie).join('\n')));
  for (const r of rows.filter(Boolean).slice(0, 5)) c.addActionRowComponents(r);
  return { components: [c], flags: ephemeral ? EPH : V2, allowedMentions: { parse: [] } };
}
// edycja wiadomości bez ponownego wysyłania plików (baner zostaje)
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });

module.exports = {
  V2, EPH, KOLORY, e, raw, sep, tight, rok, fill, odm, clean, code, kwota, zl, now, ts, tnij, stars, pasek, wRamce, parseEmoji,
  text, divider, header, headerText, linia, quote, cta, psst, row, listRow, sekcja, marka, footer, footerText, bannerOf,
  select, button, linkButton, buttons, panel, notice, info, mini, forEdit,
};
