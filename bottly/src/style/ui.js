// JEDYNE miejsce, które buduje wygląd (Components V2, styl BearShop™).
// Moduły składają wiadomości tylko z tych klocków.
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder,
  MediaGalleryBuilder, MediaGalleryItemBuilder, FileBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  UserSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, LabelBuilder, AttachmentBuilder, MessageFlags,
} = require('discord.js');
const config = require('../config');
const { e, eo } = require('../emojis');

const SEP = 'ˈ';
const M = config.marka;
const BANERY = path.join(__dirname, '..', '..', 'assets', 'banery');
const MAX_TEKST = 4000;

// ─── Obróbka tekstu ─────────────────────────────────────────
const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}️?|[\u{1F3FB}-\u{1F3FF}])*|[\u{1F1E6}-\u{1F1FF}]{2}|[0-9#*]️?⃣/gu;
const BMP_EMOJI = new Set([0x231a, 0x231b, 0x23f0, 0x23f3, 0x2b50, 0x2b55, 0x2b1b, 0x2b1c, 0x2934, 0x2935, 0x3030, 0x303d]);
const ZNACZNIK = '\u0001';

function czyEmoji(seq) {
  const cp = seq.codePointAt(0);
  if (seq.includes('⃣') || seq.includes('️')) return true;
  if (cp >= 0x1f000) return true;
  if (cp >= 0x2600 && cp <= 0x27bf) return true;
  return BMP_EMOJI.has(cp);
}

/**
 * Każdy TextDisplay przechodzi tędy:
 * 1) zwykłe emoji → w ramkę `🔥`, 2) po każdej emotce dokleja ˈ, 3) tnie do 4000 znaków.
 */
function obrob(src, { sep = true } = {}) {
  const czesci = String(src ?? '').split(/(```[\s\S]*?```|`[^`\n]*`)/);
  let out = czesci
    .map((p, i) => (i % 2 ? p : p.replace(EMOJI_RE, (m) => (czyEmoji(m) ? `\`${m}\`${ZNACZNIK}` : m))))
    .join('');
  if (sep) out = out.replace(/(<a?:\w+:\d+>|\u0001) ?(?=[^\sˈ])/g, `$1 ${SEP} `);
  out = out.split(ZNACZNIK).join('');
  return out.length > MAX_TEKST ? `${out.slice(0, MAX_TEKST - 1)}…` : out;
}

function text(tresc, opcje) {
  return new TextDisplayBuilder().setContent(obrob(tresc, opcje));
}

// ─── Drobne formatery ───────────────────────────────────────
const code = (v) => {
  const s = String(v ?? '').replace(/`/g, 'ʼ').replace(/\s*\n+\s*/g, ' • ').trim();
  return `\`${s || '-'}\``;
};
const zl = (grosze) => `${(Math.round(Number(grosze) || 0) / 100).toFixed(2)} ${M.waluta}`;
const ts = (d, f = 'R') => {
  const n = d instanceof Date ? d.getTime() : Number(d);
  const s = n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
  return `<t:${s}:${f}>`;
};
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
const pasek = (krok, ile, dl = 10) => {
  const pelne = ile > 0 ? Math.round((Math.min(krok, ile) / ile) * dl) : 0;
  return '▰'.repeat(pelne) + '▱'.repeat(dl - pelne);
};
const lista = (arr) => arr.map(code).join(' . ');
const tytulDuzy = (t) => String(t).toUpperCase().split(/\s+/).join('  ');

// ─── Linie treści ───────────────────────────────────────────
const quote = (tresc, ikona) => `> ${ikona ? `${e(ikona)} ${SEP} ` : ''}${tresc}`;
const etykieta = (l) => `**${l}${/[?!:]$/.test(l) ? '' : ':'}**`;
const row = (l, wartosc, ikona = 'arrow') => `> ${e(ikona)} ${SEP} ${etykieta(l)} ${wartosc}`;
const li = (tresc) => `> - ${e('arrow')} ${SEP} ${tresc}`;
const liRow = (l, wartosc) => li(`${etykieta(l)} ${wartosc}`);
const cta = (tresc) => `> -# ${e('arrow')} ${SEP} ${tresc}`;
const sekcja = (tytul, ikona) => `### ${e(ikona)} ${SEP} ${tytul}:`;

function naglowek(tytul, { small = false, emoji = M.emoji } = {}) {
  const marka = M.nazwa.toUpperCase();
  return small
    ? `\`\`\`${emoji} ${SEP} ${marka} × ${String(tytul).toUpperCase()}\`\`\``
    : `# \`\`\`${emoji} ${SEP} ${marka}  ×  ${tytulDuzy(tytul)}\`\`\``;
}

const stopka = (nazwa) => `-# ${e('logo')} © ${new Date().getFullYear()} ${M.stylizowana} × ${nazwa}`;

// ─── Interakcje ─────────────────────────────────────────────
function select(customId, placeholder, opcje, { min, max, disabled } = {}) {
  const s = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(`${M.emoji} ${SEP} ${placeholder}`.slice(0, 150))
    .addOptions(
      opcje.slice(0, 25).map((o) => ({
        label: `${SEP} ${o.label}`.slice(0, 100),
        value: String(o.value),
        ...(o.description ? { description: o.description.slice(0, 100) } : {}),
        ...(o.ikona ? { emoji: eo(o.ikona) } : {}),
        ...(o.default ? { default: true } : {}),
      })),
    );
  if (min != null) s.setMinValues(min);
  if (max != null) s.setMaxValues(max);
  if (disabled) s.setDisabled(true);
  return s;
}

function userSelect(customId, placeholder, { max = 1 } = {}) {
  return new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(`${M.emoji} ${SEP} ${placeholder}`).setMinValues(1).setMaxValues(max);
}

const STYLE = { Primary: ButtonStyle.Primary, Secondary: ButtonStyle.Secondary, Success: ButtonStyle.Success, Danger: ButtonStyle.Danger };

function button(customId, label, ikona, styl = 'Secondary', { disabled, url } = {}) {
  const b = new ButtonBuilder().setLabel(`${SEP} ${label}`.slice(0, 80));
  if (url) b.setStyle(ButtonStyle.Link).setURL(url);
  else b.setCustomId(customId).setStyle(STYLE[styl] ?? ButtonStyle.Secondary);
  if (ikona) b.setEmoji(eo(ikona));
  if (disabled) b.setDisabled(true);
  return b;
}

const stack = (...przyciski) => przyciski.flat().filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

function doRzedu(x) {
  if (x instanceof ActionRowBuilder) return x;
  return new ActionRowBuilder().addComponents(...(Array.isArray(x) ? x : [x]));
}

// ─── Wiadomości ─────────────────────────────────────────────
function plikBanera(klucz) {
  if (!klucz) return null;
  const p = path.join(BANERY, `${klucz}.png`);
  return fs.existsSync(p) ? p : null;
}

/**
 * ui.panel({ title, blocks, rows, banner, footer, color, ephemeral, small, top, mentions })
 * blocks: string | 'sep' | { row: [...] } | { text, thumbnail } | { plik: 'nazwa.html' } (+ files: [AttachmentBuilder])
 */
function panel({ title, blocks = [], rows = [], banner, footer, color, ephemeral = false, small = false, top, mentions, emoji, files: dodatkowe = [] } = {}) {
  const kontener = new ContainerBuilder().setAccentColor(color ?? M.kolor);
  const teksty = [];
  const files = [...dodatkowe];
  const czesci = [];

  const nowyTekst = (t, o) => {
    const td = text(t, o);
    teksty.push(td);
    return td;
  };

  if (title) czesci.push([{ td: nowyTekst(naglowek(title, { small, emoji })) }]);

  // treść – kolejne stringi sklejamy w jeden TextDisplay
  let biezaca = [];
  let bufor = [];
  const zrzuc = () => {
    if (bufor.length) biezaca.push({ td: nowyTekst(bufor.join('\n')) });
    bufor = [];
  };
  for (const b of [].concat(blocks).filter((x) => x != null && x !== false && x !== '')) {
    if (b === 'sep') {
      zrzuc();
      if (biezaca.length) czesci.push(biezaca);
      biezaca = [];
    } else if (typeof b === 'string') bufor.push(b);
    else if (b.row) {
      zrzuc();
      biezaca.push({ row: doRzedu(b.row) });
    } else if (b.plik) {
      zrzuc();
      biezaca.push({ file: new FileBuilder().setURL(`attachment://${b.plik}`) });
    } else if (b.text) {
      zrzuc();
      const s = new SectionBuilder().addTextDisplayComponents(nowyTekst(b.text));
      if (b.thumbnail) s.setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail));
      else if (b.button) s.setButtonAccessory(b.button);
      biezaca.push({ section: s });
    }
  }
  zrzuc();
  if (biezaca.length) czesci.push(biezaca);

  const rzedy = [].concat(rows).filter(Boolean).map(doRzedu);
  if (rzedy.length) czesci.push(rzedy.map((r) => ({ row: r })));

  const plik = plikBanera(banner);
  if (plik) {
    const nazwa = `baner-${banner}.png`;
    files.push(new AttachmentBuilder(plik, { name: nazwa }));
    czesci.push([{ gallery: new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${nazwa}`)) }]);
  }

  if (footer) czesci.push([{ td: nowyTekst(stopka(footer), { sep: false }) }]);

  // limit 4000 znaków na całą wiadomość – tniemy najdłuższy tekst
  const topTd = top ? text(top) : null;
  let suma = teksty.reduce((a, t) => a + t.data.content.length, 0) + (topTd ? topTd.data.content.length : 0);
  while (suma > MAX_TEKST) {
    const naj = teksty.reduce((a, t) => (t.data.content.length > a.data.content.length ? t : a));
    const nowa = Math.max(50, naj.data.content.length - (suma - MAX_TEKST) - 2);
    if (nowa >= naj.data.content.length) break;
    suma -= naj.data.content.length - nowa - 1;
    naj.setContent(`${naj.data.content.slice(0, nowa)}…`);
  }

  czesci.forEach((cz, i) => {
    if (i > 0) kontener.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    for (const k of cz) {
      if (k.td) kontener.addTextDisplayComponents(k.td);
      else if (k.row) kontener.addActionRowComponents(k.row);
      else if (k.section) kontener.addSectionComponents(k.section);
      else if (k.gallery) kontener.addMediaGalleryComponents(k.gallery);
      else if (k.file) kontener.addFileComponents(k.file);
    }
  });

  const components = topTd ? [topTd, kontener] : [kontener];
  return {
    components,
    files,
    flags: MessageFlags.IsComponentsV2 | (ephemeral ? MessageFlags.Ephemeral : 0),
    allowedMentions: mentions ?? { parse: [] },
  };
}

/** Mała prywatna odpowiedź – 1 zdanie. */
function notice(tresc, typ = 'info', tytul) {
  const kolor = typ === 'ok' ? M.kolorOk : typ === 'err' ? M.kolorErr : M.kolor;
  return panel({ title: tytul, small: true, blocks: [quote(tresc, typ === 'ok' ? 'ok' : typ === 'err' ? 'err' : 'info')], color: kolor, ephemeral: true });
}

/** „Mały komunikat” bez nagłówka i banera (np. w tickecie). */
function info(linie, { rows, top, footer, mentions, color, ephemeral = false } = {}) {
  return panel({ blocks: [].concat(linie), rows, top, footer, mentions, color, ephemeral });
}

/** Modal: pola tekstowe + select / user select (LabelBuilder). */
function modal(customId, tytul, pola) {
  const m = new ModalBuilder().setCustomId(customId).setTitle(String(tytul).slice(0, 45));
  for (const p of pola.slice(0, 5)) {
    const label = new LabelBuilder().setLabel(p.label.slice(0, 45));
    if (p.opis) label.setDescription(p.opis.slice(0, 100));
    if (p.typ === 'select') {
      const s = new StringSelectMenuBuilder()
        .setCustomId(p.id)
        .setPlaceholder(`${M.emoji} ${SEP} ${p.placeholder || 'Wybierz...'}`.slice(0, 150))
        .setRequired(p.wymagane !== false)
        .addOptions(
          p.opcje.slice(0, 25).map((o) => ({
            label: `${SEP} ${o.label}`.slice(0, 100),
            value: String(o.value),
            ...(o.description ? { description: o.description.slice(0, 100) } : {}),
            ...(o.ikona ? { emoji: eo(o.ikona) } : {}),
            ...(o.default ? { default: true } : {}),
          })),
        );
      label.setStringSelectMenuComponent(s);
    } else if (p.typ === 'user') {
      label.setUserSelectMenuComponent(
        new UserSelectMenuBuilder().setCustomId(p.id).setPlaceholder(`${M.emoji} ${SEP} ${p.placeholder || 'Wybierz osobę...'}`).setRequired(p.wymagane !== false).setMaxValues(1),
      );
    } else {
      const t = new TextInputBuilder()
        .setCustomId(p.id)
        .setStyle(p.styl === 'dlugi' ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(p.wymagane !== false)
        .setMaxLength(p.max || (p.styl === 'dlugi' ? 1000 : 100));
      if (p.placeholder) t.setPlaceholder(p.placeholder.slice(0, 100));
      if (p.min) t.setMinLength(p.min);
      if (p.wartosc) t.setValue(String(p.wartosc).slice(0, p.max || 4000));
      label.setTextInputComponent(t);
    }
    m.addLabelComponents(label);
  }
  return m;
}

/** Payload do edycji istniejącej wiadomości (bez plików i bez Ephemeral – baner zostaje). */
function doEdycji(payload) {
  const { files, flags, ...reszta } = payload;
  return { ...reszta, flags: MessageFlags.IsComponentsV2 };
}

module.exports = {
  SEP, obrob, text, code, zl, ts, stars, pasek, lista, quote, row, li, liRow, cta, sekcja, naglowek, stopka,
  select, userSelect, button, stack, panel, notice, info, modal, doEdycji, plikBanera, e, eo,
};
