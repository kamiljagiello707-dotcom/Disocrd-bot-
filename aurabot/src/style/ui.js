// 🔮 Aurabot︲wygląd wiadomości. styl(marka) → komplet klocków w kolorach i ikonkach danego serwera.
// Panel = nagłówek ─ zaczepka i szare „Wybierz…” ─ menu albo przycisk ─ baner ─ stopka, zawsze w tej kolejności.
// JEDYNE miejsce, gdzie powstają wiadomości bota.
const { randomInt } = require('crypto');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, FileBuilder, ActionRowBuilder,
  StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, MessageFlags, ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder, ChannelSelectMenuBuilder, RoleSelectMenuBuilder,
} = require('../lib.js');
const config = require('../config.js');
const grafika = require('../grafika');
const { hexNaLiczbe, paleta } = require('../grafika/kolory.js');
const { ozdob, EMOTKA, jednaEmotka, nazwy } = require('./symbole.js');
const emotki = require('./emotki.js');

const V2 = MessageFlags.IsComponentsV2;
const EPH = V2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x2ecc71, err: 0xff4757 };
const MAX_TEKSTU = 4000; // limit Discorda na wszystkie teksty w jednej wiadomości
const SEP = '︲';

// ───────────── drobiazgi (takie same na każdym serwerze) ─────────────
const S = (ikona) => (ikona ? `${ikona}${SEP}` : '');
const fill = (t, z = {}) => String(t ?? '').replace(/\{(\w+)\}/g, (m, k) => (z[k] !== undefined ? String(z[k]) : m));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').replace(/\s*\n+\s*/g, ' ').trim();
const twarda = (s) => (s.length <= 13 && /^[+\d][\d.,]*[x%]? \D+$/.test(s) ? s.replace(/ /g, '\u00a0') : s); // „50.00 PLN” nie łamie się w połowie
const code = (v) => `\`${twarda(clean(v)) || '—'}\``;
const kwota = (gr) => `${(Number(gr || 0) / 100).toFixed(2)} ${config.currency}`;
const ts = (d, f = 'R') => `<t:${Math.floor(new Date(d).getTime() / 1000)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1).trimEnd()}…` : String(s ?? ''));
const forma = (n, jeden, kilka, wiele) => {
  const a = Math.abs(Math.trunc(n));
  if (a === 1) return jeden;
  return a % 10 >= 2 && a % 10 <= 4 && !(a % 100 >= 12 && a % 100 <= 14) ? kilka : wiele;
};
const odm = (n, ...f) => `${n} ${forma(n, ...f)}`;
const gwiazdki = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
// „12,50 zł” → 1250 (null = zła kwota)
const grosze = (t) => {
  const m = /^\s*(\d{1,3}(?:\s\d{3})+|\d{1,7})(?:[.,](\d{1,2}))?\s*(?:pln|zł|zl)?\s*$/i.exec(String(t ?? ''));
  return m ? Number(m[1].replace(/\s/g, '')) * 100 + Number((m[2] || '0').padEnd(2, '0')) : null;
};
// „24h”, „3d”, „90m”, „2d 12h” → ms (sama liczba = godziny, null = zły zapis)
const czas = (t) => {
  const x = String(t || '').toLowerCase().replace(/\s+/g, '');
  if (/^\d{1,4}$/.test(x)) return Number(x) * 3600e3 || null;
  const k = [...x.matchAll(/(\d{1,5})(min|dni|d|h|m)/g)];
  const ms = k.reduce((s, m) => s + Number(m[1]) * { dni: 1440, d: 1440, h: 60, m: 1, min: 1 }[m[2]] * 60e3, 0);
  return k.map((m) => m[0]).join('') === x && ms > 0 ? ms : null;
};
const trwanie = (ms) => {
  const min = Math.max(1, Math.round(ms / 60e3));
  const [d, h, m] = [Math.floor(min / 1440), Math.floor(min / 60) % 24, min % 60];
  return [d && odm(d, 'dzień', 'dni', 'dni'), h && `${h} h`, !d && m && `${m} min`].filter(Boolean).join(' ');
};
const dzien = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const godzina = (d = new Date()) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', hourCycle: 'h23' }).format(d));
const losowyKod = (n = 8) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('');

// zwykłe emotki w ramce `🔥` – poza kodem, wzmiankami i własnymi emotkami <:x:id>
const GRUPA = new RegExp(`[⭐☆]*⭐[⭐☆]*|(?:${EMOTKA.source})+`, 'gu');
const STALE = /(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>|https?:\/\/\S+)/;
const pozaKodem = (s, fn) => String(s ?? '').split(STALE).map((k, i) => (i % 2 ? k : fn(k))).join('');
const ramki = (s) => pozaKodem(s, (k) => k.replace(GRUPA, (m) => (/^[©®™➜➔»]$/.test(m) ? m : `\`${m}\``)));
const ciasno = (s) => String(s ?? '').replace(/ *︲ */g, SEP);

function emotkaObj(s) {
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s || '');
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return s && EMOTKA.test(s) ? { name: jednaEmotka(s) } : undefined;
}
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const etykieta = (l, max) => tnij(`${SEP}${String(l).replace(/^\s*︲\s*/, '')}`, max);
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(id, label, emoji, kolor = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(id).setStyle(STYLE[kolor]).setLabel(etykieta(label, 80)).setDisabled(Boolean(disabled));
  const em = emotkaObj(emoji);
  return em ? b.setEmoji(em) : b;
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(etykieta(label, 80));
  const em = emotkaObj(emoji);
  return em ? b.setEmoji(em) : b;
}
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));
const stack = (...lista) => lista.filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

// ───────────── formularze ─────────────
// pole: { id, label, placeholder, dlugie, required, max, min, value, description, opcje:[{label,value,emoji}], ile, typ:'osoba' }
function pole(q) {
  const l = new LabelBuilder().setLabel(tnij(q.label, 45));
  if (q.description) l.setDescription(tnij(q.description, 100));
  if (q.typ === 'osoba') return l.setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz osobę...', 150)).setRequired(q.required !== false));
  if (q.opcje) {
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz z listy...', 150)).setRequired(q.required !== false);
    m.addOptions(q.opcje.slice(0, 25).map((o) => ({ label: tnij(o.label, 100), value: String(o.value).slice(0, 100), ...(o.description && { description: tnij(o.description, 100) }), ...(o.default && { default: true }), ...(emotkaObj(o.emoji) && { emoji: emotkaObj(o.emoji) }) })));
    if (q.ile) m.setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(q.ile, q.opcje.length));
    return l.setStringSelectMenuComponent(m);
  }
  const max = q.max || (q.dlugie ? 1000 : 200);
  const t = new TextInputBuilder().setCustomId(q.id).setStyle(q.dlugie ? TextInputStyle.Paragraph : TextInputStyle.Short).setRequired(q.required !== false).setMaxLength(max);
  if (q.min) t.setMinLength(q.min);
  if (q.placeholder) t.setPlaceholder(tnij(q.placeholder, 100));
  const v = String(q.value ?? '').slice(0, max);
  if (v && v.length >= (q.min || 0)) t.setValue(v);
  return l.setTextInputComponent(t);
}
const modal = (id, tytul, pola) => new ModalBuilder().setCustomId(id).setTitle(tnij(tytul, 45)).addLabelComponents(...pola.filter(Boolean).slice(0, 5).map(pole));
function wartosc(i, id) {
  try {
    const f = i.fields.fields.get(id);
    if (!f) return '';
    if (f.values) return f.values.length > 1 ? [...f.values] : f.values[0] ?? '';
    return String(f.value ?? '').trim();
  } catch {
    return '';
  }
}
const osobaZ = (i, id) => { try { return i.fields.getSelectedUsers(id, false)?.first()?.id || null; } catch { return null; } };

const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });
const forReply = (p) => ({ ...forEdit(p), files: p.files || [], attachments: [] });
// zmiana wiadomości: baner idzie razem z nią tylko wtedy, gdy jeszcze go tam nie ma (inny kolor = inna nazwa pliku)
async function zmien(msg, p, rob) {
  const plik = p.files?.[0]?.name;
  const calosc = { ...forEdit(p), files: p.files, attachments: [] };
  if (!plik) return rob(forEdit(p));
  const jest = msg.attachments?.some?.((a) => a.name === plik) || JSON.stringify(msg.components?.map((c) => c.toJSON?.() ?? c) || '').includes(plik);
  return jest ? rob(forEdit(p)).catch((err) => (err.code === 50035 ? rob(calosc) : Promise.reject(err))) : rob(calosc);
}
const edytuj = (msg, p) => zmien(msg, p, (x) => msg.edit(x));
const aktualizuj = (i, p) => zmien(i.message, p, (x) => i.update(x)); // to samo po kliknięciu przycisku na tej wiadomości
// podgląd panelu: to samo, tylko nic nie da się kliknąć (i ID się nie powtarzają)
function martwe(components) {
  let n = 0;
  const idz = (c) => {
    if (c.custom_id) Object.assign(c, { custom_id: `x:${(n += 1)}`, disabled: true });
    [].concat(c.components || [], c.accessory || []).forEach(idz);
    return c;
  };
  return components.map((c) => idz(c.toJSON ? c.toJSON() : c));
}

const wspolne = {
  V2, EPH, KOLORY, S, fill, clean, code, kwota, ts, tnij, forma, odm, gwiazdki, grosze, czas, trwanie, dzien, godzina, losowyKod, divider, button, linkButton, buttons, stack, modal, wartosc, osobaZ, forEdit, forReply, edytuj, aktualizuj, martwe,
};

// ───────────── wygląd jednego serwera ─────────────
const gotowe = new Map();
function styl(m = {}) {
  const marka = { nazwa: config.name, emoji: config.emoji, kolor: config.color, styl: 'kreska', litery: true, tlo: 'poswiata', banery: true, ...Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined && v !== null)) };
  const klucz = JSON.stringify(marka);
  if (gotowe.has(klucz)) return gotowe.get(klucz);
  const kolor = hexNaLiczbe(marka.kolor);
  const pal = paleta(marka.kolor);
  const lit = marka.litery === false ? String : ozdob;
  // ikonka: własna w kolorze serwera, a zanim się wgra – zwykła emotka
  const e = (k) => emotki.daj(pal, k);
  const nazwaMarki = `${marka.nazwa}${config.mark}`;
  // literki w nazwach danych („**Cena:**”), tytułach działów i nazwie serwera; zdania zostają zwykłe
  const ozdobTekst = (s) => pozaKodem(s, (k) => k.replace(/\*\*([^*\n]+):\*\*/g, (_, n) => `**${lit(n)}:**`).replace(/^(#{1,3} )(.+)$/gm, (_, z, t) => z + lit(t)).replaceAll(nazwaMarki, `${lit(marka.nazwa)}${config.mark}`));
  const tekst = (s) => ciasno(ramki(ozdobTekst(s)));
  const wyswietl = (s) => new TextDisplayBuilder().setContent(s);

  const strz = () => e('strzalki');
  const linia = (ikona, t) => `> ${S(ikona)}${String(t).replace(/\n/g, '\n> ')}`;
  const quote = (t, ikona = strz()) => String(t).split('\n').filter((l) => l.trim()).map((l) => linia(ikona, l)).join('\n');
  const cta = (t, ikona = strz()) => `> -# ${S(ikona)}${String(t).replace(/\n/g, '\n> -# ')}`;
  const row = (k, v, ikona = strz()) => `> ${S(ikona)}**${k}:** ${v}`;
  const sekcja = (ikona, t) => `### ${S(ikona)}${t}`;
  const numery = (t, lista) => [linia(strz(), `**${t}:**`), ...lista.map((x, n) => `> -# **${n + 1}.** ${x}`)].join('\n');
  // zaczepka na górze, pusta linia, dane (gdy są), szare wezwanie na dole
  const zaczepka = (gora, ikona, dol, ...srodek) => {
    const dane = srodek.flat().filter(Boolean);
    return [quote(gora, e(ikona)), '', ...(dane.length ? [dane.join('\n'), ''] : []), dol ? cta(dol) : null].filter((x) => x !== null).join('\n').trimEnd();
  };

  const KLEJ = '\u2060';
  const naglowek = (tytul, maly) => {
    const napis = `${nazwaMarki} × ${tytul}`.replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim();
    const spacje = ' '.repeat(Math.max(0, Math.floor(((maly ? 64 : 54) - 3 - napis.length) / 2)));
    return `${maly ? '##' : '#'} \`\`\`${spacje}${[...marka.emoji, SEP].join(KLEJ)}${KLEJ}${lit(napis)}\`\`\``;
  };
  const stopka = (nazwa) => `-# ${jednaEmotka(marka.emoji)} • © ${new Date().getFullYear()} ${nazwaMarki}${nazwa ? ` × ${nazwa}` : ''}`;

  function select(id, placeholder, opcje, { min, max, emoji = marka.emoji, bezPuste } = {}) {
    const x = new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(tnij(`${S(emoji)}${ciasno(placeholder)}`, 150));
    const lista = opcje.filter(Boolean).slice(0, 25).map((o) => {
      const em = emotkaObj(o.emoji);
      return { label: em && !o.description ? etykieta(o.label, 100) : tnij(o.label, 100), value: String(o.value).slice(0, 100), ...(o.description && { description: tnij(o.description, 100) }), ...(em && { emoji: em }), ...(o.default && { default: true }) };
    });
    x.addOptions(lista.length ? lista : [{ label: bezPuste || 'Pusto', value: 'none' }]);
    if (min !== undefined) x.setMinValues(min);
    if (max !== undefined) x.setMaxValues(Math.max(1, Math.min(max, lista.length || 1)));
    if (!lista.length) x.setDisabled(true);
    return new ActionRowBuilder().addComponents(x);
  }
  const wybor = (Klasa) => (id, placeholder, { typy, max, min, mam } = {}) => {
    const x = new Klasa().setCustomId(id).setPlaceholder(tnij(`${S(marka.emoji)}${placeholder}`, 150));
    if (typy) x.setChannelTypes(...typy);
    if (max) x.setMaxValues(max);
    if (min !== undefined) x.setMinValues(min);
    if (mam?.length) (x.setDefaultRoles || x.setDefaultChannels || x.setDefaultUsers).call(x, ...mam);
    return new ActionRowBuilder().addComponents(x);
  };

  // title, blocks: tekst | { text, thumbnail } | { text, button } | { row } | { file } | { gallery } | 'sep'
  // rows: menu i przyciski pod treścią • banner: Buffer PNG (z await ui.baner(...)) • top: ping nad ramką
  function panel({ title, blocks = [], rows = [], banner = null, footer, color = kolor, ephemeral = false, small, mentions, top }) {
    const glowa = title === null ? '' : naglowek(title, small ?? !banner);
    const dol = footer === false ? '' : tekst(stopka(footer || title));
    const klocki = [].concat(blocks).filter(Boolean).map((b) => (typeof b === 'string' && b !== 'sep' ? { text: b } : b === 'sep' ? b : { ...b }));
    const teksty = klocki.filter((b) => b.text !== undefined);
    for (const b of teksty) b.text = tekst(b.text);
    // ktoś wkleił ścianę tekstu → skracamy najdłuższy klocek, żeby panel zawsze się wysłał
    let nadmiar = glowa.length + dol.length + (top?.length || 0) + teksty.reduce((n, b) => n + b.text.length, 0) - (MAX_TEKSTU - 20);
    while (nadmiar > 0 && teksty.length) {
      const b = teksty.reduce((a, x) => (x.text.length > a.text.length ? x : a));
      const bylo = b.text.length;
      b.text = tnij(b.text, Math.max(20, bylo - nadmiar));
      nadmiar -= bylo - b.text.length;
      if (bylo === b.text.length) break;
    }
    const c = new ContainerBuilder().setAccentColor(color);
    const files = [];
    if (glowa) c.addTextDisplayComponents(wyswietl(glowa)).addSeparatorComponents(divider());
    for (const b of klocki) {
      if (b === 'sep') c.addSeparatorComponents(divider());
      else if (b.row) c.addActionRowComponents(b.row);
      else if (b.file) {
        c.addFileComponents(new FileBuilder().setURL(`attachment://${b.file.name}`));
        files.push(b.file);
      } else if (b.gallery) {
        c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...b.gallery.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
      } else if (b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
      else if (b.button) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setButtonAccessory(b.button));
      else c.addTextDisplayComponents(wyswietl(b.text));
    }
    const w = rows.flat().filter(Boolean);
    if (w.length) c.addSeparatorComponents(divider());
    for (const r of w.slice(0, 9)) r === 'sep' ? c.addSeparatorComponents(divider()) : c.addActionRowComponents(r);
    if (banner) {
      c.addSeparatorComponents(divider()).addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${banner.name}`)));
      files.push(banner);
    }
    if (dol) c.addSeparatorComponents(divider()).addTextDisplayComponents(wyswietl(dol));
    return { components: [...(top ? [wyswietl(top)] : []), c], files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
  }
  // baner sekcji w kolorze serwera (null, gdy właściciel wyłączył banery albo rysowanie nie działa)
  async function baner(tytul, ikona) {
    if (marka.banery === false) return null;
    const png = await grafika.baner({ tytul, marka: marka.nazwa, ikona, kolor: marka.kolor, tlo: marka.tlo });
    // nazwa pliku zależy od wyglądu – po zmianie koloru stary baner zostaje podmieniony
    return png ? { attachment: png, name: `aura-${ikona}-${require('crypto').createHash('md5').update(klucz + tytul).digest('hex').slice(0, 8)}.png` } : null;
  }

  const TYT = { ok: 'Gotowe', err: 'Uwaga', info: 'Informacja' };
  const IK = { ok: 'tak', err: 'nie', info: 'info' };
  const notice = (t, typ = 'info', { title, rows = [], ephemeral = true } = {}) => panel({ title: title || TYT[typ], blocks: [quote(t, e(IK[typ]))], rows, ephemeral, color: KOLORY[typ] ?? kolor });
  const info = (linie, { title, rows = [], top, mentions, color, footer, banner } = {}) => panel({ title, blocks: [[].concat(linie).filter((x) => x !== null && x !== undefined).join('\n')], rows, top, mentions, color, footer, banner });

  const ui = {
    ...wspolne, marka, kolor, pal, nazwaMarki, n: nazwy(marka), e, tekst, linia, quote, cta, row, li: (t, i = strz()) => linia(i, t), sekcja, numery, zaczepka, select, panel, baner, notice, info,
    wyborKanalu: wybor(ChannelSelectMenuBuilder), wyborRoli: wybor(RoleSelectMenuBuilder), wyborOsoby: wybor(UserSelectMenuBuilder),
  };
  gotowe.set(klucz, ui);
  if (gotowe.size > 500) gotowe.delete(gotowe.keys().next().value);
  return ui;
}

module.exports = { ...wspolne, styl };
