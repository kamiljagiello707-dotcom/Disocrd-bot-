// emotki bota (../emotki, 128×128) i ikonki rang (../ikony-rang): szklany bąbelek z białą ikonką w środku
//   node emotki.js  → wszystkie. Nowa emotka: dopisz wiersz [nazwa pliku, ikonka z phosphoricons.com]
const fs = require('fs');
const path = require('path');
const { maskotka, DEFS, ikona } = require('./scena.js');

const IKONY = {
  powrot: 'arrow-u-up-left', dalej: 'caret-right', tak: 'check', nie: 'x', info: 'info', pytajnik: 'question', uwaga: 'warning', plus: 'plus', minus: 'minus',
  osoba: 'user', osoby: 'users-three', usun_osobe: 'user-minus', nowa_osoba: 'user-plus', konto: 'identification-card', korona: 'crown-simple', medal: 'medal', tarcza: 'shield-check', support: 'lifebuoy', serce: 'heart', kciuk: 'thumbs-up', kciuk_dol: 'thumbs-down', kadra: 'briefcase', gwiazda: 'star', wspolpraca: 'handshake',
  pieniadze: 'hand-coins', karta: 'credit-card', procent: 'percent', zwrot: 'arrow-counter-clockwise', blik: 'device-mobile', krypto: 'currency-btc', paypal: 'paypal-logo', psc: 'ticket', bank: 'bank', portfel: 'wallet',
  ticket: 'ticket', folder: 'folder', hashtag: 'hash', czat: 'chat-circle-dots', olowek: 'pencil-simple', kopiuj: 'copy', link: 'link', klodka: 'lock', otwarta: 'lock-open', weryfikacja: 'seal-check', ustawienia: 'gear', odswiez: 'arrows-clockwise', kosz: 'trash', dzwonek: 'bell',
  zegar: 'clock', kalendarz: 'calendar-dots', statystyki: 'chart-bar', zaproszenie: 'envelope-open', wyjscie: 'sign-out', topka: 'trophy', nr1: 'number-one', nr2: 'number-two', nr3: 'number-three', regulamin: 'scroll', pinezka: 'push-pin', megafon: 'megaphone', lupa: 'magnifying-glass', klucz: 'key', obraz: 'image', zarowka: 'lightbulb', prezent: 'gift', konfetti: 'confetti', kostka: 'dice-five', ogien: 'fire', zakaz: 'prohibit', mlotek: 'gavel', awans: 'arrow-fat-lines-up', degradacja: 'arrow-fat-lines-down', zmiana: 'arrows-left-right', dowod: 'paperclip', oszust: 'mask-happy', film: 'film-slate',
  poziom: 'chart-line-up', ryba: 'fish', skrzynia: 'treasure-chest', moneta: 'coins', sklepik: 'storefront', tort: 'cake', liczenie: 'list-numbers', ankieta: 'list-checks', wydarzenie: 'calendar-star', pad: 'game-controller', mikrofon: 'microphone', wycisz: 'microphone-slash', glosnik: 'speaker-high', muzyka: 'music-notes', rakieta: 'rocket-launch', diament: 'diamond', paleta: 'palette', monitor: 'desktop', telefon: 'device-mobile', smiech: 'smiley-wink', aparat: 'camera', social: 'share-network', oko: 'eye', oko_zakryte: 'eye-slash', miotla: 'broom', globus: 'globe', yt: 'youtube-logo', tiktok: 'tiktok-logo', insta: 'instagram-logo', twitch: 'twitch-logo', discord: 'discord-logo', pokoj: 'house-line', robot: 'robot', fala: 'waves', kotwica: 'anchor',
  g_kostka: 'cube', g_miecz: 'sword', g_cel: 'crosshair', g_auto: 'car', g_magia: 'magic-wand', g_klocki: 'puzzle-piece', g_pilka: 'soccer-ball', g_tarcza: 'target', g_inne: 'game-controller',
};
// rangi: [ikonka, jasny, środek, ciemny]
const RANGI = {
  owner: ['crown', '#ffd76a', '#f0a51e', '#8a4b00'], coowner: ['crown-simple', '#ff9a6a', '#e8482a', '#7a1408'], admin: ['shield-check', '#ff7a6a', '#d61c2c', '#6d0714'], mod: ['gavel', '#ff9f7d', '#e0562c', '#7a2208'], helper: ['lifebuoy', '#ffc58a', '#f08a2a', '#7e3c04'], trial: ['plant', '#b6f08a', '#5fb83a', '#22590f'], partner: ['handshake', '#ffb3d0', '#e0508c', '#7a1444'], media: ['film-slate', '#d5a6ff', '#8f4be0', '#3f1476'],
  booster: ['rocket-launch', '#ff9df0', '#e04fd0', '#6d1268'], vip: ['star', '#ffe58a', '#f2b21c', '#7f4d00'], donor: ['heart', '#ff9aa8', '#ec3a58', '#7a0c22'], weekly: ['trophy', '#ffd59a', '#ff7a2a', '#8a2c00'], birthday: ['cake', '#ffc2e6', '#f067b8', '#7d1c58'],
  lvl5: ['shrimp', '#ffc9b0', '#ff8a5c', '#93380f'], lvl10: ['fish', '#ffb489', '#f7672e', '#8a2806'], lvl20: ['krab', '#ff9a80', '#e0242c', '#6d0714'], lvl30: ['anchor', '#ff9ab0', '#c81f58', '#5e0826'], lvl45: ['hurricane', '#c9a6ff', '#7a3fe0', '#33106e'], lvl60: ['trident', '#8fd8ff', '#2a8ae0', '#0a3a72'], lvl100: ['treasure-chest', '#ffe89a', '#f5b400', '#7a4c00'], member: ['seal-check', '#d9e6ee', '#8aa0ae', '#3a4a55'],
};
const MUSZELKA = '<path d="M128 26c-58 0-104 44-104 100 0 24 10 42 26 56l38 26-8 22h96l-8-22 38-26c16-14 26-32 26-56 0-56-46-100-104-100Zm-6 150L98 58c8-3 16-5 24-6Zm12 0V52c8 1 16 3 24 6ZM102 174 56 88c6-9 14-16 24-22Zm52 0 22-108c10 6 18 13 24 22Z" fill-rule="evenodd"/>';

const TROJZAB = '<path d="M128 20l22 38h-10v62h34V84h-12l20-34 20 34h-12v52a12 12 0 0 1-12 12h-38v88h-24v-88H78a12 12 0 0 1-12-12V84H54l20-34 20 34H82v36h34V58h-10Z"/>';

const WLASNE = { muszelka: MUSZELKA, trident: TROJZAB }; // tych nie ma w Phosphor Icons
const GRUBE = ['check', 'x', 'plus', 'minus', 'percent']; // pełne wersje tych znaków są w kwadracie – bierzemy grube kreski
const gruba = (n) => fs.readFileSync(`${__dirname}/node_modules/@phosphor-icons/core/assets/bold/${n}-bold.svg`, 'utf8').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
const znak = (n) => WLASNE[n] || (GRUBE.includes(n) ? gruba(n) : ikona(n));
let nr = 0;
function babel(ik, [l, m, d] = ['#ff8f6c', '#e8262f', '#7d0716']) {
  const id = `g${(nr += 1)}`;
  const srodek = ik === 'krab' ? `<g transform="translate(64 65)">${maskotka(0, 0, 96, { poswiata: false })}</g>` : `<g transform="translate(64 65) scale(.315) translate(-128 -128)"><g transform="translate(0 9)" fill="${d}" opacity=".6">${znak(ik)}</g><g fill="#fff">${znak(ik)}</g></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${DEFS}
  <radialGradient id="${id}" cx=".36" cy=".26" r=".86"><stop offset="0" stop-color="${l}"/><stop offset=".48" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></radialGradient>
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="${l}" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient></defs>
  <circle cx="64" cy="64" r="59" fill="url(#${id})"/><circle cx="64" cy="64" r="58.5" fill="none" stroke="url(#${id}b)" stroke-width="5"/>
  <path d="M19 60A46 46 0 0 1 50 20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/><circle cx="64" cy="16.5" r="3.6" fill="#fff" opacity=".85"/>
  ${srodek}<path d="M92 104A49 49 0 0 0 109 84" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".6"/></svg>`;
}
const strzalki = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffab8a"/><stop offset=".55" stop-color="#ff4a3a"/><stop offset="1" stop-color="#d5142a"/></linearGradient></defs><g fill="none" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"><path d="M28 28 60 64 28 100M68 28l32 36-32 36" stroke="url(#s)"/></g></svg>`;
const krab = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${DEFS}</defs>${maskotka(64, 66, 124, { poswiata: false })}</svg>`;

(async () => {
  const [wyj = path.join(__dirname, '..')] = process.argv.slice(2);
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 128, height: 128 } });
  const zapisz = async (plik, svg) => {
    await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    await p.screenshot({ path: path.join(wyj, plik), omitBackground: true });
  };
  for (const d of ['emotki', 'ikony-rang']) fs.mkdirSync(path.join(wyj, d), { recursive: true });
  await zapisz('emotki/logo.png', krab);
  await zapisz('emotki/strzalki.png', strzalki);
  await zapisz('emotki/muszelka.png', babel('muszelka', ['#ffe0b8', '#ff9a4a', '#a13a08']));
  for (const [nazwa, ik] of Object.entries(IKONY)) await zapisz(`emotki/${nazwa}.png`, babel(ik));
  for (const [nazwa, [ik, ...kol]] of Object.entries(RANGI)) await zapisz(`ikony-rang/${nazwa}.png`, babel(ik, kol));
  await b.close();
  console.log(`✅ Emotki: ${Object.keys(IKONY).length + 3}, ikonki rang: ${Object.keys(RANGI).length}`);
})();
