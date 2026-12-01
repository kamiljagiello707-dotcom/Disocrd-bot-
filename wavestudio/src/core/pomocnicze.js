// 🌊 WaveStudio ︲ funkcje pomocnicze (nagłówki, separatory, banery)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ───────────── pomocnicze ─────────────
// każda zwykła emotka w tekście → w ramce `🔥` (poza kodem; custom emotki <:x:id> zostają bez ramki)
const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
const emotkiWRamce = (s) =>
  String(s)
    .split(/(```[\s\S]*?```|`[^`\n]*`)/)
    .map((kawalek, i) => (i % 2 ? kawalek : kawalek.replace(EMOTKA, (e) => `\`${e}\``)))
    .join('');
const text = (c) => new TextDisplayBuilder().setContent(emotkiWRamce(c));
const sep = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
// duży nagłówek: tytuł (#) + blok kodu, spacje z przodu, WIELKIE litery, E → Ɛ
const fancy = (s) => s.toUpperCase().replace(/[EĘ]/g, 'Ɛ').replace(/`/g, 'ˋ');
// smooth: w nagłówku sam tytuł sekcji (logo i nazwa sklepu są już w stopce) – config.naglowek: 'pelny' przywraca stary układ
// wyjątek: tickety, podsumowania i legit check (config.naglowekPelnyDla) zostają z pełnym nagłówkiem, jak wcześniej
const krotkiTytul = (t) => {
  let s = String(t);
  const i = s.indexOf(' × ');
  if (i !== -1 && s.slice(0, i).includes(SHOP)) s = s.slice(i + 3);
  for (const l of [LOGO, OE.logo]) if (l && s.startsWith(l + S)) s = s.slice(l.length + S.length);
  return s.trim();
};
const pelnyNaglowek = (t) =>
  config.naglowek === 'pelny' || [...(config.naglowekPelnyDla || []), ...(config.szablony || []).map((x) => x.nazwa)].includes(krotkiTytul(t)); // + szablony odpowiedzi w tickecie
const tytulSekcji = (t) => (pelnyNaglowek(t) ? String(t) : krotkiTytul(t));
const head = (t) => {
  const tytul = fancy(tytulSekcji(t));
  // pełny nagłówek – stałe wcięcie; krótki tytuł → wcięcie z configu, długi → mniejsze (żeby nie łamał się na dwie linie)
  const wciecie = pelnyNaglowek(t) ? config.headerPad : Math.max(1, Math.min(config.headerPad, 30 - tytul.length));
  return text('# ```' + ' '.repeat(wciecie) + tytul + '```');
};
const foot = (t) => text(`-# ${OE.logo}${S}© ${new Date().getFullYear()} ${SHOP}™ × ${t}`);
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const pad = (n) => String(n).padStart(4, '0');
const now = () => Math.floor(Date.now() / 1000);
const zl = (n) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n);
const ce = (s) => {
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s || '');
  return m ? { id: m[3], name: m[2], animated: !!m[1] } : { name: s };
};
const isId = (s) => /^\d{17,20}$/.test(String(s || ''));

// edycja wiadomości bez ponownego wysyłania banera (Discord trzyma poprzedni plik) – szybciej, bez zacięć
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });

function newContainer(color = config.color) {
  const c = new ContainerBuilder();
  if (color != null) c.setAccentColor(color);
  return c;
}
function notice(msg, ok = false) {
  return { components: [newContainer().addTextDisplayComponents(text(`${ok ? OE.check : OE.x}${S}${msg}`))], flags: EPH, allowedMentions: { parse: [] } };
}
function bannerOf(key) {
  const v = config.banners[key];
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const file = path.join(ROOT, v);
  return fs.existsSync(file) ? { file, name: path.basename(v) } : null;
}
// linia + baner; zwraca pliki do wysłania
function addBanner(c, key) {
  const b = bannerOf(key);
  if (!b) return [];
  c.addSeparatorComponents(sep());
  c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url || `attachment://${b.name}`)));
  return b.file ? [new AttachmentBuilder(b.file, { name: b.name })] : [];
}
// ︲ WSZĘDZIE – w jednym miejscu, żeby nic się nie prześlizgnęło: każdy przycisk i opcja menu zaczyna się od „︲”,
// a placeholder menu od emotki + „︲” (np. „💡︲Wybierz…”). Etykiety, które już mają „︲”, zostają jak są.
const zSep = (l, max) => (typeof l === 'string' && l && !l.startsWith(S) ? `${S}${l}`.slice(0, max) : l);
const zSepPlaceholder = (p) => (typeof p === 'string' && p && !p.includes(S) ? `💡${S}${p}`.slice(0, 150) : p);
if (config.sepWszedzie !== false) {
  const etykietaPrzycisku = ButtonBuilder.prototype.setLabel;
  ButtonBuilder.prototype.setLabel = function (l) {
    return etykietaPrzycisku.call(this, zSep(l, 80));
  };
  const etykietaOpcji = StringSelectMenuOptionBuilder.prototype.setLabel;
  StringSelectMenuOptionBuilder.prototype.setLabel = function (l) {
    return etykietaOpcji.call(this, zSep(l, 100));
  };
  const opcja = (o) => (o instanceof StringSelectMenuOptionBuilder ? o.setLabel(o.data.label) : o && typeof o === 'object' ? { ...o, label: zSep(o.label, 100) } : o);
  for (const m of ['addOptions', 'setOptions']) {
    const org = StringSelectMenuBuilder.prototype[m];
    StringSelectMenuBuilder.prototype[m] = function (...opcje) {
      return org.call(this, ...opcje.flat().map(opcja));
    };
  }
  for (const K of [StringSelectMenuBuilder, UserSelectMenuBuilder]) {
    const org = K.prototype.setPlaceholder;
    K.prototype.setPlaceholder = function (p) {
      return org.call(this, zSepPlaceholder(p));
    };
  }
}

const isSeller = (member) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || config.sellerRoleIds.some((r) => member?.roles?.cache?.has(r));

Object.assign(global, { emotkiWRamce, text, sep, fancy, krotkiTytul, pelnyNaglowek, tytulSekcji, head, foot, clean, pad, now, zl, ce, isId, forEdit, newContainer, notice, bannerOf, addBanner, isSeller });
