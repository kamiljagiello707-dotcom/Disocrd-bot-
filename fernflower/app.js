/* FernFlower 2 – logika makiety GUI. Wszystkie funkcje są atrapami: zmieniają tylko wygląd tej strony. */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pl2 = n => String(n).padStart(2, '0');
const DAY = 864e5;
const store = {
  get(k, d) { try { const v = localStorage.getItem('ff2.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ff2.' + k, JSON.stringify(v)); } catch (e) { /* brak pamięci przeglądarki */ } }
};
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ definicje kontrolek
const tg = (id, l, v, w) => ({ t: 'tg', id, l, v, w });
const sl = (id, l, v, min, max, step, u, w) => ({ t: 'sl', id, l, v, min, max, step, u, w });
const sel = (id, l, v, o, w) => ({ t: 'sel', id, l, v, o, w });
const col = (id, l, v, w) => ({ t: 'col', id, l, v, w });
const chips = (id, l, v, o) => ({ t: 'chips', id, l, v, o });
const seg = (id, l, v, o, w) => ({ t: 'seg', id, l, v, o, w });

// ------------------------------------------------------------------ moduły (atrapy)
const MODS = [
  { id: 'aim', tab: 'combat', n: 'Aimbot', d: 'Przyciąga celownik do przeciwnika', i: 'target', key: 'KeyE', mode: 'Hold', on: true, it: [
    tg('vis', 'Tylko widoczni', true), sl('fov', 'Pole FOV', 120, 10, 360, 5, '°'), sl('smooth', 'Wygładzanie', 45, 0, 100, 1, '%'),
    sel('part', 'Część ciała', 'Głowa', ['Głowa', 'Tułów', 'Najbliższa']), sel('prio', 'Priorytet', 'Odległość', ['Odległość', 'Zdrowie', 'Celownik']),
    tg('pred', 'Przewidywanie ruchu', true), tg('fovc', 'Pokaż okrąg FOV', true), col('fovcol', 'Kolor okręgu', '#5ef0a4', 'fovc')] },
  { id: 'silent', tab: 'combat', n: 'Silent Aim', d: 'Trafienia bez ruchu kamery', i: 'focus', key: null, mode: 'Toggle', on: false, it: [
    sl('hit', 'Szansa trafienia', 85, 0, 100, 1, '%'), sel('part', 'Część ciała', 'Głowa', ['Głowa', 'Tułów', 'Losowo']), tg('wall', 'Sprawdzanie ścian', true)] },
  { id: 'trig', tab: 'combat', n: 'Triggerbot', d: 'Strzela, gdy celownik jest na wrogu', i: 'mouse-pointer-click', key: 'KeyT', mode: 'Toggle', on: false, it: [
    sl('delay', 'Opóźnienie', 60, 0, 300, 5, ' ms'), tg('head', 'Tylko głowa', false), tg('team', 'Pomijaj drużynę', true)] },
  { id: 'gun', tab: 'combat', n: 'Broń', d: 'Odrzut, rozrzut i tempo ognia', i: 'swords', key: null, mode: 'Toggle', on: true, it: [
    tg('recoil', 'No Recoil', true), tg('spread', 'No Spread', false), tg('rapid', 'Rapid Fire', false), sl('rate', 'Tempo ognia', 1.5, 1, 3, .1, '×', 'rapid'),
    tg('reload', 'Auto Reload', true), tg('equip', 'Szybka zmiana broni', false)] },
  { id: 'hbx', tab: 'combat', n: 'Hitbox Expander', d: 'Większe hitboxy przeciwników', i: 'box', key: 'KeyH', mode: 'Toggle', on: false, it: [
    sl('size', 'Rozmiar', 1.6, 1, 4, .1, '×'), sl('alpha', 'Widoczność', 40, 0, 100, 1, '%'), seg('part', 'Część', 'Głowa', ['Głowa', 'Tułów'])] },

  { id: 'move', tab: 'players', n: 'Ruch', d: 'Prędkość i skok Twojej postaci', i: 'footprints', key: null, mode: 'Toggle', on: false, it: [
    sl('speed', 'Prędkość chodu', 22, 16, 60, 1, ''), sl('jump', 'Siła skoku', 50, 50, 150, 1, ''), tg('inf', 'Nieskończony skok', false), tg('bhop', 'Bunny hop', false)] },
  { id: 'fly', tab: 'players', n: 'Fly', d: 'Latanie nad mapą', i: 'wind', key: 'KeyF', mode: 'Toggle', on: false, it: [sl('speed', 'Prędkość lotu', 40, 10, 150, 1, '')] },
  { id: 'noclip', tab: 'players', n: 'Noclip', d: 'Przenikanie przez obiekty', i: 'ghost', key: 'KeyN', mode: 'Toggle', on: false, it: [] },
  { id: 'tgt', tab: 'players', n: 'Cele', d: 'Kogo brać pod uwagę', i: 'radar', key: null, mode: 'Toggle', on: true, it: [
    chips('who', 'Grupy', ['Przeciwnicy'], ['Przeciwnicy', 'Drużyna', 'Znajomi']), tg('ff', 'Pomijaj znajomych', true), tg('prio', 'Najpierw priorytetowi', true)] },

  { id: 'esp', tab: 'render', n: 'ESP', d: 'Ramki i informacje o graczach', i: 'scan-line', key: 'KeyV', mode: 'Toggle', on: true, it: [
    tg('box', 'Ramka', true), sel('style', 'Styl ramki', 'Rogi', ['2D', 'Rogi', '3D'], 'box'), col('boxc', 'Kolor ramki', '#5ef0a4', 'box'),
    tg('name', 'Nick', true), tg('hp', 'Pasek zdrowia', true), tg('dist', 'Odległość', true), tg('weap', 'Broń', false),
    tg('tr', 'Linie (tracers)', false), sel('tro', 'Początek linii', 'Dół', ['Dół', 'Środek', 'Góra'], 'tr'),
    tg('skel', 'Szkielet', false), sl('maxd', 'Zasięg', 500, 10, 1000, 10, ' m'), tg('team', 'Pokazuj drużynę', false)] },
  { id: 'cham', tab: 'render', n: 'Chams', d: 'Kolorowe modele graczy', i: 'droplet', key: 'KeyC', mode: 'Toggle', on: false, it: [
    col('fill', 'Kolor', '#ff8fb1'), sl('alpha', 'Krycie', 45, 5, 100, 1, '%'), tg('glow', 'Poświata', true)] },
  { id: 'world', tab: 'render', n: 'Świat', d: 'Jasność, mgła i klimat', i: 'sun', key: null, mode: 'Toggle', on: false, it: [
    tg('full', 'Fullbright', true), tg('fog', 'Bez mgły', false), sl('fov', 'Pole widzenia', 90, 70, 120, 1, '°'), tg('amb', 'Ambience', false), col('ambc', 'Kolor klimatu', '#ff8fb1', 'amb')] },
  { id: 'xh', tab: 'render', n: 'Celownik', d: 'Własny celownik na środku', i: 'crosshair', key: null, mode: 'Toggle', on: true, it: [
    sel('style', 'Styl', 'Krzyż', ['Krzyż', 'Kropka', 'Okrąg', 'Krzyż + kropka']), sl('size', 'Rozmiar', 8, 2, 20, 1, ' px'), sl('gap', 'Przerwa', 4, 0, 12, 1, ' px'),
    sl('th', 'Grubość', 2, 1, 5, .5, ' px'), col('c', 'Kolor', '#ffffff'), tg('ol', 'Obrys', true)] },
];
const MOD = Object.fromEntries(MODS.map(m => [m.id, m]));

const TABS = [
  { id: 'combat', n: 'Combat', i: 'crosshair', s: 'Celowanie, broń i hitboxy', g: 'Główne' },
  { id: 'players', n: 'Players', i: 'users', s: 'Gracze na serwerze', g: 'Główne' },
  { id: 'render', n: 'Render', i: 'eye', s: 'ESP, chams, świat i celownik', g: 'Główne' },
  { id: 'profile', n: 'Profil', i: 'user', s: 'Twoje konto', g: 'Klient' },
  { id: 'licenses', n: 'Licencje', i: 'key-round', s: 'Nadawanie i zarządzanie', g: 'Klient' },
  { id: 'theme', n: 'Motyw', i: 'palette', s: 'Kolory i wygląd GUI', g: 'Klient' },
  { id: 'settings', n: 'Ustawienia', i: 'settings', s: 'Zachowanie menu', g: 'Klient' },
  { id: 'configs', n: 'Konfigi', i: 'folder', s: 'Zapisane zestawy', g: 'Klient' },
];
const TIX = Object.fromEntries(TABS.map((t, i) => [t.id, i]));

// ------------------------------------------------------------------ licencje: plany
const PLANS = [
  { id: '7d', n: '7 dni', s: '7D', d: 7, c: '#8fe3c8' },
  { id: '1m', n: '1 miesiąc', s: '1M', m: 1, c: '#6cc8ff' },
  { id: '3m', n: '3 miesiące', s: '3M', m: 3, c: '#b9a4ff' },
  { id: '6m', n: '6 miesięcy', s: '6M', m: 6, c: '#ff8fb1' },
  { id: '1y', n: '1 rok', s: '1Y', m: 12, c: '#ffa94d' },
  { id: 'life', n: 'Lifetime', s: 'LIFETIME', c: '#ffd36e' },
];
const PLAN = Object.fromEntries(PLANS.map(p => [p.id, p]));
const addPlan = (from, pid) => { const p = PLAN[pid]; if (!p || pid === 'life') return null; const d = new Date(from); if (p.d) d.setDate(d.getDate() + p.d); else d.setMonth(d.getMonth() + p.m); return d.getTime(); };
const KEYCH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genKey() {
  const a = new Uint32Array(12);
  try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 12; i++) a[i] = Math.random() * 1e9; }
  const c = [...a].map(v => KEYCH[v % KEYCH.length]).join('');
  return `FERN-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}
const fd = ms => { const d = new Date(ms); return `${pl2(d.getDate())}.${pl2(d.getMonth() + 1)}.${d.getFullYear()}`; };
const dn = n => n === 1 ? '1 dzień' : `${n} dni`;
function licState(l, now = Date.now()) {
  if (!l.nick) return { k: 'u', t: 'Do aktywacji', s: 'Klucz czeka na aktywację', f: 1 };
  if (l.paused) return { k: 's', t: 'Zawieszona', s: l.plan === 'life' ? 'Wstrzymana · bez limitu' : `Wstrzymana · zostało ${dn(Math.ceil((l.rem || 0) / DAY))}`, f: l.plan === 'life' ? 1 : clamp((l.rem || 0) / Math.max(1, (l.exp || 0) - l.start), 0, 1) };
  if (l.plan === 'life') return { k: 'a', t: 'Aktywna', s: 'Bez limitu czasu', f: 1 };
  const left = l.exp - now;
  if (left <= 0) { const ago = Math.floor(-left / DAY); return { k: 'x', t: 'Wygasła', s: ago < 1 ? 'Wygasła dziś' : `Wygasła ${dn(ago)} temu`, f: 0 }; }
  const days = Math.ceil(left / DAY);
  return { k: days <= 7 ? 'w' : 'a', t: days <= 7 ? 'Wygasa' : 'Aktywna', s: `Zostało ${dn(days)} · do ${fd(l.exp)}`, f: clamp(left / Math.max(1, l.exp - l.start), 0.02, 1) };
}
const stCls = k => ({ a: 'st-a', w: 'st-w', x: 'st-x', s: 'st-s', u: 'st-s' })[k];

function seedLic() {
  const now = Date.now(), at = days => now - days * DAY, mk = (nick, plan, startDaysAgo, extra = {}) => {
    const start = at(startDaysAgo);
    return Object.assign({ id: genKey(), key: genKey(), nick, plan, start, exp: addPlan(start, plan), paused: false, rem: null, note: '', t: start }, extra);
  };
  return [
    mk('xFern', 'life', 280, { note: 'Właściciel', start: new Date(2025, 2, 12).getTime(), t: new Date(2025, 2, 12).getTime() }),
    mk('NovaStrike', '3m', 40, { note: 'Klan Nova' }),
    mk('kubus_pl', '1m', 26),
    mk('VexLynx', '1y', 100, { note: 'Tester' }),
    mk('Mirrorr', '7d', 12),
    Object.assign(mk('TTV_Orbit', '6m', 60, { note: 'Przerwa' }), { paused: true, rem: 120 * DAY }),
    Object.assign(mk('', '1m', 2, { note: 'Do rozdania' }), { exp: null }),
  ];
}

// ------------------------------------------------------------------ motywy
const THEMES = [
  { n: 'Paproć', ac: '#5ef0a4', ac2: '#2fd6c3', tint: '#0e2729' },
  { n: 'Ocean', ac: '#6cc8ff', ac2: '#5b7cff', tint: '#0c1c30' },
  { n: 'Sakura', ac: '#ff8fb1', ac2: '#ffb38a', tint: '#2a1420' },
  { n: 'Lawa', ac: '#ff7a59', ac2: '#ffcc66', tint: '#2a130c' },
  { n: 'Lód', ac: '#b8ecff', ac2: '#7fd3ff', tint: '#0f1f2a' },
  { n: 'Złoto', ac: '#ffd36e', ac2: '#ff9f4d', tint: '#241a0b' },
  { n: 'Limonka', ac: '#d4f56e', ac2: '#6ee7a8', tint: '#16210c' },
  { n: 'Mono', ac: '#f2f5f4', ac2: '#9aa3a0', tint: '#131516' },
];
const TDEF = { n: 'Paproć', ac: '#5ef0a4', ac2: '#2fd6c3', tint: '#0e2729', grad: true, gop: 62, blur: 22, bop: 14, radius: 16, density: 'Kompakt', speed: 'Normalnie', anim: true, bg: 'Arena', scene: true };
const SWATCH = ['#5ef0a4', '#2fd6c3', '#6cc8ff', '#5b7cff', '#b9a4ff', '#ff8fb1', '#ff7a7a', '#ff7a59', '#ffa94d', '#ffd36e', '#d4f56e', '#ffffff', '#9fb5ad', '#3a4a4d', '#0e2729', '#000000'];

// ------------------------------------------------------------------ stan
const IT = {}, DEF = {}, KDEF = {};
for (const m of MODS) {
  DEF[m.id] = m.on; KDEF[m.id] = { key: m.key, mode: m.mode };
  for (const it of m.it) { DEF[m.id + '.' + it.id] = clone(it.v); IT[m.id + '.' + it.id] = it; }
}
const SETI = [
  tg('wm', 'Watermark', true), tg('kb', 'Lista klawiszy', true), tg('notif', 'Powiadomienia', true), tg('hint', 'Podpowiedź na dole', true), tg('status', 'Pasek stanu w menu', true),
  sel('menuKey', 'Klawisz menu', 'RShift', ['RShift', 'Insert', 'Delete', 'Home', 'End']),
  chips('wmi', 'Pola watermarku', ['Nick', 'Licencja', 'Gra', 'FPS', 'Ping', 'Czas'], ['Nick', 'Licencja', 'Gra', 'FPS', 'Ping', 'Czas']),
];
const SDEF = {};
for (const it of SETI) { SDEF[it.id] = clone(it.v); IT['set:' + it.id] = it; }
const THI = [
  sl('gop', 'Krycie szkła', 62, 20, 95, 1, '%'), sl('blur', 'Rozmycie', 22, 0, 40, 1, ' px'), sl('bop', 'Jasność krawędzi', 14, 0, 40, 1, '%'),
  sl('radius', 'Zaokrąglenie', 16, 6, 26, 1, ' px'), seg('density', 'Gęstość', 'Kompakt', ['Kompakt', 'Komfort']), seg('speed', 'Animacje', 'Normalnie', ['Wolno', 'Normalnie', 'Szybko']),
  tg('anim', 'Wjazd kart przy zmianie strony', true), tg('grad', 'Gradient akcentu', true), seg('bg', 'Tło', 'Arena', ['Arena', 'Rozmyte', 'Ciemne']), tg('scene', 'Scena w kolorach motywu', true),
];
for (const it of THI) IT['th:' + it.id] = it;
IT['ui:pf'] = seg('pf', '', 'Wszyscy', ['Wszyscy', 'Wrogowie', 'Drużyna']);
IT['ui:lf'] = seg('lf', '', 'Wszystkie', ['Wszystkie', 'Aktywne', 'Wygasa', 'Wygasłe', 'Zawieszone', 'Klucze']);

let S = Object.assign(clone(DEF), store.get('state', {}));
let K = Object.assign(clone(KDEF), store.get('keys', {}));
let SET = Object.assign(clone(SDEF), store.get('set', {}));
let T = Object.assign(clone(TDEF), store.get('theme', {}));
const PDEF = { nick: 'xFern', bio: 'Gram w Rivals od 2024. Snajperka i spokojne celowanie.', av: 0, bn: 0, st: 'Online' };
let PROF = Object.assign(clone(PDEF), store.get('prof', {}));
let LIC = store.get('lic', null) || seedLic();
let CFG = store.get('cfgs', {});
let POS = store.get('pos', {});
let cur = store.get('cur', 'Domyślny');
const SHUT = new Set(store.get('shut', []));
const PF = store.get('pflags', { friend: ['frostbyte'], prio: ['NovaStrike'] });
const UI = { pf: 'Wszyscy', lf: 'Wszystkie', lq: '', lnick: '', lplan: '3m', lnote: '', newKey: null, flash: null, edit: false };
let tab = store.get('tab', 'combat');
if (!(tab in TIX)) tab = 'combat';
let menuOpen = true, bindWait = null, query = '', mini = store.get('mini', false);
const held = new Set();

let saveT = 0;
const save = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    store.set('state', S); store.set('keys', K); store.set('set', SET); store.set('theme', T); store.set('prof', PROF);
    store.set('lic', LIC); store.set('tab', tab); store.set('pflags', PF); store.set('shut', [...SHUT]); store.set('mini', mini);
  }, 250);
};
const getVal = k => k.startsWith('set:') ? SET[k.slice(4)] : k.startsWith('ui:') ? UI[k.slice(3)] : k.startsWith('th:') ? T[k.slice(3)] : k.startsWith('pf:') ? PROF[k.slice(3)] : S[k];
const setVal = (k, v) => {
  if (k.startsWith('set:')) SET[k.slice(4)] = v; else if (k.startsWith('ui:')) UI[k.slice(3)] = v; else if (k.startsWith('pf:')) PROF[k.slice(3)] = v;
  else if (k.startsWith('th:')) { T[k.slice(3)] = v; if (['ac', 'ac2', 'tint'].includes(k.slice(3))) T.n = 'Własny'; } else S[k] = v;
};

const KEYN = { ShiftRight: 'RShift', ShiftLeft: 'LShift', ControlLeft: 'LCtrl', ControlRight: 'RCtrl', AltLeft: 'LAlt', AltRight: 'RAlt', Space: 'Space', CapsLock: 'Caps', Backquote: '`', Insert: 'Insert', Delete: 'Del', Home: 'Home', End: 'End', Tab: 'Tab', Enter: 'Enter' };
const kname = c => !c ? '—' : KEYN[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num');
const MENUKEY = { RShift: 'ShiftRight', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End' };

// ------------------------------------------------------------------ kolory
const hex2rgb = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = hex2rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
function hex2hsv(h) {
  const [r, g, b] = hex2rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let hh = 0;
  if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((hh * 60 + 360) % 360), mx ? d / mx : 0, mx];
}
function hsv2hex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return rgb2hex(f(5) * 255, f(3) * 255, f(1) * 255);
}
const validHex = s => /^#?[0-9a-f]{6}$/i.test(String(s).trim());
const hpCol = hp => hp > 60 ? 'var(--ac)' : hp > 30 ? '#ffd36e' : '#ff7a7a';

// ------------------------------------------------------------------ kontrolki
const pct = (it, v) => ((v - it.min) / (it.max - it.min) * 100).toFixed(1);
const fmt = (it, v) => (it.step < 1 ? Number(v).toFixed(1).replace('.', ',') : Math.round(v)) + (it.u || '');
const segc = (k, v, opts) => `<div class="seg" data-seg="${k}">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${o === v ? 'on' : ''}">${esc(o)}</button>`).join('')}<i></i></div>`;
function ctl(k, it, dep) {
  const v = getVal(k);
  let h = '';
  switch (it.t) {
    case 'tg': h = `<div class="row"><span>${it.l}</span><button type="button" class="tg" role="switch" aria-checked="${!!v}" aria-label="${it.l}" data-k="${k}"><i></i></button></div>`; break;
    case 'sl': h = `<div class="row col"><div class="rl"><span>${it.l}</span><b data-v="${k}">${fmt(it, v)}</b></div>
      <input type="range" id="r-${k.replace(/[:.]/g, '-')}" data-k="${k}" min="${it.min}" max="${it.max}" step="${it.step}" value="${v}" style="--p:${pct(it, v)}%" aria-label="${it.l}"></div>`; break;
    case 'sel': h = `<div class="row"><span>${it.l}</span><button type="button" class="ddb" data-dd="${k}" aria-haspopup="listbox"><span>${esc(v)}</span>${ic('chevron-down')}</button></div>`; break;
    case 'col': h = `<div class="row"><span>${it.l}</span><button type="button" class="sw" data-cp="${k}" style="background:${v}" aria-label="${it.l}: wybierz kolor"></button></div>`; break;
    case 'chips': h = `<div class="row col"><div class="rl"><span>${it.l}</span></div><div class="chips">${it.o.map(o => `<button type="button" class="chip${v.includes(o) ? ' on' : ''}" data-chip="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`; break;
    case 'seg': h = `<div class="row"><span>${it.l}</span>${segc(k, v, it.o)}</div>`; break;
  }
  return dep ? `<div class="dep${getVal(dep) ? '' : ' off'}" data-w="${dep}"><div>${h}</div></div>` : h;
}
const row = (m, it) => ctl(m.id + '.' + it.id, it, it.w ? m.id + '.' + it.w : null);
const hl = s => {
  if (!query) return esc(s);
  const q = query.toLowerCase(), i = s.toLowerCase().indexOf(q);
  return i < 0 ? esc(s) : esc(s.slice(0, i)) + `<mark>${esc(s.slice(i, i + q.length))}</mark>` + esc(s.slice(i + q.length));
};
function card(m) {
  const on = !!S[m.id], kk = K[m.id], shut = SHUT.has(m.id) && !query;
  return `<article class="card${on ? ' on' : ''}${shut ? ' shut' : ''}" data-m="${m.id}">
    <div class="ch"><span class="ico">${ic(m.i)}</span><div class="tt"><b>${hl(m.n)}</b><small>${m.d}</small></div>
      <div class="acts"><button type="button" class="mbtn" data-mode="${m.id}" data-tip="Tryb klawisza">${kk.mode}</button><button type="button" class="kbtn" data-bind="${m.id}" data-tip="Ustaw klawisz">${kname(kk.key)}</button>
      <button type="button" class="tg" role="switch" aria-checked="${on}" aria-label="${m.n}" data-k="${m.id}"><i></i></button>
      ${m.it.length ? `<button type="button" class="fold" data-fold="${m.id}" aria-label="Zwiń lub rozwiń">${ic('chevron-down')}</button>` : ''}</div></div>
    ${m.it.length ? `<div class="cb"><div><div>${m.it.map(it => row(m, it)).join('')}</div></div></div>` : ''}
  </article>`;
}
const cols = (a, b) => `<div class="cols"><div class="colw">${a}</div><div class="colw">${b}</div></div>`;
const cards = ids => ids.map(id => card(MOD[id])).join('');
const head = (i, t, s, acts = '') => `<div class="ch"><span class="ico">${ic(i)}</span><div class="tt"><b>${t}</b><small>${s}</small></div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const box = inner => `<div class="cb"><div><div>${inner}</div></div></div>`;
function placeSeg(root = document) {
  for (const s of $$('.seg', root)) {
    const b = $('button.on', s), i = $('i', s);
    if (b && i) { i.style.left = b.offsetLeft + 'px'; i.style.width = b.offsetWidth + 'px'; }
  }
}

// ------------------------------------------------------------------ avatary
const SKIN = ['#f1c49d', '#e3ad85', '#c98d62', '#8d5a3b', '#f6d3b8', '#d9a27a'];
const HAIR = ['#24292d', '#6b3f22', '#e9c46a', '#c0392b', '#e8eef0', '#3d2b56'];
let avN = 0;
function avatar(i) {
  const id = 'avg' + (avN++), sk = SKIN[i % 6], hr = HAIR[i % 6], acc = [
    '', `<path d="M20 34a26 26 0 0 1 52 0" stroke="#1b1f22" stroke-width="5" fill="none"/><rect x="15" y="32" width="9" height="16" rx="4" fill="#1b1f22"/><rect x="68" y="32" width="9" height="16" rx="4" fill="#1b1f22"/>`,
    `<path d="M22 26q24-16 48 0v6H22z" fill="#1b1f22"/><path d="M60 30h20v5H60z" fill="#1b1f22"/>`, `<rect x="30" y="38" width="32" height="10" rx="5" fill="#111" opacity=".85"/>`,
    `<path d="M26 52q20 12 40 0v10q-20 9-40 0z" fill="#2b3134"/>`, `<circle cx="66" cy="22" r="5" style="fill:var(--ac)"/>`][i % 6];
  return `<svg viewBox="0 0 92 92" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#245e56"/><stop offset="1" stop-color="#0a2224"/></linearGradient></defs>
    <rect width="92" height="92" fill="url(#${id})"/><path d="M12 92C14 74 28 67 46 67S78 74 80 92Z" style="fill:var(--ac)"/><path d="M40 62h12v8H40z" fill="${sk}" opacity=".85"/>
    <rect x="24" y="18" width="44" height="46" rx="11" fill="${sk}"/><path d="M24 31c0-9 6-14 14-14h16c9 0 14 6 14 14v2c-6-5-14-6-22-5-9 1-16 0-22 3z" fill="${hr}"/>
    <rect x="34" y="40" width="6" height="8" rx="2.5" fill="#1b1f22"/><rect x="52" y="40" width="6" height="8" rx="2.5" fill="#1b1f22"/>
    <path d="M40 55q6 5 12 0" stroke="#7a4a35" stroke-width="2.6" fill="none" stroke-linecap="round"/>${acc}</svg>`;
}
const BANNERS = [
  'radial-gradient(90% 140% at 100% 0%,var(--a35),transparent 60%),radial-gradient(80% 120% at 0% 100%,color-mix(in srgb,var(--ac2) 30%,transparent),transparent 60%),rgba(255,255,255,.04)',
  'linear-gradient(120deg,#0b3b3a,#1d6b5a 40%,#3d4a8f)',
  'linear-gradient(120deg,#3b1d3a,#b4536b 45%,#ffb36e)',
  'linear-gradient(120deg,#071421,#123a66 50%,#2b6cb0)',
  'linear-gradient(120deg,#151719,#2c3236 50%,#4a5257)',
  'repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 10px,transparent 10px 20px),linear-gradient(120deg,var(--a20),rgba(0,0,0,.2))',
];
const STATUS = { Online: 'var(--ac)', 'Zaraz wracam': '#ffd36e', 'Nie przeszkadzać': '#ff7a7a', Niewidoczny: '#8a948f' };

// ------------------------------------------------------------------ gracze (przykładowi)
const PL = [
  { n: 'NovaStrike', t: 'e', hp: 72, d: 24, k: 18, de: 9, w: 'Karabin', lv: 42, ping: 38, c: ['#ff9a8a', '#ffd36e'] },
  { n: 'kubus_pl', t: 'e', hp: 100, d: 11, k: 9, de: 7, w: 'Shotgun', lv: 17, ping: 54, c: ['#ffb36e', '#ff7a7a'] },
  { n: 'VexLynx', t: 'e', hp: 35, d: 41, k: 22, de: 6, w: 'Snajperka', lv: 66, ping: 21, c: ['#c9a4ff', '#ff8fb1'] },
  { n: 'Mirrorr', t: 'e', hp: 88, d: 63, k: 6, de: 11, w: 'Pistolet', lv: 23, ping: 72, c: ['#8fd3ff', '#b9a4ff'] },
  { n: 'TTV_Orbit', t: 'e', hp: 54, d: 88, k: 14, de: 14, w: 'Uzi', lv: 51, ping: 44, c: ['#ffd36e', '#e6f77a'] },
  { n: 'zetka77', t: 'e', hp: 19, d: 120, k: 3, de: 12, w: 'Kusza', lv: 8, ping: 96, c: ['#ff7a7a', '#ffa94d'] },
  { n: 'frostbyte', t: 'f', hp: 91, d: 6, k: 12, de: 8, w: 'Karabin', lv: 37, ping: 29, c: ['#7cf5d4', '#6cc8ff'] },
  { n: 'Lumen', t: 'f', hp: 60, d: 14, k: 8, de: 9, w: 'Snajperka', lv: 29, ping: 33, c: ['#5ef0a4', '#e6f77a'] },
  { n: 'dark_raptor', t: 'f', hp: 100, d: 9, k: 16, de: 5, w: 'Shotgun', lv: 58, ping: 41, c: ['#9fb5ad', '#7cf5d4'] },
];
const PN = Object.fromEntries(PL.map(p => [p.n, p]));
const ini = n => String(n).replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
const avs = p => `style="background:linear-gradient(135deg,${p.c[0]},${p.c[1]})"`;
const kd = p => (p.k / Math.max(1, p.de)).toFixed(2).replace('.', ',');
const licOf = n => LIC.find(l => l.nick && l.nick.toLowerCase() === String(n).toLowerCase());
const myLic = () => licOf(PROF.nick);
function planChip(l, short) {
  if (!l) return `<span class="plan" style="--pc:#8a948f">${ic('lock')}Brak licencji</span>`;
  const p = PLAN[l.plan], st = licState(l);
  if (st.k === 'x') return `<span class="plan" style="--pc:#ff7a7a">${ic('hourglass')}Wygasła</span>`;
  if (st.k === 's') return `<span class="plan" style="--pc:#8a948f">${ic('pause')}Zawieszona</span>`;
  const days = l.plan === 'life' ? '' : ` · ${Math.ceil((l.exp - Date.now()) / DAY)} d`;
  return `<span class="plan" style="--pc:${p.c}">${ic(l.plan === 'life' ? 'crown' : 'key-round')}${short ? p.s : p.n}${short ? days : ''}</span>`;
}

function prow(p) {
  const tags = (PF.friend.includes(p.n) ? '<span class="tag f">Znajomy</span>' : '') + (PF.prio.includes(p.n) ? '<span class="tag p">Priorytet</span>' : '');
  return `<button type="button" class="pr${drawerP === p.n ? ' sel' : ''}" data-p="${p.n}"><span class="av" ${avs(p)}>${ini(p.n)}</span>
    <span class="nm"><b><span>${p.n}</span>${tags}</b><small><span class="dot" style="background:${p.t === 'e' ? '#ff7a7a' : 'var(--ac)'}"></span>${p.t === 'e' ? 'Przeciwnik' : 'Drużyna'} · ${p.w}</small></span>
    <span class="hp" title="Zdrowie ${p.hp}"><i style="width:${p.hp}%;background:${hpCol(p.hp)}"></i></span><span class="ds">${p.d} m</span>${ic('chevron-right')}</button>`;
}
const plist = () => PL.filter(p => UI.pf === 'Wszyscy' || (UI.pf === 'Wrogowie' ? p.t === 'e' : p.t === 'f')).map(prow).join('');
function pagePlayers() {
  const left = `<article class="card on">${head('users', 'Gracze na serwerze', `Rivals · Arena · ${PL.length + 1}/10 graczy`)}
    ${box(`<div class="pfil">${segc('ui:pf', UI.pf, ['Wszyscy', 'Wrogowie', 'Drużyna'])}<span class="note">Kliknij, aby otworzyć profil</span></div><div class="plist" id="plist">${plist()}</div>
      <p class="note" style="margin:8px 2px 2px">Nicki i statystyki graczy są przykładowe.</p>`)}</article>`;
  return cols(left, cards(['tgt', 'move', 'fly', 'noclip']));
}

// ------------------------------------------------------------------ panel profilu gracza
const drawer = $('#drawer'), shade = $('#shade');
let drawerP = null;
function pextra(p) {
  const r = rng(hash(p.n));
  const ws = ['Karabin', 'Snajperka', 'Shotgun', 'Pistolet', 'Uzi', 'Kusza'];
  let w = ws.map(n => [n, n === p.w ? 40 + r() * 25 : r() * 22]);
  const sum = w.reduce((a, b) => a + b[1], 0);
  w = w.map(([n, v]) => [n, Math.round(v / sum * 100)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const maps = ['Arena', 'Doki', 'Magazyn', 'Dach', 'Pustynia'];
  const m = Array.from({ length: 5 }, (_, i) => ({ win: r() > .45, map: maps[Math.floor(r() * maps.length)], k: Math.floor(r() * 18) + 2, d: Math.floor(r() * 10) + 1, ago: i === 0 ? 'teraz' : `${Math.floor(r() * 30) + 18 * i} min temu` }));
  return { w, m, win: Math.round(40 + r() * 35), hrs: Math.round(30 + r() * 600), hs: Math.round(15 + r() * 45) };
}
function drawerHTML(p) {
  const x = pextra(p), fr = PF.friend.includes(p.n), pr = PF.prio.includes(p.n), l = licOf(p.n);
  return `<div class="dh" style="--pc1:${p.c[0]};--pc2:${p.c[1]}">
      <button type="button" class="ib x" data-close-drawer aria-label="Zamknij">${ic('x')}</button>
      <span class="av big" ${avs(p)}>${ini(p.n)}</span>
      <h3>${p.n}${fr ? ic('badge-check') : ''}</h3>
      <p>Poziom ${p.lv} · ${p.t === 'e' ? 'Przeciwnik' : 'Twoja drużyna'} · ping ${p.ping} ms</p>
      <div class="dmeta"><span class="badge"><span class="dot" style="background:${p.t === 'e' ? '#ff7a7a' : 'var(--ac)'}"></span>${p.t === 'e' ? 'Wróg' : 'Drużyna'}</span>
        ${pr ? `<span class="badge st-x">${ic('target')}Priorytet</span>` : ''}${l ? planChip(l) : ''}</div>
    </div>
    <div class="db">
      <div class="kv"><div><small>K/D</small><b>${kd(p)}</b></div><div><small>Wygrane</small><b>${x.win}%</b></div><div><small>Headshoty</small><b>${x.hs}%</b></div></div>
      <div><h5>Ulubiona broń</h5><div class="wu">${x.w.map(([n, v], i) => `<div><span>${n}</span><i style="width:${Math.max(4, v)}%;animation-delay:${i * 80}ms"></i><em>${v}%</em></div>`).join('')}</div></div>
      <div><h5>Ostatnie mecze</h5><div class="mt">${x.m.map(m => `<div><span class="w ${m.win ? 'win' : 'loss'}">${m.win ? 'W' : 'P'}</span><span>${m.map}</span><b>${m.k}/${m.d}</b><span>${m.ago}</span></div>`).join('')}</div></div>
      <div><h5>Akcje</h5><div class="btns">
        <button type="button" class="btn${pr ? ' on' : ''}" data-pa="prio">${ic('target')}Priorytet</button>
        <button type="button" class="btn${fr ? ' on' : ''}" data-pa="friend">${ic(fr ? 'user-check' : 'user-plus')}Znajomy</button>
        <button type="button" class="btn" data-pa="spec">${ic('binoculars')}Obserwuj</button>
        <button type="button" class="btn" data-pa="copy">${ic('copy')}Kopiuj nick</button>
        <button type="button" class="btn pri" data-pa="lic">${ic('key-round')}${l ? 'Przedłuż licencję' : 'Nadaj licencję'}</button></div></div>
      <p class="note">Statystyki są przykładowe (${x.hrs} h gry).</p>
    </div>`;
}
function openDrawer(n) {
  drawerP = n; drawer.innerHTML = drawerHTML(PN[n]);
  for (const r of $$('.pr')) r.classList.toggle('sel', r.dataset.p === n);
  drawer.classList.add('show'); shade.classList.add('show');
}
function closeDrawer() {
  drawer.classList.remove('show'); shade.classList.remove('show'); drawerP = null;
  for (const r of $$('.pr.sel')) r.classList.remove('sel');
}

// ------------------------------------------------------------------ scena gry + ESP
const SE = [{ p: 'NovaStrike', x: 520, y: 640, h: 160 }, { p: 'VexLynx', x: 1012, y: 604, h: 112 }, { p: 'kubus_pl', x: 870, y: 742, h: 232 }];
const SHIRT = { NovaStrike: '#e0605a', VexLynx: '#c95a7a', kubus_pl: '#d9824b' };
function fig(e, color, op = 1) {
  const u = e.h / 10, x = e.x, y = e.y, one = !!color;
  const sh = color || SHIRT[e.p] || '#e0605a', pa = color || '#2f2a3a', sk = color || '#f0c39d', gn = color || '#1d2326';
  const r = (x0, y0, w, h, f, rx = 0) => `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${f}"/>`;
  return `<g opacity="${op}">` +
    r(x - 1.3 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) + r(x + .15 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) +
    r(x - 1.6 * u, y - 7.4 * u, 3.2 * u, 3.6 * u, sh, u * .3) + (one ? '' : r(x - 1.6 * u, y - 7.4 * u, 1 * u, 3.6 * u, '#00000033', u * .3)) +
    r(x - 2.55 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) + r(x + 1.65 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) +
    r(x - 1.15 * u, y - 10 * u, 2.3 * u, 2.4 * u, sk, u * .45) +
    (one ? '' : r(x - .7 * u, y - 9.1 * u, .35 * u, .5 * u, '#1b1f22') + r(x + .35 * u, y - 9.1 * u, .35 * u, .5 * u, '#1b1f22') + r(x - 1.15 * u, y - 10 * u, 2.3 * u, .7 * u, '#2b2f33', u * .3)) +
    r(x + .9 * u, y - 6.1 * u, 3.4 * u, .75 * u, gn, u * .15) + r(x + 2.1 * u, y - 5.5 * u, .5 * u, 1 * u, gn) + `</g>`;
}
const boxOf = e => { const u = e.h / 10; return { x: e.x - 2.75 * u, y: e.y - 10.2 * u, w: 5.5 * u, h: 10.2 * u, u }; };
function espSVG(list, W, H, fs) {
  if (!S.esp) return '';
  const c = S['esp.boxc'], st = S['esp.style'];
  let o = '';
  for (const e of list) {
    const p = PN[e.p];
    if (!p || p.d > S['esp.maxd'] || p.hp <= 0) continue;
    const b = boxOf(e), x2 = b.x + b.w, y2 = b.y + b.h, cx = b.x + b.w / 2, sw = Math.max(1.5, fs / 8);
    if (S['esp.tr']) {
      const oy = { Dół: H, Środek: H / 2, Góra: 0 }[S['esp.tro']];
      o += `<line x1="${W / 2}" y1="${oy}" x2="${cx}" y2="${S['esp.tro'] === 'Góra' ? b.y : y2}" stroke="${c}" stroke-width="${sw}" opacity=".7"/>`;
    }
    if (S['esp.skel']) {
      const u = b.u, x = e.x, y = e.y, L = (a, bb, cc, d) => `M${a} ${bb}L${cc} ${d}`;
      o += `<path d="${L(x, y - 8.7 * u, x, y - 4 * u)}${L(x - 1.9 * u, y - 7 * u, x + 1.9 * u, y - 7 * u)}${L(x - 1.9 * u, y - 7 * u, x - 2.1 * u, y - 4.6 * u)}${L(x + 1.9 * u, y - 7 * u, x + 2.1 * u, y - 4.6 * u)}${L(x, y - 4 * u, x - .7 * u, y)}${L(x, y - 4 * u, x + .7 * u, y)}" stroke="#fff" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity=".85"/>`;
    }
    if (S['esp.box']) {
      if (st === '2D') o += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="${sw * 3}"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
      else if (st === 'Rogi') {
        const l = b.w * .28, d = `M${b.x} ${b.y + l}V${b.y}H${b.x + l}M${x2 - l} ${b.y}H${x2}V${b.y + l}M${x2} ${y2 - l}V${y2}H${x2 - l}M${b.x + l} ${y2}H${b.x}V${y2 - l}`;
        o += `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="${sw * 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${sw * 1.4}" stroke-linecap="round"/>`;
      } else {
        const dx = b.w * .22, dy = -b.w * .14;
        o += `<g fill="none" stroke="${c}" stroke-width="${sw}"><rect x="${b.x + dx}" y="${b.y + dy}" width="${b.w}" height="${b.h}" opacity=".45"/>
          <path d="M${b.x} ${b.y}l${dx} ${dy}M${x2} ${b.y}l${dx} ${dy}M${x2} ${y2}l${dx} ${dy}M${b.x} ${y2}l${dx} ${dy}" opacity=".6"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/></g>`;
      }
    }
    if (S['esp.hp']) {
      const bx = b.x - sw * 4 - 2, hh = b.h * p.hp / 100;
      o += `<rect x="${bx - 1}" y="${b.y - 1}" width="${sw * 2.4 + 2}" height="${b.h + 2}" rx="2" fill="#000" opacity=".55"/><rect x="${bx}" y="${y2 - hh}" width="${sw * 2.4}" height="${hh}" rx="1.5" fill="${hpCol(p.hp)}"/>`;
    }
    if (S['esp.name']) o += `<text class="esp-l" x="${cx}" y="${b.y - fs * .55}" text-anchor="middle" fill="#fff" style="font-size:${fs}px">${p.n}</text>`;
    let by = y2 + fs * 1.15;
    if (S['esp.dist']) { o += `<text class="esp-l" x="${cx}" y="${by}" text-anchor="middle" fill="${c}" style="font-size:${fs * .85}px">${p.d} m</text>`; by += fs; }
    if (S['esp.weap']) o += `<text class="esp-l" x="${cx}" y="${by}" text-anchor="middle" fill="#cfe9dd" style="font-size:${fs * .8}px">${p.w}</text>`;
  }
  return o;
}
function chamSVG(list) {
  if (!S.cham) return '';
  const c = S['cham.fill'], a = S['cham.alpha'] / 100;
  return list.map(e => (S['cham.glow'] ? `<g filter="url(#glow)">${fig(e, c, Math.min(1, a + .25))}</g>` : '') + fig(e, c, a)).join('');
}
const scene = $('#scene'), BASEHUE = 148;
function applyScene() {
  $('#enemies').innerHTML = SE.map(e => fig(e)).join('');
  $('#chams').innerHTML = chamSVG(SE);
  $('#esp').innerHTML = espSVG(SE, 1600, 900, 17);
  const w = S.world, fov = w ? S['world.fov'] : 90, k = 90 / fov;
  const tf = `translate(800 450) scale(${k.toFixed(3)}) translate(-800 -450)`;
  for (const id of ['world', 'chams', 'esp']) $('#' + id).setAttribute('transform', tf);
  // scena w kolorach motywu: filtr SVG tylko na otoczeniu, ESP i chams zostają w swoich kolorach
  const [h, s] = hex2hsv(T.ac);
  $('#fhue').setAttribute('values', T.scene ? String(((h - BASEHUE) % 360 + 360) % 360) : '0');
  $('#fsat').setAttribute('values', T.scene && s < .2 ? '0.12' : '1');
  const f = [];
  if (T.bg === 'Rozmyte') f.push('blur(7px)');
  if (T.bg === 'Ciemne') f.push('brightness(.35) saturate(.7)');
  if (w && S['world.full']) f.push('brightness(1.3) saturate(1.08)');
  scene.style.filter = f.join(' ');
  $('#fog').style.display = w && S['world.fog'] ? 'none' : '';
  const amb = $('#amb');
  amb.setAttribute('fill', S['world.ambc']);
  amb.setAttribute('opacity', w && S['world.amb'] ? '.55' : '0');
  drawXH();
  const ring = $('#fovring'), show = S.aim && S['aim.fovc'];
  ring.hidden = !show;
  if (show) { const d = Math.round(S['aim.fov'] * 2.2); ring.style.width = ring.style.height = d + 'px'; ring.style.borderColor = S['aim.fovcol']; }
}
function drawXH() {
  const el = $('#xh');
  if (!S.xh) { el.innerHTML = '<path d="M-6 0H6M0 -6V6" stroke="#fff" stroke-width="2" opacity=".8"/>'; return; }
  const s = S['xh.size'], g = S['xh.gap'], t = S['xh.th'], c = S['xh.c'], st = S['xh.style'];
  const cross = `M${-g - s} 0H${-g}M${g} 0H${g + s}M0 ${-g - s}V${-g}M0 ${g}V${g + s}`;
  const shape = (stroke, w) => {
    let o = '';
    if (st === 'Krzyż' || st === 'Krzyż + kropka') o += `<path d="${cross}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
    if (st === 'Okrąg') o += `<circle r="${s}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
    if (st === 'Kropka' || st === 'Krzyż + kropka') o += `<circle r="${(w / 2 + .6).toFixed(1)}" fill="${stroke}"/>`;
    return o;
  };
  el.innerHTML = (S['xh.ol'] ? shape('rgba(0,0,0,.6)', t + 2) : '') + shape(c, t);
}
const PV = [{ p: 'NovaStrike', x: 200, y: 222, h: 165 }];
function drawPreview() {
  const g = $('#pvb');
  if (g) g.innerHTML = PV.map(e => fig(e)).join('') + chamSVG(PV) + espSVG(PV, 400, 250, 13);
}
function pageRender() {
  const pv = `<article class="card on">${head('aperture', 'Podgląd', 'ESP z obecnymi ustawieniami')}
    <div class="prev"><svg viewBox="0 0 400 250" aria-label="Podgląd ESP"><defs><linearGradient id="pvf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e4c49"/><stop offset="1" stop-color="#0a1c1e"/></linearGradient></defs>
      <path d="M0 196 C90 182 300 182 400 196 V250 H0Z" fill="url(#pvf)"/><ellipse cx="200" cy="224" rx="52" ry="8" fill="#000" opacity=".35"/><g id="pvb"></g></svg></div></article>`;
  return cols(cards(['esp', 'world']), pv + cards(['cham', 'xh']));
}

// ------------------------------------------------------------------ profil
const HOURS = [2.1, 3.4, 1.2, 0, 4.6, 5.2, 3.1, 2.7, 1.9, 3.8, .8, 4.1, 5.6, 2.4];
const DN = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
const ago = off => { const d = new Date(); d.setDate(d.getDate() - off); return d; };
function ring(frac, color, big, small) {
  const r = 30, c = 2 * Math.PI * r;
  return `<div class="ring"><svg viewBox="0 0 72 72"><circle class="bgc" cx="36" cy="36" r="${r}"/><circle class="fg" cx="36" cy="36" r="${r}" stroke="${color}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-off="${(c * (1 - frac)).toFixed(1)}"/></svg><div>${big}<small>${small}</small></div></div>`;
}
function banHTML() {
  return `<div class="pav"><span class="av">${avatar(PROF.av)}</span><i class="st" style="background:${STATUS[PROF.st] || STATUS.Online}" title="${esc(PROF.st)}"></i></div>
    <div style="flex:1"><p class="note" style="margin:0 0 3px">${esc(PROF.st)}</p><h3>${esc(PROF.nick)} ${ic('badge-check')}</h3>
      <p class="bio">${esc(PROF.bio)}</p>
      <div class="meta">${planChip(myLic())}<span class="badge">${ic('fingerprint')}UID 00427</span><span class="badge">${ic('calendar')}Od marca 2025</span><span class="badge">${ic('at-sign')}${esc(PROF.nick.toLowerCase())}</span></div></div>
    <div class="btns" style="align-self:flex-start"><button type="button" class="btn${UI.edit ? ' on' : ''}" id="editBtn">${ic('pen-line')}${UI.edit ? 'Gotowe' : 'Edytuj profil'}</button></div>`;
}
function licCard() {
  const l = myLic();
  if (!l) return `<article class="card" id="licCard">${head('key-round', 'Licencja', 'Nie masz aktywnej licencji')}
    ${box(`<div class="hintbox warn" style="margin:10px 0 8px">${ic('triangle-alert')}<span>Na koncie ${esc(PROF.nick)} nie ma licencji. Aktywuj klucz albo nadaj sobie licencję w zakładce Licencje.</span></div>`)}
    <form class="redeem" id="redeem"><input class="inp mono" id="rkey" placeholder="FERN-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" aria-label="Klucz licencji"><button type="submit" class="btn pri">${ic('key-round')}Aktywuj</button></form></article>`;
  const p = PLAN[l.plan], st = licState(l), life = l.plan === 'life';
  const days = life ? '∞' : st.k === 'x' ? '0' : st.k === 's' ? Math.ceil((l.rem || 0) / DAY) : Math.ceil((l.exp - Date.now()) / DAY);
  return `<article class="card on" id="licCard">${head('key-round', 'Licencja', 'Twój dostęp do FernFlower', `<span class="badge ${stCls(st.k)}">${ic(st.k === 'a' ? 'circle-check' : st.k === 'w' ? 'hourglass' : st.k === 's' ? 'pause' : 'circle-x')}${st.t}</span>`)}
    <div class="lic">${ring(st.f, p.c, days, life ? 'bez limitu' : 'dni')}<div style="flex:1">
      <h4><span class="dot" style="background:${p.c};width:8px;height:8px"></span>${p.n}</h4>
      <p class="note">${st.s}</p><p class="note">Od ${fd(l.start)}${l.note ? ' · ' + esc(l.note) : ''}</p>
      <div class="btns" style="margin-top:7px;align-items:center"><span class="badge mono">${l.key.slice(0, 10)}••••-••••</span><button type="button" class="ib" data-copykey="${l.id}" data-tip="Kopiuj klucz">${ic('copy')}</button></div></div></div>
    <form class="redeem" id="redeem"><input class="inp mono" id="rkey" placeholder="Masz klucz? FERN-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" aria-label="Klucz licencji"><button type="submit" class="btn">${ic('plus')}Aktywuj</button></form></article>`;
}
function editHTML() {
  return `<div class="dep${UI.edit ? '' : ' off'}" id="editBox"><div><article class="card on" style="margin-top:10px">${head('user-cog', 'Edytuj profil', 'Zmiany widać od razu w całym GUI')}
    ${box(`<div style="display:flex;flex-direction:column;gap:10px;padding:10px 0 8px">
      <div class="two"><div class="field"><label for="pf-nick">Nick</label><input class="inp" id="pf-nick" maxlength="20" value="${esc(PROF.nick)}" autocomplete="off"></div>
        <div class="field"><label>Status</label><button type="button" class="ddb" data-dd="pf:st" style="height:30px"><span>${esc(PROF.st)}</span>${ic('chevron-down')}</button></div></div>
      <div class="field"><label for="pf-bio">Opis</label><input class="inp" id="pf-bio" maxlength="70" value="${esc(PROF.bio)}" autocomplete="off"></div>
      <div class="field"><label>Avatar</label><div class="avpick">${Array.from({ length: 6 }, (_, i) => `<button type="button" data-av="${i}" class="${i === PROF.av ? 'on' : ''}" aria-label="Avatar ${i + 1}"><span class="av">${avatar(i)}</span></button>`).join('')}</div></div>
      <div class="field"><label>Baner</label><div class="bnpick">${BANNERS.map((b, i) => `<button type="button" data-bn="${i}" class="${i === PROF.bn ? 'on' : ''}" style="background:${b}" aria-label="Baner ${i + 1}"></button>`).join('')}</div></div>
    </div>`)}</article></div></div>`;
}
function pageProfile() {
  const tot = HOURS.reduce((a, b) => a + b, 0), mx = Math.max(...HOURS);
  const bars = HOURS.map((h, i) => `<div data-h="${String(h).replace('.', ',')} h"><i style="height:${Math.max(3, h / mx * 100)}%;animation-delay:${i * 35}ms"></i><span>${DN[ago(13 - i).getDay()]}</span></div>`).join('');
  const sess = [[0, 'Arena', '2 h 14 min'], [1, 'Arena', '1 h 05 min'], [2, 'Duel', '48 min'], [4, 'Arena', '3 h 20 min']].map(([o, m, t]) => {
    const d = ago(o); return `<div>${ic('history')}<b>${o === 0 ? 'Dziś' : o === 1 ? 'Wczoraj' : pl2(d.getDate()) + '.' + pl2(d.getMonth() + 1)}</b><span>Rivals · ${m}</span><em>${t}</em></div>`;
  }).join('');
  const ach = [['sparkles', 'Early Access', 'Od pierwszej wersji', 1], ['timer', '100 godzin', 'Czas z FernFlower', 1], ['folder', 'Twórca konfigów', 'Zapisane konfigi', 1],
    ['cpu', 'Beta tester', 'Testy wersji 2.x', 1], ['calendar', 'Rok z nami', 'Jeszcze 86 dni', 0], ['trophy', '1000 godzin', '182 z 1000', 0]]
    .map(([i, t, s, ok]) => `<div class="${ok ? '' : 'lock'}"><span class="ai">${ic(ok ? i : 'lock')}</span><div><b>${t}</b><small>${s}</small></div></div>`).join('');
  const left = `<article class="card on">${head('chart-column', 'Aktywność', 'Godziny w grze, ostatnie 14 dni', `<b style="font-size:12px">${tot.toFixed(1).replace('.', ',')} h</b>`)}<div class="act">${bars}</div><div style="height:10px"></div></article>
    <article class="card on">${head('history', 'Ostatnie sesje', 'Gdzie i jak długo grałeś')}${box(`<div class="lst">${sess}</div>`)}</article>`;
  const right = licCard() + `<article class="card on">${head('trophy', 'Osiągnięcia', '4 z 6 odblokowane')}<div class="ach">${ach}</div></article>`;
  return `<div class="ban" id="ban" style="--bannerbg:${BANNERS[PROF.bn] || BANNERS[0]}">${banHTML()}</div>${editHTML()}
    <div class="stats">
      <div class="stat"><small>${ic('timer')}Czas z FernFlower</small><b data-count="182" data-suf=" h">0 h</b><em>+12 h w tym tygodniu</em></div>
      <div class="stat"><small>${ic('activity')}Sesje</small><b data-count="341">0</b><em>śr. 32 min</em></div>
      <div class="stat"><small>${ic('folder')}Konfigi</small><b data-count="${4 + Object.keys(CFG).length}">0</b><em>${Object.keys(CFG).length} własne</em></div>
      <div class="stat"><small>${ic('flame')}Dni z rzędu</small><b data-count="9">0</b><em>rekord 21</em></div>
    </div>${cols(left, right)}
    <p class="note" style="margin:10px 4px 2px">Wersja pokazowa: funkcje FernFlower są atrapami, a dane profilu są przykładowe.</p>`;
}
function refreshMe() {
  $('#meBtn').innerHTML = `<span class="av">${avatar(PROF.av)}</span><span class="tx" style="display:flex;flex-direction:column;gap:2px;align-items:flex-start"><b>${esc(PROF.nick)}</b>${planChip(myLic(), true)}</span>`;
  renderWM(); renderStatus();
  const b = $('#ban');
  if (b) { b.innerHTML = banHTML(); b.style.setProperty('--bannerbg', BANNERS[PROF.bn] || BANNERS[0]); }
}

// ------------------------------------------------------------------ licencje
function licIssue(nick, pid, note, keyOnly) {
  nick = keyOnly ? '' : String(nick || '').trim().slice(0, 20);
  const now = Date.now();
  if (nick) {
    const ex = licOf(nick);
    if (ex) {
      if (ex.plan === 'life' && !ex.paused) return { msg: `${nick} ma już Lifetime`, bad: true };
      if (ex.paused) { ex.paused = false; ex.exp = ex.plan === 'life' ? null : now + (ex.rem || 0); ex.rem = null; }
      const st = licState(ex);
      if (pid === 'life') { ex.plan = 'life'; ex.exp = null; }
      else { if (st.k === 'x') ex.start = now; ex.exp = addPlan(st.k === 'x' ? now : Math.max(ex.exp || now, now), pid); ex.plan = pid; }
      if (note) ex.note = note;
      return { l: ex, ext: true };
    }
  }
  const l = { id: genKey(), key: genKey(), nick, plan: pid, start: now, exp: nick ? addPlan(now, pid) : null, paused: false, rem: null, note: note || '', t: now };
  LIC.unshift(l);
  return { l, ext: false };
}
function licPreview() {
  const nick = UI.lnick.trim(), p = PLAN[UI.lplan];
  if (!nick) return `<div class="hintbox">${ic('ticket')}<span>Bez nicku powstanie <b>klucz do aktywacji</b> (${p.n}). Czas liczy się od chwili aktywacji.</span></div>`;
  const ex = licOf(nick);
  if (ex && ex.plan === 'life' && !ex.paused) return `<div class="hintbox warn">${ic('crown')}<span><b>${esc(nick)}</b> ma już licencję Lifetime. Nie trzeba niczego nadawać.</span></div>`;
  if (ex) {
    const st = licState(ex);
    if (UI.lplan === 'life') return `<div class="hintbox">${ic('crown')}<span>Licencja <b>${esc(nick)}</b> zostanie zmieniona na <b>Lifetime</b>.</span></div>`;
    const base = st.k === 'x' ? Date.now() : ex.paused ? Date.now() + (ex.rem || 0) : Math.max(ex.exp, Date.now());
    return `<div class="hintbox">${ic('calendar-plus')}<span><b>${esc(nick)}</b> ma licencję (${st.t.toLowerCase()}). Po przedłużeniu o ${p.n.toLowerCase()} będzie ważna do <b>${fd(addPlan(base, UI.lplan))}</b>.</span></div>`;
  }
  return `<div class="hintbox">${ic('calendar-clock')}<span>Licencja dla <b>${esc(nick)}</b> będzie ważna ${UI.lplan === 'life' ? '<b>bez limitu</b>' : `do <b>${fd(addPlan(Date.now(), UI.lplan))}</b>`}.</span></div>`;
}
function lrow(l) {
  const p = PLAN[l.plan], st = licState(l), me = l.nick && l.nick.toLowerCase() === PROF.nick.toLowerCase();
  const who = l.nick ? `<b>${esc(l.nick)}${me ? ' <span class="tag f">Ty</span>' : ''}</b>` : `<b class="st-s">Nieprzypisany klucz</b>`;
  const av = !l.nick ? `<span class="av" style="background:rgba(255,255,255,.08);color:var(--dim)">${ic('ticket')}</span>` : me ? `<span class="av">${avatar(PROF.av)}</span>`
    : PN[l.nick] ? `<span class="av" ${avs(PN[l.nick])}>${ini(l.nick)}</span>` : `<span class="av" style="background:linear-gradient(135deg,${p.c},#ffffff)">${ini(l.nick)}</span>`;
  return `<div class="lr${UI.flash === l.id ? ' flash' : ''}" data-lid="${l.id}">${av}
    <div class="nm">${who}<small class="mono">${l.key}${l.note ? ' · ' + esc(l.note) : ''}</small></div>
    <div class="pcol"><span class="plan" style="--pc:${p.c}">${ic(l.plan === 'life' ? 'crown' : 'key-round')}${p.n}</span></div>
    <div class="left" style="--pc:${st.k === 'x' ? '#ff7a7a' : st.k === 'w' ? '#ffd36e' : p.c}"><small><b class="${stCls(st.k)}">${st.t}</b> · ${st.s}</small><span class="hp"><i style="width:${(st.f * 100).toFixed(1)}%"></i></span></div>
    <div class="acts">
      <button type="button" class="ib" data-lcopy="${l.id}" data-tip="Kopiuj klucz">${ic('copy')}</button>
      <button type="button" class="ib" data-lext="${l.id}" data-tip="${l.nick ? 'Przedłuż' : 'Zmień plan'}">${ic('calendar-plus')}</button>
      ${l.nick ? `<button type="button" class="ib" data-lpause="${l.id}" data-tip="${l.paused ? 'Wznów' : 'Zawieś'}">${ic(l.paused ? 'play' : 'pause')}</button>` : ''}
      <button type="button" class="ib red" data-ldel="${l.id}" data-tip="Usuń">${ic('trash-2')}</button>
    </div></div>`;
}
function licFiltered() {
  const q = UI.lq.trim().toLowerCase();
  return LIC.filter(l => {
    const k = licState(l).k;
    const f = { Wszystkie: true, Aktywne: k === 'a' || k === 'w', Wygasa: k === 'w', Wygasłe: k === 'x', Zawieszone: k === 's', Klucze: k === 'u' }[UI.lf];
    return f && (!q || (l.nick + ' ' + l.key + ' ' + l.note).toLowerCase().includes(q));
  });
}
const ltable = () => { const L = licFiltered(); return L.length ? L.map(lrow).join('') : `<p class="note" style="padding:14px 6px">Brak licencji w tym widoku.</p>`; };
function licStats() {
  const s = LIC.map(l => licState(l).k);
  return [['circle-check', 'Aktywne', s.filter(k => k === 'a' || k === 'w').length, `${LIC.filter(l => l.plan === 'life').length} z nich Lifetime`],
    ['hourglass', 'Wygasają w 7 dni', s.filter(k => k === 'w').length, 'warto przedłużyć'],
    ['circle-x', 'Wygasłe', s.filter(k => k === 'x').length, `${s.filter(k => k === 's').length} zawieszone`],
    ['ticket', 'Klucze do aktywacji', s.filter(k => k === 'u').length, `${LIC.length} licencji razem`]];
}
const statsHTML = (count) => `<div class="lstats">${licStats().map(([i, t, n, s]) => `<div class="stat"><small>${ic(i)}${t}</small><b ${count ? `data-count="${n}"` : ''}>${count ? 0 : n}</b><em>${s}</em></div>`).join('')}</div>`;
function sideHTML() {
  const by = PLANS.map(p => [p, LIC.filter(l => l.plan === p.id).length]), mx = Math.max(1, ...by.map(b => b[1]));
  const soon = LIC.filter(l => licState(l).k === 'w').sort((a, b) => a.exp - b.exp);
  return `<article class="card on">${head('chart-column', 'Plany', 'Ile licencji z każdego planu')}
      ${box(`<div class="wu" style="padding:10px 0 6px">${by.map(([p, n], i) => `<div style="grid-template-columns:96px minmax(0,1fr) 22px"><span><span class="dot" style="background:${p.c};margin-right:6px"></span>${p.n}</span><i style="width:${Math.max(3, n / mx * 100)}%;background:${p.c};animation-delay:${i * 60}ms"></i><em>${n}</em></div>`).join('')}</div>`)}</article>
    <article class="card${soon.length ? ' on' : ''}">${head('hourglass', 'Wygasają wkrótce', soon.length ? 'Przedłuż jednym kliknięciem' : 'Nic nie wygasa w ciągu 7 dni')}
      ${soon.length ? box(`<div class="lst">${soon.map(l => `<div><b>${esc(l.nick)}</b><span class="st-w">${licState(l).s.split(' · ')[0]}</span><em><button type="button" class="btn" style="height:24px;padding:0 8px" data-lquick="${l.id}">${ic('calendar-plus')}+1 miesiąc</button></em></div>`).join('')}</div>`) : ''}</article>`;
}
function pageLicenses() {
  const nicks = [...new Set([PROF.nick, ...PL.map(p => p.n), ...LIC.map(l => l.nick).filter(Boolean)])];
  const form = `<article class="card on">${head('key-round', 'Nadaj licencję', 'Wybierz osobę i czas trwania')}
    <form class="lform" id="lform">
      <div class="two"><div class="field"><label for="l-nick">Nick gracza</label><input class="inp" id="l-nick" list="l-nicks" maxlength="20" placeholder="np. NovaStrike" value="${esc(UI.lnick)}" autocomplete="off"></div>
        <div class="field"><label for="l-note">Notatka</label><input class="inp" id="l-note" maxlength="30" placeholder="np. klan, tester" value="${esc(UI.lnote)}" autocomplete="off"></div></div>
      <datalist id="l-nicks">${nicks.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="field"><label>Czas trwania</label><div class="plans">${PLANS.map(p => `<button type="button" class="pl${p.id === UI.lplan ? ' on' : ''}" data-plan="${p.id}" style="--pc:${p.c}"><b><span class="dot" style="background:${p.c}"></span>${p.n}</b><small>${p.id === 'life' ? 'bez limitu' : 'do ' + fd(addPlan(Date.now(), p.id))}</small></button>`).join('')}</div></div>
      <div id="lprev">${licPreview()}</div>
      <div class="btns"><button type="submit" class="btn pri">${ic('badge-check')}Nadaj licencję</button><button type="button" class="btn" id="keyOnly">${ic('ticket')}Wygeneruj sam klucz</button></div>
      <div id="newkey">${UI.newKey ? newKeyHTML() : ''}</div>
    </form></article>`;
  const list = `<article class="card on" style="margin-top:10px">${head('layers', 'Wszystkie licencje', 'Zapisują się tylko w tej przeglądarce', `<button type="button" class="ib" id="lseed" data-tip="Przywróć przykładowe">${ic('rotate-ccw')}</button>`)}
    <div class="lfilt">${segc('ui:lf', UI.lf, ['Wszystkie', 'Aktywne', 'Wygasa', 'Wygasłe', 'Zawieszone', 'Klucze'])}<input class="inp" id="lq" type="search" placeholder="Szukaj nicku lub klucza" value="${esc(UI.lq)}" autocomplete="off" aria-label="Szukaj licencji"></div>
    <div class="ltab"><div class="lhead"><span></span><span>Gracz i klucz</span><span>Plan</span><span>Stan</span><span style="text-align:right">Akcje</span></div><div id="ltab" style="display:flex;flex-direction:column;gap:4px">${ltable()}</div></div></article>`;
  return statsHTML(true) + cols(form, `<div class="colw" id="lside">${sideHTML()}</div>`) + list;
}
const newKeyHTML = () => UI.newKey ? `<div class="newkey">${ic('key-round')}<b class="mono">${UI.newKey.key}</b><span class="plan" style="--pc:${PLAN[UI.newKey.plan].c}">${PLAN[UI.newKey.plan].n}</span><button type="button" class="ib" data-lcopy="${UI.newKey.id}" data-tip="Kopiuj">${ic('copy')}</button></div>` : '';
function refreshLic(flashId) {
  UI.flash = flashId || null;
  if (tab === 'licenses' && !query) {
    const t = $('#ltab'); if (t) t.innerHTML = ltable();
    const ls = $('.lstats'); if (ls) ls.outerHTML = statsHTML(false);
    const sd = $('#lside'); if (sd) sd.innerHTML = sideHTML();
    const lp = $('#lprev'); if (lp) lp.innerHTML = licPreview();
  }
  UI.flash = null;
  save(); refreshMe(); navCounts();
  if (drawerP) drawer.innerHTML = drawerHTML(PN[drawerP]);
}
function copy(text, label) {
  try { navigator.clipboard.writeText(text).then(() => toast('copy', 'Skopiowano', esc(label)), () => toast('info', 'Nie udało się skopiować', 'Schowek jest zablokowany', false)); }
  catch (e) { toast('info', 'Nie udało się skopiować', 'Schowek jest zablokowany', false); }
}

// ------------------------------------------------------------------ motyw
function pageTheme() {
  const th = THEMES.map(t => `<button type="button" class="th${T.n === t.n ? ' on' : ''}" data-theme="${t.n}"><i style="background:linear-gradient(120deg,${t.tint} 20%,${t.ac2} 65%,${t.ac})"></i><b>${t.n}</b></button>`).join('');
  const colors = [['ac', 'Akcent', 'Przyciski, przełączniki i światła'], ['ac2', 'Akcent 2', 'Drugi kolor gradientu'], ['tint', 'Odcień szkła', 'Kolor, w który wpada szkło']]
    .map(([k, l, s]) => `<div class="row"><span>${l}<small style="display:block;font-size:10.5px;color:var(--faint)">${s}</small></span><span class="badge mono" data-hex="th:${k}">${T[k].toUpperCase()}</span><button type="button" class="sw" data-cp="th:${k}" style="background:${T[k]}" aria-label="${l}: wybierz kolor"></button></div>`).join('');
  const a = `<article class="card on">${head('swatch-book', 'Gotowe motywy', 'Kliknij, a całe GUI płynnie zmieni kolory', `<span class="badge" id="thName">${ic('palette')}${esc(T.n)}</span>`)}<div class="themes">${th}</div></article>
    <article class="card on">${head('pipette', 'Własne kolory', 'Pełny wybierak z paletą i kodem HEX')}${box(colors + ctl('th:grad', IT['th:grad']))}</article>`;
  const b = `<article class="card on">${head('sliders-horizontal', 'Szkło i kształt', 'Przezroczystość, rozmycie, rogi')}${box(['gop', 'blur', 'bop', 'radius', 'density'].map(id => ctl('th:' + id, IT['th:' + id])).join(''))}</article>
    <article class="card on">${head('wand-sparkles', 'Ruch i tło', 'Animacje i scena za menu')}${box(['speed', 'anim', 'bg', 'scene'].map(id => ctl('th:' + id, IT['th:' + id])).join(''))}</article>
    <article class="card">${head('upload', 'Udostępnij motyw', 'Skopiuj albo wklej kod motywu')}
      ${box(`<div style="display:flex;flex-direction:column;gap:8px;padding:10px 0 8px"><textarea class="inp mono" id="thjson" spellcheck="false" aria-label="Kod motywu">${esc(themeCode())}</textarea>
        <div class="btns"><button type="button" class="btn" id="thCopy">${ic('copy')}Kopiuj kod</button><button type="button" class="btn" id="thApply">${ic('clipboard-paste')}Użyj wklejonego</button><button type="button" class="btn red" id="thReset">${ic('rotate-ccw')}Domyślny</button></div></div>`)}</article>`;
  return cols(a, b);
}
const themeCode = () => JSON.stringify({ ac: T.ac, ac2: T.ac2, tint: T.tint, gop: T.gop, blur: T.blur, bop: T.bop, radius: T.radius });
function applyTheme() {
  const r = document.documentElement.style;
  r.setProperty('--ac', T.ac);
  r.setProperty('--ac2', T.grad ? T.ac2 : T.ac);
  r.setProperty('--tint', T.tint);
  r.setProperty('--gop', T.gop);
  r.setProperty('--blur', T.blur + 'px');
  r.setProperty('--bop', (T.bop / 100).toFixed(3));
  r.setProperty('--r', T.radius + 'px');
  r.setProperty('--spd', { Wolno: 1.7, Normalnie: 1, Szybko: .55 }[T.speed] || 1);
  r.setProperty('--on-ac', lum(T.ac) > .45 ? '#06140d' : '#ffffff');
  document.documentElement.classList.toggle('comfort', T.density === 'Komfort');
  document.body.classList.toggle('noanim', !T.anim);
  const n = $('#thName'); if (n) n.innerHTML = `${ic('palette')}${esc(T.n)}`;
  const tj = $('#thjson'); if (tj && document.activeElement !== tj) tj.value = themeCode();
  applyScene();
}

// ------------------------------------------------------------------ ustawienia i konfigi
function pageSettings() {
  const si = id => IT['set:' + id];
  const a = `<article class="card on">${head('monitor', 'Na ekranie', 'Co widać poza menu')}${box(['wm', 'kb', 'notif', 'hint', 'status'].map(id => ctl('set:' + id, si(id))).join(''))}</article>
    <article class="card on">${head('keyboard', 'Klawisze', 'Otwieranie menu i skróty')}${box(ctl('set:menuKey', si('menuKey')) + `<div class="lst" style="padding-bottom:6px"><div><span class="key">/</span><span>Szukaj funkcji</span></div><div><span class="key">Esc</span><span>Zamknij okienko, panel albo wyszukiwanie</span></div><div><span class="key">⌫</span><span>Usuń klawisz modułu podczas ustawiania</span></div></div>`)}</article>`;
  const b = `<article class="card on">${head('layout-grid', 'Watermark', 'Pola w pasku u góry')}${box(ctl('set:wmi', si('wmi')))}</article>
    <article class="card">${head('info', 'FernFlower 2.5.0', 'Kompilacja 2512 · Rivals')}
    ${box(`<p class="note" style="margin:10px 0">Makieta wyglądu. Przełączniki, licencje i konfigi zmieniają tylko tę stronę i nie łączą się z żadną grą.</p>
      <div class="btns" style="padding-bottom:10px"><button type="button" class="btn" id="resetLayout">${ic('layout-grid')}Ułóż okna od nowa</button><button type="button" class="btn red" id="resetAll">${ic('trash-2')}Wyczyść wszystko</button></div>`)}</article>`;
  return cols(a, b);
}
const PRESETS = {
  'Domyślny': { d: 'Ustawienia fabryczne', i: 'rotate-ccw', s: {} },
  'Legit': { d: 'Spokojne celowanie i mało ESP', i: 'shield-check', s: { 'aim.fov': 60, 'aim.smooth': 72, silent: false, trig: false, hbx: false, 'gun.spread': false, 'gun.rapid': false, 'esp.box': false, 'esp.tr': false, 'xh.style': 'Kropka' } },
  'Rage': { d: 'Wszystko na maksimum', i: 'flame', s: { aim: true, 'aim.fov': 360, 'aim.smooth': 0, silent: true, 'silent.hit': 100, trig: true, 'gun.spread': true, 'gun.rapid': true, 'gun.rate': 3, hbx: true, 'hbx.size': 3, 'esp.style': '3D', 'esp.tr': true, 'esp.skel': true, 'esp.weap': true, cham: true } },
  'Streamer': { d: 'Czysty ekran do nagrywania', i: 'monitor', s: { esp: false, cham: false, 'aim.fovc': false }, set: { wm: false, kb: false } },
};
let delArm = null;
function cfgRow(name, d, i, custom) {
  const on = name === cur;
  return `<div class="cfg${on ? ' cur' : ''}"><span class="ai">${ic(i)}</span><div><b>${esc(name)}</b><small>${esc(d)}</small></div><div class="btns" style="gap:3px;align-items:center">
    ${on ? `<span class="badge st-a">${ic('check')}Aktywny</span>` : `<button type="button" class="btn pri" style="height:26px" data-load="${esc(name)}">Wczytaj</button>`}
    ${custom ? `<button type="button" class="ib" data-save="${esc(name)}" data-tip="Nadpisz">${ic('save')}</button><button type="button" class="ib red${delArm === name ? ' armed' : ''}" data-del="${esc(name)}" data-tip="Usuń">${delArm === name ? 'Na pewno?' : ic('trash-2')}</button>` : ''}</div></div>`;
}
function pageConfigs() {
  const pre = Object.entries(PRESETS).map(([n, p]) => cfgRow(n, p.d, p.i, false)).join('');
  const own = Object.entries(CFG).sort((a, b) => b[1].t - a[1].t).map(([n, c]) => cfgRow(n, 'Zapisany ' + new Date(c.t).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), 'folder', true)).join('');
  return cols(`<article class="card on">${head('layers', 'Gotowe zestawy', 'Jedno kliknięcie zmienia wszystkie moduły')}<div class="vlist">${pre}</div></article>`,
    `<article class="card on">${head('folder', 'Twoje konfigi', 'Moduły, suwaki i klawisze', `<button type="button" class="ib" id="cfgCopy" data-tip="Kopiuj jako JSON">${ic('copy')}</button>`)}
      <div class="vlist">${own || '<p class="note" style="margin:4px 2px">Nie masz jeszcze własnych konfigów. Ustaw moduły i zapisz je poniżej.</p>'}
      <form class="redeem" id="cfgForm" style="padding:4px 0 0"><input class="inp" id="cfgName" maxlength="24" placeholder="Nazwa nowego konfigu" autocomplete="off" aria-label="Nazwa nowego konfigu"><button type="submit" class="btn pri">${ic('plus')}Zapisz</button></form></div></article>`);
}
function loadCfg(name) {
  const p = PRESETS[name], c = CFG[name];
  if (p) { S = Object.assign(clone(DEF), clone(p.s)); K = clone(KDEF); Object.assign(SET, { wm: true, kb: true }, p.set || {}); }
  else if (c) { S = Object.assign(clone(DEF), clone(c.S)); K = Object.assign(clone(KDEF), clone(c.K)); }
  else return;
  cur = name; store.set('cur', cur);
  save(); applySettings(); applyScene(); renderKB(); navCounts(); render(true);
  toast('folder', 'Wczytano konfig', esc(name));
}

// ------------------------------------------------------------------ nawigacja i strony
const nav = $('#nav'), body = $('#body');
function renderNav() {
  let h = '<span id="pill"></span>', g = '';
  for (const t of TABS) {
    if (t.g !== g) { g = t.g; h += `<h6>${g}</h6>`; }
    h += `<button type="button" data-tab="${t.id}" class="${t.id === tab ? 'on' : ''}" aria-label="${t.n}">${ic(t.i)}<span class="tx">${t.n}</span><span class="c tx" data-cnt="${t.id}"></span></button>`;
  }
  nav.innerHTML = h;
  navCounts();
}
function navCounts() {
  for (const t of TABS) {
    const el = $(`[data-cnt="${t.id}"]`); if (!el) continue;
    const ms = MODS.filter(m => m.tab === t.id);
    el.textContent = ms.length ? `${ms.filter(m => S[m.id]).length}/${ms.length}` : t.id === 'licenses' ? String(LIC.filter(l => ['a', 'w'].includes(licState(l).k)).length) : '';
  }
}
function movePill() {
  const b = $('.nav button.on'), p = $('#pill');
  if (!p) return;
  if (!b || query) { p.style.opacity = 0; return; }
  p.style.opacity = 1; p.style.top = b.offsetTop + 'px'; p.style.height = b.offsetHeight + 'px';
}
let lastTab = tab;
function render(keepScroll) {
  const t = TABS.find(x => x.id === tab);
  let html, title = t.n, crumb = `${t.g} ${ic('chevron-right')} ${t.s}`;
  if (query) {
    const q = query.toLowerCase();
    const hit = MODS.filter(m => (m.n + ' ' + m.d + ' ' + m.it.map(i => i.l).join(' ')).toLowerCase().includes(q));
    title = 'Wyniki';
    crumb = `${ic('search')} ${hit.length ? `${hit.length} ${hit.length === 1 ? 'funkcja pasuje' : hit.length < 5 ? 'funkcje pasują' : 'funkcji pasuje'} do „${esc(query)}”` : `Nic nie pasuje do „${esc(query)}”`}`;
    html = hit.length ? cols(hit.filter((_, i) => i % 2 === 0).map(card).join(''), hit.filter((_, i) => i % 2).map(card).join(''))
      : `<p class="note" style="padding:20px 6px">Spróbuj „ESP”, „FOV” albo „Fly”.</p>`;
  } else html = ({
    combat: () => cols(cards(['aim', 'trig']), cards(['silent', 'gun', 'hbx'])),
    players: pagePlayers, render: pageRender, profile: pageProfile, licenses: pageLicenses, theme: pageTheme, settings: pageSettings, configs: pageConfigs,
  })[tab]();
  $('#ttl').textContent = title;
  $('#crumb').innerHTML = crumb;
  const dir = !keepScroll && TIX[tab] < TIX[lastTab] ? ' l' : '';
  lastTab = tab;
  const st = body.scrollTop;
  body.innerHTML = `<div class="page${dir}">${html}</div>`;
  body.scrollTop = keepScroll ? st : 0;
  if (!keepScroll) {
    let i = 0;
    for (const el of $$('.page .card, .page .stat, .page .ban', body)) { if (el.closest('.dep.off')) continue; el.classList.add('st'); el.style.setProperty('--d', Math.min(i++, 10)); }
  } else $('.page', body).style.animation = 'none';
  placeSeg(body); drawPreview(); movePill(); countUp(); rings();
}
function countUp() {
  const spd = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--spd')) || 1;
  for (const el of $$('[data-count]', body)) {
    const to = +el.dataset.count, suf = el.dataset.suf || '', t0 = performance.now(), dur = 700 * spd;
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - (1 - k) ** 3)) + suf; if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}
function rings() { requestAnimationFrame(() => requestAnimationFrame(() => { for (const c of $$('.ring .fg', body)) c.style.strokeDashoffset = c.dataset.off; })); }
function go(id, force) {
  closePop();
  if (id === tab && !query && !force) return;
  tab = id; query = ''; $('#q').value = '';
  if (drawerP) closeDrawer();
  for (const b of $$('.nav button')) b.classList.toggle('on', b.dataset.tab === tab);
  save(); render();
  if (!menuOpen) menu(true);
}

// ------------------------------------------------------------------ watermark, keybinds, status, menu
const LOGO = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 21C12 13 14 8 19 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><g fill="currentColor"><ellipse cx="9.2" cy="17" rx="3.2" ry="1.3" transform="rotate(-25 9.2 17)"/><ellipse cx="15.6" cy="15.4" rx="3" ry="1.2" transform="rotate(35 15.6 15.4)"/><ellipse cx="10.4" cy="12.6" rx="2.8" ry="1.1" transform="rotate(-35 10.4 12.6)"/><ellipse cx="16.8" cy="10.6" rx="2.5" ry="1" transform="rotate(30 16.8 10.6)"/><ellipse cx="13.2" cy="8.6" rx="2.2" ry=".9" transform="rotate(-40 13.2 8.6)"/><ellipse cx="18.6" cy="6.4" rx="1.8" ry=".8" transform="rotate(20 18.6 6.4)"/></g></svg>`;
function renderWM() {
  const all = { Nick: ['user', `<b>${esc(PROF.nick)}</b>`], Licencja: [null, planChip(myLic(), true)], Gra: ['gamepad-2', '<b>Rivals</b>'], FPS: ['activity', '<b data-fps>60</b> fps'], Ping: ['wifi', '<b data-ping>24</b> ms'], Czas: ['clock', '<b data-time>--:--</b>'] };
  $('#wmi').innerHTML = SET.wmi.filter(k => all[k]).map(k => `<span class="it it-${k === 'Gra' ? 'gra' : k.toLowerCase()}">${all[k][0] ? ic(all[k][0]) : ''}${all[k][1]}</span>`).join('');
  tickWM();
}
const kbActive = id => !!S[id] && (K[id].mode !== 'Hold' || held.has(id));
function kbRow(id) { const r = $(`[data-kr="${id}"]`); if (r) r.classList.toggle('on', kbActive(id)); kbCount(); }
function renderKB() {
  const list = MODS.filter(m => K[m.id].key);
  $('#kbl').innerHTML = list.length ? list.map(m => `<div class="kr${kbActive(m.id) ? ' on' : ''}" data-kr="${m.id}"><span class="d"></span><span class="nm">${m.n}</span><span class="m">${K[m.id].mode === 'Hold' ? 'Trzymaj' : 'Przełącz'}</span><span class="key">${kname(K[m.id].key)}</span></div>`).join('')
    : '<div class="empty">Brak przypisanych klawiszy</div>';
  kbCount();
}
function kbCount() { const list = MODS.filter(m => K[m.id].key); $('#kbn').textContent = `${list.filter(m => kbActive(m.id)).length}/${list.length}`; }
function renderStatus() {
  const l = myLic();
  $('#status').hidden = !SET.status;
  $('#status').innerHTML = `<span class="ok"><i></i>Połączono z Rivals</span><span>${ic('map-pin')}EU-2 · Arena</span><span>${ic('folder')}Konfig: ${esc(cur)}</span><span>${ic('key-round')}${l ? PLAN[l.plan].n + ' · ' + licState(l).t.toLowerCase() : 'brak licencji'}</span><span style="margin-left:auto">FernFlower 2.5</span>`;
}
function menu(open) { menuOpen = open; $('#menu').classList.toggle('closed', !open); closePop(); }
const menuCode = () => MENUKEY[SET.menuKey] || 'ShiftRight';
function applySettings() {
  $('#wm').hidden = !SET.wm; $('#kb').hidden = !SET.kb; $('#hint').hidden = !SET.hint;
  $('#hint').innerHTML = `${ic('keyboard')}<span class="key">${SET.menuKey}</span>pokaż lub ukryj menu`;
  renderWM(); renderStatus();
}
function setMini(v) {
  mini = v; $('#menu').classList.toggle('mini', mini);
  $('#collapse').innerHTML = `${ic(mini ? 'panel-left-open' : 'panel-left-close')}<span class="tx">Zwiń panel</span>`;
  setTimeout(movePill, 400); save();
}

// ------------------------------------------------------------------ powiadomienia
const tbox = $('#toasts');
function toast(icon, title, sub, on = true) {
  if (!SET.notif) return;
  const el = document.createElement('div');
  el.className = 'toast' + (on ? '' : ' off');
  el.innerHTML = `<span class="ti">${ic(icon)}</span><div><b>${title}</b><small>${sub}</small></div><span class="tb"></span>`;
  tbox.prepend(el);
  while (tbox.children.length > 4) tbox.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
}

// ------------------------------------------------------------------ pływające okienka: lista i wybierak koloru
const pop = $('#pop');
let popFor = null, cpState = null, popCb = null;
function placePop(anchor) {
  const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  const up = r.bottom + ph + 8 > innerHeight && r.top - ph - 8 > 0;
  pop.classList.toggle('up', up);
  pop.style.left = clamp(r.right - pw, 8, Math.max(8, innerWidth - pw - 8)) + 'px';
  pop.style.top = (up ? r.top - ph - 6 : r.bottom + 6) + 'px';
}
function openList(anchor, v, opts, cb) {
  if (popFor === anchor) { closePop(); return; }
  closePop();
  pop.className = 'pop';
  pop.innerHTML = opts.map(o => `<button type="button" class="opt${o.v === v ? ' on' : ''}" data-pick="${esc(o.v)}">${o.dot ? `<span class="dot" style="background:${o.dot};margin-right:8px"></span>` : ''}<span style="margin-right:auto">${esc(o.l || o.v)}</span>${o.v === v ? ic('check') : ''}</button>`).join('');
  pop.style.minWidth = Math.max(anchor.offsetWidth, 140) + 'px';
  popFor = anchor; anchor.classList.add('open'); popCb = cb;
  placePop(anchor);
  requestAnimationFrame(() => pop.classList.add('show'));
}
function openColor(anchor, k) {
  if (popFor === anchor) { closePop(); return; }
  closePop();
  const [h, s, v] = hex2hsv(getVal(k));
  cpState = { k, h, s, v };
  pop.className = 'pop cpk';
  pop.style.minWidth = '';
  pop.innerHTML = `<div class="sv" id="sv"><i></i></div><input type="range" class="hue" id="hue" min="0" max="359" value="${h}" aria-label="Odcień">
    <div class="cprow"><span class="prv"></span><input id="hex" maxlength="7" spellcheck="false" aria-label="Kod HEX"><button type="button" class="ib" id="cpOk" aria-label="Gotowe">${ic('check')}</button></div>
    <div class="sws">${SWATCH.map(c => `<button type="button" data-sw="${c}" style="background:${c}" aria-label="Kolor ${c}"></button>`).join('')}</div>`;
  popFor = anchor; anchor.classList.add('open');
  syncCP(false);
  placePop(anchor);
  requestAnimationFrame(() => pop.classList.add('show'));
}
function syncCP(apply, fromHex) {
  const c = cpState; if (!c) return;
  const hex = hsv2hex(c.h, c.s, c.v);
  pop.style.setProperty('--h', c.h);
  const dot = $('#sv i');
  if (dot) { dot.style.left = c.s * 100 + '%'; dot.style.top = (1 - c.v) * 100 + '%'; dot.style.background = hex; }
  $('.prv', pop).style.background = hex;
  if (!fromHex) $('#hex').value = hex.toUpperCase();
  if (apply) setColor(c.k, hex);
}
function setColor(k, hex) {
  setVal(k, hex);
  for (const s of $$(`[data-cp="${k}"]`)) s.style.background = hex;
  for (const s of $$(`[data-hex="${k}"]`)) s.textContent = hex.toUpperCase();
  changed(k);
}
function closePop() {
  if (popFor) popFor.classList.remove('open');
  popFor = null; cpState = null; popCb = null; pop.classList.remove('show');
}
let svDrag = false;
const svMove = e => {
  const sv = $('#sv'); if (!sv || !cpState) return;
  const r = sv.getBoundingClientRect();
  cpState.s = clamp((e.clientX - r.left) / r.width, 0, 1); cpState.v = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
  syncCP(true);
};
pop.addEventListener('pointerdown', e => {
  const sv = e.target.closest('#sv'); if (!sv) return;
  svDrag = true; try { sv.setPointerCapture(e.pointerId); } catch (er) { /* ignoruj */ }
  svMove(e);
});
pop.addEventListener('pointermove', e => { if (svDrag) svMove(e); });
pop.addEventListener('pointerup', () => { svDrag = false; });
pop.addEventListener('input', e => {
  if (!cpState) return;
  if (e.target.id === 'hue') { cpState.h = +e.target.value; syncCP(true); }
  if (e.target.id === 'hex' && validHex(e.target.value)) {
    const v = e.target.value.trim().replace(/^#?/, '#').toLowerCase();
    [cpState.h, cpState.s, cpState.v] = hex2hsv(v); $('#hue').value = cpState.h; syncCP(false, true); setColor(cpState.k, v);
  }
});

// ------------------------------------------------------------------ zmiany stanu
function onModule(id, notify) {
  const m = MOD[id], on = !!S[id], c = $(`.card[data-m="${id}"]`);
  if (c) { c.classList.toggle('on', on); const t = $(`.tg[data-k="${id}"]`, c); if (t) t.setAttribute('aria-checked', on); }
  kbRow(id); navCounts(); applyScene(); drawPreview(); save();
  if (notify) toast(m.i, m.n, on ? '<em>Włączono</em>' : '<em>Wyłączono</em>', on);
}
function setMod(id, v, notify) { if (!!S[id] === v) return; S[id] = v; onModule(id, notify); }
function changed(k) {
  if (MOD[k]) { onModule(k, true); return; }
  save();
  if (k.startsWith('th:')) {
    applyTheme();
    for (const b of $$('[data-theme]')) b.classList.toggle('on', b.dataset.theme === T.n);
    if (k === 'th:density') setTimeout(() => { placeSeg(); movePill(); }, 40);
    return;
  }
  if (k.startsWith('set:')) { applySettings(); if (k === 'set:menuKey') toast('keyboard', 'Klawisz menu', SET.menuKey); return; }
  if (k.startsWith('pf:')) { refreshMe(); return; }
  if (k === 'ui:pf') { const l = $('#plist'); if (l) l.innerHTML = plist(); return; }
  if (k === 'ui:lf') { const t = $('#ltab'); if (t) t.innerHTML = ltable(); return; }
  for (const r of $$(`[data-w="${k}"]`)) r.classList.toggle('off', !getVal(k));
  applyScene(); drawPreview();
}

// ------------------------------------------------------------------ kliknięcia
function cancelBind() {
  if (!bindWait) return;
  const b = $(`[data-bind="${bindWait}"]`);
  if (b) { b.classList.remove('wait'); b.textContent = kname(K[bindWait].key); }
  bindWait = null;
}
const extOptions = () => PLANS.map(p => ({ v: p.id, l: p.id === 'life' ? 'Zmień na Lifetime' : '+ ' + p.n, dot: p.c }));
function armDelete(el, key, restore) {
  if (delArm === key) { delArm = null; return true; }
  delArm = key; el.classList.add('armed'); el.textContent = 'Usuń?';
  setTimeout(() => { if (delArm === key) { delArm = null; if (el.isConnected) { el.classList.remove('armed'); el.innerHTML = restore; } } }, 2500);
  return false;
}
document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (bindWait && !(el && el.dataset.bind === bindWait)) cancelBind();
  if (!e.target.closest('#pop') && !(el && el === popFor)) closePop();
  if (!el) return;
  const d = el.dataset;
  if (el.closest('#pop')) {
    if (d.pick !== undefined && popCb) { const cb = popCb; closePop(); cb(d.pick); }
    if (d.sw && cpState) { [cpState.h, cpState.s, cpState.v] = hex2hsv(d.sw); $('#hue').value = cpState.h; syncCP(true); }
    if (el.id === 'cpOk') closePop();
    return;
  }
  if (el.classList.contains('tg') && d.k) { setVal(d.k, !getVal(d.k)); el.setAttribute('aria-checked', !!getVal(d.k)); changed(d.k); return; }
  if (d.dd) {
    const k = d.dd, opts = k === 'pf:st' ? Object.keys(STATUS).map(o => ({ v: o, dot: STATUS[o] })) : IT[k].o.map(o => ({ v: o }));
    openList(el, getVal(k), opts, v => { setVal(k, v); $('span', el).textContent = v; changed(k); });
    return;
  }
  if (d.cp) { openColor(el, d.cp); return; }
  if (d.chip) {
    const k = d.chip, v = [...getVal(k)], i = v.indexOf(d.v);
    if (i >= 0) v.splice(i, 1); else v.push(d.v);
    setVal(k, v); el.classList.toggle('on', i < 0); changed(k); return;
  }
  const sg = el.closest('[data-seg]');
  if (sg && d.v !== undefined) {
    setVal(sg.dataset.seg, d.v);
    for (const o of $$('button', sg)) o.classList.toggle('on', o === el);
    placeSeg(sg.parentElement); changed(sg.dataset.seg); return;
  }
  if (d.fold) {
    const c = el.closest('.card'), shut = !c.classList.contains('shut');
    c.classList.toggle('shut', shut); if (shut) SHUT.add(d.fold); else SHUT.delete(d.fold); save(); return;
  }
  if (d.bind) { if (bindWait === d.bind) { cancelBind(); return; } cancelBind(); bindWait = d.bind; el.classList.add('wait'); el.textContent = '…'; return; }
  if (d.mode) { K[d.mode].mode = K[d.mode].mode === 'Hold' ? 'Toggle' : 'Hold'; el.textContent = K[d.mode].mode; held.delete(d.mode); renderKB(); save(); return; }
  if (d.tab) { go(d.tab); return; }
  if (el.id === 'close') { menu(false); return; }
  if (el.id === 'thBtn') { go('theme'); return; }
  if (el.id === 'meBtn') { go('profile'); return; }
  if (el.id === 'collapse') { setMini(!mini); return; }
  if (d.p) { openDrawer(d.p); return; }
  if (d.closeDrawer !== undefined) { closeDrawer(); return; }
  if (d.pa && drawerP) {
    const p = PN[drawerP];
    if (d.pa === 'prio' || d.pa === 'friend') {
      const L = PF[d.pa], i = L.indexOf(p.n);
      if (i >= 0) L.splice(i, 1); else L.push(p.n);
      save(); drawer.innerHTML = drawerHTML(p);
      const l = $('#plist'); if (l) l.innerHTML = plist();
      toast(d.pa === 'prio' ? 'target' : 'user-check', p.n, i >= 0 ? (d.pa === 'prio' ? 'Usunięto z priorytetów' : 'Usunięto ze znajomych') : (d.pa === 'prio' ? '<em>Dodano do priorytetów</em>' : '<em>Dodano do znajomych</em>'), i < 0);
    } else if (d.pa === 'spec') toast('binoculars', 'Obserwujesz', p.n);
    else if (d.pa === 'copy') copy(p.n, p.n);
    else if (d.pa === 'lic') { UI.lnick = p.n; UI.newKey = null; go('licenses', true); setTimeout(() => { const n = $('#l-nick'); if (n) n.focus(); }, 380); }
    return;
  }
  // profil
  if (el.id === 'editBtn') { UI.edit = !UI.edit; const eb = $('#editBox'); if (eb) eb.classList.toggle('off', !UI.edit); refreshMe(); return; }
  if (d.av !== undefined) { PROF.av = +d.av; for (const b of $$('[data-av]')) b.classList.toggle('on', b === el); save(); refreshMe(); return; }
  if (d.bn !== undefined) { PROF.bn = +d.bn; for (const b of $$('[data-bn]')) b.classList.toggle('on', b === el); save(); refreshMe(); return; }
  if (d.copykey) { const l = LIC.find(x => x.id === d.copykey); if (l) copy(l.key, l.key); return; }
  // licencje
  if (d.plan) { UI.lplan = d.plan; for (const b of $$('[data-plan]')) b.classList.toggle('on', b === el); $('#lprev').innerHTML = licPreview(); return; }
  if (el.id === 'keyOnly') { issueFromForm(true); return; }
  if (d.lcopy) { const l = LIC.find(x => x.id === d.lcopy); if (l) copy(l.key, l.key); return; }
  if (d.lext) {
    const l = LIC.find(x => x.id === d.lext); if (!l) return;
    openList(el, null, extOptions(), pid => {
      if (!l.nick) { l.plan = pid; refreshLic(l.id); toast('ticket', 'Zmieniono plan klucza', `<em>${PLAN[pid].n}</em>`); return; }
      const r = licIssue(l.nick, pid); if (r.bad) { toast('crown', esc(r.msg), 'Bez zmian', false); return; }
      refreshLic(l.id); toast('calendar-plus', esc(l.nick), `<em>${pid === 'life' ? 'Zmieniono na Lifetime' : 'Przedłużono o ' + PLAN[pid].n}</em>`);
    });
    return;
  }
  if (d.lquick) { const l = LIC.find(x => x.id === d.lquick); if (l) { licIssue(l.nick, '1m'); refreshLic(l.id); toast('calendar-plus', esc(l.nick), '<em>Przedłużono o 1 miesiąc</em>'); } return; }
  if (d.lpause) {
    const l = LIC.find(x => x.id === d.lpause); if (!l) return;
    if (l.paused) { l.paused = false; if (l.plan !== 'life') l.exp = Date.now() + (l.rem || 0); l.rem = null; toast('play', esc(l.nick), '<em>Licencja wznowiona</em>'); }
    else { l.paused = true; l.rem = l.plan === 'life' ? null : Math.max(0, l.exp - Date.now()); toast('pause', esc(l.nick), 'Licencja zawieszona', false); }
    refreshLic(l.id); return;
  }
  if (d.ldel) {
    if (!armDelete(el, 'l' + d.ldel, ic('trash-2'))) return;
    const r = el.closest('.lr'), l = LIC.find(x => x.id === d.ldel);
    if (r) r.classList.add('gone');
    setTimeout(() => { LIC = LIC.filter(x => x.id !== d.ldel); if (UI.newKey && UI.newKey.id === d.ldel) { UI.newKey = null; const nk = $('#newkey'); if (nk) nk.innerHTML = ''; } refreshLic(); }, 280);
    toast('trash-2', 'Usunięto licencję', esc((l && (l.nick || l.key)) || ''), false); return;
  }
  if (el.id === 'lseed') { LIC = seedLic(); UI.newKey = null; refreshLic(); render(true); toast('rotate-ccw', 'Przywrócono', 'Przykładowe licencje'); return; }
  // motyw
  if (d.theme) {
    const t = THEMES.find(x => x.n === d.theme); if (!t) return;
    Object.assign(T, { n: t.n, ac: t.ac, ac2: t.ac2, tint: t.tint });
    for (const b of $$('[data-theme]')) b.classList.toggle('on', b === el);
    for (const k of ['ac', 'ac2', 'tint']) { for (const s of $$(`[data-cp="th:${k}"]`)) s.style.background = T[k]; for (const s of $$(`[data-hex="th:${k}"]`)) s.textContent = T[k].toUpperCase(); }
    save(); applyTheme(); toast('palette', 'Motyw', esc(t.n)); return;
  }
  if (el.id === 'thCopy') { copy($('#thjson').value, 'Kod motywu'); return; }
  if (el.id === 'thApply') {
    try {
      const o = JSON.parse($('#thjson').value);
      for (const k of ['ac', 'ac2', 'tint']) if (o[k] && validHex(o[k])) T[k] = o[k].trim().replace(/^#?/, '#').toLowerCase();
      for (const k of ['gop', 'blur', 'bop', 'radius']) if (typeof o[k] === 'number') T[k] = clamp(o[k], IT['th:' + k].min, IT['th:' + k].max);
      T.n = 'Własny'; save(); applyTheme(); render(true); toast('palette', 'Wczytano motyw', 'Z wklejonego kodu');
    } catch (er) { const tj = $('#thjson'); tj.classList.add('bad'); setTimeout(() => tj.classList.remove('bad'), 600); toast('triangle-alert', 'Zły kod motywu', 'Wklej kod skopiowany z FernFlower', false); }
    return;
  }
  if (el.id === 'thReset') { T = clone(TDEF); save(); applyTheme(); render(true); toast('rotate-ccw', 'Motyw', 'Przywrócono Paproć'); return; }
  // konfigi i ustawienia
  if (d.load) { loadCfg(d.load); return; }
  if (d.save) { CFG[d.save] = { S: clone(S), K: clone(K), t: Date.now() }; store.set('cfgs', CFG); cur = d.save; store.set('cur', cur); render(true); renderStatus(); toast('save', 'Zapisano konfig', esc(d.save)); return; }
  if (d.del) {
    if (!armDelete(el, d.del, ic('trash-2'))) return;
    delete CFG[d.del]; store.set('cfgs', CFG);
    if (cur === d.del) { cur = 'Domyślny'; store.set('cur', cur); }
    render(true); renderStatus(); toast('trash-2', 'Usunięto konfig', esc(d.del), false); return;
  }
  if (el.id === 'cfgCopy') { copy(JSON.stringify({ S, K }, null, 2), 'Konfig jako JSON'); return; }
  if (el.id === 'resetLayout') { POS = {}; store.set('pos', POS); for (const w of $$('.win')) { w.style.left = w.style.top = ''; w.classList.remove('moved'); } toast('layout-grid', 'Okna', 'Wróciły na swoje miejsca'); return; }
  if (el.id === 'resetAll') {
    if (!d.arm) { d.arm = 1; el.innerHTML = `${ic('trash-2')}Na pewno? Kliknij jeszcze raz`; setTimeout(() => { if (el.isConnected) { delete el.dataset.arm; el.innerHTML = `${ic('trash-2')}Wyczyść wszystko`; } }, 3000); return; }
    S = clone(DEF); K = clone(KDEF); SET = clone(SDEF); T = clone(TDEF); CFG = {}; cur = 'Domyślny'; POS = {}; LIC = seedLic(); PROF = clone(PDEF); SHUT.clear();
    store.set('cfgs', CFG); store.set('cur', cur); store.set('pos', POS); save();
    for (const w of $$('.win')) { w.style.left = w.style.top = ''; w.classList.remove('moved'); }
    applyTheme(); applySettings(); renderKB(); navCounts(); refreshMe(); render();
    toast('trash-2', 'Wyczyszczono', 'Wszystko wróciło do ustawień fabrycznych', false);
  }
});
shade.addEventListener('click', closeDrawer);
function issueFromForm(keyOnly) {
  const nick = keyOnly ? '' : ($('#l-nick')?.value || '').trim();
  UI.lnote = ($('#l-note')?.value || '').trim();
  const r = licIssue(nick, UI.lplan, UI.lnote, keyOnly);
  if (r.bad) { toast('crown', esc(r.msg), 'Nic nie zmieniono', false); return; }
  const p = PLAN[UI.lplan];
  UI.newKey = r.l; UI.lnick = ''; UI.lnote = '';
  const n = $('#l-nick'), t = $('#l-note'); if (n) n.value = ''; if (t) t.value = '';
  $('#newkey').innerHTML = newKeyHTML();
  refreshLic(r.l.id);
  toast(r.ext ? 'calendar-plus' : nick ? 'badge-check' : 'ticket', r.ext ? `Przedłużono: ${esc(r.l.nick)}` : nick ? `Nadano licencję: ${esc(nick)}` : 'Nowy klucz',
    `<em>${p.n}</em>${r.l.exp ? ' · do ' + fd(r.l.exp) : r.l.nick ? ' · bez limitu' : ' · do aktywacji'}`);
}
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'lform') { issueFromForm(false); return; }
  if (f.id === 'redeem') {
    const inp = $('#rkey'), key = inp.value.trim().toUpperCase(), l = LIC.find(x => x.key === key);
    const bad = msg => { inp.classList.add('bad'); setTimeout(() => inp.classList.remove('bad'), 600); toast('triangle-alert', msg, esc(key || 'Wpisz klucz'), false); };
    if (!l) return bad('Nie ma takiego klucza');
    if (l.nick && l.nick.toLowerCase() !== PROF.nick.toLowerCase()) return bad(`Klucz należy do ${l.nick}`);
    if (l.nick) return bad('Ten klucz jest już aktywny');
    if (myLic()) { licIssue(PROF.nick, l.plan); LIC = LIC.filter(x => x !== l); }
    else { l.nick = PROF.nick; l.start = Date.now(); l.exp = addPlan(l.start, l.plan); }
    save(); refreshMe(); navCounts();
    const lc = $('#licCard'); if (lc) { lc.outerHTML = licCard(); rings(); }
    toast('badge-check', 'Aktywowano klucz', `<em>${PLAN[l.plan].n}</em> na koncie ${esc(PROF.nick)}`);
    return;
  }
  if (f.id === 'cfgForm') {
    const name = $('#cfgName').value.trim().slice(0, 24);
    if (!name) { $('#cfgName').focus(); return; }
    if (PRESETS[name]) { toast('info', 'Ta nazwa jest zajęta', 'Wybierz inną nazwę', false); return; }
    CFG[name] = { S: clone(S), K: clone(K), t: Date.now() }; store.set('cfgs', CFG); cur = name; store.set('cur', cur);
    render(true); renderStatus(); toast('save', 'Zapisano konfig', esc(name));
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.closest('#pop')) return;
  if (el.id === 'q') { query = el.value.trim(); render(); return; }
  if (el.id === 'lq') { UI.lq = el.value; const t = $('#ltab'); if (t) t.innerHTML = ltable(); return; }
  if (el.id === 'l-nick') { UI.lnick = el.value; $('#lprev').innerHTML = licPreview(); return; }
  if (el.id === 'l-note') { UI.lnote = el.value; return; }
  if (el.id === 'pf-nick') { const v = el.value.trim(); if (v) { const old = PROF.nick; for (const l of LIC) if (l.nick === old) l.nick = v; PROF.nick = v; save(); refreshMe(); const lc = $('#licCard'); if (lc) { lc.outerHTML = licCard(); rings(); } } return; }
  if (el.id === 'pf-bio') { PROF.bio = el.value; save(); refreshMe(); return; }
  if (el.type === 'range' && el.dataset.k) {
    const k = el.dataset.k, it = IT[k], v = parseFloat(el.value);
    setVal(k, v); el.style.setProperty('--p', pct(it, v) + '%');
    const b = $(`[data-v="${k}"]`); if (b) b.textContent = fmt(it, v);
    changed(k);
  }
});

// ------------------------------------------------------------------ klawiatura
document.addEventListener('keydown', e => {
  if (bindWait) {
    e.preventDefault();
    if (e.code !== 'Escape') {
      const code = e.code === 'Backspace' || e.code === 'Delete' ? null : e.code;
      K[bindWait].key = code;
      toast('keyboard', MOD[bindWait].n, code ? `Klawisz: <em>${kname(code)}</em>` : 'Usunięto klawisz', !!code);
      renderKB(); save();
    }
    cancelBind(); return;
  }
  if (e.code === 'Escape') {
    if (popFor) closePop(); else if (drawerP) closeDrawer(); else if (query) { query = ''; $('#q').value = ''; $('#q').blur(); render(); }
    return;
  }
  if (e.target.matches && e.target.matches('input:not([type=range]),textarea')) return;
  if (e.code === menuCode()) { e.preventDefault(); menu(!menuOpen); return; }
  if (e.key === '/' && menuOpen) { e.preventDefault(); $('#q').focus(); return; }
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  for (const m of MODS) {
    if (K[m.id].key !== e.code) continue;
    if (K[m.id].mode === 'Hold') { held.add(m.id); kbRow(m.id); } else setMod(m.id, !S[m.id], true);
  }
});
document.addEventListener('keyup', e => { for (const id of [...held]) if (K[id].key === e.code) { held.delete(id); kbRow(id); } });
window.addEventListener('blur', () => { const ids = [...held]; held.clear(); ids.forEach(kbRow); });

// ------------------------------------------------------------------ przeciąganie okien
const wide = () => matchMedia('(min-width:901px)').matches;
let drag = null;
function placeWin(w, x, y) {
  x = clamp(x, 4, Math.max(4, innerWidth - w.offsetWidth - 4)); y = clamp(y, 4, Math.max(4, innerHeight - w.offsetHeight - 4));
  w.style.left = x + 'px'; w.style.top = y + 'px'; return [x, y];
}
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.drag');
  if (!h || !wide() || e.button !== 0) return;
  if (e.target.closest('button,input,label,textarea') && h.id !== 'wm') return;
  const w = h.closest('.win'), r = w.getBoundingClientRect();
  drag = { w, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
  w.classList.add('dragging', 'moved'); placeWin(w, r.left, r.top); closePop();
  try { h.setPointerCapture(e.pointerId); } catch (er) { /* ignoruj */ }
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const [x, y] = placeWin(drag.w, e.clientX - drag.dx, e.clientY - drag.dy); drag.x = x; drag.y = y;
});
const endDrag = () => {
  if (!drag) return;
  drag.w.classList.remove('dragging');
  if (drag.x !== undefined) { POS[drag.w.dataset.win] = [drag.x, drag.y]; store.set('pos', POS); }
  drag = null;
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
window.addEventListener('resize', () => {
  closePop();
  if (!wide()) return;
  for (const w of $$('.win.moved')) placeWin(w, parseFloat(w.style.left) || 0, parseFloat(w.style.top) || 0);
  movePill(); placeSeg();
});
body.addEventListener('scroll', closePop, { passive: true });

// ------------------------------------------------------------------ watermark na żywo, ruch graczy
let frames = 0, fpsT = performance.now(), fps = 60, ping = 24, lastSec = 0;
function tickWM() {
  const now = new Date(), t = $('[data-time]'), f = $('[data-fps]'), p = $('[data-ping]');
  if (t) t.textContent = `${pl2(now.getHours())}:${pl2(now.getMinutes())}:${pl2(now.getSeconds())}`;
  if (f) f.textContent = fps;
  if (p) p.textContent = ping;
}
function loop(ts) {
  frames++;
  if (ts - fpsT >= 500) { fps = Math.round(frames * 1000 / (ts - fpsT)); frames = 0; fpsT = ts; }
  const sec = Math.floor(ts / 1000);
  if (sec !== lastSec) { lastSec = sec; ping = clamp(ping + Math.round(Math.random() * 6 - 3), 14, 48); tickWM(); }
  requestAnimationFrame(loop);
}
setInterval(() => {
  for (const p of PL) {
    p.d = clamp(p.d + Math.round(Math.random() * 4 - 2), 3, 160);
    if (p.t === 'e' && Math.random() < .18) p.hp = Math.max(0, p.hp - Math.round(Math.random() * 25));
    if (p.hp <= 0 && Math.random() < .4) p.hp = 100;
  }
  for (const r of $$('.pr')) {
    const p = PN[r.dataset.p], i = $('.hp i', r);
    i.style.width = p.hp + '%'; i.style.background = hpCol(p.hp); $('.ds', r).textContent = p.d + ' m';
  }
  if (S.esp) { $('#esp').innerHTML = espSVG(SE, 1600, 900, 17); drawPreview(); }
}, 1600);

// ------------------------------------------------------------------ start
$('#wlogo').innerHTML = LOGO;
$('#mlogo').innerHTML = LOGO;
$('#kbic').innerHTML = ic('keyboard');
$('#sic').innerHTML = ic('search');
$('#close').innerHTML = ic('x');
$('#thBtn').innerHTML = ic('palette');
$('#menu').classList.toggle('mini', mini);
$('#collapse').innerHTML = `${ic(mini ? 'panel-left-open' : 'panel-left-close')}<span class="tx">Zwiń panel</span>`;
applyTheme();
applySettings();
renderNav();
renderKB();
refreshMe();
render();
if (wide()) for (const w of $$('.win')) { const p = POS[w.dataset.win]; if (p) { w.classList.add('moved'); placeWin(w, p[0], p[1]); } }
requestAnimationFrame(loop);
requestAnimationFrame(() => { movePill(); placeSeg(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { movePill(); placeSeg(); });
}
