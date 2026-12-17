/* FernFlower 3 – client GUI.
   Cheat modules are visual toggles only (no game connection).
   Real features: local login system, licenses, themes, and the Music tab
   (demo synth, local audio files, Spotify Web API, LRCLIB synced lyrics, 3D overlays). */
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
  get(k, d) { try { const v = localStorage.getItem('ff3.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ff3.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem('ff3.' + k); } catch (e) { /* ignore */ } }
};
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rand = n => { const a = new Uint8Array(n); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < n; i++) a[i] = Math.random() * 256; } return a; };
const b64 = u8 => btoa(String.fromCharCode(...u8));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64url = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fdate = ms => new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const days = n => `${n} day${n === 1 ? '' : 's'}`;
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${pl2(s % 60)}`; };

// ------------------------------------------------------------------ control definitions
const tg = (id, l, v, w) => ({ t: 'tg', id, l, v, w });
const sl = (id, l, v, min, max, step, u, w) => ({ t: 'sl', id, l, v, min, max, step, u, w });
const sel = (id, l, v, o, w) => ({ t: 'sel', id, l, v, o, w });
const col = (id, l, v, w) => ({ t: 'col', id, l, v, w });
const chips = (id, l, v, o) => ({ t: 'chips', id, l, v, o });
const seg = (id, l, v, o, w) => ({ t: 'seg', id, l, v, o, w });

// ------------------------------------------------------------------ modules
const MODS = [
  { id: 'aim', tab: 'combat', n: 'Aimbot', d: 'Pulls the crosshair to enemies', i: 'target', key: 'KeyE', mode: 'Hold', on: true, it: [
    tg('vis', 'Visible only', true), sl('fov', 'FOV', 120, 10, 360, 5, '°'), sl('smooth', 'Smoothing', 45, 0, 100, 1, '%'),
    sel('part', 'Hitbox', 'Head', ['Head', 'Torso', 'Closest']), sel('prio', 'Priority', 'Distance', ['Distance', 'Health', 'Crosshair']),
    tg('pred', 'Movement prediction', true), tg('fovc', 'Show FOV circle', true), col('fovcol', 'Circle color', '#5ef0a4', 'fovc')] },
  { id: 'silent', tab: 'combat', n: 'Silent Aim', d: 'Hits without moving the camera', i: 'focus', key: null, mode: 'Toggle', on: false, it: [
    sl('hit', 'Hit chance', 85, 0, 100, 1, '%'), sel('part', 'Hitbox', 'Head', ['Head', 'Torso', 'Random']), tg('wall', 'Wall check', true)] },
  { id: 'trig', tab: 'combat', n: 'Triggerbot', d: 'Shoots when the crosshair is on an enemy', i: 'mouse-pointer-click', key: 'KeyT', mode: 'Toggle', on: false, it: [
    sl('delay', 'Delay', 60, 0, 300, 5, ' ms'), tg('head', 'Head only', false), tg('team', 'Ignore team', true)] },
  { id: 'gun', tab: 'combat', n: 'Gun mods', d: 'Recoil, spread and fire rate', i: 'swords', key: null, mode: 'Toggle', on: true, it: [
    tg('recoil', 'No recoil', true), tg('spread', 'No spread', false), tg('rapid', 'Rapid fire', false), sl('rate', 'Fire rate', 1.5, 1, 3, .1, '×', 'rapid'),
    tg('reload', 'Auto reload', true), tg('equip', 'Fast weapon swap', false)] },
  { id: 'hbx', tab: 'combat', n: 'Hitbox Expander', d: 'Bigger enemy hitboxes', i: 'box', key: 'KeyH', mode: 'Toggle', on: false, it: [
    sl('size', 'Size', 1.6, 1, 4, .1, '×'), sl('alpha', 'Visibility', 40, 0, 100, 1, '%'), seg('part', 'Part', 'Head', ['Head', 'Torso'])] },

  { id: 'move', tab: 'players', n: 'Movement', d: 'Speed and jump of your character', i: 'footprints', key: null, mode: 'Toggle', on: false, it: [
    sl('speed', 'Walk speed', 22, 16, 60, 1, ''), sl('jump', 'Jump power', 50, 50, 150, 1, ''), tg('inf', 'Infinite jump', false), tg('bhop', 'Bunny hop', false)] },
  { id: 'fly', tab: 'players', n: 'Fly', d: 'Fly over the map', i: 'wind', key: 'KeyF', mode: 'Toggle', on: false, it: [sl('speed', 'Fly speed', 40, 10, 150, 1, '')] },
  { id: 'noclip', tab: 'players', n: 'Noclip', d: 'Pass through objects', i: 'ghost', key: 'KeyN', mode: 'Toggle', on: false, it: [] },
  { id: 'tgt', tab: 'players', n: 'Targets', d: 'Who to take into account', i: 'radar', key: null, mode: 'Toggle', on: true, it: [
    chips('who', 'Groups', ['Enemies'], ['Enemies', 'Team', 'Friends']), tg('ff', 'Ignore friends', true), tg('prio', 'Priority targets first', true)] },

  { id: 'esp', tab: 'render', n: 'ESP', d: 'Boxes and player info', i: 'scan-line', key: 'KeyV', mode: 'Toggle', on: true, it: [
    tg('box', 'Box', true), sel('style', 'Box style', 'Corners', ['2D', 'Corners', '3D'], 'box'), col('boxc', 'Box color', '#5ef0a4', 'box'),
    tg('name', 'Name', true), tg('hp', 'Health bar', true), tg('dist', 'Distance', true), tg('weap', 'Weapon', false),
    tg('tr', 'Tracers', false), sel('tro', 'Tracer origin', 'Bottom', ['Bottom', 'Center', 'Top'], 'tr'),
    tg('skel', 'Skeleton', false), sl('maxd', 'Max distance', 500, 10, 1000, 10, ' m'), tg('team', 'Show team', false)] },
  { id: 'cham', tab: 'render', n: 'Chams', d: 'Colored player models', i: 'droplet', key: 'KeyC', mode: 'Toggle', on: false, it: [
    col('fill', 'Color', '#ff8fb1'), sl('alpha', 'Opacity', 45, 5, 100, 1, '%'), tg('glow', 'Glow', true)] },
  { id: 'world', tab: 'render', n: 'World', d: 'Brightness, fog and ambience', i: 'sun', key: null, mode: 'Toggle', on: false, it: [
    tg('full', 'Fullbright', true), tg('fog', 'No fog', false), sl('fov', 'Field of view', 90, 70, 120, 1, '°'), tg('amb', 'Ambience', false), col('ambc', 'Ambience color', '#ff8fb1', 'amb')] },
  { id: 'xh', tab: 'render', n: 'Crosshair', d: 'Custom crosshair in the center', i: 'crosshair', key: null, mode: 'Toggle', on: true, it: [
    sel('style', 'Style', 'Cross', ['Cross', 'Dot', 'Circle', 'Cross + dot']), sl('size', 'Size', 8, 2, 20, 1, ' px'), sl('gap', 'Gap', 4, 0, 12, 1, ' px'),
    sl('th', 'Thickness', 2, 1, 5, .5, ' px'), col('c', 'Color', '#ffffff'), tg('ol', 'Outline', true)] },

  { id: 'sp3d', tab: 'music', n: 'Spotify 3D', d: '3D now-playing card on screen', i: 'disc-3', key: null, mode: 'Toggle', on: true, it: [
    tg('tilt', 'Tilt with mouse', true), tg('vinyl', 'Spinning vinyl', true), tg('viz', 'Visualizer', true), tg('glow', 'Cover colors', true), sl('scale', 'Size', 100, 80, 130, 1, '%')] },
  { id: 'ly3d', tab: 'music', n: 'Lyrics 3D', d: 'Synced lyrics in 3D space', i: 'mic-vocal', key: null, mode: 'Toggle', on: true, it: [
    seg('style', 'Style', 'Wheel', ['Wheel', 'Tilt', 'Float']), sl('size', 'Text size', 26, 16, 44, 1, ' px'), sl('lines', 'Visible lines', 5, 3, 9, 2, ''),
    sl('depth', 'Depth', 100, 40, 160, 5, '%'), tg('kara', 'Karaoke fill', true), sel('color', 'Highlight', 'Accent', ['Accent', 'Cover', 'White']), sl('offset', 'Sync offset', 0, -3000, 3000, 100, ' ms')] },
];
const MOD = Object.fromEntries(MODS.map(m => [m.id, m]));

const TABS = [
  { id: 'combat', n: 'Combat', i: 'crosshair', s: 'Aim, weapons and hitboxes', g: 'Main' },
  { id: 'players', n: 'Players', i: 'users', s: 'Players on the server', g: 'Main' },
  { id: 'render', n: 'Render', i: 'eye', s: 'ESP, chams, world and crosshair', g: 'Main' },
  { id: 'music', n: 'Music', i: 'music', s: 'Spotify, local files and 3D lyrics', g: 'Main' },
  { id: 'profile', n: 'Profile', i: 'user', s: 'Your account', g: 'Client' },
  { id: 'licenses', n: 'Licenses', i: 'key-round', s: 'Issue and manage', g: 'Client', admin: true },
  { id: 'theme', n: 'Theme', i: 'palette', s: 'Colors and look', g: 'Client' },
  { id: 'settings', n: 'Settings', i: 'settings', s: 'Menu behavior', g: 'Client' },
  { id: 'configs', n: 'Configs', i: 'folder', s: 'Saved presets', g: 'Client' },
];
const TIX = Object.fromEntries(TABS.map((t, i) => [t.id, i]));

// ------------------------------------------------------------------ license plans
const PLANS = [
  { id: '7d', n: '7 days', s: '7D', d: 7, c: '#8fe3c8' },
  { id: '1m', n: '1 month', s: '1M', m: 1, c: '#6cc8ff' },
  { id: '3m', n: '3 months', s: '3M', m: 3, c: '#b9a4ff' },
  { id: '6m', n: '6 months', s: '6M', m: 6, c: '#ff8fb1' },
  { id: '1y', n: '1 year', s: '1Y', m: 12, c: '#ffa94d' },
  { id: 'life', n: 'Lifetime', s: 'LIFETIME', c: '#ffd36e' },
];
const PLAN = Object.fromEntries(PLANS.map(p => [p.id, p]));
const addPlan = (from, pid) => { const p = PLAN[pid]; if (!p || pid === 'life') return null; const d = new Date(from); if (p.d) d.setDate(d.getDate() + p.d); else d.setMonth(d.getMonth() + p.m); return d.getTime(); };
const KEYCH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genKey = () => { const c = [...rand(12)].map(v => KEYCH[v % KEYCH.length]).join(''); return `FERN-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`; };
function licState(l, now = Date.now()) {
  if (!l.nick) return { k: 'u', t: 'Unused key', s: 'Waiting for activation', f: 1 };
  if (l.paused) return { k: 's', t: 'Suspended', s: l.plan === 'life' ? 'Paused · no limit' : `Paused · ${days(Math.ceil((l.rem || 0) / DAY))} left`, f: l.plan === 'life' ? 1 : clamp((l.rem || 0) / Math.max(1, (l.exp || 0) - l.start), 0, 1) };
  if (l.plan === 'life') return { k: 'a', t: 'Active', s: 'No time limit', f: 1 };
  const left = l.exp - now;
  if (left <= 0) { const ago = Math.floor(-left / DAY); return { k: 'x', t: 'Expired', s: ago < 1 ? 'Expired today' : `Expired ${days(ago)} ago`, f: 0 }; }
  const d = Math.ceil(left / DAY);
  return { k: d <= 7 ? 'w' : 'a', t: d <= 7 ? 'Expiring' : 'Active', s: `${days(d)} left · until ${fdate(l.exp)}`, f: clamp(left / Math.max(1, l.exp - l.start), 0.02, 1) };
}
const stCls = k => ({ a: 'st-a', w: 'st-w', x: 'st-x', s: 'st-s', u: 'st-s' })[k];
function seedLic() {
  const now = Date.now(), mk = (nick, plan, ago, extra = {}) => {
    const start = now - ago * DAY;
    return Object.assign({ id: genKey(), key: genKey(), nick, plan, start, exp: nick ? addPlan(start, plan) : null, paused: false, rem: null, note: '', t: start }, extra);
  };
  return [
    mk('NovaStrike', '3m', 40, { note: 'Nova clan' }), mk('kubus_pl', '1m', 26), mk('VexLynx', '1y', 100, { note: 'Tester' }), mk('Mirrorr', '7d', 12),
    Object.assign(mk('TTV_Orbit', '6m', 60, { note: 'On a break' }), { paused: true, rem: 120 * DAY }),
    mk('', '1m', 1, { note: 'Giveaway' }), mk('', '7d', 0, { note: 'Trial' }),
  ];
}

// ------------------------------------------------------------------ themes
const THEMES = [
  { n: 'Fern', ac: '#5ef0a4', ac2: '#2fd6c3', tint: '#0e2729' }, { n: 'Ocean', ac: '#6cc8ff', ac2: '#5b7cff', tint: '#0c1c30' },
  { n: 'Sakura', ac: '#ff8fb1', ac2: '#ffb38a', tint: '#2a1420' }, { n: 'Lava', ac: '#ff7a59', ac2: '#ffcc66', tint: '#2a130c' },
  { n: 'Ice', ac: '#b8ecff', ac2: '#7fd3ff', tint: '#0f1f2a' }, { n: 'Gold', ac: '#ffd36e', ac2: '#ff9f4d', tint: '#241a0b' },
  { n: 'Lime', ac: '#d4f56e', ac2: '#6ee7a8', tint: '#16210c' }, { n: 'Mono', ac: '#f2f5f4', ac2: '#9aa3a0', tint: '#131516' },
];
const TDEF = { n: 'Fern', ac: '#5ef0a4', ac2: '#2fd6c3', tint: '#0e2729', grad: true, gop: 62, blur: 22, bop: 14, radius: 16, density: 'Compact', speed: 'Normal', anim: true, bg: 'Arena', scene: true };
const SWATCH = ['#5ef0a4', '#2fd6c3', '#6cc8ff', '#5b7cff', '#b9a4ff', '#ff8fb1', '#ff7a7a', '#ff7a59', '#ffa94d', '#ffd36e', '#d4f56e', '#ffffff', '#9fb5ad', '#3a4a4d', '#0e2729', '#000000'];

// ------------------------------------------------------------------ state
const IT = {}, DEF = {}, KDEF = {};
for (const m of MODS) {
  DEF[m.id] = m.on; KDEF[m.id] = { key: m.key, mode: m.mode };
  for (const it of m.it) { DEF[m.id + '.' + it.id] = clone(it.v); IT[m.id + '.' + it.id] = it; }
}
const SETI = [
  tg('wm', 'Watermark', true), tg('kb', 'Keybinds list', true), tg('notif', 'Notifications', true), tg('hint', 'Hint at the bottom', true), tg('status', 'Status bar in menu', true),
  sel('menuKey', 'Menu key', 'RShift', ['RShift', 'Insert', 'Delete', 'Home', 'End']),
  chips('wmi', 'Watermark fields', ['Name', 'License', 'Game', 'FPS', 'Ping', 'Time'], ['Name', 'License', 'Game', 'Music', 'FPS', 'Ping', 'Time']),
];
const SDEF = {};
for (const it of SETI) { SDEF[it.id] = clone(it.v); IT['set:' + it.id] = it; }
const THI = [
  sl('gop', 'Glass opacity', 62, 20, 95, 1, '%'), sl('blur', 'Blur', 22, 0, 40, 1, ' px'), sl('bop', 'Edge brightness', 14, 0, 40, 1, '%'),
  sl('radius', 'Corner radius', 16, 6, 26, 1, ' px'), seg('density', 'Density', 'Compact', ['Compact', 'Comfort']), seg('speed', 'Animations', 'Normal', ['Slow', 'Normal', 'Fast']),
  tg('anim', 'Cards slide in on page change', true), tg('grad', 'Accent gradient', true), seg('bg', 'Background', 'Arena', ['Arena', 'Blurred', 'Dark']), tg('scene', 'Scene follows theme colors', true),
];
for (const it of THI) IT['th:' + it.id] = it;
IT['ui:pf'] = seg('pf', '', 'All', ['All', 'Enemies', 'Team']);
IT['ui:lf'] = seg('lf', '', 'All', ['All', 'Active', 'Expiring', 'Expired', 'Suspended', 'Keys']);
IT['mu:src'] = seg('src', '', 'Demo', ['Spotify', 'Local files', 'Demo']);
IT['mu:vol'] = sl('vol', 'Volume', 70, 0, 100, 1, '%');
IT['lg:mode'] = seg('mode', '', 'Sign in', ['Sign in', 'Create account']);

const PDEF = { bio: 'Playing Rivals since 2024. Sniper main.', av: 0, bn: 0, st: 'Online' };
let ACC = store.get('accounts', []);
let LIC = store.get('lic', null) || seedLic();
let CUR = null;
let S = clone(DEF), K = clone(KDEF), SET = clone(SDEF), T = Object.assign(clone(TDEF), store.get('lastTheme', {})), PROF = clone(PDEF);
let CFG = {}, POS = store.get('pos', {}), cur = 'Default', SHUT = new Set(), PF = { friend: ['frostbyte'], prio: ['NovaStrike'] };
const UI = { pf: 'All', lf: 'All', lq: '', lnick: '', lplan: '3m', lnote: '', newKey: null, flash: null, edit: false };
const LG = { mode: 'Sign in', remember: true };
const MUSET = { src: store.get('mu.src', 'Demo'), vol: store.get('mu.vol', 70) };
let tab = 'combat', menuOpen = true, bindWait = null, query = '', mini = false;
const held = new Set();
const isAdmin = () => { const a = ACC.find(x => x.u === CUR); return !!a && (a.role === 'owner' || a.role === 'admin'); };
const isOwner = () => { const a = ACC.find(x => x.u === CUR); return !!a && a.role === 'owner'; };

const uk = k => `u.${CUR}.${k}`;
function loadUser(u) {
  CUR = u;
  S = Object.assign(clone(DEF), store.get(uk('state'), {}));
  K = Object.assign(clone(KDEF), store.get(uk('keys'), {}));
  SET = Object.assign(clone(SDEF), store.get(uk('set'), {}));
  T = Object.assign(clone(TDEF), store.get(uk('theme'), store.get('lastTheme', {})));
  PROF = Object.assign(clone(PDEF), store.get(uk('prof'), {}));
  CFG = store.get(uk('cfgs'), {}); cur = store.get(uk('cur'), 'Default');
  SHUT = new Set(store.get(uk('shut'), []));
  Object.assign(PF, store.get(uk('pflags'), { friend: ['frostbyte'], prio: ['NovaStrike'] }));
  tab = store.get(uk('tab'), 'combat'); if (!(tab in TIX) || (TABS[TIX[tab]].admin && !isAdmin())) tab = 'combat';
  mini = store.get(uk('mini'), false);
}
let saveT = 0;
const save = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    store.set('lic', LIC); store.set('accounts', ACC); store.set('mu.src', MUSET.src); store.set('mu.vol', MUSET.vol);
    if (!CUR) return;
    store.set(uk('state'), S); store.set(uk('keys'), K); store.set(uk('set'), SET); store.set(uk('theme'), T); store.set('lastTheme', T);
    store.set(uk('prof'), PROF); store.set(uk('cfgs'), CFG); store.set(uk('cur'), cur); store.set(uk('shut'), [...SHUT]);
    store.set(uk('pflags'), PF); store.set(uk('tab'), tab); store.set(uk('mini'), mini);
  }, 200);
};
const getVal = k => {
  const p = k.slice(0, k.indexOf(':') + 1), r = k.slice(p.length);
  return p === 'set:' ? SET[r] : p === 'ui:' ? UI[r] : p === 'th:' ? T[r] : p === 'pf:' ? PROF[r] : p === 'mu:' ? MUSET[r] : p === 'lg:' ? LG[r] : S[k];
};
const setVal = (k, v) => {
  const p = k.slice(0, k.indexOf(':') + 1), r = k.slice(p.length);
  if (p === 'set:') SET[r] = v; else if (p === 'ui:') UI[r] = v; else if (p === 'pf:') PROF[r] = v; else if (p === 'mu:') MUSET[r] = v; else if (p === 'lg:') LG[r] = v;
  else if (p === 'th:') { T[r] = v; if (['ac', 'ac2', 'tint'].includes(r)) T.n = 'Custom'; } else S[k] = v;
};

const KEYN = { ShiftRight: 'RShift', ShiftLeft: 'LShift', ControlLeft: 'LCtrl', ControlRight: 'RCtrl', AltLeft: 'LAlt', AltRight: 'RAlt', Space: 'Space', CapsLock: 'Caps', Backquote: '`', Insert: 'Insert', Delete: 'Del', Home: 'Home', End: 'End', Tab: 'Tab', Enter: 'Enter' };
const kname = c => !c ? '—' : KEYN[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num');
const MENUKEY = { RShift: 'ShiftRight', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End' };

// ------------------------------------------------------------------ colors
const hex2rgb = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = hex2rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
function hex2hsv(h) {
  const [r, g, b] = hex2rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let hh = 0;
  if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((hh * 60 + 360) % 360), mx ? d / mx : 0, mx];
}
function hsv2hex(h, s, v) { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return rgb2hex(f(5) * 255, f(3) * 255, f(1) * 255); }
const validHex = s => /^#?[0-9a-f]{6}$/i.test(String(s).trim());
const hpCol = hp => hp > 60 ? 'var(--ac)' : hp > 30 ? '#ffd36e' : '#ff7a7a';

// ------------------------------------------------------------------ controls
const pct = (it, v) => ((v - it.min) / (it.max - it.min) * 100).toFixed(1);
const fmt = (it, v) => (it.step < 1 ? Number(v).toFixed(1) : (it.min < 0 && v > 0 ? '+' : '') + Math.round(v)) + (it.u || '');
const segc = (k, v, opts) => `<div class="seg" data-seg="${k}">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${o === v ? 'on' : ''}">${esc(o)}</button>`).join('')}<i></i></div>`;
function ctl(k, it, dep) {
  const v = getVal(k);
  let h = '';
  switch (it.t) {
    case 'tg': h = `<div class="row"><span>${it.l}</span><button type="button" class="tg" role="switch" aria-checked="${!!v}" aria-label="${it.l}" data-k="${k}"><i></i></button></div>`; break;
    case 'sl': h = `<div class="row col"><div class="rl"><span>${it.l}</span><b data-v="${k}">${fmt(it, v)}</b></div>
      <input type="range" id="r-${k.replace(/[:.]/g, '-')}" data-k="${k}" min="${it.min}" max="${it.max}" step="${it.step}" value="${v}" style="--p:${pct(it, v)}%" aria-label="${it.l}"></div>`; break;
    case 'sel': h = `<div class="row"><span>${it.l}</span><button type="button" class="ddb" data-dd="${k}" aria-haspopup="listbox"><span>${esc(v)}</span>${ic('chevron-down')}</button></div>`; break;
    case 'col': h = `<div class="row"><span>${it.l}</span><button type="button" class="sw" data-cp="${k}" style="background:${v}" aria-label="${it.l}: pick a color"></button></div>`; break;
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
      <div class="acts"><button type="button" class="mbtn" data-mode="${m.id}" data-tip="Key mode">${kk.mode}</button><button type="button" class="kbtn" data-bind="${m.id}" data-tip="Set key">${kname(kk.key)}</button>
      <button type="button" class="tg" role="switch" aria-checked="${on}" aria-label="${m.n}" data-k="${m.id}"><i></i></button>
      ${m.it.length ? `<button type="button" class="fold" data-fold="${m.id}" aria-label="Collapse or expand">${ic('chevron-down')}</button>` : ''}</div></div>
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

// ------------------------------------------------------------------ avatars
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
  'linear-gradient(120deg,#0b3b3a,#1d6b5a 40%,#3d4a8f)', 'linear-gradient(120deg,#3b1d3a,#b4536b 45%,#ffb36e)', 'linear-gradient(120deg,#071421,#123a66 50%,#2b6cb0)',
  'linear-gradient(120deg,#151719,#2c3236 50%,#4a5257)', 'repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 10px,transparent 10px 20px),linear-gradient(120deg,var(--a20),rgba(0,0,0,.2))',
];
const STATUS = { Online: 'var(--ac)', Away: '#ffd36e', 'Do not disturb': '#ff7a7a', Invisible: '#8a948f' };

// ------------------------------------------------------------------ players (samples)
const PL = [
  { n: 'NovaStrike', t: 'e', hp: 72, d: 24, k: 18, de: 9, w: 'Assault rifle', lv: 42, ping: 38, c: ['#ff9a8a', '#ffd36e'] },
  { n: 'kubus_pl', t: 'e', hp: 100, d: 11, k: 9, de: 7, w: 'Shotgun', lv: 17, ping: 54, c: ['#ffb36e', '#ff7a7a'] },
  { n: 'VexLynx', t: 'e', hp: 35, d: 41, k: 22, de: 6, w: 'Sniper', lv: 66, ping: 21, c: ['#c9a4ff', '#ff8fb1'] },
  { n: 'Mirrorr', t: 'e', hp: 88, d: 63, k: 6, de: 11, w: 'Handgun', lv: 23, ping: 72, c: ['#8fd3ff', '#b9a4ff'] },
  { n: 'TTV_Orbit', t: 'e', hp: 54, d: 88, k: 14, de: 14, w: 'Uzi', lv: 51, ping: 44, c: ['#ffd36e', '#e6f77a'] },
  { n: 'zetka77', t: 'e', hp: 19, d: 120, k: 3, de: 12, w: 'Crossbow', lv: 8, ping: 96, c: ['#ff7a7a', '#ffa94d'] },
  { n: 'frostbyte', t: 'f', hp: 91, d: 6, k: 12, de: 8, w: 'Assault rifle', lv: 37, ping: 29, c: ['#7cf5d4', '#6cc8ff'] },
  { n: 'Lumen', t: 'f', hp: 60, d: 14, k: 8, de: 9, w: 'Sniper', lv: 29, ping: 33, c: ['#5ef0a4', '#e6f77a'] },
  { n: 'dark_raptor', t: 'f', hp: 100, d: 9, k: 16, de: 5, w: 'Shotgun', lv: 58, ping: 41, c: ['#9fb5ad', '#7cf5d4'] },
];
const PN = Object.fromEntries(PL.map(p => [p.n, p]));
const ini = n => String(n).replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
const avs = p => `style="background:linear-gradient(135deg,${p.c[0]},${p.c[1]})"`;
const kd = p => (p.k / Math.max(1, p.de)).toFixed(2);
const licOf = n => LIC.find(l => l.nick && l.nick.toLowerCase() === String(n).toLowerCase());
const myLic = () => CUR ? licOf(CUR) : null;
function planChip(l, short) {
  if (!l) return `<span class="plan" style="--pc:#8a948f">${ic('lock')}No license</span>`;
  const p = PLAN[l.plan], st = licState(l);
  if (st.k === 'x') return `<span class="plan" style="--pc:#ff7a7a">${ic('hourglass')}Expired</span>`;
  if (st.k === 's') return `<span class="plan" style="--pc:#8a948f">${ic('pause')}Suspended</span>`;
  const dd = l.plan === 'life' ? '' : ` · ${Math.ceil((l.exp - Date.now()) / DAY)}d`;
  return `<span class="plan" style="--pc:${p.c}">${ic(l.plan === 'life' ? 'crown' : 'key-round')}${short ? p.s : p.n}${short ? dd : ''}</span>`;
}

function prow(p) {
  const tags = (PF.friend.includes(p.n) ? '<span class="tag f">Friend</span>' : '') + (PF.prio.includes(p.n) ? '<span class="tag p">Priority</span>' : '');
  return `<button type="button" class="pr${drawerP === p.n ? ' sel' : ''}" data-p="${p.n}"><span class="av" ${avs(p)}>${ini(p.n)}</span>
    <span class="nm"><b><span>${p.n}</span>${tags}</b><small><span class="dot" style="background:${p.t === 'e' ? '#ff7a7a' : 'var(--ac)'}"></span>${p.t === 'e' ? 'Enemy' : 'Team'} · ${p.w}</small></span>
    <span class="hp" title="Health ${p.hp}"><i style="width:${p.hp}%;background:${hpCol(p.hp)}"></i></span><span class="ds">${p.d} m</span>${ic('chevron-right')}</button>`;
}
const plist = () => PL.filter(p => UI.pf === 'All' || (UI.pf === 'Enemies' ? p.t === 'e' : p.t === 'f')).map(prow).join('');
function pagePlayers() {
  const left = `<article class="card on">${head('users', 'Players on the server', `Rivals · Arena · ${PL.length + 1}/10 players`)}
    ${box(`<div class="pfil">${segc('ui:pf', UI.pf, ['All', 'Enemies', 'Team'])}<span class="note">Click a player to open the profile</span></div><div class="plist" id="plist">${plist()}</div>
      <p class="note" style="margin:8px 2px 2px">Player names and stats are samples.</p>`)}</article>`;
  return cols(left, cards(['tgt', 'move', 'fly', 'noclip']));
}

// ------------------------------------------------------------------ player profile drawer
const drawer = $('#drawer'), shade = $('#shade');
let drawerP = null;
function pextra(p) {
  const r = rng(hash(p.n)), ws = ['Assault rifle', 'Sniper', 'Shotgun', 'Handgun', 'Uzi', 'Crossbow'];
  let w = ws.map(n => [n, n === p.w ? 40 + r() * 25 : r() * 22]);
  const sum = w.reduce((a, b) => a + b[1], 0);
  w = w.map(([n, v]) => [n, Math.round(v / sum * 100)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const maps = ['Arena', 'Docks', 'Warehouse', 'Rooftop', 'Desert'];
  const m = Array.from({ length: 5 }, (_, i) => ({ win: r() > .45, map: maps[Math.floor(r() * maps.length)], k: Math.floor(r() * 18) + 2, d: Math.floor(r() * 10) + 1, ago: i === 0 ? 'now' : `${Math.floor(r() * 30) + 18 * i} min ago` }));
  return { w, m, win: Math.round(40 + r() * 35), hrs: Math.round(30 + r() * 600), hs: Math.round(15 + r() * 45) };
}
function drawerHTML(p) {
  const x = pextra(p), fr = PF.friend.includes(p.n), pr = PF.prio.includes(p.n), l = licOf(p.n);
  return `<div class="dh" style="--pc1:${p.c[0]};--pc2:${p.c[1]}">
      <button type="button" class="ib x" data-close-drawer aria-label="Close">${ic('x')}</button>
      <span class="av big" ${avs(p)}>${ini(p.n)}</span>
      <h3>${p.n}${fr ? ic('badge-check') : ''}</h3>
      <p>Level ${p.lv} · ${p.t === 'e' ? 'Enemy' : 'Your team'} · ping ${p.ping} ms</p>
      <div class="dmeta"><span class="badge"><span class="dot" style="background:${p.t === 'e' ? '#ff7a7a' : 'var(--ac)'}"></span>${p.t === 'e' ? 'Enemy' : 'Team'}</span>
        ${pr ? `<span class="badge st-x">${ic('target')}Priority</span>` : ''}${l ? planChip(l) : ''}</div>
    </div>
    <div class="db">
      <div class="kv"><div><small>K/D</small><b>${kd(p)}</b></div><div><small>Wins</small><b>${x.win}%</b></div><div><small>Headshots</small><b>${x.hs}%</b></div></div>
      <div><h5>Favorite weapons</h5><div class="wu">${x.w.map(([n, v], i) => `<div><span>${n}</span><i style="width:${Math.max(4, v)}%;animation-delay:${i * 80}ms"></i><em>${v}%</em></div>`).join('')}</div></div>
      <div><h5>Recent matches</h5><div class="mt">${x.m.map(m => `<div><span class="w ${m.win ? 'win' : 'loss'}">${m.win ? 'W' : 'L'}</span><span>${m.map}</span><b>${m.k}/${m.d}</b><span>${m.ago}</span></div>`).join('')}</div></div>
      <div><h5>Actions</h5><div class="btns">
        <button type="button" class="btn${pr ? ' on' : ''}" data-pa="prio">${ic('target')}Priority</button>
        <button type="button" class="btn${fr ? ' on' : ''}" data-pa="friend">${ic(fr ? 'user-check' : 'user-plus')}Friend</button>
        <button type="button" class="btn" data-pa="spec">${ic('binoculars')}Spectate</button>
        <button type="button" class="btn" data-pa="copy">${ic('copy')}Copy name</button>
        ${isAdmin() ? `<button type="button" class="btn pri" data-pa="lic">${ic('key-round')}${l ? 'Extend license' : 'Issue license'}</button>` : ''}</div></div>
      <p class="note">Sample stats (${x.hrs} h played).</p>
    </div>`;
}
function openDrawer(n) { drawerP = n; drawer.innerHTML = drawerHTML(PN[n]); for (const r of $$('.pr')) r.classList.toggle('sel', r.dataset.p === n); drawer.classList.add('show'); shade.classList.add('show'); }
function closeDrawer() { drawer.classList.remove('show'); shade.classList.remove('show'); drawerP = null; for (const r of $$('.pr.sel')) r.classList.remove('sel'); }

// ------------------------------------------------------------------ game scene + ESP (visual only)
const SE = [{ p: 'NovaStrike', x: 520, y: 640, h: 160 }, { p: 'VexLynx', x: 1012, y: 604, h: 112 }, { p: 'kubus_pl', x: 870, y: 742, h: 232 }];
const SHIRT = { NovaStrike: '#e0605a', VexLynx: '#c95a7a', kubus_pl: '#d9824b' };
function fig(e, color, op = 1) {
  const u = e.h / 10, x = e.x, y = e.y, one = !!color;
  const sh = color || SHIRT[e.p] || '#e0605a', pa = color || '#2f2a3a', sk = color || '#f0c39d', gn = color || '#1d2326';
  const r = (x0, y0, w, h, f, rx = 0) => `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${f}"/>`;
  return `<g opacity="${op}">` + r(x - 1.3 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) + r(x + .15 * u, y - 4 * u, 1.15 * u, 4 * u, pa, u * .2) +
    r(x - 1.6 * u, y - 7.4 * u, 3.2 * u, 3.6 * u, sh, u * .3) + (one ? '' : r(x - 1.6 * u, y - 7.4 * u, 1 * u, 3.6 * u, '#00000033', u * .3)) +
    r(x - 2.55 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) + r(x + 1.65 * u, y - 7.3 * u, .9 * u, 2.9 * u, sh, u * .25) + r(x - 1.15 * u, y - 10 * u, 2.3 * u, 2.4 * u, sk, u * .45) +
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
      const oy = { Bottom: H, Center: H / 2, Top: 0 }[S['esp.tro']];
      o += `<line x1="${W / 2}" y1="${oy}" x2="${cx}" y2="${S['esp.tro'] === 'Top' ? b.y : y2}" stroke="${c}" stroke-width="${sw}" opacity=".7"/>`;
    }
    if (S['esp.skel']) {
      const u = b.u, x = e.x, y = e.y, L = (a, bb, cc, d) => `M${a} ${bb}L${cc} ${d}`;
      o += `<path d="${L(x, y - 8.7 * u, x, y - 4 * u)}${L(x - 1.9 * u, y - 7 * u, x + 1.9 * u, y - 7 * u)}${L(x - 1.9 * u, y - 7 * u, x - 2.1 * u, y - 4.6 * u)}${L(x + 1.9 * u, y - 7 * u, x + 2.1 * u, y - 4.6 * u)}${L(x, y - 4 * u, x - .7 * u, y)}${L(x, y - 4 * u, x + .7 * u, y)}" stroke="#fff" stroke-width="${sw}" stroke-linecap="round" fill="none" opacity=".85"/>`;
    }
    if (S['esp.box']) {
      if (st === '2D') o += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="${sw * 3}"/><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
      else if (st === 'Corners') {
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
  const w = S.world, k = 90 / (w ? S['world.fov'] : 90), tf = `translate(800 450) scale(${k.toFixed(3)}) translate(-800 -450)`;
  for (const id of ['world', 'chams', 'esp']) $('#' + id).setAttribute('transform', tf);
  const [h, s] = hex2hsv(T.ac);
  $('#fhue').setAttribute('values', T.scene ? String(((h - BASEHUE) % 360 + 360) % 360) : '0');
  $('#fsat').setAttribute('values', T.scene && s < .2 ? '0.12' : '1');
  const f = [];
  if (T.bg === 'Blurred') f.push('blur(7px)');
  if (T.bg === 'Dark') f.push('brightness(.35) saturate(.7)');
  if (w && S['world.full']) f.push('brightness(1.3) saturate(1.08)');
  scene.style.filter = CUR ? f.join(' ') : '';
  $('#fog').style.display = w && S['world.fog'] ? 'none' : '';
  const amb = $('#amb');
  amb.setAttribute('fill', S['world.ambc']); amb.setAttribute('opacity', w && S['world.amb'] ? '.55' : '0');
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
    if (st === 'Cross' || st === 'Cross + dot') o += `<path d="${cross}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
    if (st === 'Circle') o += `<circle r="${s}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
    if (st === 'Dot' || st === 'Cross + dot') o += `<circle r="${(w / 2 + .6).toFixed(1)}" fill="${stroke}"/>`;
    return o;
  };
  el.innerHTML = (S['xh.ol'] ? shape('rgba(0,0,0,.6)', t + 2) : '') + shape(c, t);
}
const PV = [{ p: 'NovaStrike', x: 200, y: 222, h: 165 }];
function drawPreview() { const g = $('#pvb'); if (g) g.innerHTML = PV.map(e => fig(e)).join('') + chamSVG(PV) + espSVG(PV, 400, 250, 13); }
function pageRender() {
  const pv = `<article class="card on">${head('aperture', 'Preview', 'ESP with your current settings')}
    <div class="prev"><svg viewBox="0 0 400 250" aria-label="ESP preview"><defs><linearGradient id="pvf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e4c49"/><stop offset="1" stop-color="#0a1c1e"/></linearGradient></defs>
      <path d="M0 196 C90 182 300 182 400 196 V250 H0Z" fill="url(#pvf)"/><ellipse cx="200" cy="224" rx="52" ry="8" fill="#000" opacity=".35"/><g id="pvb"></g></svg></div></article>`;
  return cols(cards(['esp', 'world']), pv + cards(['cham', 'xh']));
}

// ================================================================== MUSIC (real)
const MU = { id: '', title: '', artist: '', album: '', art: null, artSvg: '', dur: 0, pos: 0, at: 0, playing: false, lyr: [], lyrSt: 'none', lyrFrom: '', c1: null, c2: null };
let AC = null, master = null, analyser = null, fbuf = null;
function ac() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C(); master = AC.createGain(); master.gain.value = MUSET.vol / 100;
    analyser = AC.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = .75; fbuf = new Uint8Array(analyser.frequencyBinCount);
    master.connect(analyser); analyser.connect(AC.destination);
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function mpos() {
  if (MUSET.src === 'Local files') return audio ? audio.currentTime * 1000 : 0;
  if (MUSET.src === 'Demo') return demoPos();
  return MU.playing ? Math.min(MU.dur, MU.pos + performance.now() - MU.at) : MU.pos;
}

// ---- demo song: generated live with Web Audio (original music and lyrics)
const BPM = 96, SPB = 60 / BPM, STEP = SPB / 4, BARS = 24, TOTAL = BARS * 16, DLEN = TOTAL * STEP;
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const DEMO_LRC = `[00:01.00]♪
[00:05.00]Neon ferns in the midnight rain
[00:10.00]every frame is a brand new game
[00:15.00]glass light falling on the arena floor
[00:20.00]I can hear the city asking for more
[00:25.00]Hold the line, don't let it go
[00:30.00]green fire burning soft and slow
[00:35.00]we are not chasing, we are the glow
[00:40.00]FernFlower, take me home
[00:45.00]Hold the line, don't let it go
[00:50.00]green fire burning soft and slow
[00:55.00]FernFlower, take me home`;
const demo = { playing: false, t0: 0, off: 0, step: 0, timer: 0 };
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function tone(t, f, d, type, g, a = .01) {
  const o = AC.createOscillator(), v = AC.createGain();
  o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(v); v.connect(master); o.start(t); o.stop(t + d + .05);
}
let noiseBuf = null;
function noise(t, d, g, freq) {
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq;
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f); f.connect(v); v.connect(master); s.start(t); s.stop(t + d + .02);
}
function kick(t) {
  const o = AC.createOscillator(), v = AC.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
  v.gain.setValueAtTime(.55, t); v.gain.exponentialRampToValueAtTime(.0001, t + .32);
  o.connect(v); v.connect(master); o.start(t); o.stop(t + .35);
}
function playStep(s, t) {
  const bar = Math.floor(s / 16), p = s % 16, ch = PROG[Math.floor(bar / 2) % 4], chorus = (bar >= 10 && bar < 18) || bar >= 20;
  if (p === 0 && bar % 2 === 0) for (const n of ch) tone(t, mtof(n), SPB * 7.6, 'triangle', .035, .25);
  if (p % 2 === 0) noise(t, .04, p % 4 === 2 ? .05 : .025, 7000);
  if (bar >= 2) {
    if (p === 0 || p === 8 || (p === 10 && chorus)) kick(t);
    if (p === 4 || p === 12) noise(t, .16, .12, 1800);
    if (p % 4 === 0 || p === 14) tone(t, mtof(ch[0] - 24), .26, 'sawtooth', .05, .005);
  }
  if (chorus) tone(t, mtof(ch[p % 3] + 12 + (p % 8 >= 4 ? 12 : 0)), .14, 'square', .018, .003);
}
function demoTick() {
  const ahead = AC.currentTime + .15;
  for (;;) {
    let t = demo.t0 + demo.step * STEP;
    if (demo.step >= TOTAL) { demo.t0 += DLEN; demo.step = 0; continue; }
    if (t > ahead) break;
    if (t >= AC.currentTime - .01) playStep(demo.step, t);
    demo.step++;
  }
}
function demoPos() {
  if (!demo.playing || !AC) return demo.off;
  let p = (AC.currentTime - demo.t0) % DLEN; if (p < 0) p += DLEN;
  return p * 1000;
}
function demoPlay() {
  if (!ac()) { toast('triangle-alert', 'Audio not available', 'This browser has no Web Audio', false); return; }
  demo.t0 = AC.currentTime + .06 - demo.off / 1000; demo.step = Math.max(0, Math.ceil((demo.off / 1000 - .001) / STEP));
  demo.playing = true; clearInterval(demo.timer); demoTick(); demo.timer = setInterval(demoTick, 25);
}
function demoPause() { demo.off = demoPos(); demo.playing = false; clearInterval(demo.timer); }
const DEMO_ART = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="dmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d3b36"/><stop offset=".55" stop-color="#1e8a6b"/><stop offset="1" stop-color="#8af0c4"/></linearGradient></defs>
  <rect width="100" height="100" fill="url(#dmg)"/><circle cx="72" cy="30" r="16" fill="#e9ffd9" opacity=".9"/><path d="M0 78 Q25 62 50 74 T100 70 V100 H0Z" fill="#06221f" opacity=".85"/>
  <g transform="translate(18 22) scale(2.4)" fill="#fff" opacity=".95"><path d="M12 21C12 13 14 8 19 4" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="9.2" cy="17" rx="3.2" ry="1.3" transform="rotate(-25 9.2 17)"/><ellipse cx="15.6" cy="15.4" rx="3" ry="1.2" transform="rotate(35 15.6 15.4)"/><ellipse cx="10.4" cy="12.6" rx="2.8" ry="1.1" transform="rotate(-35 10.4 12.6)"/><ellipse cx="16.8" cy="10.6" rx="2.5" ry="1" transform="rotate(30 16.8 10.6)"/><ellipse cx="13.2" cy="8.6" rx="2.2" ry=".9" transform="rotate(-40 13.2 8.6)"/></g>
  <text x="8" y="94" font-family="Manrope,sans-serif" font-size="9" font-weight="800" fill="#fff">FERN LIGHT</text></svg>`;
function demoTrack() { setTrack({ id: 'demo', title: 'Fern Light', artist: 'FernFlower', album: 'Demo (made in your browser)', artSvg: DEMO_ART, dur: DLEN * 1000, c1: '#5ef0a4', c2: '#1e8a6b' }); setLyrics(parseLRC(DEMO_LRC), 'Built-in lyrics'); }

// ---- local files: audio element through Web Audio + ID3 tags + .lrc
const FILES = [], LRCS = new Map();
let fi = -1, audio = null, mediaSrc = null;
const baseName = n => n.replace(/\.[^.]+$/, '').toLowerCase();
function parseName(n) { const b = n.replace(/\.[^.]+$/, '').replace(/_/g, ' '); const m = b.split(/\s+-\s+/); return m.length > 1 ? { artist: m[0].trim(), title: m.slice(1).join(' - ').trim() } : { artist: '', title: b.trim() }; }
function txt(u8, enc) {
  try {
    if (enc === 0) return new TextDecoder('latin1').decode(u8).replace(/\0+$/, '');
    if (enc === 1) return new TextDecoder('utf-16').decode(u8).replace(/\0+$/, '');
    if (enc === 2) return new TextDecoder('utf-16be').decode(u8).replace(/\0+$/, '');
    return new TextDecoder('utf-8').decode(u8).replace(/\0+$/, '');
  } catch (e) { return ''; }
}
async function readID3(file) {
  const out = {};
  try {
    const b = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer());
    if (b[0] !== 73 || b[1] !== 68 || b[2] !== 51) return out;
    const v = b[3], size = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9];
    let p = 10; const end = Math.min(b.length, 10 + size);
    while (p + 10 < end) {
      const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const fs = v === 4 ? (b[p + 4] << 21) | (b[p + 5] << 14) | (b[p + 6] << 7) | b[p + 7] : (b[p + 4] << 24) | (b[p + 5] << 16) | (b[p + 6] << 8) | b[p + 7];
      const d = b.subarray(p + 10, p + 10 + fs);
      if (id === 'TIT2') out.title = txt(d.subarray(1), d[0]);
      else if (id === 'TPE1') out.artist = txt(d.subarray(1), d[0]);
      else if (id === 'TALB') out.album = txt(d.subarray(1), d[0]);
      else if (id === 'APIC' && !out.art) {
        const enc = d[0]; let i = 1; while (i < d.length && d[i] !== 0) i++;
        const mime = txt(d.subarray(1, i), 0) || 'image/jpeg'; i += 2;
        if (enc === 1 || enc === 2) { while (i + 1 < d.length && !(d[i] === 0 && d[i + 1] === 0)) i += 2; i += 2; } else { while (i < d.length && d[i] !== 0) i++; i++; }
        out.art = URL.createObjectURL(new Blob([d.subarray(i)], { type: mime.includes('/') ? mime : 'image/' + mime.toLowerCase() }));
      }
      p += 10 + fs;
    }
  } catch (e) { /* no tags */ }
  return out;
}
async function addFiles(list) {
  let added = 0;
  for (const f of list) {
    if (/\.lrc$/i.test(f.name)) { LRCS.set(baseName(f.name), await f.text()); continue; }
    if (!(f.type.startsWith('audio') || /\.(mp3|m4a|ogg|wav|flac|aac|opus|webm)$/i.test(f.name))) continue;
    const tags = await readID3(f), nm = parseName(f.name);
    FILES.push({ f, url: URL.createObjectURL(f), key: baseName(f.name), title: tags.title || nm.title, artist: tags.artist || nm.artist, album: tags.album || '', art: tags.art || null });
    added++;
  }
  if (MUSET.src !== 'Local files') { switchSource('Local files'); }
  if (added && fi < 0) playFile(FILES.length - added);
  else if (fi >= 0) { const it = FILES[fi]; if (LRCS.has(it.key)) setLyrics(parseLRC(LRCS.get(it.key)), '.lrc file'); else if (!MU.lyr.length && LRCS.size === 1) setLyrics(parseLRC([...LRCS.values()][0]), '.lrc file'); }
  renderMusicBox();
  toast('file-audio', added ? `Added ${added} track${added > 1 ? 's' : ''}` : 'Lyrics loaded', added ? 'Local files' : 'From .lrc file');
}
function playFile(i, autoplay = true) {
  if (!FILES[i]) return;
  fi = i; const it = FILES[i];
  if (!audio) {
    audio = new Audio(); audio.preload = 'metadata';
    audio.addEventListener('ended', () => nextTrack());
    audio.addEventListener('loadedmetadata', () => { MU.dur = audio.duration * 1000; });
    audio.addEventListener('play', () => { MU.playing = true; npState(); });
    audio.addEventListener('pause', () => { MU.playing = false; npState(); });
  }
  audio.src = it.url;
  if (ac() && !mediaSrc) { mediaSrc = AC.createMediaElementSource(audio); mediaSrc.connect(master); }
  const pal = [['#ff8fb1', '#7c3a5a'], ['#6cc8ff', '#2b4c8f'], ['#ffd36e', '#a35b1d'], ['#b9a4ff', '#4a3591']][hash(it.title) % 4];
  setTrack({ id: 'f' + i + it.key, title: it.title, artist: it.artist || 'Unknown artist', album: it.album || 'Local file', art: it.art, artSvg: it.art ? '' : genArt(it.title, pal), dur: 0, c1: it.art ? null : pal[0], c2: it.art ? null : pal[1] });
  if (LRCS.has(it.key)) setLyrics(parseLRC(LRCS.get(it.key)), '.lrc file');
  else fetchLyrics(it.title, it.artist, it.album, 0);
  if (autoplay) audio.play().catch(() => {});
  renderMusicBox();
}
function genArt(t, pal) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ga${hash(t)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[0]}"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#ga${hash(t)})"/><circle cx="50" cy="50" r="26" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="50" cy="50" r="6" fill="#fff" opacity=".8"/>
    <text x="8" y="92" font-family="Manrope,sans-serif" font-size="8" font-weight="800" fill="#fff">${esc(t).slice(0, 18).toUpperCase()}</text></svg>`;
}

// ---- Spotify Web API (Authorization Code with PKCE, no secret needed)
const SP = { cid: store.get('sp.cid', ''), tok: store.get('sp.tok', null), user: store.get('sp.user', ''), err: '', busy: false };
const SCOPES = 'user-read-currently-playing user-read-playback-state user-modify-playback-state';
const redirectUri = () => location.origin + location.pathname;
const httpOk = () => /^https?:$/.test(location.protocol) && location.origin !== 'null';
const localHost = () => ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
async function sha256(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function spConnect() {
  if (!SP.cid.trim()) { toast('triangle-alert', 'Client ID missing', 'Paste it from your Spotify app', false); return; }
  if (!httpOk()) { toast('triangle-alert', 'Open with start.bat', 'Spotify cannot return to a file:// page', false); return; }
  const ver = b64url(rand(48)), state = b64url(rand(12));
  store.set('sp.ver', ver); store.set('sp.state', state); store.set('sp.cid', SP.cid.trim());
  const ch = b64url(await sha256(ver));
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ response_type: 'code', client_id: SP.cid.trim(), scope: SCOPES, redirect_uri: redirectUri(), code_challenge_method: 'S256', code_challenge: ch, state });
}
function spSaveTok(j) { SP.tok = { a: j.access_token, r: j.refresh_token || (SP.tok && SP.tok.r), e: Date.now() + (j.expires_in - 60) * 1000 }; store.set('sp.tok', SP.tok); }
async function spTokenReq(body) {
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.error || 'Token request failed');
  return j;
}
async function spCallback() {
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return false;
  history.replaceState(null, '', location.pathname);
  if (q.get('error')) { SP.err = 'Spotify: ' + q.get('error'); return true; }
  if (q.get('state') !== store.get('sp.state', '')) { SP.err = 'Login state did not match, try again'; return true; }
  try {
    spSaveTok(await spTokenReq({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri(), client_id: SP.cid, code_verifier: store.get('sp.ver', '') }));
    MUSET.src = 'Spotify'; store.set('mu.src', 'Spotify');
    const me = await spApi('GET', '/me').catch(() => null);
    SP.user = me ? me.display_name || me.id : ''; store.set('sp.user', SP.user);
  } catch (e) { SP.err = e.message; }
  return true;
}
async function spToken() {
  if (!SP.tok) return null;
  if (Date.now() < SP.tok.e) return SP.tok.a;
  try { spSaveTok(await spTokenReq({ grant_type: 'refresh_token', refresh_token: SP.tok.r, client_id: SP.cid })); return SP.tok.a; }
  catch (e) { SP.tok = null; store.set('sp.tok', null); SP.err = 'Session expired, connect again'; return null; }
}
async function spApi(method, path) {
  const t = await spToken();
  if (!t) throw new Error('Not connected');
  const r = await fetch('https://api.spotify.com/v1' + path, { method, headers: { Authorization: 'Bearer ' + t } });
  if (r.status === 204 || r.status === 202) return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.error && j.error.message) || `Spotify error ${r.status}`);
  return j;
}
function spDisconnect() { SP.tok = null; SP.user = ''; store.set('sp.tok', null); store.set('sp.user', ''); setTrack(null); renderMusicBox(); toast('unplug', 'Spotify', 'Disconnected', false); }
let spBusy = false;
async function spPoll() {
  if (spBusy || MUSET.src !== 'Spotify' || !SP.tok || !CUR || document.hidden) return;
  spBusy = true;
  try {
    const j = await spApi('GET', '/me/player/currently-playing?additional_types=episode');
    if (!j || !j.item) { if (MU.id) setTrack(null); MU.playing = false; }
    else {
      const it = j.item, id = it.id || it.uri;
      MU.pos = j.progress_ms || 0; MU.at = performance.now(); MU.playing = !!j.is_playing; MU.dur = it.duration_ms || 0;
      if (id !== MU.id) {
        const imgs = (it.album && it.album.images) || it.images || [];
        setTrack({ id, title: it.name, artist: (it.artists || []).map(a => a.name).join(', ') || (it.show && it.show.name) || '', album: (it.album && it.album.name) || '', art: imgs[0] && imgs[0].url, dur: it.duration_ms });
        fetchLyrics(it.name, (it.artists && it.artists[0] && it.artists[0].name) || '', (it.album && it.album.name) || '', (it.duration_ms || 0) / 1000);
      }
    }
    SP.err = '';
  } catch (e) { SP.err = e.message; }
  spBusy = false;
  npState(); musicStatus();
}
async function spCmd(method, path) {
  try { await spApi(method, path); setTimeout(spPoll, 250); }
  catch (e) { toast('triangle-alert', 'Spotify', esc(e.message) + (/premium/i.test(e.message) ? '' : ' · controls need Premium'), false); }
}

// ---- lyrics: LRC parser + LRCLIB
function parseLRC(s) {
  const out = [];
  for (const line of String(s).split(/\r?\n/)) {
    const tags = [...line.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    if (!tags.length) continue;
    const text = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const t of tags) out.push({ t: (+t[1] * 60 + parseFloat(t[2].replace(':', '.'))) * 1000, x: text });
  }
  return out.sort((a, b) => a.t - b.t);
}
let lyrReq = 0;
const LCACHE = new Map();
async function fetchLyrics(title, artist, album, durS) {
  const req = ++lyrReq, key = (artist + '|' + title).toLowerCase();
  if (LCACHE.has(key)) { const c = LCACHE.get(key); setLyrics(c.l, c.f); return; }
  MU.lyrSt = 'loading'; MU.lyr = []; renderLyrics(); musicStatus();
  try {
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    if (album) q.set('album_name', album);
    if (durS) q.set('duration', Math.round(durS));
    let j = null;
    const r = await fetch('https://lrclib.net/api/get?' + q);
    if (r.ok) j = await r.json();
    if (!j || !j.syncedLyrics) {
      const r2 = await fetch('https://lrclib.net/api/search?' + new URLSearchParams(artist ? { track_name: title, artist_name: artist } : { q: title }));
      const arr = r2.ok ? await r2.json() : [];
      j = arr.find(x => x.syncedLyrics) || j || arr[0] || null;
    }
    if (req !== lyrReq) return;
    if (j && j.syncedLyrics) { const l = parseLRC(j.syncedLyrics); LCACHE.set(key, { l, f: 'LRCLIB · synced' }); setLyrics(l, 'LRCLIB · synced'); }
    else if (j && j.plainLyrics) {
      const lines = j.plainLyrics.split(/\r?\n/).filter(Boolean), d = (durS || (MU.dur / 1000) || 180) * 1000;
      const l = lines.map((x, i) => ({ t: d * i / lines.length, x }));
      LCACHE.set(key, { l, f: 'LRCLIB · not synced' }); setLyrics(l, 'LRCLIB · not synced (spread evenly)');
    } else if (j && j.instrumental) { MU.lyrSt = 'none'; MU.lyrFrom = 'Instrumental'; renderLyrics(); }
    else { MU.lyrSt = 'missing'; MU.lyrFrom = 'No lyrics found'; renderLyrics(); }
  } catch (e) {
    if (req !== lyrReq) return;
    MU.lyrSt = 'error'; MU.lyrFrom = 'Lyrics server not reachable here. Drop an .lrc file or run start.bat.'; renderLyrics();
  }
  musicStatus();
}
function setLyrics(l, from) { lyrReq++; MU.lyr = l; MU.lyrSt = l.length ? 'ok' : 'missing'; MU.lyrFrom = from; renderLyrics(); musicStatus(); }

// ---- shared track state + controls
let firstTrack = true;
function setTrack(t) {
  if (!t) { Object.assign(MU, { id: '', title: '', artist: '', album: '', art: null, artSvg: '', dur: 0, pos: 0, playing: false, lyr: [], lyrSt: 'none', lyrFrom: '', c1: null, c2: null }); renderNP(); renderLyrics(); renderMusicBox(); return; }
  Object.assign(MU, { id: t.id, title: t.title, artist: t.artist || '', album: t.album || '', art: t.art || null, artSvg: t.artSvg || '', dur: t.dur || MU.dur, c1: t.c1 || null, c2: t.c2 || null, lyr: [], lyrSt: 'none', lyrFrom: '' });
  if (t.art) coverColors(t.art);
  renderNP(); renderLyrics(); renderMusicBox();
  if (!firstTrack && CUR) toast('music', 'Now playing', esc(MU.title) + (MU.artist ? ' · ' + esc(MU.artist) : ''));
  firstTrack = false;
}
function coverColors(url) {
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 12;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data; let best = null, bs = -1, sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        const hx = rgb2hex(d[i], d[i + 1], d[i + 2]), [, s, v] = hex2hsv(hx), score = s * v;
        sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2];
        if (score > bs) { bs = score; best = hx; }
      }
      const n = d.length / 4;
      MU.c1 = best; MU.c2 = rgb2hex(sum[0] / n, sum[1] / n, sum[2] / n);
      npColors(); lyColors();
    } catch (e) { /* cover not readable (CORS) */ }
  };
  img.src = url;
}
function playPause() {
  if (MUSET.src === 'Demo') { if (!MU.id) demoTrack(); demo.playing ? demoPause() : demoPlay(); MU.playing = demo.playing; }
  else if (MUSET.src === 'Local files') { if (!audio || fi < 0) { $('#files').click(); return; } ac(); audio.paused ? audio.play() : audio.pause(); }
  else spCmd('PUT', '/me/player/' + (MU.playing ? 'pause' : 'play'));
  npState(); renderMusicBox();
}
function nextTrack(dir = 1) {
  if (MUSET.src === 'Demo') { const was = demo.playing; demoPause(); demo.off = 0; if (was) demoPlay(); }
  else if (MUSET.src === 'Local files') { if (FILES.length) playFile((fi + dir + FILES.length) % FILES.length); }
  else spCmd('POST', '/me/player/' + (dir > 0 ? 'next' : 'previous'));
}
function seekTo(frac) {
  const ms = clamp(frac, 0, 1) * (MU.dur || 0);
  if (MUSET.src === 'Demo') { const was = demo.playing; demoPause(); demo.off = ms; if (was) demoPlay(); }
  else if (MUSET.src === 'Local files') { if (audio && isFinite(audio.duration)) audio.currentTime = ms / 1000; }
  else { MU.pos = ms; MU.at = performance.now(); spCmd('PUT', '/me/player/seek?position_ms=' + Math.round(ms)); }
}
function switchSource(src) {
  if (MUSET.src === 'Demo' && demo.playing) demoPause();
  if (MUSET.src === 'Local files' && audio) audio.pause();
  MUSET.src = src; save();
  setTrack(null);
  if (src === 'Demo') demoTrack();
  if (src === 'Local files' && fi >= 0) playFile(fi, false);
  if (src === 'Spotify') spPoll();
  const s = $('[data-seg="mu:src"]'); if (s) { for (const b of $$('button', s)) b.classList.toggle('on', b.dataset.v === src); placeSeg(s.parentElement); }
  renderMusicBox();
}

// ---- Music page
const coverHTML = () => MU.art ? `<img src="${esc(MU.art)}" alt="">` : MU.artSvg || `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#123"/><circle cx="50" cy="50" r="22" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/></svg>`;
function musicBoxHTML() {
  const src = MUSET.src;
  let panel = '';
  if (src === 'Spotify') {
    if (!SP.tok) {
      const local = httpOk() && localHost();
      panel = `<ol class="steps">
        ${local ? '' : `<li>Spotify needs the local version: run <b>start.bat</b> (Windows) or <b>start.sh</b> from the FernFlower folder. It opens <b>http://127.0.0.1:5173</b>.</li>`}
        <li>Go to <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a>, create an app and tick <b>Web API</b>.</li>
        <li>Add this Redirect URI to the app:<div class="codebox"><code>${esc(local ? redirectUri() : 'http://127.0.0.1:5173/')}</code><button type="button" class="ib" data-copy="${esc(local ? redirectUri() : 'http://127.0.0.1:5173/')}" aria-label="Copy">${ic('copy')}</button></div></li>
        <li>Paste the app's Client ID and connect.</li></ol>
        <form class="redeem" id="spForm" style="padding:6px 0 4px"><input class="inp mono" id="spCid" placeholder="Client ID" value="${esc(SP.cid)}" autocomplete="off" aria-label="Spotify Client ID"><button type="submit" class="btn pri">${ic('plug')}Connect</button></form>`;
    } else panel = `<div class="hintbox" style="margin:4px 0 8px">${ic('circle-check')}<span>Connected${SP.user ? ' as <b>' + esc(SP.user) + '</b>' : ''}. Play something in any Spotify app and it shows up here. Skip, pause and seek need Spotify Premium.</span></div>
      <div class="btns" style="padding-bottom:8px"><button type="button" class="btn" id="spRefresh">${ic('refresh-cw')}Refresh</button><button type="button" class="btn red" id="spOff">${ic('unplug')}Disconnect</button></div>`;
    if (SP.err) panel += `<div class="hintbox warn" style="margin-bottom:8px">${ic('triangle-alert')}<span>${esc(SP.err)}</span></div>`;
  } else if (src === 'Local files') {
    panel = `<div class="drop" id="drop" role="button" tabindex="0">${ic('upload')}<b>Drop audio files here or click to browse</b><span>MP3, M4A, OGG, WAV, FLAC · add an .lrc with the same name for synced lyrics</span></div>
      ${FILES.length ? `<div class="plq">${FILES.map((f, i) => `<button type="button" class="${i === fi ? 'on' : ''}" data-fi="${i}">${ic(i === fi && MU.playing ? 'audio-lines' : 'music')}<span>${esc(f.title)}${f.artist ? ' · ' + esc(f.artist) : ''}</span>${LRCS.has(f.key) ? ic('mic-vocal') : ''}</button>`).join('')}</div>` : ''}`;
  } else panel = `<p class="note" style="margin:2px 0 8px">“Fern Light” is an original loop generated live by Web Audio in your browser, with built-in synced lyrics. Press play.</p>`;
  const has = !!MU.id, vol = src !== 'Spotify' ? ctl('mu:vol', IT['mu:vol']) : '';
  return `<div class="npl"><div class="cover" id="mcover">${coverHTML()}</div><div style="flex:1">
      <span class="pillst ${MU.playing ? 'st-a' : ''}" id="mstate"><i></i>${MU.playing ? 'Playing' : has ? 'Paused' : 'Nothing playing'}</span>
      <h4>${has ? esc(MU.title) : src === 'Spotify' ? (SP.tok ? 'Waiting for Spotify…' : 'Spotify not connected') : 'No track'}</h4>
      <p>${has ? esc(MU.artist) + (MU.album ? ' · ' + esc(MU.album) : '') : src === 'Local files' ? 'Add some files below' : '&nbsp;'}</p></div></div>
    ${box(`<div class="seek" data-seek="m"><i><b id="mbar"></b></i></div><div class="times"><span id="mpos">0:00</span><span id="mdur">${mmss(MU.dur)}</span></div>
      <div class="ctl"><button type="button" class="ib" data-mc="prev" aria-label="Previous">${ic('skip-back')}</button><button type="button" class="ib play" data-mc="play" aria-label="Play or pause">${ic(MU.playing ? 'pause' : 'play')}</button><button type="button" class="ib" data-mc="next" aria-label="Next">${ic('skip-forward')}</button></div>
      ${vol}${panel}`)}`;
}
function renderMusicBox() { const b = $('#mbox'); if (b) { b.innerHTML = musicBoxHTML(); placeSeg(b); } }
function lyPrevHTML() {
  if (MU.lyrSt === 'loading') return `<p class="note" style="padding:10px 11px">${ic('loader-circle', 'spin')} Looking for lyrics…</p>`;
  if (!MU.lyr.length) return `<p class="note" style="padding:10px 11px">${esc(MU.lyrFrom || 'No lyrics yet')}</p>`;
  return `<div class="lyprev" id="lyprev">${MU.lyr.map((l, i) => `<div data-li="${i}"><em>${mmss(l.t)}</em>${esc(l.x || '♪')}</div>`).join('')}</div>`;
}
function musicStatus() {
  const s = $('#lysrc'); if (s) s.innerHTML = `${ic(MU.lyrSt === 'ok' ? 'circle-check' : MU.lyrSt === 'loading' ? 'loader-circle' : 'info', MU.lyrSt === 'loading' ? 'spin' : '')}${esc(MU.lyrFrom || (MU.id ? 'No lyrics' : 'No track'))}`;
  const p = $('#lyp'); if (p) p.innerHTML = lyPrevHTML();
}
function pageMusic() {
  const left = `<article class="card on">${head('music', 'Now playing', 'Pick where the music comes from', segc('mu:src', MUSET.src, ['Spotify', 'Local files', 'Demo']))}<div id="mbox">${musicBoxHTML()}</div></article>
    <article class="card on">${head('mic-vocal', 'Lyrics', 'Synced lyrics from LRCLIB or .lrc files', `<span class="badge" id="lysrc"></span>`)}<div id="lyp">${lyPrevHTML()}</div></article>`;
  return cols(left, cards(['sp3d', 'ly3d']) + `<p class="note" style="margin:2px 4px">Spotify and online lyrics need internet access to spotify.com and lrclib.net. Cheat modules stay visual only.</p>`);
}

// ---- Spotify 3D overlay
const np = $('#np3d'), ly = $('#ly3d');
function renderNP() {
  const on = !!(S.sp3d && CUR);
  np.hidden = !on;
  if (!on) return;
  const has = !!MU.id;
  np.innerHTML = `<div class="np-stage"><div class="np-card${MU.playing ? ' playing' : ''}${S['sp3d.vinyl'] ? '' : ' novinyl'}" id="npc">
    <div class="np-glare"></div>
    <div class="np-top drag">${ic(MUSET.src === 'Spotify' ? 'radio' : MUSET.src === 'Demo' ? 'sparkles' : 'file-audio')}<span>${MUSET.src === 'Spotify' ? 'SPOTIFY' : MUSET.src === 'Demo' ? 'DEMO' : 'LOCAL'}</span><span id="npst">${MU.playing ? 'PLAYING' : has ? 'PAUSED' : 'IDLE'}</span></div>
    <div class="np-art"><div class="np-vinyl"></div><div class="np-cover">${coverHTML()}</div>${S['sp3d.viz'] ? `<div class="np-viz" id="npviz">${'<i></i>'.repeat(9)}</div>` : ''}</div>
    <div class="np-info"><b>${has ? esc(MU.title) : 'Nothing playing'}</b><span>${has ? esc(MU.artist) : MUSET.src === 'Spotify' ? (SP.tok ? 'Start a song on Spotify' : 'Connect Spotify in the Music tab') : 'Open the Music tab'}</span></div>
    <div class="np-prog"><div class="seek" data-seek="n"><i><b id="npbar"></b></i></div><div class="times"><span id="nppos">0:00</span><span id="npdur">${mmss(MU.dur)}</span></div></div>
    <div class="np-ctl"><button type="button" data-mc="prev" aria-label="Previous">${ic('skip-back')}</button><button type="button" class="play" data-mc="play" aria-label="Play or pause" id="npplay">${ic(MU.playing ? 'pause' : 'play')}</button><button type="button" data-mc="next" aria-label="Next">${ic('skip-forward')}</button></div>
  </div></div><div class="np-handle drag"><i></i></div>`;
  npColors();
}
function npColors() {
  const c = $('#npc'); if (!c) return;
  const use = S['sp3d.glow'] && MU.c1;
  c.style.setProperty('--c1', use ? MU.c1 : 'var(--ac)'); c.style.setProperty('--c2', use ? MU.c2 || MU.c1 : 'var(--ac2)');
  c.style.setProperty('--npS', S['sp3d.scale'] / 100);
}
function npState() {
  const c = $('#npc');
  if (c) { c.classList.toggle('playing', MU.playing); const p = $('#npplay'); if (p) p.innerHTML = ic(MU.playing ? 'pause' : 'play'); const s = $('#npst'); if (s) s.textContent = MU.playing ? 'PLAYING' : MU.id ? 'PAUSED' : 'IDLE'; }
  const mp = $('[data-mc="play"].play', $('#mbox') || document.createElement('i')); if (mp) mp.innerHTML = ic(MU.playing ? 'pause' : 'play');
  const ms = $('#mstate'); if (ms) { ms.className = 'pillst' + (MU.playing ? ' st-a' : ''); ms.innerHTML = `<i></i>${MU.playing ? 'Playing' : MU.id ? 'Paused' : 'Nothing playing'}`; }
  const lm = $('#lymeta'); if (lm) lm.innerHTML = lyMeta();
}

// ---- Lyrics 3D overlay
let lyCur = -2;
const lyMeta = () => MU.id ? `${ic(MU.playing ? 'audio-lines' : 'music')}${esc(MU.title)}${MU.artist ? ' · ' + esc(MU.artist) : ''}` : `${ic('music')}Lyrics 3D`;
function renderLyrics() {
  const on = !!(S.ly3d && CUR);
  ly.hidden = !on;
  lyCur = -2;
  if (on) {
    const empty = !MU.lyr.length ? `<div class="ly-empty">${MU.lyrSt === 'loading' ? 'Looking for lyrics…' : MU.id ? esc(MU.lyrFrom || 'No lyrics for this song') : 'Play something to see lyrics here'}</div>` : '';
    ly.innerHTML = `<div class="ly-stage${S['ly3d.kara'] ? ' ly-k' : ''}" style="--lfs:${S['ly3d.size']}px;--lyh:${Math.round(S['ly3d.size'] * 1.6 * S['ly3d.lines'])}px">${empty}<div class="ly-wheel" id="lyw">${MU.lyr.map((l, i) => `<div class="ly-line" data-l="${i}">${esc(l.x || '♪')}</div>`).join('')}</div></div>
      <div class="ly-meta drag" id="lymeta">${lyMeta()}</div>`;
    lyColors();
  }
  musicStatus();
}
function lyColors() {
  const m = S['ly3d.color'], c = m === 'White' ? '#ffffff' : m === 'Cover' && MU.c1 ? MU.c1 : 'var(--ac)';
  ly.style.setProperty('--lc', c);
}
function lyLayout(curI) {
  const lines = $$('.ly-line', ly); if (!lines.length) return;
  const st = S['ly3d.style'], size = S['ly3d.size'], gap = size * 1.5, depth = S['ly3d.depth'] / 100, vis = (S['ly3d.lines'] - 1) / 2 + .5;
  const R = gap * 3.2 * depth, step = 360 / Math.max(12, (2 * Math.PI * R) / gap);
  const w = $('#lyw');
  if (st === 'Wheel') w.style.transform = `translateZ(${-R}px) rotateX(${curI * step}deg)`;
  else if (st === 'Tilt') w.style.transform = `rotateX(${28 * depth}deg) translateY(${-curI * gap}px)`;
  else w.style.transform = `translateY(${-curI * gap}px)`;
  lines.forEach((el, i) => {
    const d = i - curI, ad = Math.abs(d);
    let tf;
    if (st === 'Wheel') tf = `rotateX(${-i * step}deg) translateZ(${R}px) translateY(-50%)`;
    else if (st === 'Tilt') tf = `translateY(${i * gap - size * .6}px) translateZ(${d === 0 ? 40 * depth : -ad * 8 * depth}px)`;
    else tf = `translateY(${i * gap - size * .6}px) translateZ(${d === 0 ? 70 * depth : -ad * 50 * depth}px) rotateY(${clamp(d, -3, 3) * 7 * depth}deg)`;
    el.style.transform = tf;
    el.style.opacity = ad > vis ? 0 : String(clamp(1 - ad / (vis + .5), .12, 1));
    el.classList.toggle('cur', d === 0);
    if (d !== 0) el.style.removeProperty('--k');
  });
  const pv = $('#lyprev');
  if (pv) { for (const el of $$('[data-li]', pv)) el.classList.toggle('cur', +el.dataset.li === curI); const c = $(`[data-li="${curI}"]`, pv); if (c) pv.scrollTo({ top: c.offsetTop - pv.clientHeight / 2 + 10, behavior: 'smooth' }); }
}

// ---- per-frame updates (progress, karaoke, visualizer, tilt)
let tiltT = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }, lastMouse = 0;
window.addEventListener('pointermove', e => { tiltT = { x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 }; lastMouse = performance.now(); }, { passive: true });
function musicFrame(ts) {
  if (!CUR) return;
  const p = mpos(), dur = MU.dur || (MUSET.src === 'Demo' ? DLEN * 1000 : 0), f = dur ? clamp(p / dur, 0, 1) : 0;
  for (const [b, a, d] of [['#npbar', '#nppos', '#npdur'], ['#mbar', '#mpos', '#mdur']]) {
    const bar = $(b); if (!bar) continue;
    bar.style.width = (f * 100).toFixed(2) + '%'; $(a).textContent = mmss(p); $(d).textContent = mmss(dur);
  }
  // 3D card tilt
  const c = $('#npc');
  if (c) {
    const idle = performance.now() - lastMouse > 2500 || !S['sp3d.tilt'];
    const tx = idle ? Math.sin(ts / 1700) * .35 : tiltT.x, ty = idle ? Math.cos(ts / 2100) * .25 : tiltT.y;
    tilt.x += (tx - tilt.x) * .08; tilt.y += (ty - tilt.y) * .08;
    c.style.setProperty('--ry', (tilt.x * 22).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-tilt.y * 18).toFixed(2) + 'deg');
    c.style.setProperty('--gx', (50 + tilt.x * 80).toFixed(1) + '%'); c.style.setProperty('--gy', (30 + tilt.y * 60).toFixed(1) + '%');
    const vz = $('#npviz');
    if (vz) {
      const bars = vz.children;
      if (analyser && (MUSET.src !== 'Spotify') && MU.playing) {
        analyser.getByteFrequencyData(fbuf);
        for (let i = 0; i < bars.length; i++) bars[i].style.height = Math.max(8, fbuf[i + 1] / 255 * 100) + '%';
      } else for (let i = 0; i < bars.length; i++) bars[i].style.height = (MU.playing ? 25 + 55 * Math.abs(Math.sin(ts / (220 + i * 37) + i)) : 8) + '%';
    }
  }
  // lyrics
  if (MU.lyr.length && !ly.hidden) {
    const t = p + S['ly3d.offset'];
    let i = -1; for (let k = 0; k < MU.lyr.length; k++) { if (MU.lyr[k].t <= t) i = k; else break; }
    const curI = Math.max(0, i);
    if (curI !== lyCur) { lyCur = curI; lyLayout(curI); }
    const el = $(`.ly-line[data-l="${curI}"]`, ly);
    if (el && S['ly3d.kara']) {
      const a = MU.lyr[curI].t, b = MU.lyr[curI + 1] ? MU.lyr[curI + 1].t : a + 4000;
      el.style.setProperty('--k', (i < 0 ? 0 : clamp((t - a) / Math.max(400, (b - a) * .85), 0, 1) * 100).toFixed(1) + '%');
    }
  }
}

// ------------------------------------------------------------------ profile
const HOURS = [2.1, 3.4, 1.2, 0, 4.6, 5.2, 3.1, 2.7, 1.9, 3.8, .8, 4.1, 5.6, 2.4];
const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ago = off => { const d = new Date(); d.setDate(d.getDate() - off); return d; };
function ring(frac, color, big, small) {
  const r = 30, c = 2 * Math.PI * r;
  return `<div class="ring"><svg viewBox="0 0 72 72"><circle class="bgc" cx="36" cy="36" r="${r}"/><circle class="fg" cx="36" cy="36" r="${r}" stroke="${color}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-off="${(c * (1 - frac)).toFixed(1)}"/></svg><div>${big}<small>${small}</small></div></div>`;
}
const myAcc = () => ACC.find(a => a.u === CUR);
function banHTML() {
  const a = myAcc();
  return `<div class="pav"><span class="av">${avatar(PROF.av)}</span><i class="st" style="background:${STATUS[PROF.st] || STATUS.Online}" title="${esc(PROF.st)}"></i></div>
    <div style="flex:1"><p class="note" style="margin:0 0 3px">${esc(PROF.st)}</p><h3>${esc(CUR)} ${ic('badge-check')}</h3>
      <p class="bio">${esc(PROF.bio)}</p>
      <div class="meta">${planChip(myLic())}<span class="badge">${ic(a && a.role !== 'user' ? 'shield-half' : 'user')}${a ? a.role[0].toUpperCase() + a.role.slice(1) : ''}</span><span class="badge">${ic('calendar')}Since ${a ? fdate(a.created) : '—'}</span></div></div>
    <div class="btns" style="align-self:flex-start"><button type="button" class="btn${UI.edit ? ' on' : ''}" id="editBtn">${ic('pen-line')}${UI.edit ? 'Done' : 'Edit profile'}</button></div>`;
}
function licCard() {
  const l = myLic();
  const form = `<form class="redeem" id="redeem"><input class="inp mono" id="rkey" placeholder="${l ? 'Got a key? ' : ''}FERN-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" aria-label="License key"><button type="submit" class="btn${l ? '' : ' pri'}">${ic(l ? 'plus' : 'key-round')}Redeem</button></form>`;
  if (!l) return `<article class="card" id="licCard">${head('key-round', 'License', 'No active license')}
    ${box(`<div class="hintbox warn" style="margin:10px 0 8px">${ic('triangle-alert')}<span>${esc(CUR)} has no license. Redeem a key from the owner.</span></div>`)}${form}</article>`;
  const p = PLAN[l.plan], st = licState(l), life = l.plan === 'life';
  const dd = life ? '∞' : st.k === 'x' ? '0' : st.k === 's' ? Math.ceil((l.rem || 0) / DAY) : Math.ceil((l.exp - Date.now()) / DAY);
  return `<article class="card on" id="licCard">${head('key-round', 'License', 'Your access to FernFlower', `<span class="badge ${stCls(st.k)}">${ic(st.k === 'a' ? 'circle-check' : st.k === 'w' ? 'hourglass' : st.k === 's' ? 'pause' : 'circle-x')}${st.t}</span>`)}
    <div class="lic">${ring(st.f, p.c, dd, life ? 'no limit' : 'days')}<div style="flex:1">
      <h4><span class="dot" style="background:${p.c};width:8px;height:8px"></span>${p.n}</h4>
      <p class="note">${st.s}</p><p class="note">Since ${fdate(l.start)}${l.note ? ' · ' + esc(l.note) : ''}</p>
      <div class="btns" style="margin-top:7px;align-items:center"><span class="badge mono">${l.key.slice(0, 10)}••••-••••</span><button type="button" class="ib" data-copy="${l.key}" data-tip="Copy key">${ic('copy')}</button></div></div></div>${form}</article>`;
}
function editHTML() {
  return `<div class="dep${UI.edit ? '' : ' off'}" id="editBox"><div><article class="card on" style="margin-top:10px">${head('user-cog', 'Edit profile', 'Changes show up across the GUI right away')}
    ${box(`<div style="display:flex;flex-direction:column;gap:10px;padding:10px 0 8px">
      <div class="two"><div class="field"><label>Username</label><input class="inp" value="${esc(CUR)}" disabled aria-label="Username"></div>
        <div class="field"><label>Status</label><button type="button" class="ddb" data-dd="pf:st" style="height:30px"><span>${esc(PROF.st)}</span>${ic('chevron-down')}</button></div></div>
      <div class="field"><label for="pf-bio">Bio</label><input class="inp" id="pf-bio" maxlength="70" value="${esc(PROF.bio)}" autocomplete="off"></div>
      <div class="field"><label>Avatar</label><div class="avpick">${Array.from({ length: 6 }, (_, i) => `<button type="button" data-av="${i}" class="${i === PROF.av ? 'on' : ''}" aria-label="Avatar ${i + 1}"><span class="av">${avatar(i)}</span></button>`).join('')}</div></div>
      <div class="field"><label>Banner</label><div class="bnpick">${BANNERS.map((b, i) => `<button type="button" data-bn="${i}" class="${i === PROF.bn ? 'on' : ''}" style="background:${b}" aria-label="Banner ${i + 1}"></button>`).join('')}</div></div>
      <form class="field" id="pwForm"><label>Change password</label><div class="two"><input class="inp" type="password" id="pwOld" placeholder="Current password" autocomplete="current-password"><input class="inp" type="password" id="pwNew" placeholder="New password (8+)" autocomplete="new-password"></div>
        <div class="btns" style="margin-top:6px"><button type="submit" class="btn">${ic('lock-keyhole')}Update password</button></div></form>
    </div>`)}</article></div></div>`;
}
function pageProfile() {
  const tot = HOURS.reduce((a, b) => a + b, 0), mx = Math.max(...HOURS);
  const bars = HOURS.map((h, i) => `<div data-h="${h} h"><i style="height:${Math.max(3, h / mx * 100)}%;animation-delay:${i * 35}ms"></i><span>${DN[ago(13 - i).getDay()].slice(0, 2)}</span></div>`).join('');
  const sess = [[0, 'Arena', '2 h 14 min'], [1, 'Arena', '1 h 05 min'], [2, 'Duel', '48 min'], [4, 'Arena', '3 h 20 min']].map(([o, m, t]) =>
    `<div>${ic('history')}<b>${o === 0 ? 'Today' : o === 1 ? 'Yesterday' : fdate(ago(o).getTime()).slice(0, 6)}</b><span>Rivals · ${m}</span><em>${t}</em></div>`).join('');
  const ach = [['sparkles', 'Early access', 'Since the first build', 1], ['timer', '100 hours', 'Time with FernFlower', 1], ['folder', 'Config maker', 'Saved configs', 1],
    ['cpu', 'Beta tester', 'Tested 2.x builds', 1], ['calendar', 'One year', '86 days to go', 0], ['trophy', '1000 hours', '182 of 1000', 0]]
    .map(([i, t, s, ok]) => `<div class="${ok ? '' : 'lock'}"><span class="ai">${ic(ok ? i : 'lock')}</span><div><b>${t}</b><small>${s}</small></div></div>`).join('');
  const a = myAcc();
  const left = `<article class="card on">${head('chart-column', 'Activity', 'Hours played, last 14 days', `<b style="font-size:12px">${tot.toFixed(1)} h</b>`)}<div class="act">${bars}</div><div style="height:10px"></div></article>
    <article class="card on">${head('history', 'Recent sessions', 'Where and how long you played')}${box(`<div class="lst">${sess}</div>`)}</article>`;
  const right = licCard() + `<article class="card on">${head('trophy', 'Achievements', '4 of 6 unlocked')}<div class="ach">${ach}</div></article>`;
  return `<div class="ban" id="ban" style="--bannerbg:${BANNERS[PROF.bn] || BANNERS[0]}">${banHTML()}</div>${editHTML()}
    <div class="stats">
      <div class="stat"><small>${ic('timer')}Time with FernFlower</small><b data-count="182" data-suf=" h">0 h</b><em>+12 h this week</em></div>
      <div class="stat"><small>${ic('log-in')}Sign-ins</small><b data-count="${a ? a.logins || 1 : 1}">0</b><em>last ${a && a.last ? fdate(a.last) : 'today'}</em></div>
      <div class="stat"><small>${ic('folder')}Configs</small><b data-count="${4 + Object.keys(CFG).length}">0</b><em>${Object.keys(CFG).length} custom</em></div>
      <div class="stat"><small>${ic('flame')}Day streak</small><b data-count="9">0</b><em>best 21</em></div>
    </div>${cols(left, right)}
    <p class="note" style="margin:10px 4px 2px">Activity numbers are samples. Cheat modules are visual only.</p>`;
}
function refreshMe() {
  if (!CUR) return;
  $('#meBtn').innerHTML = `<span class="av">${avatar(PROF.av)}</span><span class="tx" style="display:flex;flex-direction:column;gap:2px;align-items:flex-start"><b>${esc(CUR)}</b>${planChip(myLic(), true)}</span>`;
  renderWM(); renderStatus();
  const b = $('#ban'); if (b) { b.innerHTML = banHTML(); b.style.setProperty('--bannerbg', BANNERS[PROF.bn] || BANNERS[0]); }
}

// ------------------------------------------------------------------ licenses
function licIssue(nick, pid, note, keyOnly) {
  nick = keyOnly ? '' : String(nick || '').trim().slice(0, 20);
  const now = Date.now();
  if (nick) {
    const ex = licOf(nick);
    if (ex) {
      if (ex.plan === 'life' && !ex.paused) return { msg: `${nick} already has Lifetime`, bad: true };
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
  if (!nick) return `<div class="hintbox">${ic('ticket')}<span>Without a name you get a <b>key to give away</b> (${p.n}). Time starts when someone redeems it.</span></div>`;
  const ex = licOf(nick);
  if (ex && ex.plan === 'life' && !ex.paused) return `<div class="hintbox warn">${ic('crown')}<span><b>${esc(nick)}</b> already has Lifetime. Nothing to issue.</span></div>`;
  if (ex) {
    const st = licState(ex);
    if (UI.lplan === 'life') return `<div class="hintbox">${ic('crown')}<span><b>${esc(nick)}</b>'s license will be upgraded to <b>Lifetime</b>.</span></div>`;
    const base = st.k === 'x' ? Date.now() : ex.paused ? Date.now() + (ex.rem || 0) : Math.max(ex.exp, Date.now());
    return `<div class="hintbox">${ic('calendar-plus')}<span><b>${esc(nick)}</b> has a license (${st.t.toLowerCase()}). After adding ${p.n} it runs until <b>${fdate(addPlan(base, UI.lplan))}</b>.</span></div>`;
  }
  return `<div class="hintbox">${ic('calendar-clock')}<span>The license for <b>${esc(nick)}</b> will be valid ${UI.lplan === 'life' ? '<b>forever</b>' : `until <b>${fdate(addPlan(Date.now(), UI.lplan))}</b>`}.</span></div>`;
}
function lrow(l) {
  const p = PLAN[l.plan], st = licState(l), me = l.nick && l.nick.toLowerCase() === String(CUR).toLowerCase(), acc = l.nick && ACC.find(a => a.u.toLowerCase() === l.nick.toLowerCase());
  const who = l.nick ? `<b>${esc(l.nick)}${me ? ' <span class="tag f">You</span>' : acc ? ' <span class="tag">Account</span>' : ''}</b>` : `<b class="st-s">Unused key</b>`;
  const av = !l.nick ? `<span class="av" style="background:rgba(255,255,255,.08);color:var(--dim)">${ic('ticket')}</span>` : me ? `<span class="av">${avatar(PROF.av)}</span>`
    : PN[l.nick] ? `<span class="av" ${avs(PN[l.nick])}>${ini(l.nick)}</span>` : `<span class="av" style="background:linear-gradient(135deg,${p.c},#ffffff)">${ini(l.nick)}</span>`;
  return `<div class="lr${UI.flash === l.id ? ' flash' : ''}" data-lid="${l.id}">${av}
    <div class="nm">${who}<small class="mono">${l.key}${l.note ? ' · ' + esc(l.note) : ''}</small></div>
    <div class="pcol"><span class="plan" style="--pc:${p.c}">${ic(l.plan === 'life' ? 'crown' : 'key-round')}${p.n}</span></div>
    <div class="left" style="--pc:${st.k === 'x' ? '#ff7a7a' : st.k === 'w' ? '#ffd36e' : p.c}"><small><b class="${stCls(st.k)}">${st.t}</b> · ${st.s}</small><span class="hp"><i style="width:${(st.f * 100).toFixed(1)}%"></i></span></div>
    <div class="acts">
      <button type="button" class="ib" data-copy="${l.key}" data-tip="Copy key">${ic('copy')}</button>
      <button type="button" class="ib" data-lext="${l.id}" data-tip="${l.nick ? 'Extend' : 'Change plan'}">${ic('calendar-plus')}</button>
      ${l.nick ? `<button type="button" class="ib" data-lpause="${l.id}" data-tip="${l.paused ? 'Resume' : 'Suspend'}">${ic(l.paused ? 'play' : 'pause')}</button>` : ''}
      <button type="button" class="ib red" data-ldel="${l.id}" data-tip="Delete">${ic('trash-2')}</button>
    </div></div>`;
}
function licFiltered() {
  const q = UI.lq.trim().toLowerCase();
  return LIC.filter(l => {
    const k = licState(l).k;
    const f = { All: true, Active: k === 'a' || k === 'w', Expiring: k === 'w', Expired: k === 'x', Suspended: k === 's', Keys: k === 'u' }[UI.lf];
    return f && (!q || (l.nick + ' ' + l.key + ' ' + l.note).toLowerCase().includes(q));
  });
}
const ltable = () => { const L = licFiltered(); return L.length ? L.map(lrow).join('') : `<p class="note" style="padding:14px 6px">No licenses in this view.</p>`; };
function licStats() {
  const s = LIC.map(l => licState(l).k);
  return [['circle-check', 'Active', s.filter(k => k === 'a' || k === 'w').length, `${LIC.filter(l => l.plan === 'life').length} of them Lifetime`],
    ['hourglass', 'Expiring in 7 days', s.filter(k => k === 'w').length, 'worth extending'],
    ['circle-x', 'Expired', s.filter(k => k === 'x').length, `${s.filter(k => k === 's').length} suspended`],
    ['ticket', 'Unused keys', s.filter(k => k === 'u').length, `${LIC.length} licenses total`]];
}
const statsHTML = count => `<div class="lstats">${licStats().map(([i, t, n, s]) => `<div class="stat"><small>${ic(i)}${t}</small><b ${count ? `data-count="${n}"` : ''}>${count ? 0 : n}</b><em>${s}</em></div>`).join('')}</div>`;
function sideHTML() {
  const by = PLANS.map(p => [p, LIC.filter(l => l.plan === p.id).length]), mx = Math.max(1, ...by.map(b => b[1]));
  const soon = LIC.filter(l => licState(l).k === 'w').sort((a, b) => a.exp - b.exp);
  return `<article class="card on">${head('chart-column', 'Plans', 'How many licenses per plan')}
      ${box(`<div class="wu" style="padding:10px 0 6px">${by.map(([p, n], i) => `<div style="grid-template-columns:90px minmax(0,1fr) 22px"><span><span class="dot" style="background:${p.c};margin-right:6px"></span>${p.n}</span><i style="width:${Math.max(3, n / mx * 100)}%;background:${p.c};animation-delay:${i * 60}ms"></i><em>${n}</em></div>`).join('')}</div>`)}</article>
    <article class="card${soon.length ? ' on' : ''}">${head('hourglass', 'Expiring soon', soon.length ? 'Extend with one click' : 'Nothing expires in the next 7 days')}
      ${soon.length ? box(`<div class="lst">${soon.map(l => `<div><b>${esc(l.nick)}</b><span class="st-w">${licState(l).s.split(' · ')[0]}</span><em><button type="button" class="btn" style="height:24px;padding:0 8px" data-lquick="${l.id}">${ic('calendar-plus')}+1 month</button></em></div>`).join('')}</div>`) : ''}</article>`;
}
function accountsHTML() {
  return `<article class="card on" style="margin-top:10px">${head('users-round', 'Accounts', 'Everyone who can sign in on this device')}
    <div class="vlist">${ACC.map(a => {
      const l = licOf(a.u), locked = a.lock && a.lock > Date.now();
      return `<div class="cfg"><span class="ai">${ic(a.role === 'owner' ? 'crown' : a.role === 'admin' ? 'shield-half' : 'user')}</span><div><b>${esc(a.u)}${a.u === CUR ? ' <span class="tag f">You</span>' : ''}</b>
        <small>${a.role[0].toUpperCase() + a.role.slice(1)} · joined ${fdate(a.created)} · ${a.last ? 'last sign-in ' + fdate(a.last) : 'never signed in'}${locked ? ' · <span class="st-x">locked</span>' : ''}</small></div>
        <div class="btns" style="gap:3px;align-items:center">${planChip(l, true)}
        ${isOwner() && a.role !== 'owner' ? `<button type="button" class="ib" data-arole="${esc(a.u)}" data-tip="${a.role === 'admin' ? 'Make user' : 'Make admin'}">${ic('shield-half')}</button>` : ''}
        ${locked ? `<button type="button" class="ib" data-aunlock="${esc(a.u)}" data-tip="Unlock">${ic('lock-keyhole')}</button>` : ''}
        ${isOwner() && a.role !== 'owner' ? `<button type="button" class="ib red" data-adel="${esc(a.u)}" data-tip="Delete account">${ic('user-x')}</button>` : ''}</div></div>`;
    }).join('')}</div></article>`;
}
function pageLicenses() {
  const nicks = [...new Set([...ACC.map(a => a.u), ...PL.map(p => p.n), ...LIC.map(l => l.nick).filter(Boolean)])];
  const form = `<article class="card on">${head('key-round', 'Issue a license', 'Pick a person and a duration')}
    <form class="lform" id="lform">
      <div class="two"><div class="field"><label for="l-nick">Username</label><input class="inp" id="l-nick" list="l-nicks" maxlength="20" placeholder="e.g. NovaStrike" value="${esc(UI.lnick)}" autocomplete="off"></div>
        <div class="field"><label for="l-note">Note</label><input class="inp" id="l-note" maxlength="30" placeholder="e.g. clan, tester" value="${esc(UI.lnote)}" autocomplete="off"></div></div>
      <datalist id="l-nicks">${nicks.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="field"><label>Duration</label><div class="plans">${PLANS.map(p => `<button type="button" class="pl${p.id === UI.lplan ? ' on' : ''}" data-plan="${p.id}" style="--pc:${p.c}"><b><span class="dot" style="background:${p.c}"></span>${p.n}</b><small>${p.id === 'life' ? 'no limit' : 'until ' + fdate(addPlan(Date.now(), p.id))}</small></button>`).join('')}</div></div>
      <div id="lprev">${licPreview()}</div>
      <div class="btns"><button type="submit" class="btn pri">${ic('badge-check')}Issue license</button><button type="button" class="btn" id="keyOnly">${ic('ticket')}Generate key only</button></div>
      <div id="newkey">${newKeyHTML()}</div>
    </form></article>`;
  const list = `<article class="card on" style="margin-top:10px">${head('layers', 'All licenses', 'Stored in this browser', `<button type="button" class="ib" id="lseed" data-tip="Restore samples">${ic('rotate-ccw')}</button>`)}
    <div class="lfilt">${segc('ui:lf', UI.lf, ['All', 'Active', 'Expiring', 'Expired', 'Suspended', 'Keys'])}<input class="inp" id="lq" type="search" placeholder="Search name or key" value="${esc(UI.lq)}" autocomplete="off" aria-label="Search licenses"></div>
    <div class="ltab"><div class="lhead"><span></span><span>Player and key</span><span>Plan</span><span>Status</span><span style="text-align:right">Actions</span></div><div id="ltab" style="display:flex;flex-direction:column;gap:4px">${ltable()}</div></div></article>`;
  return statsHTML(true) + cols(form, `<div class="colw" id="lside">${sideHTML()}</div>`) + list + accountsHTML();
}
const newKeyHTML = () => UI.newKey ? `<div class="newkey">${ic('key-round')}<b class="mono">${UI.newKey.key}</b><span class="plan" style="--pc:${PLAN[UI.newKey.plan].c}">${PLAN[UI.newKey.plan].n}</span><button type="button" class="ib" data-copy="${UI.newKey.key}" data-tip="Copy">${ic('copy')}</button></div>` : '';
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
  try { navigator.clipboard.writeText(text).then(() => toast('copy', 'Copied', esc(label)), () => toast('info', 'Could not copy', 'Clipboard is blocked', false)); }
  catch (e) { toast('info', 'Could not copy', 'Clipboard is blocked', false); }
}

// ------------------------------------------------------------------ theme
const themeCode = () => JSON.stringify({ ac: T.ac, ac2: T.ac2, tint: T.tint, gop: T.gop, blur: T.blur, bop: T.bop, radius: T.radius });
function pageTheme() {
  const th = THEMES.map(t => `<button type="button" class="th${T.n === t.n ? ' on' : ''}" data-theme="${t.n}"><i style="background:linear-gradient(120deg,${t.tint} 20%,${t.ac2} 65%,${t.ac})"></i><b>${t.n}</b></button>`).join('');
  const colors = [['ac', 'Accent', 'Buttons, switches and glows'], ['ac2', 'Accent 2', 'Second gradient color'], ['tint', 'Glass tint', 'Color the glass leans to']]
    .map(([k, l, s]) => `<div class="row"><span>${l}<small style="display:block;font-size:10.5px;color:var(--faint)">${s}</small></span><span class="badge mono" data-hex="th:${k}">${T[k].toUpperCase()}</span><button type="button" class="sw" data-cp="th:${k}" style="background:${T[k]}" aria-label="${l}: pick a color"></button></div>`).join('');
  const a = `<article class="card on">${head('swatch-book', 'Presets', 'Click and the whole GUI recolors smoothly', `<span class="badge" id="thName">${ic('palette')}${esc(T.n)}</span>`)}<div class="themes">${th}</div></article>
    <article class="card on">${head('pipette', 'Custom colors', 'Full picker with palette and HEX')}${box(colors + ctl('th:grad', IT['th:grad']))}</article>`;
  const b = `<article class="card on">${head('sliders-horizontal', 'Glass and shape', 'Opacity, blur, corners')}${box(['gop', 'blur', 'bop', 'radius', 'density'].map(id => ctl('th:' + id, IT['th:' + id])).join(''))}</article>
    <article class="card on">${head('wand-sparkles', 'Motion and background', 'Animations and the scene behind the menu')}${box(['speed', 'anim', 'bg', 'scene'].map(id => ctl('th:' + id, IT['th:' + id])).join(''))}</article>
    <article class="card">${head('upload', 'Share a theme', 'Copy or paste a theme code')}
      ${box(`<div style="display:flex;flex-direction:column;gap:8px;padding:10px 0 8px"><textarea class="inp mono" id="thjson" spellcheck="false" aria-label="Theme code">${esc(themeCode())}</textarea>
        <div class="btns"><button type="button" class="btn" id="thCopy">${ic('copy')}Copy code</button><button type="button" class="btn" id="thApply">${ic('clipboard-paste')}Use pasted code</button><button type="button" class="btn red" id="thReset">${ic('rotate-ccw')}Default</button></div></div>`)}</article>`;
  return cols(a, b);
}
function applyTheme() {
  const r = document.documentElement.style;
  r.setProperty('--ac', T.ac); r.setProperty('--ac2', T.grad ? T.ac2 : T.ac); r.setProperty('--tint', T.tint);
  r.setProperty('--gop', T.gop); r.setProperty('--blur', T.blur + 'px'); r.setProperty('--bop', (T.bop / 100).toFixed(3)); r.setProperty('--r', T.radius + 'px');
  r.setProperty('--spd', { Slow: 1.7, Normal: 1, Fast: .55 }[T.speed] || 1);
  r.setProperty('--on-ac', lum(T.ac) > .45 ? '#06140d' : '#ffffff');
  document.documentElement.classList.toggle('comfort', T.density === 'Comfort');
  document.body.classList.toggle('noanim', !T.anim);
  const n = $('#thName'); if (n) n.innerHTML = `${ic('palette')}${esc(T.n)}`;
  const tj = $('#thjson'); if (tj && document.activeElement !== tj) tj.value = themeCode();
  applyScene(); lyColors(); npColors();
}

// ------------------------------------------------------------------ settings and configs
function pageSettings() {
  const si = id => IT['set:' + id];
  const a = `<article class="card on">${head('monitor', 'On screen', 'What shows outside the menu')}${box(['wm', 'kb', 'notif', 'hint', 'status'].map(id => ctl('set:' + id, si(id))).join(''))}</article>
    <article class="card on">${head('keyboard', 'Keys', 'Menu key and shortcuts')}${box(ctl('set:menuKey', si('menuKey')) + `<div class="lst" style="padding-bottom:6px"><div><span class="key">/</span><span>Search features</span></div><div><span class="key">Esc</span><span>Close popup, panel or search</span></div><div><span class="key">⌫</span><span>Remove a module key while binding</span></div></div>`)}</article>`;
  const b = `<article class="card on">${head('layout-grid', 'Watermark', 'Fields in the top bar')}${box(ctl('set:wmi', si('wmi')))}</article>
    <article class="card">${head('info', 'FernFlower 3.0.0', 'Build 3012 · Rivals')}
    ${box(`<p class="note" style="margin:10px 0">Cheat modules are visual toggles with no game connection. Accounts, licenses, configs and music settings are stored in this browser.</p>
      <div class="btns" style="padding-bottom:10px"><button type="button" class="btn" id="resetLayout">${ic('layout-grid')}Reset window layout</button><button type="button" class="btn red" id="resetAll">${ic('trash-2')}Reset my settings</button></div>`)}</article>`;
  return cols(a, b);
}
const PRESETS = {
  'Default': { d: 'Factory settings', i: 'rotate-ccw', s: {} },
  'Legit': { d: 'Calm aim and minimal ESP', i: 'shield-check', s: { 'aim.fov': 60, 'aim.smooth': 72, silent: false, trig: false, hbx: false, 'gun.spread': false, 'gun.rapid': false, 'esp.box': false, 'esp.tr': false, 'xh.style': 'Dot' } },
  'Rage': { d: 'Everything maxed out', i: 'flame', s: { aim: true, 'aim.fov': 360, 'aim.smooth': 0, silent: true, 'silent.hit': 100, trig: true, 'gun.spread': true, 'gun.rapid': true, 'gun.rate': 3, hbx: true, 'hbx.size': 3, 'esp.style': '3D', 'esp.tr': true, 'esp.skel': true, 'esp.weap': true, cham: true } },
  'Streamer': { d: 'Clean screen for recording', i: 'monitor', s: { esp: false, cham: false, 'aim.fovc': false }, set: { wm: false, kb: false } },
};
let delArm = null;
function cfgRow(name, d, i, custom) {
  const on = name === cur;
  return `<div class="cfg${on ? ' cur' : ''}"><span class="ai">${ic(i)}</span><div><b>${esc(name)}</b><small>${esc(d)}</small></div><div class="btns" style="gap:3px;align-items:center">
    ${on ? `<span class="badge st-a">${ic('check')}Active</span>` : `<button type="button" class="btn pri" style="height:26px" data-load="${esc(name)}">Load</button>`}
    ${custom ? `<button type="button" class="ib" data-save="${esc(name)}" data-tip="Overwrite">${ic('save')}</button><button type="button" class="ib red" data-del="${esc(name)}" data-tip="Delete">${ic('trash-2')}</button>` : ''}</div></div>`;
}
function pageConfigs() {
  const pre = Object.entries(PRESETS).map(([n, p]) => cfgRow(n, p.d, p.i, false)).join('');
  const own = Object.entries(CFG).sort((a, b) => b[1].t - a[1].t).map(([n, c]) => cfgRow(n, 'Saved ' + new Date(c.t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }), 'folder', true)).join('');
  return cols(`<article class="card on">${head('layers', 'Presets', 'One click changes every module')}<div class="vlist">${pre}</div></article>`,
    `<article class="card on">${head('folder', 'Your configs', 'Modules, sliders and keys', `<button type="button" class="ib" id="cfgCopy" data-tip="Copy as JSON">${ic('copy')}</button>`)}
      <div class="vlist">${own || '<p class="note" style="margin:4px 2px">No custom configs yet. Set up your modules and save them below.</p>'}
      <form class="redeem" id="cfgForm" style="padding:4px 0 0"><input class="inp" id="cfgName" maxlength="24" placeholder="New config name" autocomplete="off" aria-label="New config name"><button type="submit" class="btn pri">${ic('plus')}Save</button></form></div></article>`);
}
function loadCfg(name) {
  const p = PRESETS[name], c = CFG[name];
  if (p) { S = Object.assign(clone(DEF), clone(p.s)); K = clone(KDEF); Object.assign(SET, { wm: true, kb: true }, p.set || {}); }
  else if (c) { S = Object.assign(clone(DEF), clone(c.S)); K = Object.assign(clone(KDEF), clone(c.K)); }
  else return;
  cur = name;
  save(); applySettings(); applyScene(); renderKB(); navCounts(); renderNP(); renderLyrics(); render(true);
  toast('folder', 'Config loaded', esc(name));
}

// ------------------------------------------------------------------ navigation and pages
const nav = $('#nav'), body = $('#body');
const visibleTabs = () => TABS.filter(t => !t.admin || isAdmin());
function renderNav() {
  let h = '<span id="pill"></span>', g = '';
  for (const t of visibleTabs()) {
    if (t.g !== g) { g = t.g; h += `<h6>${g}</h6>`; }
    h += `<button type="button" data-tab="${t.id}" class="${t.id === tab ? 'on' : ''}" aria-label="${t.n}">${ic(t.i)}<span class="tx">${t.n}</span><span class="c tx" data-cnt="${t.id}"></span></button>`;
  }
  nav.innerHTML = h; navCounts();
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
  if (!CUR) return;
  const t = TABS.find(x => x.id === tab);
  let html, title = t.n, crumb = `${t.g} ${ic('chevron-right')} ${t.s}`;
  if (query) {
    const q = query.toLowerCase(), hit = MODS.filter(m => (m.n + ' ' + m.d + ' ' + m.it.map(i => i.l).join(' ')).toLowerCase().includes(q));
    title = 'Results';
    crumb = `${ic('search')} ${hit.length ? `${hit.length} feature${hit.length === 1 ? '' : 's'} match “${esc(query)}”` : `Nothing matches “${esc(query)}”`}`;
    html = hit.length ? cols(hit.filter((_, i) => i % 2 === 0).map(card).join(''), hit.filter((_, i) => i % 2).map(card).join('')) : `<p class="note" style="padding:20px 6px">Try “ESP”, “FOV” or “Lyrics”.</p>`;
  } else html = ({
    combat: () => cols(cards(['aim', 'trig']), cards(['silent', 'gun', 'hbx'])),
    players: pagePlayers, render: pageRender, music: pageMusic, profile: pageProfile, licenses: pageLicenses, theme: pageTheme, settings: pageSettings, configs: pageConfigs,
  })[tab]();
  $('#ttl').textContent = title; $('#crumb').innerHTML = crumb;
  const dir = !keepScroll && TIX[tab] < TIX[lastTab] ? ' l' : '';
  lastTab = tab;
  const st = body.scrollTop;
  body.innerHTML = `<div class="page${dir}">${html}</div>`;
  body.scrollTop = keepScroll ? st : 0;
  if (!keepScroll) { let i = 0; for (const el of $$('.page .card, .page .stat, .page .ban', body)) { if (el.closest('.dep.off')) continue; el.classList.add('st'); el.style.setProperty('--d', Math.min(i++, 10)); } }
  else $('.page', body).style.animation = 'none';
  placeSeg(body); drawPreview(); movePill(); countUp(); rings(); musicStatus();
  if (tab === 'music') lyCur = -2;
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
  if (!CUR) return;
  const all = { Name: ['user', `<b>${esc(CUR)}</b>`], License: [null, planChip(myLic(), true)], Game: ['gamepad-2', '<b>Rivals</b>'], Music: ['music', `<b data-wmmu>${MU.id ? esc(MU.title).slice(0, 22) : '—'}</b>`], FPS: ['activity', '<b data-fps>60</b> fps'], Ping: ['wifi', '<b data-ping>24</b> ms'], Time: ['clock', '<b data-time>--:--</b>'] };
  $('#wmi').innerHTML = SET.wmi.filter(k => all[k]).map(k => `<span class="it it-${k === 'Game' ? 'gra' : k === 'Ping' ? 'ping' : k === 'FPS' ? 'fps' : k.toLowerCase()}">${all[k][0] ? ic(all[k][0]) : ''}${all[k][1]}</span>`).join('');
  tickWM();
}
const kbActive = id => !!S[id] && (K[id].mode !== 'Hold' || held.has(id));
function kbRow(id) { const r = $(`[data-kr="${id}"]`); if (r) r.classList.toggle('on', kbActive(id)); kbCount(); }
function renderKB() {
  const list = MODS.filter(m => K[m.id].key);
  $('#kbl').innerHTML = list.length ? list.map(m => `<div class="kr${kbActive(m.id) ? ' on' : ''}" data-kr="${m.id}"><span class="d"></span><span class="nm">${m.n}</span><span class="m">${K[m.id].mode}</span><span class="key">${kname(K[m.id].key)}</span></div>`).join('')
    : '<div class="empty">No keys bound</div>';
  kbCount();
}
function kbCount() { const list = MODS.filter(m => K[m.id].key); $('#kbn').textContent = `${list.filter(m => kbActive(m.id)).length}/${list.length}`; }
function renderStatus() {
  if (!CUR) return;
  const l = myLic();
  $('#status').hidden = !SET.status;
  $('#status').innerHTML = `<span class="ok"><i></i>Connected to Rivals</span><span>${ic('map-pin')}EU-2 · Arena</span><span>${ic('folder')}Config: ${esc(cur)}</span><span>${ic('key-round')}${l ? PLAN[l.plan].n + ' · ' + licState(l).t.toLowerCase() : 'no license'}</span><span style="margin-left:auto">FernFlower 3.0</span>`;
}
function menu(open) { menuOpen = open; $('#menu').classList.toggle('closed', !open); closePop(); }
const menuCode = () => MENUKEY[SET.menuKey] || 'ShiftRight';
function applySettings() {
  $('#wm').hidden = !SET.wm; $('#kb').hidden = !SET.kb; $('#hint').hidden = !SET.hint;
  $('#hint').innerHTML = `${ic('keyboard')}<span class="key">${SET.menuKey}</span>show or hide the menu`;
  renderWM(); renderStatus();
}
function setMini(v) {
  mini = v; $('#menu').classList.toggle('mini', mini);
  $('#collapse').innerHTML = `${ic(mini ? 'panel-left-open' : 'panel-left-close')}<span class="tx">Collapse</span>`;
  setTimeout(movePill, 400); save();
}

// ------------------------------------------------------------------ toasts
const tbox = $('#toasts');
function toast(icon, title, sub, on = true) {
  if (CUR && !SET.notif) return;
  const el = document.createElement('div');
  el.className = 'toast' + (on ? '' : ' off');
  el.innerHTML = `<span class="ti">${ic(icon)}</span><div><b>${title}</b><small>${sub}</small></div><span class="tb"></span>`;
  tbox.prepend(el);
  while (tbox.children.length > 4) tbox.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
}

// ------------------------------------------------------------------ popovers: list and color picker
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
  placePop(anchor); requestAnimationFrame(() => pop.classList.add('show'));
}
function openColor(anchor, k) {
  if (popFor === anchor) { closePop(); return; }
  closePop();
  const [h, s, v] = hex2hsv(getVal(k));
  cpState = { k, h, s, v };
  pop.className = 'pop cpk'; pop.style.minWidth = '';
  pop.innerHTML = `<div class="sv" id="sv"><i></i></div><input type="range" class="hue" id="hue" min="0" max="359" value="${h}" aria-label="Hue">
    <div class="cprow"><span class="prv"></span><input id="hex" maxlength="7" spellcheck="false" aria-label="HEX code"><button type="button" class="ib" id="cpOk" aria-label="Done">${ic('check')}</button></div>
    <div class="sws">${SWATCH.map(c => `<button type="button" data-sw="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}</div>`;
  popFor = anchor; anchor.classList.add('open');
  syncCP(false); placePop(anchor); requestAnimationFrame(() => pop.classList.add('show'));
}
function syncCP(apply, fromHex) {
  const c = cpState; if (!c) return;
  const hex = hsv2hex(c.h, c.s, c.v);
  pop.style.setProperty('--h', c.h);
  const dot = $('#sv i'); if (dot) { dot.style.left = c.s * 100 + '%'; dot.style.top = (1 - c.v) * 100 + '%'; dot.style.background = hex; }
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
function closePop() { if (popFor) popFor.classList.remove('open'); popFor = null; cpState = null; popCb = null; pop.classList.remove('show'); }
let svDrag = false;
const svMove = e => {
  const sv = $('#sv'); if (!sv || !cpState) return;
  const r = sv.getBoundingClientRect();
  cpState.s = clamp((e.clientX - r.left) / r.width, 0, 1); cpState.v = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
  syncCP(true);
};
pop.addEventListener('pointerdown', e => { const sv = e.target.closest('#sv'); if (!sv) return; svDrag = true; try { sv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } svMove(e); });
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

// ------------------------------------------------------------------ state changes
function onModule(id, notify) {
  const m = MOD[id], on = !!S[id], c = $(`.card[data-m="${id}"]`);
  if (c) { c.classList.toggle('on', on); const t = $(`.tg[data-k="${id}"]`, c); if (t) t.setAttribute('aria-checked', on); }
  kbRow(id); navCounts(); save();
  if (id === 'sp3d') renderNP(); else if (id === 'ly3d') renderLyrics(); else { applyScene(); drawPreview(); }
  if (notify) toast(m.i, m.n, on ? '<em>Enabled</em>' : '<em>Disabled</em>', on);
}
function setMod(id, v, notify) { if (!!S[id] === v) return; S[id] = v; onModule(id, notify); }
function changed(k) {
  if (MOD[k]) { onModule(k, true); return; }
  save();
  if (k.startsWith('lg:')) { if (k === 'lg:mode') renderLogin(); return; }
  if (k.startsWith('th:')) { applyTheme(); for (const b of $$('[data-theme]')) b.classList.toggle('on', b.dataset.theme === T.n); if (k === 'th:density') setTimeout(() => { placeSeg(); movePill(); }, 40); return; }
  if (k.startsWith('set:')) { applySettings(); if (k === 'set:menuKey') toast('keyboard', 'Menu key', SET.menuKey); return; }
  if (k.startsWith('pf:')) { refreshMe(); return; }
  if (k === 'mu:src') { switchSource(MUSET.src); return; }
  if (k === 'mu:vol') { if (master) master.gain.value = MUSET.vol / 100; return; }
  if (k === 'ui:pf') { const l = $('#plist'); if (l) l.innerHTML = plist(); return; }
  if (k === 'ui:lf') { const t = $('#ltab'); if (t) t.innerHTML = ltable(); return; }
  for (const r of $$(`[data-w="${k}"]`)) r.classList.toggle('off', !getVal(k));
  if (k.startsWith('sp3d.')) { if (k === 'sp3d.vinyl' || k === 'sp3d.viz') renderNP(); else npColors(); return; }
  if (k.startsWith('ly3d.')) { if (k === 'ly3d.color') lyColors(); else if (k !== 'ly3d.offset') renderLyrics(); return; }
  applyScene(); drawPreview();
}

// ================================================================== LOGIN
const LOCK_TRIES = 5, LOCK_MS = 30000, ITER = 150000;
const tries = new Map();
async function pbkdf2(pw, salt) {
  if (window.crypto && crypto.subtle) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: ub64(salt), iterations: ITER, hash: 'SHA-256' }, key, 256);
    return b64(new Uint8Array(bits));
  }
  let h = String(hash(salt + pw)); for (let i = 0; i < 20000; i++) h = String(hash(h + pw + i));
  return 'x' + h;
}
const SESS = {
  get() { try { return JSON.parse(localStorage.getItem('ff3.session') || sessionStorage.getItem('ff3.session') || 'null'); } catch (e) { return null; } },
  set(u, rem) { const v = JSON.stringify({ u, t: Date.now() }); try { (rem ? localStorage : sessionStorage).setItem('ff3.session', v); } catch (e) { /* ignore */ } },
  clear() { try { localStorage.removeItem('ff3.session'); sessionStorage.removeItem('ff3.session'); } catch (e) { /* ignore */ } },
};
function pwScore(p) { return Math.min(4, (p.length >= 8) + (p.length >= 12) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + /[^A-Za-z0-9]/.test(p) - (p.length < 8 ? 1 : 0)); }
const login = $('#login');
function renderLogin() {
  const first = ACC.length === 0, reg = first || LG.mode === 'Create account';
  login.innerHTML = `<div class="lg glass" id="lgCard">
    <div class="brand"><span class="logo">${LOGO}</span><h1>FernFlower</h1><p>${first ? 'First launch · create the owner account' : reg ? 'Create your account with a license key' : 'Welcome back · sign in to continue'}</p></div>
    ${first ? '' : `<div style="margin-bottom:10px">${segc('lg:mode', LG.mode, ['Sign in', 'Create account'])}</div>`}
    <form id="lgForm" novalidate>
      <div class="ifield">${ic('user')}<input class="inp" id="lgUser" autocomplete="username" placeholder="Username" maxlength="16" aria-label="Username" spellcheck="false"></div>
      <div class="ifield">${ic('lock-keyhole')}<input class="inp" id="lgPass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="Password" maxlength="64" aria-label="Password"><button type="button" class="ib" id="lgEye" aria-label="Show password">${ic('eye')}</button></div>
      <div class="capsw" id="caps">${ic('triangle-alert')}Caps Lock is on</div>
      ${reg ? `<div class="meter" id="meter" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="ifield">${ic('lock-keyhole')}<input class="inp" id="lgPass2" type="password" autocomplete="new-password" placeholder="Repeat password" maxlength="64" aria-label="Repeat password"></div>
        ${first ? '' : `<div class="ifield">${ic('key-round')}<input class="inp mono" id="lgKey" placeholder="License key FERN-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" aria-label="License key" spellcheck="false"></div>`}` : ''}
      <div class="row2"><label><button type="button" class="tg" role="switch" aria-checked="${LG.remember}" data-k="lg:remember" aria-label="Remember me"><i></i></button>Remember me</label>${reg ? (first ? '<span>You get Lifetime as the owner</span>' : '') : '<span>5 tries, then a 30 s lock</span>'}</div>
      <div class="err" id="lgErr" role="alert"></div>
      <button type="submit" class="btn pri" id="lgGo">${ic(reg ? 'user-round-plus' : 'log-in')}${first ? 'Create owner account' : reg ? 'Create account' : 'Sign in'}</button>
    </form>
    <div class="foot">Accounts live only in this browser · passwords are salted and hashed (PBKDF2-SHA256)</div></div>`;
  placeSeg(login);
  setTimeout(() => { const u = $('#lgUser'); if (u) u.focus(); }, 60);
}
function lgErr(msg) {
  const e = $('#lgErr'); if (e) e.innerHTML = msg ? `${ic('triangle-alert')}${esc(msg)}` : '';
  const c = $('#lgCard'); if (c && msg) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
}
async function doLogin() {
  const first = ACC.length === 0, reg = first || LG.mode === 'Create account';
  const u = $('#lgUser').value.trim(), p = $('#lgPass').value;
  const go = $('#lgGo'), label = go.innerHTML;
  if (!/^[A-Za-z0-9_.-]{3,16}$/.test(u)) return lgErr('Username: 3–16 letters, digits, _ . -');
  if (reg) {
    if (p.length < 8) return lgErr('Password needs at least 8 characters');
    if (p !== $('#lgPass2').value) return lgErr('Passwords do not match');
    if (ACC.some(a => a.u.toLowerCase() === u.toLowerCase())) return lgErr('This username is taken');
    let lic = null;
    if (!first) {
      const key = ($('#lgKey').value || '').trim().toUpperCase();
      if (key) {
        lic = LIC.find(l => l.key === key);
        if (!lic) return lgErr('License key not found');
        if (lic.nick && lic.nick.toLowerCase() !== u.toLowerCase()) return lgErr('This key is already used');
      } else if (!licOf(u)) return lgErr('Enter the license key you got from the owner');
    }
    go.disabled = true; go.innerHTML = `${ic('loader-circle', 'spin')}Creating account…`;
    const salt = b64(rand(16)), h = await pbkdf2(p, salt);
    ACC.push({ u, salt, hash: h, role: first ? 'owner' : 'user', created: Date.now(), last: 0, logins: 0, fails: 0, lock: 0 });
    if (first) { if (!licOf(u)) LIC.unshift({ id: genKey(), key: genKey(), nick: u, plan: 'life', start: Date.now(), exp: null, paused: false, rem: null, note: 'Owner', t: Date.now() }); }
    else if (lic && !lic.nick) {
      if (licOf(u)) { licIssue(u, lic.plan); LIC = LIC.filter(x => x !== lic); }
      else { lic.nick = u; lic.start = Date.now(); lic.exp = addPlan(lic.start, lic.plan); }
    }
    store.set('accounts', ACC); store.set('lic', LIC);
    return finishLogin(u, true);
  }
  const a = ACC.find(x => x.u.toLowerCase() === u.toLowerCase());
  const lock = a ? a.lock : tries.get(u.toLowerCase())?.lock || 0;
  if (lock > Date.now()) return lgErr(`Too many tries. Wait ${Math.ceil((lock - Date.now()) / 1000)} s`);
  if (!p) return lgErr('Enter your password');
  go.disabled = true; go.innerHTML = `${ic('loader-circle', 'spin')}Signing in…`;
  const ok = a ? (await pbkdf2(p, a.salt)) === a.hash : (await pbkdf2(p, b64(rand(16))), false);
  if (!ok) {
    const rec = a || tries.get(u.toLowerCase()) || { fails: 0, lock: 0 };
    rec.fails = (rec.fails || 0) + 1;
    if (rec.fails >= LOCK_TRIES) { rec.lock = Date.now() + LOCK_MS; rec.fails = 0; }
    if (a) store.set('accounts', ACC); else tries.set(u.toLowerCase(), rec);
    go.disabled = false; go.innerHTML = label;
    return lgErr(rec.lock > Date.now() ? 'Too many tries. Locked for 30 s' : `Wrong username or password (${LOCK_TRIES - rec.fails} left)`);
  }
  a.fails = 0; a.lock = 0;
  return finishLogin(a.u, false);
}
function finishLogin(u, isNew) {
  const a = ACC.find(x => x.u === u);
  a.last = Date.now(); a.logins = (a.logins || 0) + 1; store.set('accounts', ACC);
  SESS.set(u, LG.remember);
  const c = $('#lgCard'); if (c) c.classList.add('out');
  setTimeout(() => enterApp(u, isNew), c ? 380 : 0);
}
function enterApp(u, isNew) {
  loadUser(u);
  login.hidden = true; login.innerHTML = '';
  document.body.classList.remove('locked');
  $('#menu').classList.toggle('mini', mini);
  $('#collapse').innerHTML = `${ic(mini ? 'panel-left-open' : 'panel-left-close')}<span class="tx">Collapse</span>`;
  applyTheme(); applySettings(); renderNav(); renderKB(); refreshMe(); renderNP(); renderLyrics();
  if (MUSET.src === 'Demo' && !MU.id) demoTrack();
  if (pendingMusic) { tab = 'music'; pendingMusic = false; for (const b of $$('.nav button')) b.classList.toggle('on', b.dataset.tab === tab); }
  render(); menu(true);
  if (wide()) for (const w of $$('.win')) { const p = POS[w.dataset.win]; if (p) { w.classList.add('moved'); placeWin(w, p[0], p[1]); } }
  requestAnimationFrame(() => { movePill(); placeSeg(); });
  toast(isNew ? 'user-round-plus' : 'log-in', isNew ? `Welcome, ${esc(u)}` : `Signed in as ${esc(u)}`, planChip(myLic(), true));
  spPoll();
}
function logout() {
  save();
  if (demo.playing) demoPause();
  if (audio) audio.pause();
  MU.playing = false;
  SESS.clear(); CUR = null; closeDrawer(); closePop();
  document.body.classList.add('locked'); np.hidden = true; ly.hidden = true;
  LG.mode = 'Sign in'; login.hidden = false; renderLogin(); applyScene();
}

// ------------------------------------------------------------------ clicks
function cancelBind() {
  if (!bindWait) return;
  const b = $(`[data-bind="${bindWait}"]`);
  if (b) { b.classList.remove('wait'); b.textContent = kname(K[bindWait].key); }
  bindWait = null;
}
const extOptions = () => PLANS.map(p => ({ v: p.id, l: p.id === 'life' ? 'Upgrade to Lifetime' : '+ ' + p.n, dot: p.c }));
function armDelete(el, key, restore) {
  if (delArm === key) { delArm = null; return true; }
  delArm = key; el.classList.add('armed'); el.textContent = 'Sure?';
  setTimeout(() => { if (delArm === key) { delArm = null; if (el.isConnected) { el.classList.remove('armed'); el.innerHTML = restore; } } }, 2500);
  return false;
}
document.addEventListener('click', e => {
  const el = e.target.closest('button,[data-seek],#drop');
  if (bindWait && !(el && el.dataset.bind === bindWait)) cancelBind();
  if (!e.target.closest('#pop') && !(el && el === popFor)) closePop();
  if (!el) return;
  const d = el.dataset;
  if (el.id === 'drop') { $('#files').click(); return; }
  if (d.seek) { const r = el.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); return; }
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
  if (d.chip) { const k = d.chip, v = [...getVal(k)], i = v.indexOf(d.v); if (i >= 0) v.splice(i, 1); else v.push(d.v); setVal(k, v); el.classList.toggle('on', i < 0); changed(k); return; }
  const sg = el.closest('[data-seg]');
  if (sg && d.v !== undefined && sg.dataset.seg === 'mu:src') { if (CUR && d.v !== MUSET.src) switchSource(d.v); return; }
  if (sg && d.v !== undefined) { setVal(sg.dataset.seg, d.v); for (const o of $$('button', sg)) o.classList.toggle('on', o === el); placeSeg(sg.parentElement); changed(sg.dataset.seg); return; }
  if (el.id === 'lgEye') { const p = $('#lgPass'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; const p2 = $('#lgPass2'); if (p2) p2.type = p.type; el.innerHTML = ic(show ? 'eye-off' : 'eye'); return; }
  if (!CUR) return;
  if (d.mc) { if (d.mc === 'play') playPause(); else nextTrack(d.mc === 'next' ? 1 : -1); return; }
  if (d.fi !== undefined) { playFile(+d.fi); return; }
  if (el.id === 'spRefresh') { spPoll(); return; }
  if (el.id === 'spOff') { spDisconnect(); return; }
  if (d.copy) { copy(d.copy, d.copy); return; }
  if (d.fold) { const c = el.closest('.card'), shut = !c.classList.contains('shut'); c.classList.toggle('shut', shut); if (shut) SHUT.add(d.fold); else SHUT.delete(d.fold); save(); return; }
  if (d.bind) { if (bindWait === d.bind) { cancelBind(); return; } cancelBind(); bindWait = d.bind; el.classList.add('wait'); el.textContent = '…'; return; }
  if (d.mode) { K[d.mode].mode = K[d.mode].mode === 'Hold' ? 'Toggle' : 'Hold'; el.textContent = K[d.mode].mode; held.delete(d.mode); renderKB(); save(); return; }
  if (d.tab) { go(d.tab); return; }
  if (el.id === 'close') { menu(false); return; }
  if (el.id === 'thBtn') { go('theme'); return; }
  if (el.id === 'meBtn') { go('profile'); return; }
  if (el.id === 'collapse') { setMini(!mini); return; }
  if (el.id === 'logout') { logout(); return; }
  if (d.p) { openDrawer(d.p); return; }
  if (d.closeDrawer !== undefined) { closeDrawer(); return; }
  if (d.pa && drawerP) {
    const p = PN[drawerP];
    if (d.pa === 'prio' || d.pa === 'friend') {
      const L = PF[d.pa], i = L.indexOf(p.n);
      if (i >= 0) L.splice(i, 1); else L.push(p.n);
      save(); drawer.innerHTML = drawerHTML(p);
      const l = $('#plist'); if (l) l.innerHTML = plist();
      toast(d.pa === 'prio' ? 'target' : 'user-check', p.n, i >= 0 ? (d.pa === 'prio' ? 'Removed from priority' : 'Removed from friends') : (d.pa === 'prio' ? '<em>Added to priority</em>' : '<em>Added to friends</em>'), i < 0);
    } else if (d.pa === 'spec') toast('binoculars', 'Spectating', p.n);
    else if (d.pa === 'copy') copy(p.n, p.n);
    else if (d.pa === 'lic') { UI.lnick = p.n; UI.newKey = null; go('licenses', true); setTimeout(() => { const n = $('#l-nick'); if (n) n.focus(); }, 380); }
    return;
  }
  if (el.id === 'editBtn') { UI.edit = !UI.edit; const eb = $('#editBox'); if (eb) eb.classList.toggle('off', !UI.edit); refreshMe(); return; }
  if (d.av !== undefined) { PROF.av = +d.av; for (const b of $$('[data-av]')) b.classList.toggle('on', b === el); save(); refreshMe(); return; }
  if (d.bn !== undefined) { PROF.bn = +d.bn; for (const b of $$('[data-bn]')) b.classList.toggle('on', b === el); save(); refreshMe(); return; }
  if (d.plan) { UI.lplan = d.plan; for (const b of $$('[data-plan]')) b.classList.toggle('on', b === el); $('#lprev').innerHTML = licPreview(); return; }
  if (el.id === 'keyOnly') { issueFromForm(true); return; }
  if (d.lext) {
    const l = LIC.find(x => x.id === d.lext); if (!l) return;
    openList(el, null, extOptions(), pid => {
      if (!l.nick) { l.plan = pid; refreshLic(l.id); toast('ticket', 'Key plan changed', `<em>${PLAN[pid].n}</em>`); return; }
      const r = licIssue(l.nick, pid); if (r.bad) { toast('crown', esc(r.msg), 'Nothing changed', false); return; }
      refreshLic(l.id); toast('calendar-plus', esc(l.nick), `<em>${pid === 'life' ? 'Upgraded to Lifetime' : 'Extended by ' + PLAN[pid].n}</em>`);
    });
    return;
  }
  if (d.lquick) { const l = LIC.find(x => x.id === d.lquick); if (l) { licIssue(l.nick, '1m'); refreshLic(l.id); toast('calendar-plus', esc(l.nick), '<em>Extended by 1 month</em>'); } return; }
  if (d.lpause) {
    const l = LIC.find(x => x.id === d.lpause); if (!l) return;
    if (l.paused) { l.paused = false; if (l.plan !== 'life') l.exp = Date.now() + (l.rem || 0); l.rem = null; toast('play', esc(l.nick), '<em>License resumed</em>'); }
    else { l.paused = true; l.rem = l.plan === 'life' ? null : Math.max(0, l.exp - Date.now()); toast('pause', esc(l.nick), 'License suspended', false); }
    refreshLic(l.id); return;
  }
  if (d.ldel) {
    if (!armDelete(el, 'l' + d.ldel, ic('trash-2'))) return;
    const r = el.closest('.lr'), l = LIC.find(x => x.id === d.ldel);
    if (r) r.classList.add('gone');
    setTimeout(() => { LIC = LIC.filter(x => x.id !== d.ldel); if (UI.newKey && UI.newKey.id === d.ldel) { UI.newKey = null; const nk = $('#newkey'); if (nk) nk.innerHTML = ''; } refreshLic(); }, 280);
    toast('trash-2', 'License deleted', esc((l && (l.nick || l.key)) || ''), false); return;
  }
  if (el.id === 'lseed') { LIC = LIC.filter(l => ACC.some(a => a.u === l.nick)).concat(seedLic()); UI.newKey = null; refreshLic(); render(true); toast('rotate-ccw', 'Restored', 'Sample licenses'); return; }
  if (d.arole) { const a = ACC.find(x => x.u === d.arole); if (a && a.role !== 'owner') { a.role = a.role === 'admin' ? 'user' : 'admin'; save(); render(true); toast('shield-half', esc(a.u), `Now <em>${a.role}</em>`); } return; }
  if (d.aunlock) { const a = ACC.find(x => x.u === d.aunlock); if (a) { a.lock = 0; a.fails = 0; save(); render(true); toast('lock-keyhole', esc(a.u), 'Unlocked'); } return; }
  if (d.adel) {
    if (!armDelete(el, 'a' + d.adel, ic('user-x'))) return;
    ACC = ACC.filter(x => x.u !== d.adel); store.set('accounts', ACC);
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(`ff3.u.${d.adel}.`)) localStorage.removeItem(k); } catch (er) { /* ignore */ }
    render(true); toast('user-x', 'Account deleted', esc(d.adel), false); return;
  }
  if (d.theme) {
    const t = THEMES.find(x => x.n === d.theme); if (!t) return;
    Object.assign(T, { n: t.n, ac: t.ac, ac2: t.ac2, tint: t.tint });
    for (const b of $$('[data-theme]')) b.classList.toggle('on', b === el);
    for (const k of ['ac', 'ac2', 'tint']) { for (const s of $$(`[data-cp="th:${k}"]`)) s.style.background = T[k]; for (const s of $$(`[data-hex="th:${k}"]`)) s.textContent = T[k].toUpperCase(); }
    save(); applyTheme(); toast('palette', 'Theme', esc(t.n)); return;
  }
  if (el.id === 'thCopy') { copy($('#thjson').value, 'Theme code'); return; }
  if (el.id === 'thApply') {
    try {
      const o = JSON.parse($('#thjson').value);
      for (const k of ['ac', 'ac2', 'tint']) if (o[k] && validHex(o[k])) T[k] = o[k].trim().replace(/^#?/, '#').toLowerCase();
      for (const k of ['gop', 'blur', 'bop', 'radius']) if (typeof o[k] === 'number') T[k] = clamp(o[k], IT['th:' + k].min, IT['th:' + k].max);
      T.n = 'Custom'; save(); applyTheme(); render(true); toast('palette', 'Theme loaded', 'From pasted code');
    } catch (er) { const tj = $('#thjson'); tj.classList.add('bad'); setTimeout(() => tj.classList.remove('bad'), 600); toast('triangle-alert', 'Invalid theme code', 'Paste a code copied from FernFlower', false); }
    return;
  }
  if (el.id === 'thReset') { T = clone(TDEF); save(); applyTheme(); render(true); toast('rotate-ccw', 'Theme', 'Back to Fern'); return; }
  if (d.load) { loadCfg(d.load); return; }
  if (d.save) { CFG[d.save] = { S: clone(S), K: clone(K), t: Date.now() }; cur = d.save; save(); render(true); renderStatus(); toast('save', 'Config saved', esc(d.save)); return; }
  if (d.del) { if (!armDelete(el, d.del, ic('trash-2'))) return; delete CFG[d.del]; if (cur === d.del) cur = 'Default'; save(); render(true); renderStatus(); toast('trash-2', 'Config deleted', esc(d.del), false); return; }
  if (el.id === 'cfgCopy') { copy(JSON.stringify({ S, K }, null, 2), 'Config as JSON'); return; }
  if (el.id === 'resetLayout') { POS = {}; store.set('pos', POS); for (const w of $$('.win')) { w.style.left = w.style.top = ''; w.classList.remove('moved'); } toast('layout-grid', 'Windows', 'Back in place'); return; }
  if (el.id === 'resetAll') {
    if (!d.arm) { d.arm = 1; el.innerHTML = `${ic('trash-2')}Sure? Click again`; setTimeout(() => { if (el.isConnected) { delete el.dataset.arm; el.innerHTML = `${ic('trash-2')}Reset my settings`; } }, 3000); return; }
    S = clone(DEF); K = clone(KDEF); SET = clone(SDEF); T = clone(TDEF); CFG = {}; cur = 'Default'; PROF = clone(PDEF); SHUT.clear();
    POS = {}; store.set('pos', POS); save();
    for (const w of $$('.win')) { w.style.left = w.style.top = ''; w.classList.remove('moved'); }
    applyTheme(); applySettings(); renderKB(); navCounts(); refreshMe(); renderNP(); renderLyrics(); render();
    toast('trash-2', 'Reset', 'Your settings are back to factory', false);
  }
});
shade.addEventListener('click', closeDrawer);
function issueFromForm(keyOnly) {
  const nick = keyOnly ? '' : ($('#l-nick')?.value || '').trim();
  UI.lnote = ($('#l-note')?.value || '').trim();
  const r = licIssue(nick, UI.lplan, UI.lnote, keyOnly);
  if (r.bad) { toast('crown', esc(r.msg), 'Nothing changed', false); return; }
  const p = PLAN[UI.lplan];
  UI.newKey = r.l; UI.lnick = ''; UI.lnote = '';
  const n = $('#l-nick'), t = $('#l-note'); if (n) n.value = ''; if (t) t.value = '';
  $('#newkey').innerHTML = newKeyHTML();
  refreshLic(r.l.id);
  toast(r.ext ? 'calendar-plus' : nick ? 'badge-check' : 'ticket', r.ext ? `Extended: ${esc(r.l.nick)}` : nick ? `License issued: ${esc(nick)}` : 'New key', `<em>${p.n}</em>${r.l.exp ? ' · until ' + fdate(r.l.exp) : r.l.nick ? ' · no limit' : ' · to redeem'}`);
}
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'lgForm') { try { await doLogin(); } catch (er) { lgErr('Something went wrong: ' + er.message); const g = $('#lgGo'); if (g) { g.disabled = false; renderLogin(); } } return; }
  if (!CUR) return;
  if (f.id === 'lform') { issueFromForm(false); return; }
  if (f.id === 'spForm') { SP.cid = $('#spCid').value.trim(); store.set('sp.cid', SP.cid); spConnect(); return; }
  if (f.id === 'redeem') {
    const inp = $('#rkey'), key = inp.value.trim().toUpperCase(), l = LIC.find(x => x.key === key);
    const bad = msg => { inp.classList.add('bad'); setTimeout(() => inp.classList.remove('bad'), 600); toast('triangle-alert', msg, esc(key || 'Enter a key'), false); };
    if (!l) return bad('Key not found');
    if (l.nick && l.nick.toLowerCase() !== CUR.toLowerCase()) return bad(`Key belongs to ${l.nick}`);
    if (l.nick) return bad('This key is already active');
    if (myLic()) { licIssue(CUR, l.plan); LIC = LIC.filter(x => x !== l); }
    else { l.nick = CUR; l.start = Date.now(); l.exp = addPlan(l.start, l.plan); }
    save(); refreshMe(); navCounts();
    const lc = $('#licCard'); if (lc) { lc.outerHTML = licCard(); rings(); }
    toast('badge-check', 'Key redeemed', `<em>${PLAN[l.plan].n}</em> for ${esc(CUR)}`);
    return;
  }
  if (f.id === 'pwForm') {
    const a = myAcc(), o = $('#pwOld').value, n = $('#pwNew').value;
    if (n.length < 8) { toast('triangle-alert', 'Password too short', 'Use at least 8 characters', false); return; }
    if ((await pbkdf2(o, a.salt)) !== a.hash) { toast('triangle-alert', 'Wrong current password', 'Nothing changed', false); return; }
    a.salt = b64(rand(16)); a.hash = await pbkdf2(n, a.salt); store.set('accounts', ACC);
    $('#pwOld').value = $('#pwNew').value = '';
    toast('lock-keyhole', 'Password updated', 'Use it next time you sign in');
    return;
  }
  if (f.id === 'cfgForm') {
    const name = $('#cfgName').value.trim().slice(0, 24);
    if (!name) { $('#cfgName').focus(); return; }
    if (PRESETS[name]) { toast('info', 'Name taken', 'Pick another name', false); return; }
    CFG[name] = { S: clone(S), K: clone(K), t: Date.now() }; cur = name; save();
    render(true); renderStatus(); toast('save', 'Config saved', esc(name));
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.closest('#pop')) return;
  if (el.id === 'lgPass') { const m = $('#meter'); if (m) { const s = pwScore(el.value), c = ['#ff7a7a', '#ffa94d', '#ffd36e', 'var(--ac)'][Math.max(0, s - 1)]; [...m.children].forEach((b, i) => b.style.background = i < s ? c : ''); } lgErr(''); return; }
  if (el.id === 'lgUser' || el.id === 'lgPass2' || el.id === 'lgKey') { lgErr(''); return; }
  if (!CUR) return;
  if (el.id === 'q') { query = el.value.trim(); render(); return; }
  if (el.id === 'lq') { UI.lq = el.value; const t = $('#ltab'); if (t) t.innerHTML = ltable(); return; }
  if (el.id === 'l-nick') { UI.lnick = el.value; $('#lprev').innerHTML = licPreview(); return; }
  if (el.id === 'l-note') { UI.lnote = el.value; return; }
  if (el.id === 'pf-bio') { PROF.bio = el.value; save(); refreshMe(); return; }
  if (el.id === 'spCid') { SP.cid = el.value.trim(); store.set('sp.cid', SP.cid); return; }
  if (el.type === 'range' && el.dataset.k) {
    const k = el.dataset.k, it = IT[k], v = parseFloat(el.value);
    setVal(k, v); el.style.setProperty('--p', pct(it, v) + '%');
    const b = $(`[data-v="${k}"]`); if (b) b.textContent = fmt(it, v);
    changed(k);
  }
});
$('#files').addEventListener('change', e => { if (e.target.files.length) addFiles([...e.target.files]); e.target.value = ''; });
document.addEventListener('dragover', e => { if (!CUR) return; e.preventDefault(); const d = $('#drop'); if (d) d.classList.add('over'); });
document.addEventListener('dragleave', e => { const d = $('#drop'); if (d && !e.relatedTarget) d.classList.remove('over'); });
document.addEventListener('drop', e => { if (!CUR) return; e.preventDefault(); const d = $('#drop'); if (d) d.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); });

// ------------------------------------------------------------------ keyboard
document.addEventListener('keydown', e => {
  const caps = $('#caps'); if (caps && e.getModifierState) caps.classList.toggle('on', e.getModifierState('CapsLock'));
  if (!CUR) return;
  if (bindWait) {
    e.preventDefault();
    if (e.code !== 'Escape') {
      const code = e.code === 'Backspace' || e.code === 'Delete' ? null : e.code;
      K[bindWait].key = code;
      toast('keyboard', MOD[bindWait].n, code ? `Key: <em>${kname(code)}</em>` : 'Key removed', !!code);
      renderKB(); save();
    }
    cancelBind(); return;
  }
  if (e.code === 'Escape') { if (popFor) closePop(); else if (drawerP) closeDrawer(); else if (query) { query = ''; $('#q').value = ''; $('#q').blur(); render(); } return; }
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

// ------------------------------------------------------------------ window dragging
const wide = () => matchMedia('(min-width:901px)').matches;
let drag = null;
function placeWin(w, x, y) {
  x = clamp(x, 4, Math.max(4, innerWidth - w.offsetWidth - 4)); y = clamp(y, 4, Math.max(4, innerHeight - w.offsetHeight - 4));
  w.style.left = x + 'px'; w.style.top = y + 'px'; w.style.right = 'auto'; w.style.bottom = 'auto'; return [x, y];
}
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.drag');
  if (!h || !wide() || e.button !== 0 || !CUR) return;
  if (e.target.closest('button,input,label,textarea') && h.id !== 'wm') return;
  const w = h.closest('.win'); if (!w) return;
  const r = w.getBoundingClientRect();
  drag = { w, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
  w.classList.add('dragging', 'moved'); placeWin(w, r.left, r.top); closePop();
  try { h.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
});
document.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = placeWin(drag.w, e.clientX - drag.dx, e.clientY - drag.dy); drag.x = x; drag.y = y; });
const endDrag = () => { if (!drag) return; drag.w.classList.remove('dragging'); if (drag.x !== undefined) { POS[drag.w.dataset.win] = [drag.x, drag.y]; store.set('pos', POS); } drag = null; };
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
window.addEventListener('resize', () => {
  closePop(); if (!wide()) return;
  for (const w of $$('.win.moved')) placeWin(w, parseFloat(w.style.left) || 0, parseFloat(w.style.top) || 0);
  movePill(); placeSeg();
});
body.addEventListener('scroll', closePop, { passive: true });

// ------------------------------------------------------------------ live loops
let frames = 0, fpsT = performance.now(), fps = 60, ping = 24, lastSec = 0;
function tickWM() {
  const now = new Date(), t = $('[data-time]'), f = $('[data-fps]'), p = $('[data-ping]'), m = $('[data-wmmu]');
  if (t) t.textContent = `${pl2(now.getHours())}:${pl2(now.getMinutes())}:${pl2(now.getSeconds())}`;
  if (f) f.textContent = fps; if (p) p.textContent = ping;
  if (m) m.textContent = MU.id ? MU.title.slice(0, 22) : '—';
}
function loop(ts) {
  frames++;
  if (ts - fpsT >= 500) { fps = Math.round(frames * 1000 / (ts - fpsT)); frames = 0; fpsT = ts; }
  const sec = Math.floor(ts / 1000);
  if (sec !== lastSec) { lastSec = sec; ping = clamp(ping + Math.round(Math.random() * 6 - 3), 14, 48); tickWM(); }
  try { musicFrame(ts); } catch (e) { /* keep the loop alive */ }
  requestAnimationFrame(loop);
}
setInterval(() => {
  for (const p of PL) {
    p.d = clamp(p.d + Math.round(Math.random() * 4 - 2), 3, 160);
    if (p.t === 'e' && Math.random() < .18) p.hp = Math.max(0, p.hp - Math.round(Math.random() * 25));
    if (p.hp <= 0 && Math.random() < .4) p.hp = 100;
  }
  for (const r of $$('.pr')) { const p = PN[r.dataset.p], i = $('.hp i', r); i.style.width = p.hp + '%'; i.style.background = hpCol(p.hp); $('.ds', r).textContent = p.d + ' m'; }
  if (S.esp && CUR) { $('#esp').innerHTML = espSVG(SE, 1600, 900, 17); drawPreview(); }
}, 1600);
setInterval(spPoll, 1500);

// ------------------------------------------------------------------ start
let pendingMusic = false;
$('#wlogo').innerHTML = LOGO; $('#mlogo').innerHTML = LOGO;
$('#kbic').innerHTML = ic('keyboard'); $('#sic').innerHTML = ic('search'); $('#close').innerHTML = ic('x'); $('#thBtn').innerHTML = ic('palette');
$('#logout').innerHTML = `${ic('log-out')}<span class="tx">Sign out</span>`;
applyTheme();
(async () => {
  if (await spCallback()) pendingMusic = true;
  const s = SESS.get(), a = s && ACC.find(x => x.u === s.u);
  if (a) { enterApp(a.u, false); }
  else { SESS.clear(); document.body.classList.add('locked'); login.hidden = false; renderLogin(); applyScene(); }
  requestAnimationFrame(loop);
})();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { movePill(); placeSeg(); });
}
