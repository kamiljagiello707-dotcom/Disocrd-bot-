/* FernFlower – logika makiety GUI. Wszystkie funkcje są atrapami: zmieniają tylko wygląd strony. */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k, d) { try { const v = localStorage.getItem('ff.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ff.' + k, JSON.stringify(v)); } catch (e) { /* brak pamięci – trudno */ } }
};

// ------------------------------------------------------------------ definicje kontrolek
const tg = (id, l, v, w) => ({ t: 'tg', id, l, v, w });
const sl = (id, l, v, min, max, step, u, w) => ({ t: 'sl', id, l, v, min, max, step, u, w });
const sel = (id, l, v, o, w) => ({ t: 'sel', id, l, v, o, w });
const col = (id, l, v, w) => ({ t: 'col', id, l, v, w });
const chips = (id, l, v, o) => ({ t: 'chips', id, l, v, o });
const seg = (id, l, v, o) => ({ t: 'seg', id, l, v, o });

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
  { id: 'players', n: 'Players', i: 'users', s: 'Gracze na serwerze i Twoja postać', g: 'Główne' },
  { id: 'render', n: 'Render', i: 'eye', s: 'ESP, chams, świat i celownik', g: 'Główne' },
  { id: 'profile', n: 'Profil', i: 'user', s: 'Twoje konto FernFlower', g: 'Klient' },
  { id: 'settings', n: 'Ustawienia', i: 'settings', s: 'Wygląd i zachowanie menu', g: 'Klient' },
  { id: 'configs', n: 'Konfigi', i: 'folder', s: 'Zapisane zestawy ustawień', g: 'Klient' },
];

const SETI = [
  sl('blur', 'Rozmycie szkła', 22, 0, 40, 1, ' px'), sl('glass', 'Jasność szkła', 10, 2, 30, 1, '%'), sl('radius', 'Zaokrąglenie', 18, 6, 28, 1, ' px'),
  seg('speed', 'Animacje', 'Normalnie', ['Wolno', 'Normalnie', 'Szybko']),
  tg('wm', 'Watermark', true), tg('kb', 'Lista klawiszy', true), tg('notif', 'Powiadomienia', true), tg('hint', 'Podpowiedź na dole', true),
  sel('menuKey', 'Klawisz menu', 'RShift', ['RShift', 'Insert', 'Delete', 'Home', 'End']),
  chips('wmi', 'Pola watermarku', ['Nick', 'Gra', 'FPS', 'Ping', 'Czas'], ['Nick', 'Gra', 'FPS', 'Ping', 'Czas']),
];
const MENUKEY = { RShift: 'ShiftRight', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End' };
const ACC = [['Paproć', '#5ef0a4'], ['Mięta', '#7cf5d4'], ['Niebo', '#6cc8ff'], ['Bez', '#b9a4ff'], ['Róża', '#ff8fb1'], ['Złoto', '#ffd36e'], ['Śnieg', '#f2f5f4']];
const SWATCH = ['#5ef0a4', '#7cf5d4', '#2fd6c3', '#6cc8ff', '#b9a4ff', '#ff8fb1', '#ff7a7a', '#ffa94d', '#ffd36e', '#e6f77a', '#ffffff', '#9fb5ad'];

// ------------------------------------------------------------------ stan
const IT = {};
const DEF = {}, KDEF = {};
for (const m of MODS) {
  DEF[m.id] = m.on;
  KDEF[m.id] = { key: m.key, mode: m.mode };
  for (const it of m.it) { DEF[m.id + '.' + it.id] = clone(it.v); IT[m.id + '.' + it.id] = it; }
}
const SDEF = {};
for (const it of SETI) { SDEF[it.id] = clone(it.v); IT['set:' + it.id] = it; }
SDEF.accent = '#5ef0a4';
IT['ui:pf'] = seg('pf', 'Filtr', 'Wszyscy', ['Wszyscy', 'Wrogowie', 'Drużyna']);

let S = Object.assign(clone(DEF), store.get('state', {}));
let K = Object.assign(clone(KDEF), store.get('keys', {}));
let SET = Object.assign(clone(SDEF), store.get('set', {}));
const UI = { pf: 'Wszyscy' };
let tab = store.get('tab', 'combat');
if (!TABS.some(t => t.id === tab)) tab = 'combat';
let POS = store.get('pos', {});
let CFG = store.get('cfgs', {});
let cur = store.get('cur', 'Domyślny');
const PF = store.get('pflags', { friend: ['frostbyte'], prio: ['NovaStrike'] });
let menuOpen = true, bindWait = null, query = '';
const held = new Set();

let saveT = 0;
const save = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => { store.set('state', S); store.set('keys', K); store.set('set', SET); store.set('tab', tab); store.set('pflags', PF); }, 250);
};
const getVal = k => k.startsWith('set:') ? SET[k.slice(4)] : k.startsWith('ui:') ? UI[k.slice(3)] : S[k];
const setVal = (k, v) => { if (k.startsWith('set:')) SET[k.slice(4)] = v; else if (k.startsWith('ui:')) UI[k.slice(3)] = v; else S[k] = v; };

const KEYN = { ShiftRight: 'RShift', ShiftLeft: 'LShift', ControlLeft: 'LCtrl', ControlRight: 'RCtrl', AltLeft: 'LAlt', AltRight: 'RAlt', Space: 'Space', CapsLock: 'Caps', Backquote: '`', Insert: 'Insert', Delete: 'Del', Home: 'Home', End: 'End', Tab: 'Tab', Enter: 'Enter' };
const kname = c => !c ? '—' : KEYN[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num');

// ------------------------------------------------------------------ kolory
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
const hueOf = h => {
  const [r, g, b] = hex2rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0;
  let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((hh * 60 + 360) % 360);
};
const hsl = (h, s = .85, l = .66) => {
  const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return rgb2hex(f(0) * 255, f(8) * 255, f(4) * 255);
};
const hpCol = hp => hp > 60 ? 'var(--ac)' : hp > 30 ? '#ffd36e' : '#ff7a7a';

// ------------------------------------------------------------------ kontrolki
const pct = (it, v) => ((v - it.min) / (it.max - it.min) * 100).toFixed(1);
const fmt = (it, v) => (it.step < 1 ? Number(v).toFixed(1).replace('.', ',') : Math.round(v)) + (it.u || '');

function dd(k, v, opts) {
  return `<div class="dd" data-dd="${k}"><button type="button" class="ddb" aria-haspopup="listbox"><span>${esc(v)}</span>${ic('chevron-down')}</button>
    <div class="ddl" role="listbox">${opts.map(o => `<button type="button" role="option" data-opt="${esc(o)}" class="${o === v ? 'on' : ''}">${esc(o)}${o === v ? ic('check') : ''}</button>`).join('')}</div></div>`;
}
function cpick(k, v) {
  return `<div class="dd" data-cp="${k}"><button type="button" class="sw" style="background:${v}" aria-label="Wybierz kolor"></button>
    <div class="cp"><div class="g">${SWATCH.map(c => `<button type="button" data-col="${c}" style="background:${c}" class="${c === v ? 'on' : ''}" aria-label="Kolor ${c}"></button>`).join('')}</div>
    <input type="range" class="hue" min="0" max="359" value="${hueOf(v)}" data-hue="${k}" aria-label="Odcień"></div></div>`;
}
function segc(k, v, opts) {
  return `<div class="seg" data-seg="${k}">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${o === v ? 'on' : ''}">${esc(o)}</button>`).join('')}<i></i></div>`;
}
function ctl(k, it, dep) {
  const v = getVal(k), hid = dep && !getVal(dep) ? ' hidden-row' : '', w = dep ? ` data-w="${dep}"` : '';
  switch (it.t) {
    case 'tg': return `<div class="row${hid}"${w}><span>${it.l}</span><button type="button" class="tg" role="switch" aria-checked="${!!v}" aria-label="${it.l}" data-k="${k}"><i></i></button></div>`;
    case 'sl': return `<div class="row col${hid}"${w}><div class="rl"><span>${it.l}</span><b data-v="${k}">${fmt(it, v)}</b></div>
      <input type="range" id="r-${k.replace(/[:.]/g, '-')}" data-k="${k}" min="${it.min}" max="${it.max}" step="${it.step}" value="${v}" style="--p:${pct(it, v)}%" aria-label="${it.l}"></div>`;
    case 'sel': return `<div class="row${hid}"${w}><span>${it.l}</span>${dd(k, v, it.o)}</div>`;
    case 'col': return `<div class="row${hid}"${w}><span>${it.l}</span>${cpick(k, v)}</div>`;
    case 'chips': return `<div class="row col"><div class="rl"><span>${it.l}</span></div><div class="chips">${it.o.map(o => `<button type="button" class="chip${v.includes(o) ? ' on' : ''}" data-chip="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
    case 'seg': return `<div class="row${hid}"${w}><span>${it.l}</span>${segc(k, v, it.o)}</div>`;
  }
  return '';
}
const row = (m, it) => ctl(m.id + '.' + it.id, it, it.w ? m.id + '.' + it.w : null);

function card(m) {
  const on = !!S[m.id], kk = K[m.id];
  return `<article class="card${on ? ' on' : ''}" data-m="${m.id}">
    <div class="ch"><span class="ico">${ic(m.i)}</span><div><b>${m.n}</b><small>${m.d}</small></div>
      <div class="acts"><button type="button" class="mbtn" data-mode="${m.id}" title="Tryb klawisza">${kk.mode}</button><button type="button" class="kbtn" data-bind="${m.id}" title="Kliknij i naciśnij klawisz (Backspace usuwa)">${kname(kk.key)}</button>
      <button type="button" class="tg" role="switch" aria-checked="${on}" aria-label="${m.n}" data-k="${m.id}"><i></i></button></div></div>
    ${m.it.length ? `<div class="cb"><div>${m.it.map(it => row(m, it)).join('')}</div></div>` : ''}
  </article>`;
}
const cols = (a, b) => `<div class="cols"><div class="colw">${a}</div><div class="colw">${b}</div></div>`;
const cards = ids => ids.map(id => card(MOD[id])).join('');
function placeSeg(root = document) {
  for (const s of $$('.seg', root)) {
    const b = $('button.on', s), i = $('i', s);
    if (b && i) { i.style.left = b.offsetLeft + 'px'; i.style.width = b.offsetWidth + 'px'; }
  }
}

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
let selP = 'NovaStrike';
const ini = n => n.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
const avs = p => `style="background:linear-gradient(135deg,${p.c[0]},${p.c[1]})"`;
const kd = p => (p.k / Math.max(1, p.de)).toFixed(2).replace('.', ',');

function prow(p) {
  const tags = (PF.friend.includes(p.n) ? '<span class="tag f">Znajomy</span>' : '') + (PF.prio.includes(p.n) ? '<span class="tag p">Priorytet</span>' : '');
  return `<button type="button" class="pr${p.n === selP ? ' sel' : ''}" data-p="${p.n}"><span class="av" ${avs(p)}>${ini(p.n)}</span>
    <span class="nm"><b><span>${p.n}</span>${tags}</b><small><i style="background:${p.t === 'e' ? '#ff7a7a' : 'var(--ac)'}"></i>${p.t === 'e' ? 'Przeciwnik' : 'Drużyna'} · ${p.w}</small></span>
    <span class="hp" title="Zdrowie ${p.hp}"><i style="width:${p.hp}%;background-position:${p.hp}% 0"></i></span><span class="ds">${p.d} m</span></button>`;
}
function pcard() {
  const p = PN[selP], fr = PF.friend.includes(p.n), pr = PF.prio.includes(p.n);
  return `<div class="hd"><span class="av" ${avs(p)}>${ini(p.n)}</span><div><b>${p.n}</b><small>Poziom ${p.lv} · ${p.t === 'e' ? 'Przeciwnik' : 'Twoja drużyna'} · ping ${p.ping} ms</small></div></div>
    <div class="kv"><div><small>K/D</small><b>${kd(p)}</b></div><div><small>Zdrowie</small><b data-ph>${p.hp}</b></div><div><small>Odległość</small><b data-pd>${p.d} m</b></div></div>
    <div class="btns"><button type="button" class="btn${pr ? ' on' : ''}" data-pa="prio">${ic('target')}Priorytet</button><button type="button" class="btn${fr ? ' on' : ''}" data-pa="friend">${ic(fr ? 'user-check' : 'user-plus')}Znajomy</button>
    <button type="button" class="btn" data-pa="spec">${ic('binoculars')}Obserwuj</button><button type="button" class="btn" data-pa="copy">${ic('copy')}Kopiuj nick</button></div>`;
}
function plist() {
  const f = UI.pf, list = PL.filter(p => f === 'Wszyscy' || (f === 'Wrogowie' ? p.t === 'e' : p.t === 'f'));
  return list.map(prow).join('');
}
function pagePlayers() {
  const left = `<article class="card on"><div class="ch"><span class="ico">${ic('users')}</span><div><b>Gracze na serwerze</b><small>Rivals · Arena · ${PL.length + 1}/10 graczy</small></div></div>
      <div class="cb"><div><div class="pfil">${segc('ui:pf', UI.pf, ['Wszyscy', 'Wrogowie', 'Drużyna'])}<span class="note">${PL.filter(p => p.t === 'e').length} wrogów</span></div><div class="plist" id="plist">${plist()}</div><p class="note" style="margin:10px 2px 4px">Nicki graczy są przykładowe.</p></div></div></article>`;
  const right = `<article class="card pc on" id="pcard">${pcard()}</article>` + cards(['tgt', 'move', 'fly', 'noclip']);
  return cols(left, right);
}

// ------------------------------------------------------------------ scena gry + ESP
const SE = [{ p: 'NovaStrike', x: 520, y: 640, h: 160 }, { p: 'VexLynx', x: 1012, y: 604, h: 112 }, { p: 'kubus_pl', x: 870, y: 742, h: 232 }];
const SHIRT = { NovaStrike: '#e0605a', VexLynx: '#c95a7a', kubus_pl: '#d9824b' };

function fig(e, color, op = 1) {
  const u = e.h / 10, x = e.x, y = e.y, one = !!color;
  const sh = color || SHIRT[e.p] || '#e0605a', pa = color || '#2f2a3a', sk = color || '#f0c39d', gn = color || '#1d2326', dk = color || '#00000033';
  const r = (x0, y0, w, h, f, rx = 0) => `<rect x="${(x0).toFixed(1)}" y="${(y0).toFixed(1)}" width="${(w).toFixed(1)}" height="${(h).toFixed(1)}" rx="${rx}" fill="${f}"/>`;
  return `<g opacity="${op}">` +
    r(x - 1.3 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) + r(x + .15 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) +
    r(x - 1.6 * u, y - 7.4 * u, 3.2 * u, 3.6 * u, sh, u * .3) + (one ? '' : r(x - 1.6 * u, y - 7.4 * u, 1 * u, 3.6 * u, dk, u * .3)) +
    r(x - 2.55 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) + r(x + 1.65 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) +
    r(x - 1.15 * u, y - 10 * u, 2.3 * u, 2.4 * u, sk, u * .45) +
    (one ? '' : r(x - .7 * u, y - 9.1 * u, .35 * u, .5 * u, '#1b1f22') + r(x + .35 * u, y - 9.1 * u, .35 * u, .5 * u, '#1b1f22') + r(x - 1.15 * u, y - 10 * u, 2.3 * u, .7 * u, '#2b2f33', u * .3)) +
    r(x + .9 * u, y - 6.1 * u, 3.4 * u, .75 * u, gn, u * .15) + r(x + 2.1 * u, y - 5.5 * u, .5 * u, 1 * u, gn) +
    `</g>`;
}
function boxOf(e) { const u = e.h / 10; return { x: e.x - 2.75 * u, y: e.y - 10.2 * u, w: 5.5 * u, h: 10.2 * u, u }; }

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

const scene = $('#scene');
function applyScene() {
  $('#enemies').innerHTML = SE.map(e => fig(e)).join('');
  $('#chams').innerHTML = chamSVG(SE);
  $('#esp').innerHTML = espSVG(SE, 1600, 900, 17);
  const w = S.world, fov = w ? S['world.fov'] : 90, k = 90 / fov;
  const tf = `translate(800 450) scale(${k.toFixed(3)}) translate(-800 -450)`;
  $('#world').setAttribute('transform', tf);
  $('#esp').setAttribute('transform', tf);
  scene.style.filter = w && S['world.full'] ? 'brightness(1.3) saturate(1.08)' : '';
  $('#fog').style.display = w && S['world.fog'] ? 'none' : '';
  const amb = $('#amb');
  amb.setAttribute('fill', S['world.ambc']);
  amb.setAttribute('opacity', w && S['world.amb'] ? '.55' : '0');
  drawXH();
  const ring = $('#fovring'), showRing = S.aim && S['aim.fovc'];
  ring.hidden = !showRing;
  if (showRing) {
    const d = Math.round(S['aim.fov'] * 2.2);
    ring.style.width = ring.style.height = d + 'px';
    ring.style.borderColor = S['aim.fovcol'];
  }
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

// podgląd ESP w zakładce Render
const PV = [{ p: 'NovaStrike', x: 200, y: 262, h: 190 }];
function previewSVG() {
  return `<svg viewBox="0 0 400 300" id="pv" aria-label="Podgląd ESP">
    <defs><linearGradient id="pvf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e4c49"/><stop offset="1" stop-color="#0a1c1e"/></linearGradient></defs>
    <rect y="0" width="400" height="300" fill="transparent"/>
    <path d="M0 230 C90 214 300 214 400 230 V300 H0Z" fill="url(#pvf)"/>
    <ellipse cx="200" cy="264" rx="60" ry="9" fill="#000" opacity=".35"/>
    <g id="pvb"></g></svg>`;
}
function drawPreview() {
  const g = $('#pvb');
  if (!g) return;
  g.innerHTML = PV.map(e => fig(e)).join('') + chamSVG(PV) + espSVG(PV, 400, 300, 14);
}
function pageRender() {
  const pv = `<article class="card on"><div class="ch"><span class="ico">${ic('aperture')}</span><div><b>Podgląd</b><small>Tak wygląda ESP z obecnymi ustawieniami</small></div></div>
    <div class="prev">${previewSVG()}</div></article>`;
  return cols(cards(['esp', 'world']), pv + cards(['cham', 'xh']));
}

// ------------------------------------------------------------------ profil
const AV = `<svg viewBox="0 0 92 92" aria-hidden="true"><defs><linearGradient id="avbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f5d55"/><stop offset="1" stop-color="#0a2224"/></linearGradient></defs>
  <rect width="92" height="92" fill="url(#avbg)"/><path d="M12 92C14 74 28 67 46 67S78 74 80 92Z" style="fill:var(--ac)"/><path d="M40 62h12v8H40z" fill="#e3ad85"/>
  <rect x="24" y="17" width="44" height="47" rx="11" fill="#f1c49d"/><path d="M24 30c0-9 6-14 14-14h16c9 0 14 6 14 14v2c-6-5-14-6-22-5-9 1-16 0-22 3z" fill="#24292d"/>
  <rect x="34" y="40" width="6" height="8" rx="2.5" fill="#1b1f22"/><rect x="52" y="40" width="6" height="8" rx="2.5" fill="#1b1f22"/>
  <path d="M40 54q6 5 12 0" stroke="#8a5038" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M46 92V76" stroke="#0b2426" stroke-width="2" opacity=".35"/></svg>`;
const HOURS = [2.1, 3.4, 1.2, 0, 4.6, 5.2, 3.1, 2.7, 1.9, 3.8, .8, 4.1, 5.6, 2.4];
const DN = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
let hwidShown = false;
function dayLabel(off) { const d = new Date(); d.setDate(d.getDate() - off); return d; }
const pl2 = n => String(n).padStart(2, '0');
function pageProfile() {
  const tot = HOURS.reduce((a, b) => a + b, 0), mx = Math.max(...HOURS);
  const bars = HOURS.map((h, i) => { const d = dayLabel(13 - i); return `<div title="${h.toString().replace('.', ',')} h"><i style="height:${Math.max(3, h / mx * 100)}%;animation-delay:${i * 30}ms"></i><span>${DN[d.getDay()]}</span></div>`; }).join('');
  const sess = [[0, 'Arena', '2 h 14 min'], [1, 'Arena', '1 h 05 min'], [2, 'Duel', '48 min'], [4, 'Arena', '3 h 20 min']].map(([o, m, t]) => {
    const d = dayLabel(o); return `<div>${ic('clock')}<b>${o === 0 ? 'Dziś' : o === 1 ? 'Wczoraj' : pl2(d.getDate()) + '.' + pl2(d.getMonth() + 1)}</b><span>Rivals · ${m}</span><em>${t}</em></div>`;
  }).join('');
  const ach = [['sparkles', 'Early Access', 'Od pierwszej wersji', 1], ['timer', '100 godzin', 'Czas z FernFlower', 1], ['folder', 'Twórca konfigów', '3 zapisane konfigi', 1],
    ['cpu', 'Beta tester', 'Testy wersji 2.x', 1], ['calendar', 'Rok z nami', 'Jeszcze 86 dni', 0], ['trophy', '1000 godzin', '182 z 1000', 0]]
    .map(([i, t, s, ok]) => `<div class="${ok ? '' : 'lock'}"><span class="ai">${ic(ok ? i : 'lock')}</span><div><b>${t}</b><small>${s}</small></div></div>`).join('');
  const now = new Date();
  const ncfg = 4 + Object.keys(CFG).length;
  const left = `<article class="card on"><div class="ch"><span class="ico">${ic('activity')}</span><div><b>Aktywność</b><small>Godziny w grze, ostatnie 14 dni</small></div><div class="acts"><b>${tot.toFixed(1).replace('.', ',')} h</b></div></div>
      <div class="act">${bars}</div><div style="height:12px"></div></article>
    <article class="card on"><div class="ch"><span class="ico">${ic('clock')}</span><div><b>Ostatnie sesje</b><small>Gdzie i jak długo grałeś</small></div></div>
      <div class="cb"><div class="lst">${sess}</div></div></article>`;
  const right = `<article class="card on sub"><div class="ch" style="padding:0 0 4px"><span class="ico">${ic('crown')}</span><div><b>Lifetime</b><small>Licencja bez daty wygaśnięcia</small></div><div class="acts"><span class="badge ac">${ic('check')}Aktywna</span></div></div>
      <div class="prog"><i></i></div><p class="note">Aktywna od 12.03.2025</p>
      <div class="lst">
        <div>${ic('fingerprint')}<span>HWID</span><em id="hwid">${hwidShown ? '7F2A-91C4-E0B3' : '••••-••••-E0B3'}</em><button type="button" class="ib" data-hwid aria-label="Pokaż HWID">${ic(hwidShown ? 'eye-off' : 'eye')}</button></div>
        <div>${ic('shield')}<span>Discord</span><em>xfern · połączony</em></div>
        <div>${ic('log-out')}<span>Ostatnie logowanie</span><em>dziś, ${pl2(now.getHours())}:${pl2(now.getMinutes())}</em></div>
      </div></article>
    <article class="card on"><div class="ch"><span class="ico">${ic('trophy')}</span><div><b>Osiągnięcia</b><small>4 z 6 odblokowane</small></div></div><div class="ach">${ach}</div></article>`;
  return `<div class="ban"><div class="pav">${AV}<i title="Online"></i></div><div><p class="note" style="margin:0 0 4px">Witaj z powrotem</p><h3>xFern</h3>
      <div class="meta"><span class="badge gold">${ic('crown')}Lifetime</span><span class="badge ac">${ic('shield')}Zweryfikowane</span><span class="badge">${ic('fingerprint')}UID 00427</span><span class="badge">${ic('calendar')}Od marca 2025</span></div></div></div>
    <div class="stats">
      <div class="stat"><small>${ic('timer')}Czas z FernFlower</small><b>182 h</b><em>+12 h w tym tygodniu</em></div>
      <div class="stat"><small>${ic('activity')}Sesje</small><b>341</b><em>śr. 32 min</em></div>
      <div class="stat"><small>${ic('folder')}Konfigi</small><b>${ncfg}</b><em>${Object.keys(CFG).length} własne</em></div>
      <div class="stat"><small>${ic('flame')}Dni z rzędu</small><b>9</b><em>rekord 21</em></div>
    </div>${cols(left, right)}
    <p class="note" style="margin:14px 4px 2px">Wersja pokazowa: wszystkie funkcje FernFlower są atrapami i nic nie robią w grze. Dane profilu są przykładowe.</p>`;
}

// ------------------------------------------------------------------ ustawienia
function pageSettings() {
  const si = id => SETI.find(x => x.id === id);
  const a = `<article class="card on"><div class="ch"><span class="ico">${ic('palette')}</span><div><b>Wygląd</b><small>Kolor, szkło i animacje</small></div></div>
    <div class="cb"><div>
      <div class="row col"><div class="rl"><span>Kolor akcentu</span><b>${ACC.find(x => x[1] === SET.accent)?.[0] || 'Własny'}</b></div>
        <div class="accs">${ACC.map(([n, c]) => `<button type="button" data-acc="${c}" class="${c === SET.accent ? 'on' : ''}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>
      ${['blur', 'glass', 'radius', 'speed'].map(id => ctl('set:' + id, si(id))).join('')}
    </div></div></article>`;
  const b = `<article class="card on"><div class="ch"><span class="ico">${ic('monitor')}</span><div><b>Interfejs</b><small>Co widać na ekranie</small></div></div>
    <div class="cb"><div>${['wm', 'kb', 'notif', 'hint', 'menuKey', 'wmi'].map(id => ctl('set:' + id, si(id))).join('')}</div></div></article>
    <article class="card on"><div class="ch"><span class="ico">${ic('info')}</span><div><b>FernFlower 2.4.0</b><small>Kompilacja 2412 · Rivals</small></div></div>
    <div class="cb"><div><p class="note" style="margin:10px 0">Makieta wyglądu. Przełączniki zmieniają tylko tę stronę i nie łączą się z żadną grą.</p>
      <div class="btns" style="padding-bottom:10px"><button type="button" class="btn" id="resetSet">${ic('rotate-ccw')}Domyślny wygląd</button><button type="button" class="btn red" id="resetAll">${ic('trash-2')}Wyczyść wszystko</button></div></div></div></article>`;
  return cols(a, b);
}

// ------------------------------------------------------------------ konfigi
const PRESETS = {
  'Domyślny': { d: 'Ustawienia fabryczne', i: 'rotate-ccw', s: {} },
  'Legit': { d: 'Spokojne celowanie i mało ESP', i: 'shield', s: { 'aim.fov': 60, 'aim.smooth': 72, silent: false, trig: false, hbx: false, 'gun.spread': false, 'gun.rapid': false, 'esp.box': false, 'esp.tr': false, 'xh.style': 'Kropka' } },
  'Rage': { d: 'Wszystko na maksimum', i: 'flame', s: { aim: true, 'aim.fov': 360, 'aim.smooth': 0, silent: true, 'silent.hit': 100, trig: true, 'gun.spread': true, 'gun.rapid': true, 'gun.rate': 3, hbx: true, 'hbx.size': 3, 'esp.style': '3D', 'esp.tr': true, 'esp.skel': true, 'esp.weap': true, cham: true } },
  'Streamer': { d: 'Czysty ekran do nagrywania', i: 'monitor', s: { esp: false, cham: false, 'aim.fovc': false }, set: { wm: false, kb: false } },
};
let delArm = null;
function cfgRow(name, d, i, custom) {
  const on = name === cur;
  return `<div class="cfg${on ? ' cur' : ''}"><span class="ai">${ic(i)}</span><div><b>${esc(name)}</b><small>${esc(d)}</small></div><div class="btns">
    ${on ? `<span class="badge ac">${ic('check')}Aktywny</span>` : `<button type="button" class="btn pri" data-load="${esc(name)}">Wczytaj</button>`}
    ${custom ? `<button type="button" class="ib" data-save="${esc(name)}" aria-label="Nadpisz konfig ${esc(name)}" title="Nadpisz obecnymi ustawieniami">${ic('save')}</button><button type="button" class="ib red" data-del="${esc(name)}" aria-label="Usuń konfig ${esc(name)}" title="Usuń">${delArm === name ? '<b style="font-size:11px">Na pewno?</b>' : ic('trash-2')}</button>` : ''}
  </div></div>`;
}
function pageConfigs() {
  const pre = Object.entries(PRESETS).map(([n, p]) => cfgRow(n, p.d, p.i, false)).join('');
  const own = Object.entries(CFG).sort((a, b) => b[1].t - a[1].t).map(([n, c]) => cfgRow(n, 'Zapisany ' + new Date(c.t).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), 'folder', true)).join('');
  const a = `<article class="card on"><div class="ch"><span class="ico">${ic('layers')}</span><div><b>Gotowe zestawy</b><small>Jedno kliknięcie zmienia wszystkie moduły</small></div></div>
    <div class="cb"><div style="padding-top:10px;display:flex;flex-direction:column;gap:8px;padding-bottom:12px">${pre}</div></div></article>`;
  const b = `<article class="card on"><div class="ch"><span class="ico">${ic('folder')}</span><div><b>Twoje konfigi</b><small>Moduły, suwaki i klawisze</small></div>
      <div class="acts"><button type="button" class="ib" id="cfgCopy" aria-label="Kopiuj obecne ustawienia jako JSON" title="Kopiuj jako JSON">${ic('copy')}</button></div></div>
    <div class="cb"><div style="padding-top:10px;display:flex;flex-direction:column;gap:8px;padding-bottom:12px">
      ${own || '<p class="note" style="margin:4px 2px">Nie masz jeszcze własnych konfigów. Ustaw moduły i zapisz je poniżej.</p>'}
      <form class="newcfg" id="cfgForm"><input id="cfgName" maxlength="24" placeholder="Nazwa nowego konfigu" autocomplete="off" aria-label="Nazwa nowego konfigu"><button type="submit" class="btn pri">${ic('plus')}Zapisz</button></form>
    </div></div></article>`;
  return cols(a, b);
}
function loadCfg(name) {
  const p = PRESETS[name], c = CFG[name];
  if (p) { S = Object.assign(clone(DEF), clone(p.s)); K = clone(KDEF); if (p.set) Object.assign(SET, p.set); else { SET.wm = true; SET.kb = true; } }
  else if (c) { S = Object.assign(clone(DEF), clone(c.S)); K = Object.assign(clone(KDEF), clone(c.K)); }
  else return;
  cur = name; store.set('cur', cur);
  save(); applySettings(); applyScene(); renderKB(); navCounts(); render();
  toast('folder', 'Wczytano konfig', esc(name));
}

// ------------------------------------------------------------------ nawigacja i strony
const nav = $('#nav');
function renderNav() {
  let h = '<span id="pill"></span>', g = '';
  for (const t of TABS) {
    if (t.g !== g) { g = t.g; h += `<h6>${g}</h6>`; }
    h += `<button type="button" data-tab="${t.id}" class="${t.id === tab ? 'on' : ''}">${ic(t.i)}${t.n}<span class="c" data-cnt="${t.id}"></span></button>`;
  }
  nav.innerHTML = h;
  navCounts();
}
function navCounts() {
  for (const t of TABS) {
    const el = $(`[data-cnt="${t.id}"]`);
    if (!el) continue;
    const ms = MODS.filter(m => m.tab === t.id);
    el.textContent = ms.length ? `${ms.filter(m => S[m.id]).length}/${ms.length}` : '';
  }
}
function movePill() {
  const b = $('.nav button.on'), p = $('#pill');
  if (!p) return;
  if (!b || query) { p.style.opacity = 0; return; }
  p.style.opacity = 1;
  p.style.top = b.offsetTop + 'px';
  p.style.height = b.offsetHeight + 'px';
}
const body = $('#body');
function render() {
  const t = TABS.find(x => x.id === tab);
  let html, title = t.n, sub = t.s;
  if (query) {
    const q = query.toLowerCase();
    const hit = MODS.filter(m => (m.n + ' ' + m.d + ' ' + m.it.map(i => i.l).join(' ')).toLowerCase().includes(q));
    title = 'Wyniki';
    sub = hit.length ? `${hit.length} ${hit.length === 1 ? 'funkcja pasuje' : 'pasujących funkcji'} do „${esc(query)}”` : `Nic nie pasuje do „${esc(query)}”`;
    html = hit.length ? cols(hit.filter((_, i) => i % 2 === 0).map(card).join(''), hit.filter((_, i) => i % 2).map(card).join(''))
      : `<p class="note" style="padding:20px 6px">Spróbuj „ESP”, „FOV” albo „Fly”.</p>`;
  } else html = ({
    combat: () => cols(cards(['aim', 'trig']), cards(['silent', 'gun', 'hbx'])),
    players: pagePlayers, render: pageRender, profile: pageProfile, settings: pageSettings, configs: pageConfigs,
  })[tab]();
  $('#ttl').textContent = title;
  $('#sub').innerHTML = sub;
  body.innerHTML = `<div class="page">${html}</div>`;
  body.scrollTop = 0;
  placeSeg(body);
  drawPreview();
  movePill();
}
function go(id) {
  if (id === tab && !query) return;
  tab = id; query = ''; $('#q').value = '';
  for (const b of $$('.nav button')) b.classList.toggle('on', b.dataset.tab === tab);
  save(); render();
  if (!menuOpen) menu(true);
}

// ------------------------------------------------------------------ watermark, keybinds, menu
function renderWM() {
  const all = { Nick: ['user', '<b>xFern</b>'], Gra: ['crosshair', '<b class="game">Rivals</b>'], FPS: ['activity', '<b data-fps>60</b> fps'], Ping: ['wifi', '<b data-ping>24</b> ms'], Czas: ['clock', '<b data-time>--:--</b>'] };
  $('#wmi').innerHTML = SET.wmi.filter(k => all[k]).map(k => `<span class="it it-${k.toLowerCase()}">${ic(all[k][0])}${all[k][1]}</span>`).join('');
  $('#wmi').style.display = 'contents';
  tickWM(true);
}
const kbActive = id => !!S[id] && (K[id].mode !== 'Hold' || held.has(id));
function kbRow(id) { const r = $(`[data-kr="${id}"]`); if (r) r.classList.toggle('on', kbActive(id)); kbCount(); }
function renderKB() {
  const list = MODS.filter(m => K[m.id].key);
  $('#kbl').innerHTML = list.length ? list.map(m => `<div class="kr${kbActive(m.id) ? ' on' : ''}" data-kr="${m.id}"><span class="d"></span><span class="nm">${m.n}</span><span class="m">${K[m.id].mode === 'Hold' ? 'Trzymaj' : 'Przełącz'}</span><span class="key">${kname(K[m.id].key)}</span></div>`).join('')
    : '<div class="empty">Brak przypisanych klawiszy</div>';
  kbCount();
}
function kbCount() {
  const list = MODS.filter(m => K[m.id].key);
  $('#kbn').textContent = `${list.filter(m => kbActive(m.id)).length}/${list.length}`;
}
function menu(open) {
  menuOpen = open;
  $('#menu').classList.toggle('closed', !open);
  closeDD();
}
const menuCode = () => MENUKEY[SET.menuKey] || 'ShiftRight';
function hint() { $('#hint').innerHTML = `${ic('keyboard')}<span class="key">${SET.menuKey}</span>pokaż lub ukryj menu`; }

// ------------------------------------------------------------------ ustawienia na żywo
function applySettings() {
  const r = document.documentElement.style;
  r.setProperty('--ac', SET.accent);
  r.setProperty('--acr', hex2rgb(SET.accent).join(','));
  r.setProperty('--ac2', mix(SET.accent, '#1aa5a0', .45));
  r.setProperty('--blur', SET.blur + 'px');
  r.setProperty('--glass', (SET.glass / 100).toFixed(3));
  r.setProperty('--r', SET.radius + 'px');
  r.setProperty('--spd', { Wolno: 1.7, Normalnie: 1, Szybko: .55 }[SET.speed] || 1);
  $('#wm').hidden = !SET.wm;
  $('#kb').hidden = !SET.kb;
  $('#hint').hidden = !SET.hint;
  hint(); renderWM();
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

// ------------------------------------------------------------------ zmiany stanu
function onModule(id, notify) {
  const m = MOD[id], on = !!S[id];
  const c = $(`.card[data-m="${id}"]`);
  if (c) { c.classList.toggle('on', on); const t = $(`.tg[data-k="${id}"]`, c); if (t) t.setAttribute('aria-checked', on); }
  kbRow(id); navCounts(); applyScene(); drawPreview(); save();
  if (notify) toast(m.i, m.n, on ? '<em>Włączono</em>' : '<em>Wyłączono</em>', on);
}
function setMod(id, v, notify) { if (!!S[id] === v) return; S[id] = v; onModule(id, notify); }
function changed(k) {
  if (MOD[k]) { onModule(k, true); return; }
  save();
  if (k.startsWith('set:')) { applySettings(); if (k === 'set:menuKey') toast('keyboard', 'Klawisz menu', SET.menuKey); return; }
  if (k === 'ui:pf') { const l = $('#plist'); if (l) l.innerHTML = plist(); return; }
  for (const r of $$(`[data-w="${k}"]`)) r.classList.toggle('hidden-row', !getVal(k));
  applyScene(); drawPreview();
}

// ------------------------------------------------------------------ obsługa kliknięć
function closeDD(except) { for (const d of $$('.dd.open')) if (d !== except) d.classList.remove('open'); }
function cancelBind() {
  if (!bindWait) return;
  const b = $(`[data-bind="${bindWait}"]`);
  if (b) { b.classList.remove('wait'); b.textContent = kname(K[bindWait].key); }
  bindWait = null;
}
document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (bindWait && !(el && el.dataset.bind === bindWait)) cancelBind();
  const ddEl = e.target.closest('.dd');
  closeDD(ddEl);
  if (!el) return;
  const d = el.dataset;
  if (el.classList.contains('tg') && d.k) { setVal(d.k, !getVal(d.k)); el.setAttribute('aria-checked', !!getVal(d.k)); changed(d.k); return; }
  if (el.classList.contains('ddb') || el.classList.contains('sw')) { el.parentElement.classList.toggle('open'); return; }
  if (d.opt !== undefined) {
    const box = el.closest('[data-dd]'), k = box.dataset.dd;
    setVal(k, d.opt);
    $('.ddb span', box).textContent = d.opt;
    for (const o of $$('[data-opt]', box)) { const on = o.dataset.opt === d.opt; o.classList.toggle('on', on); o.innerHTML = esc(o.dataset.opt) + (on ? ic('check') : ''); }
    box.classList.remove('open');
    changed(k); return;
  }
  if (d.col) {
    const box = el.closest('[data-cp]'), k = box.dataset.cp;
    setVal(k, d.col);
    $('.sw', box).style.background = d.col;
    for (const o of $$('[data-col]', box)) o.classList.toggle('on', o.dataset.col === d.col);
    $('.hue', box).value = hueOf(d.col);
    changed(k); return;
  }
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
  if (d.bind) {
    if (bindWait === d.bind) { cancelBind(); return; }
    cancelBind(); bindWait = d.bind; el.classList.add('wait'); el.textContent = '…'; return;
  }
  if (d.mode) {
    K[d.mode].mode = K[d.mode].mode === 'Hold' ? 'Toggle' : 'Hold';
    el.textContent = K[d.mode].mode; held.delete(d.mode); renderKB(); save(); return;
  }
  if (d.tab) { go(d.tab); return; }
  if (el.id === 'close') { menu(false); return; }
  if (el.id === 'meBtn') { go('profile'); return; }
  if (d.p) {
    selP = d.p;
    for (const r of $$('.pr')) r.classList.toggle('sel', r.dataset.p === selP);
    const pc = $('#pcard'); if (pc) pc.innerHTML = pcard();
    return;
  }
  if (d.pa) {
    const p = PN[selP];
    if (d.pa === 'prio' || d.pa === 'friend') {
      const L = PF[d.pa], i = L.indexOf(p.n);
      if (i >= 0) L.splice(i, 1); else L.push(p.n);
      save();
      $('#pcard').innerHTML = pcard();
      const l = $('#plist'); if (l) l.innerHTML = plist();
      toast(d.pa === 'prio' ? 'target' : 'user-check', p.n, i >= 0 ? (d.pa === 'prio' ? 'Usunięto z priorytetów' : 'Usunięto ze znajomych') : (d.pa === 'prio' ? '<em>Dodano do priorytetów</em>' : '<em>Dodano do znajomych</em>'), i < 0);
    } else if (d.pa === 'spec') toast('binoculars', 'Obserwujesz', p.n);
    else if (d.pa === 'copy') {
      try { navigator.clipboard.writeText(p.n).then(() => toast('copy', 'Skopiowano nick', p.n), () => toast('info', 'Nie udało się skopiować', p.n, false)); }
      catch (err) { toast('info', 'Nie udało się skopiować', p.n, false); }
    }
    return;
  }
  if (d.acc) { SET.accent = d.acc; save(); applySettings(); render(); return; }
  if (d.hwid !== undefined) { hwidShown = !hwidShown; $('#hwid').textContent = hwidShown ? '7F2A-91C4-E0B3' : '••••-••••-E0B3'; el.innerHTML = ic(hwidShown ? 'eye-off' : 'eye'); return; }
  if (d.load) { loadCfg(d.load); return; }
  if (d.save) { CFG[d.save] = { S: clone(S), K: clone(K), t: Date.now() }; store.set('cfgs', CFG); cur = d.save; store.set('cur', cur); render(); toast('save', 'Zapisano konfig', esc(d.save)); return; }
  if (d.del) {
    if (delArm !== d.del) { delArm = d.del; render(); setTimeout(() => { if (delArm === d.del) { delArm = null; if (tab === 'configs' && !query) render(); } }, 3000); return; }
    delete CFG[d.del]; delArm = null; store.set('cfgs', CFG);
    if (cur === d.del) { cur = 'Domyślny'; store.set('cur', cur); }
    render(); toast('trash-2', 'Usunięto konfig', esc(d.del), false); return;
  }
  if (el.id === 'cfgCopy') {
    const json = JSON.stringify({ S, K }, null, 2);
    try { navigator.clipboard.writeText(json).then(() => toast('copy', 'Skopiowano', 'Ustawienia jako JSON'), () => toast('info', 'Nie udało się skopiować', 'Schowek jest zablokowany', false)); }
    catch (err) { toast('info', 'Nie udało się skopiować', 'Schowek jest zablokowany', false); }
    return;
  }
  if (el.id === 'resetSet') { SET = clone(SDEF); save(); applySettings(); render(); toast('rotate-ccw', 'Przywrócono wygląd', 'Domyślne ustawienia menu'); return; }
  if (el.id === 'resetAll') {
    if (!el.dataset.arm) { el.dataset.arm = 1; el.innerHTML = `${ic('trash-2')}Na pewno? Kliknij jeszcze raz`; setTimeout(() => { if (el.isConnected) { delete el.dataset.arm; el.innerHTML = `${ic('trash-2')}Wyczyść wszystko`; } }, 3000); return; }
    S = clone(DEF); K = clone(KDEF); SET = clone(SDEF); CFG = {}; cur = 'Domyślny'; POS = {};
    store.set('cfgs', CFG); store.set('cur', cur); store.set('pos', POS); save();
    for (const w of $$('.win')) { w.style.left = w.style.top = ''; w.classList.remove('moved'); }
    applySettings(); applyScene(); renderKB(); navCounts(); render();
    toast('trash-2', 'Wyczyszczono', 'Wszystko wróciło do ustawień fabrycznych', false);
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'cfgForm') return;
  e.preventDefault();
  const name = $('#cfgName').value.trim().slice(0, 24);
  if (!name) { $('#cfgName').focus(); return; }
  if (PRESETS[name]) { toast('info', 'Ta nazwa jest zajęta', 'Wybierz inną nazwę', false); return; }
  CFG[name] = { S: clone(S), K: clone(K), t: Date.now() };
  store.set('cfgs', CFG); cur = name; store.set('cur', cur);
  render(); toast('save', 'Zapisano konfig', esc(name));
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'q') { query = el.value.trim(); render(); return; }
  if (el.dataset.hue) {
    const k = el.dataset.hue, c = hsl(+el.value), box = el.closest('[data-cp]');
    setVal(k, c); $('.sw', box).style.background = c;
    for (const o of $$('[data-col]', box)) o.classList.remove('on');
    changed(k); return;
  }
  if (el.type === 'range' && el.dataset.k) {
    const k = el.dataset.k, it = IT[k], v = parseFloat(el.value);
    setVal(k, v);
    el.style.setProperty('--p', pct(it, v) + '%');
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
  if (e.target.matches && e.target.matches('input:not([type=range])')) return;
  if (e.code === menuCode()) { e.preventDefault(); menu(!menuOpen); return; }
  if (e.code === 'Escape') { closeDD(); return; }
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  for (const m of MODS) {
    if (K[m.id].key !== e.code) continue;
    if (K[m.id].mode === 'Hold') { held.add(m.id); kbRow(m.id); }
    else setMod(m.id, !S[m.id], true);
  }
});
document.addEventListener('keyup', e => {
  for (const id of [...held]) if (K[id].key === e.code) { held.delete(id); kbRow(id); }
});
window.addEventListener('blur', () => { const ids = [...held]; held.clear(); ids.forEach(kbRow); });

// ------------------------------------------------------------------ przeciąganie okien
const wide = () => matchMedia('(min-width:901px)').matches;
let drag = null;
function placeWin(w, x, y) {
  x = clamp(x, 4, Math.max(4, innerWidth - w.offsetWidth - 4));
  y = clamp(y, 4, Math.max(4, innerHeight - w.offsetHeight - 4));
  w.style.left = x + 'px'; w.style.top = y + 'px';
  return [x, y];
}
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.drag');
  if (!h || !wide() || e.button !== 0) return;
  if (e.target.closest('button,input,label,.dd') && h.id !== 'wm') return;
  const w = h.closest('.win'), r = w.getBoundingClientRect();
  drag = { w, h, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
  w.classList.add('dragging', 'moved');
  placeWin(w, r.left, r.top);
  try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignoruj */ }
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const [x, y] = placeWin(drag.w, e.clientX - drag.dx, e.clientY - drag.dy);
  drag.x = x; drag.y = y;
});
const endDrag = () => {
  if (!drag) return;
  drag.w.classList.remove('dragging');
  if (drag.x !== undefined) { POS[drag.w.dataset.win] = [drag.x, drag.y]; store.set('pos', POS); }
  drag = null;
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
function restorePos() {
  if (!wide()) return;
  for (const w of $$('.win')) {
    const p = POS[w.dataset.win];
    if (p) { w.classList.add('moved'); placeWin(w, p[0], p[1]); }
  }
}
window.addEventListener('resize', () => {
  if (!wide()) return;
  for (const w of $$('.win.moved')) placeWin(w, parseFloat(w.style.left) || 0, parseFloat(w.style.top) || 0);
  movePill(); placeSeg();
});

// ------------------------------------------------------------------ watermark na żywo
let frames = 0, fpsT = performance.now(), fps = 60, ping = 24, lastSec = 0;
function tickWM(force) {
  const now = new Date();
  const t = $('[data-time]'), f = $('[data-fps]'), p = $('[data-ping]');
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

// gracze się „ruszają”, żeby lista i ESP żyły
setInterval(() => {
  for (const p of PL) {
    p.d = clamp(p.d + Math.round(Math.random() * 4 - 2), 3, 160);
    if (p.t === 'e' && Math.random() < .18) p.hp = Math.max(0, p.hp - Math.round(Math.random() * 25));
    if (p.hp <= 0 && Math.random() < .4) p.hp = 100;
  }
  for (const r of $$('.pr')) {
    const p = PN[r.dataset.p];
    $('.hp i', r).style.width = p.hp + '%'; $('.hp i', r).style.backgroundPosition = p.hp + '% 0'; $('.ds', r).textContent = p.d + ' m';
  }
  const ph = $('[data-ph]'), pd = $('[data-pd]');
  if (ph) ph.textContent = PN[selP].hp;
  if (pd) pd.textContent = PN[selP].d + ' m';
  if (S.esp) { $('#esp').innerHTML = espSVG(SE, 1600, 900, 17); drawPreview(); }
}, 1600);

// ------------------------------------------------------------------ start
$('#kbic').innerHTML = ic('keyboard');
$('#sic').innerHTML = ic('search');
$('#close').innerHTML = ic('x');
$('#mlogo').innerHTML = $('#wm .logo').innerHTML;
$('#mlogo').className = 'logo';
$('#mlogo').style.cssText = 'width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.35),rgba(var(--acr),.2) 55%,rgba(0,0,0,.2));box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),0 0 18px -2px rgba(var(--acr),.55)';
$('#meBtn').innerHTML = `<span class="av" style="background:linear-gradient(135deg,var(--ac),#2fd6c3)">XF</span><span><b>xFern</b><small>${ic('crown')}Lifetime</small></span>`;
applySettings();
renderNav();
renderKB();
applyScene();
render();
restorePos();
requestAnimationFrame(loop);
requestAnimationFrame(() => { movePill(); placeSeg(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { movePill(); placeSeg(); });
}
