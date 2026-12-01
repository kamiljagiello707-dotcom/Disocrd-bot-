// 🌊 WaveStudio ︲ Generator emotek (tylko administracja): emotki w stylu bota – ikona + metaliczny gradient w wybranym kolorze
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// szukaj ikony (po polsku albo angielsku) → galeria → wybór → kolor → wgraj na serwer / do bota / pobierz PNG
// przemaluj obrazek → ten sam styl z Twojego PNG/JPG • zestaw do bota → komplet emotek w ZIP (pod /emotki wgraj)
// Ikony: Phosphor Icons (MIT, src/dane/ikony.json) • rysowanie: resvg (WebAssembly, src/core/resvg.js) – hosting nic nie instaluje

const GEN = () => ({
  domyslny: 'bialy',
  prefiks: '',
  kolory: {
    bialy: { nazwa: 'Biały (WaveStudio)', emoji: '⚪', gradient: ['#FFFFFF', '#F4F4F5', '#E2E2E8', '#9696A0'] },
    fiolet: { nazwa: 'Fioletowy', emoji: '🟣', gradient: ['#F3EFFF', '#C3A9FA', '#8A5FE4', '#3E1985'] },
    niebieski: { nazwa: 'Niebieski', emoji: '🔵', gradient: ['#EFF6FF', '#93C5FD', '#3B82F6', '#1E3A8A'] },
    czerwony: { nazwa: 'Czerwony', emoji: '🔴', gradient: ['#FEF2F2', '#FCA5A5', '#E11D2E', '#7F1D1D'] },
    zielony: { nazwa: 'Zielony', emoji: '🟢', gradient: ['#F0FDF4', '#86EFAC', '#22C55E', '#14532D'] },
    zloty: { nazwa: 'Złoty', emoji: '🟡', gradient: ['#FFFBEB', '#FDE68A', '#F5B700', '#78350F'] },
    pomaranczowy: { nazwa: 'Pomarańczowy', emoji: '🟠', gradient: ['#FFF7ED', '#FDBA74', '#FF7A00', '#7C2D12'] },
    rozowy: { nazwa: 'Różowy', emoji: '🌸', gradient: ['#FDF2F8', '#F9A8D4', '#EC4899', '#831843'] },
    srebrny: { nazwa: 'Srebrny', emoji: '🩶', gradient: ['#FFFFFF', '#E4E4E7', '#A1A1AA', '#3F3F46'] },
  },
  ...config.generatorEmotek,
});

// ── biblioteka ikon (ładowana przy pierwszym użyciu) ──
let IKONY = null;
const ikony = () => (IKONY ||= JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dane', 'ikony.json'), 'utf8')));

// ── silnik rysowania (resvg w WebAssembly, ładowany raz) ──
let silnikP = null;
function silnik() {
  silnikP ||= (async () => {
    const r = require('../core/resvg.js');
    await r.initWasm(fs.readFileSync(path.join(__dirname, '..', 'core', 'resvg_bg.wasm')));
    return r;
  })();
  return silnikP;
}
async function naPng(svg) {
  const r = await silnik();
  return Buffer.from(new r.Resvg(svg).render().asPng());
}

// ── kolory: gotowe palety albo własny hex (#8B5CF6 → jasny, pół-jasny, kolor, ciemny) ──
const zHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const naHex = (rgb) => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const miesz = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const poprawnyHex = (h) => /^#?[0-9a-f]{6}$/i.test(String(h || '').trim());
function paletaZHex(h) {
  const c = zHex(`#${String(h).trim().replace('#', '')}`);
  return [naHex(miesz(c, [255, 255, 255], 0.92)), naHex(miesz(c, [255, 255, 255], 0.5)), naHex(c), naHex(miesz(c, [0, 0, 0], 0.6))];
}
const gradient = (kolor, hex) => (poprawnyHex(hex) ? paletaZHex(hex) : (GEN().kolory[kolor] || GEN().kolory[GEN().domyslny] || Object.values(GEN().kolory)[0]).gradient);
const nazwaKoloru = (kolor, hex) => (poprawnyHex(hex) ? `#${String(hex).trim().replace('#', '').toUpperCase()}` : GEN().kolory[kolor]?.nazwa || kolor);

// ── rysowanie: ikona z biblioteki ──
function svgIkony(nazwa, g, rozmiar = 128) {
  const ik = ikony()[nazwa];
  if (!ik) return null;
  return (
    `<svg width="${rozmiar}" height="${rozmiar}" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><linearGradient id="g" x1="0" y1="20" x2="0" y2="236" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${g[0]}"/><stop offset="0.38" stop-color="${g[1]}"/><stop offset="0.7" stop-color="${g[2]}"/><stop offset="1" stop-color="${g[3]}"/>` +
    `</linearGradient></defs><g fill="url(#g)">${ik.s}</g></svg>`
  );
}
const rysujIkone = async (nazwa, kolor, hex, rozmiar = 128) => naPng(svgIkony(nazwa, gradient(kolor, hex), rozmiar));

// ── rysowanie: przemalowanie obrazka (odcienie szarości → gradient koloru, przezroczystość zostaje) ──
function typObrazka(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.slice(0, 3).toString() === 'GIF') return 'image/gif';
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}
async function przemalujObrazek(buf, kolor, hex) {
  const mime = typObrazka(buf);
  if (!mime) throw new Error('to nie jest PNG / JPG / GIF / WEBP');
  const g = gradient(kolor, hex).map((h) => zHex(h).map((v) => v / 255));
  const tab = (i) => [g[3], g[2], g[1], g[0]].map((c) => c[i].toFixed(3)).join(' '); // ciemne piksele → ciemny kolor, jasne → jasny
  return naPng(
    `<svg width="128" height="128" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">` +
      `<defs><filter id="f" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>` +
      `<feComponentTransfer><feFuncR type="table" tableValues="${tab(0)}"/><feFuncG type="table" tableValues="${tab(1)}"/><feFuncB type="table" tableValues="${tab(2)}"/></feComponentTransfer>` +
      `</filter></defs><image width="128" height="128" preserveAspectRatio="xMidYMid meet" filter="url(#f)" xlink:href="data:${mime};base64,${buf.toString('base64')}"/></svg>`,
  );
}

// ── wyszukiwanie: polskie słowa → angielskie nazwy i tagi ikon ──
const bezOgonkow = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => 'acelnoszz'['ąćęłńóśźż'.indexOf(c)]);
const SLOWNIK = {
  koszyk: ['basket', 'shopping-cart'], sklep: ['storefront', 'shopping-cart', 'basket'], zakupy: ['shopping-bag', 'shopping-cart'], torba: ['shopping-bag', 'bag'],
  kasa: ['money', 'coins', 'cash-register'], pieniadze: ['money', 'coins'], hajs: ['money', 'coins'], moneta: ['coin'], monety: ['coins'], portfel: ['wallet'],
  karta: ['credit-card', 'cardholder'], platnosc: ['credit-card', 'money', 'wallet'], platnosci: ['credit-card', 'wallet'], przelew: ['bank', 'arrows-left-right'],
  bank: ['bank'], cena: ['tag', 'currency-dollar'], cennik: ['tag', 'receipt', 'list-dashes'], rachunek: ['receipt'], paragon: ['receipt'], rabat: ['percent', 'tag'],
  promocja: ['percent', 'seal-percent'], znizka: ['percent', 'seal-percent'], kod: ['ticket', 'code', 'tag'], krypto: ['currency-btc', 'currency-eth'],
  bitcoin: ['currency-btc'], euro: ['currency-eur'], dolar: ['currency-dollar'], paypal: ['paypal-logo'], kalkulator: ['calculator'], procent: ['percent'],
  serce: ['heart', 'heart-straight'], milosc: ['heart'], gwiazda: ['star'], gwiazdka: ['star'], ocena: ['star', 'star-half'], opinia: ['chat-centered-text', 'star', 'note-pencil'],
  opinie: ['chat-centered-text', 'star', 'note-pencil'], recenzja: ['star', 'chat-centered-text'], ticket: ['ticket'], bilet: ['ticket'], zgloszenie: ['ticket', 'envelope-open'], kupon: ['ticket', 'tag'],
  klodka: ['lock'], zamek: ['lock'], otwarte: ['lock-open'], otwarta: ['lock-open'], tarcza: ['shield', 'shield-check'], ochrona: ['shield', 'shield-check'], bezpieczenstwo: ['shield-check', 'lock'],
  weryfikacja: ['seal-check', 'shield-check', 'check-circle'], legit: ['seal-check', 'check-circle'], ok: ['check', 'check-circle'], tak: ['check'], nie: ['x', 'x-circle'],
  krzyzyk: ['x', 'x-circle'], zakaz: ['prohibit'], ban: ['prohibit', 'gavel', 'hammer'], mlotek: ['hammer', 'gavel'], blacklista: ['prohibit', 'skull', 'list'],
  oszust: ['skull', 'detective'], uwaga: ['warning', 'warning-circle'], ostrzezenie: ['warning'], blad: ['warning-circle', 'bug'],
  osoba: ['user', 'user-circle'], uzytkownik: ['user'], klient: ['user', 'user-circle'], ludzie: ['users', 'users-three'], zespol: ['users-three', 'users'], ekipa: ['users-three'],
  kadra: ['users-three', 'identification-card'], admin: ['crown', 'shield-star', 'user-gear'], wlasciciel: ['crown'], korona: ['crown', 'crown-simple'], vip: ['crown', 'diamond'],
  moderator: ['shield-star', 'gavel'], rekrutacja: ['briefcase', 'user-plus'], praca: ['briefcase'], dodaj: ['plus', 'plus-circle', 'user-plus'], minus: ['minus', 'minus-circle'],
  informacja: ['info'], pytanie: ['question'], pytajnik: ['question'], pomoc: ['lifebuoy', 'question', 'headset'], support: ['headset', 'lifebuoy'], sluchawki: ['headset', 'headphones'],
  czat: ['chat-circle-dots', 'chats'], wiadomosc: ['chat-circle', 'envelope'], wiadomosci: ['chats', 'envelope'], poczta: ['envelope'], mail: ['envelope', 'at'],
  wyslij: ['paper-plane-tilt', 'paper-plane-right'], ogloszenie: ['megaphone', 'megaphone-simple'], ogloszenia: ['megaphone'], megafon: ['megaphone'], dzwonek: ['bell', 'bell-ringing'],
  powiadomienie: ['bell-ringing', 'bell'], prezent: ['gift'], nagroda: ['gift', 'trophy', 'medal'], konkurs: ['gift', 'confetti', 'trophy'], giveaway: ['gift', 'confetti'],
  puchar: ['trophy'], trofeum: ['trophy'], medal: ['medal'], konfetti: ['confetti'], impreza: ['confetti', 'balloon'], drop: ['gift', 'package', 'parachute'], dropy: ['gift', 'package', 'parachute'],
  kalendarz: ['calendar', 'calendar-blank', 'calendar-check'], data: ['calendar'], zegar: ['clock', 'alarm'], czas: ['clock', 'hourglass', 'timer'], klepsydra: ['hourglass'], stoper: ['timer'],
  statystyki: ['chart-bar', 'chart-line-up', 'chart-pie'], wykres: ['chart-bar', 'chart-line'], ranking: ['ranking', 'trophy', 'chart-bar'], licznik: ['hash', 'counter'],
  ustawienia: ['gear', 'gear-six', 'sliders'], konfiguracja: ['gear', 'wrench'], narzedzia: ['wrench', 'toolbox', 'hammer'], klucz: ['key'],
  lupa: ['magnifying-glass'], szukaj: ['magnifying-glass'], olowek: ['pencil', 'pencil-simple'], edycja: ['pencil-simple', 'note-pencil'], notatka: ['note', 'note-pencil', 'notepad'],
  dokument: ['file-text', 'article'], plik: ['file', 'file-text'], folder: ['folder', 'folder-open'], lista: ['list', 'list-checks', 'clipboard-text'], regulamin: ['scroll', 'book-open', 'gavel'],
  zwoj: ['scroll'], ksiazka: ['book', 'book-open'], faq: ['question', 'chat-centered-dots'], link: ['link', 'link-simple'], pinezka: ['push-pin'], pin: ['push-pin', 'map-pin'],
  lokalizacja: ['map-pin'], mapa: ['map-trifold'], swiat: ['globe'], strona: ['globe', 'browser'], www: ['globe', 'browser'],
  paczka: ['package', 'cube'], dostawa: ['truck', 'package'], wysylka: ['truck', 'package', 'paper-plane-tilt'], magazyn: ['warehouse', 'package'], pudelko: ['package', 'cube'],
  bot: ['robot'], robot: ['robot'], discord: ['discord-logo'], ai: ['robot', 'brain', 'sparkle'], mozg: ['brain'], programowanie: ['code', 'terminal-window', 'brackets-curly'],
  komputer: ['desktop', 'laptop', 'monitor'], laptop: ['laptop'], telefon: ['device-mobile', 'phone'], serwer: ['hard-drives', 'cloud'], hosting: ['cloud', 'hard-drives'], chmura: ['cloud'], baza: ['database'],
  grafika: ['paint-brush', 'palette', 'pen-nib'], design: ['palette', 'pen-nib'], paleta: ['palette'], pedzel: ['paint-brush'], kolor: ['palette', 'drop'],
  zdjecie: ['image', 'camera'], obraz: ['image'], aparat: ['camera'], montaz: ['film-slate', 'video-camera', 'scissors'], film: ['film-slate', 'film-strip'],
  video: ['video', 'video-camera', 'play'], kamera: ['video-camera'], muzyka: ['music-notes', 'music-note'], glosnik: ['speaker-high'], mikrofon: ['microphone'],
  gra: ['game-controller', 'joystick'], gry: ['game-controller'], gaming: ['game-controller', 'joystick'], pad: ['game-controller'], minecraft: ['cube', 'sword', 'pickaxe'],
  miecz: ['sword'], kilof: ['pickaxe'], kostka: ['dice-five', 'cube'], ogien: ['fire', 'flame'], blyskawica: ['lightning'], szybko: ['lightning', 'rocket-launch'],
  rakieta: ['rocket', 'rocket-launch'], boost: ['rocket-launch', 'lightning', 'diamond'], booster: ['diamond', 'rocket-launch'], diament: ['diamond', 'diamonds-four'],
  nitro: ['diamond', 'rocket-launch', 'discord-logo'], ksiezyc: ['moon', 'moon-stars'], slonce: ['sun'], gwiazdy: ['sparkle', 'star-four', 'shooting-star'], blysk: ['sparkle'],
  magia: ['magic-wand', 'sparkle'], rozdzka: ['magic-wand'], deszcz: ['cloud-rain'], snieg: ['snowflake'], swieta: ['tree-evergreen', 'gift', 'snowflake'], choinka: ['tree-evergreen'],
  halloween: ['ghost', 'skull'], duch: ['ghost'], czaszka: ['skull'], kwiat: ['flower', 'flower-lotus'], lisc: ['leaf'], drzewo: ['tree'], kot: ['cat'], pies: ['dog'], ryba: ['fish'],
  ptak: ['bird'], motyl: ['butterfly'], dom: ['house', 'house-simple'], drzwi: ['door', 'door-open'], wejscie: ['door-open', 'sign-in'], wyjscie: ['sign-out', 'door'],
  strzalka: ['arrow-right', 'caret-double-right', 'arrow-fat-right'], prawo: ['arrow-right', 'caret-right'], lewo: ['arrow-left', 'caret-left'], gora: ['arrow-up', 'caret-up'], dol: ['arrow-down', 'caret-down'],
  odswiez: ['arrow-clockwise', 'arrows-clockwise'], wymiana: ['arrows-left-right', 'swap'], exchange: ['arrows-left-right', 'swap'], kciuk: ['thumbs-up'], like: ['thumbs-up'], dislike: ['thumbs-down'],
  usmiech: ['smiley'], emotka: ['smiley', 'smiley-wink'], smutny: ['smiley-sad'], oko: ['eye'], ukryj: ['eye-slash'], kosz: ['trash', 'basket'], usun: ['trash', 'x'],
  zarowka: ['lightbulb'], pomysl: ['lightbulb'], propozycja: ['lightbulb', 'chat-centered-dots'], flaga: ['flag', 'flag-banner'], cel: ['target', 'crosshair'], hashtag: ['hash'],
  kawa: ['coffee'], kubek: ['coffee'], pizza: ['pizza'], samochod: ['car'], samolot: ['airplane'], zakladka: ['bookmark-simple'], ulubione: ['heart', 'star', 'bookmark-simple'],
  pobierz: ['download-simple', 'download'], wgraj: ['upload-simple', 'upload'], drukarka: ['printer'], kolo: ['circle'], kwadrat: ['square'], trojkat: ['triangle'],
};
function szukajIkon(fraza, ile = 8) {
  const slowa = bezOgonkow(fraza).split(/[^a-z0-9-]+/).filter(Boolean);
  if (!slowa.length) return [];
  const terminy = new Map(); // termin → waga (słowo wpisane > tłumaczenie)
  for (const s of slowa) {
    terminy.set(s, Math.max(terminy.get(s) || 0, 1));
    for (const [klucz, ang] of Object.entries(SLOWNIK)) {
      if (klucz === s || (s.length >= 4 && klucz.startsWith(s)) || (klucz.length >= 5 && s.startsWith(klucz))) for (const [i, t] of ang.entries()) terminy.set(t, Math.max(terminy.get(t) || 0, i === 0 ? 1.2 : 1));
    }
  }
  const wyniki = [];
  for (const [nazwa, ik] of Object.entries(ikony())) {
    let pkt = 0;
    for (const [t, waga] of terminy) {
      if (nazwa === t) pkt += 100 * waga;
      else if (nazwa.split('-').includes(t)) pkt += 40 * waga;
      else if (t.length >= 4 && nazwa.includes(t)) pkt += 15 * waga;
      if (ik.t.includes(t)) pkt += 20 * waga;
      else if (t.length >= 4 && ik.t.some((x) => x.includes(t))) pkt += 5 * waga;
    }
    if (pkt) wyniki.push([nazwa, pkt - nazwa.length * 0.3]);
  }
  return wyniki
    .sort((a, b) => b[1] - a[1])
    .slice(0, ile)
    .map(([n]) => n);
}

// nazwa emotki: 2–32 znaki, litery/cyfry/_
const nazwaEmotki = (s) =>
  `${GEN().prefiks || ''}${bezOgonkow(s)
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')}`
    .slice(0, 32)
    .padEnd(2, '_');

// ── stan rozmowy z generatorem (do restartu bota) ──
const stanGen = new Map(); // `${guildId}:${userId}` → { ikona, kolor, hex, nazwa, obrazek, wyniki, fraza }
const stanGenOf = (guildId, userId) => {
  const k = `${guildId}:${userId}`;
  if (!stanGen.has(k)) stanGen.set(k, { kolor: GEN().domyslny });
  return stanGen.get(k);
};

// ── zestaw do bota: komplet emotek pod klucze bota (nazwy plików = klucze, jak w emotki.zip) ──
const ZESTAW = {
  gwiazda: 'star', opinie: 'note-pencil', olowek: 'pencil-simple', osoba: 'user', members: 'users-three', paczka: 'package', czat: 'chat-circle-dots', pomysl: 'lightbulb',
  serce: 'heart', dziekujemy: 'hand-heart', medal: 'medal', kalendarz: 'calendar-blank', statystyki: 'chart-bar', like: 'thumbs-up', zakaz: 'prohibit', x: 'x-circle',
  check: 'check-circle', info: 'info', pytajnik: 'question', ustawienia: 'gear-six', klodka: 'lock', konfetti: 'confetti', ticket: 'ticket', koszyk: 'basket',
  klodka_otwarta: 'lock-open', prezent: 'gift', zwoj: 'scroll', dzwonek: 'bell', zegar: 'clock', legit: 'seal-check', mlotek: 'hammer', lupa: 'magnifying-glass',
  tarcza: 'shield-check', ostrzezenie: 'warning', kasa: 'money', rakieta: 'rocket-launch', puzzle: 'puzzle-piece', odswiez: 'arrow-clockwise', lista: 'clipboard-text',
  folder: 'folder', portfel: 'wallet', karta: 'credit-card', link: 'link', pin: 'push-pin', korona: 'crown', ogien: 'fire', diament: 'diamond', bot: 'robot',
  discord: 'discord-logo', strzalka: 'caret-double-right', globus: 'globe', grafika: 'paint-brush', film: 'film-slate', gra: 'game-controller',
};

// ZIP bez kompresji (PNG i tak są skompresowane) – czyta go /emotki wgraj i każdy program do ZIP
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
function zrobZip(pliki) {
  const lokalne = [];
  const centralne = [];
  let offset = 0;
  for (const { nazwa, dane } of pliki) {
    const n = Buffer.from(nazwa, 'utf8');
    const crc = crc32(dane);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); // nazwy w UTF-8
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(dane.length, 18);
    lh.writeUInt32LE(dane.length, 22);
    lh.writeUInt16LE(n.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(dane.length, 20);
    ch.writeUInt32LE(dane.length, 24);
    ch.writeUInt16LE(n.length, 28);
    ch.writeUInt32LE(offset, 42);
    lokalne.push(lh, n, dane);
    centralne.push(ch, n);
    offset += 30 + n.length + dane.length;
  }
  const cd = Buffer.concat(centralne);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(pliki.length, 8);
  eocd.writeUInt16LE(pliki.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...lokalne, cd, eocd]);
}
async function zrobZestaw(kolor, hex, prefiks = '') {
  const pliki = [];
  for (const [klucz, ikona] of Object.entries(ZESTAW)) if (ikony()[ikona]) pliki.push({ nazwa: `${prefiks}${klucz}.png`, dane: await rysujIkone(ikona, kolor, hex) });
  return { zip: zrobZip(pliki), pliki };
}

// ╭──────────────── PANELE ────────────────╮
const opcjeKolorow = (wybrany) =>
  Object.entries(GEN().kolory)
    .slice(0, 25)
    .map(([id, k]) => ({ label: `${S}${k.nazwa}`, value: id, emoji: ce(k.emoji), default: id === wybrany }));

function buildPanelGeneratora(guildId) {
  const guild = client.guilds.cache.get(guildId);
  const max = [50, 100, 150, 250][guild?.premiumTier || 0] || 50;
  const statyczne = guild?.emojis?.cache?.filter((e) => !e.animated).size || 0;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Generator Emotek`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.pomysl}${S}**Zrób emotkę w stylu bota** – wpisz, czego szukasz, wybierz ikonę i kolor, a bot ją __narysuje__.\n` +
        `> ${OE.arrow}${S}Gotową wgrasz **na serwer** albo **do bota** jednym kliknięciem. Widzisz to tylko Ty.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${strzalka()}${S}**Ikon w bibliotece:** \`${Object.keys(ikony()).length}\` • **Kolory:** \`${Object.keys(GEN().kolory).length}\` + własny hex\n` +
        `> • ${strzalka()}${S}**Emotki serwera:** \`${statyczne}/${max}\` • **Emotki bota:** \`${client.application?.emojis?.cache?.size || 0}/2000\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('nge_szukaj').setStyle(ButtonStyle.Success).setEmoji(ce(OE.lupa)).setLabel(`${S}Szukaj ikony`),
      new ButtonBuilder().setCustomId('nge_przemaluj').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.olowek)).setLabel(`${S}Przemaluj obrazek`),
      new ButtonBuilder().setCustomId('nge_zestaw').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.paczka)).setLabel(`${S}Zestaw do bota`),
    ),
  );
  const files = addBanner(c, 'emotki');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Generator Emotek'));
  return { components: [c], files, flags: V2 };
}

// wyniki wyszukiwania: galeria + menu z tymi samymi ikonami w tej samej kolejności
async function buildWynikiIkon(st) {
  const files = [];
  for (const [i, n] of st.wyniki.entries()) files.push(new AttachmentBuilder(await rysujIkone(n, st.kolor, st.hex), { name: `ikona-${i + 1}.png` }));
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Generator Emotek`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.lupa}${S}**Szukałeś:** \`${clean(st.fraza)}\` • kolor \`${nazwaKoloru(st.kolor, st.hex)}\` – wybierz ikonę z __listy__ (kolejność jak w galerii).`));
  c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...files.map((f, i) => new MediaGalleryItemBuilder().setURL(`attachment://${f.name}`).setDescription(`${i + 1}. ${st.wyniki[i]}`))));
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('nge_wybierz')
        .setPlaceholder(`🎨${S}Wybierz ikonę`)
        .addOptions(st.wyniki.map((n, i) => ({ label: `${S}${i + 1}. ${n}`, value: n, description: (ikony()[n].t || []).slice(0, 4).join(', ').slice(0, 100) || undefined }))),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Generator Emotek'));
  return { components: [c], files, flags: EPH };
}

// podgląd gotowej emotki z przyciskami
async function buildPodgladEmotki(st, wynik = '') {
  const png = st.obrazek ? await przemalujObrazek(st.obrazek, st.kolor, st.hex) : await rysujIkone(st.ikona, st.kolor, st.hex);
  st.png = png;
  const plik = new AttachmentBuilder(png, { name: 'emotka.png' });
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Twoja Emotka`));
  c.addSeparatorComponents(sep());
  c.addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        text(
          `> • ${strzalka()}${S}**${st.obrazek ? 'Źródło' : 'Ikona'}:** \`${st.obrazek ? 'Twój obrazek' : st.ikona}\`\n` +
            `> • ${strzalka()}${S}**Kolor:** \`${nazwaKoloru(st.kolor, st.hex)}\`\n` +
            `> • ${strzalka()}${S}**Nazwa:** \`${st.nazwa}\`\n` +
            `> • ${strzalka()}${S}**Plik:** \`128×128 PNG\` • \`${Math.max(1, Math.round(png.length / 1024))} KB\``,
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL('attachment://emotka.png')),
  );
  if (wynik) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(wynik));
  }
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('nge_kolor').setPlaceholder(`🎨${S}Zmień kolor`).addOptions(opcjeKolorow(st.hex ? null : st.kolor))));
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('nge_serwer').setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`${S}Wgraj na serwer`),
      new ButtonBuilder().setCustomId('nge_bot').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.pos_bot)).setLabel(`${S}Wgraj do bota`),
      new ButtonBuilder().setCustomId('nge_nazwa').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.olowek)).setLabel(`${S}Nazwa i hex`),
      new ButtonBuilder().setCustomId('nge_png').setStyle(ButtonStyle.Secondary).setEmoji(ce(E.e29 || OE.paczka)).setLabel(`${S}Pobierz PNG`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Generator Emotek'));
  return { components: [c], files: [plik], flags: EPH, allowedMentions: { parse: [] } };
}

// ── formularze ──
const poleGen = (id, label, placeholder, wymagane = true, max = 60, wartosc) => {
  const p = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setPlaceholder(placeholder).setRequired(wymagane).setMaxLength(max);
  if (wartosc) p.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(p);
};
const wyborKoloru = (wybrany) => new LabelBuilder().setLabel('Kolor').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('kolor').setRequired(false).addOptions(opcjeKolorow(wybrany)));
const modalSzukaj = (st) =>
  new ModalBuilder()
    .setCustomId('nge_szukajm')
    .setTitle('Szukaj ikony')
    .addLabelComponents(
      poleGen('fraza', 'Czego szukasz? (po polsku albo angielsku)', 'np. koszyk, kasa, serce, rakieta, bot', true, 60),
      wyborKoloru(st.kolor),
      poleGen('hex', 'Albo własny kolor (hex, opcjonalnie)', 'np. #3B82F6', false, 7),
    );
const modalPrzemaluj = (st) =>
  new ModalBuilder()
    .setCustomId('nge_przemalujm')
    .setTitle('Przemaluj obrazek')
    .addLabelComponents(
      new LabelBuilder().setLabel('Obrazek (PNG / JPG / WEBP, najlepiej ikonka na przezroczystym tle)').setFileUploadComponent(new FileUploadBuilder().setCustomId('plik').setRequired(true).setMinValues(1).setMaxValues(1)),
      wyborKoloru(st.kolor),
      poleGen('nazwa', 'Nazwa emotki', 'np. moja_ikonka', false, 32),
      poleGen('hex', 'Albo własny kolor (hex, opcjonalnie)', 'np. #3B82F6', false, 7),
    );
const modalNazwa = (st) =>
  new ModalBuilder()
    .setCustomId('nge_nazwam')
    .setTitle('Nazwa i kolor')
    .addLabelComponents(poleGen('nazwa', 'Nazwa emotki (litery, cyfry, _)', 'np. koszyk', true, 32, st.nazwa), poleGen('hex', 'Własny kolor (hex) – puste = kolor z listy', 'np. #3B82F6', false, 7, st.hex));
const modalZestaw = (st) =>
  new ModalBuilder()
    .setCustomId('nge_zestawm')
    .setTitle('Zestaw emotek do bota')
    .addLabelComponents(wyborKoloru(st.kolor), poleGen('hex', 'Albo własny kolor (hex, opcjonalnie)', 'np. #E11D2E', false, 7), poleGen('prefiks', 'Przedrostek nazw (opcjonalnie)', 'np. vs_', false, 8));

Object.assign(global, {
  GEN,
  ikony,
  silnik,
  paletaZHex,
  poprawnyHex,
  nazwaKoloru,
  rysujIkone,
  przemalujObrazek,
  typObrazka,
  szukajIkon,
  nazwaEmotki,
  stanGenOf,
  ZESTAW,
  zrobZip,
  zrobZestaw,
  buildPanelGeneratora,
  buildWynikiIkon,
  buildPodgladEmotki,
  modalSzukaj,
  modalPrzemaluj,
  modalNazwa,
  modalZestaw,
});
