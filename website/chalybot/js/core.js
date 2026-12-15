/* ChalyBot: rdzeń strony. Funkcje pomocnicze, wygląd (motywy), logowanie, powiadomienia, routing.
   Pliki js/*.js to zwykłe skrypty: współdzielą globalne stałe i funkcje, więc kolejność w index.html ma znaczenie. */

/* ---------- pomocnicze ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* wyszukiwanie bez polskich znaków i odmiany: „prowizja” trafi w „Prowizje”, „zrodlo” w „Źródło” */
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const qWords = q => norm(q).split(/\s+/).filter(Boolean).map(w => w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
const fuzzy = (q, text) => { const ws = qWords(q), t = norm(text); return ws.every(w => t.includes(w)); };
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const hyd = (r = document) => $$('i[data-i]', r).forEach(e => { if (!e.firstChild) e.innerHTML = ic(e.dataset.i); });
const store = {
  get(k, d) { try { const v = localStorage.getItem('chaly.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('chaly.' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('chaly.' + k); } catch (e) {} },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith('chaly.')); } catch (e) { return []; } }
};
const clone = o => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fmt = n => Number(n).toLocaleString('pl-PL');
const money = n => Number(n).toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' zł';
const plural = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c;
const opts = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const optsKV = (list, v) => list.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
const hhmm = t => new Date(t || Date.now()).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
const fdate = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
const fdt = t => new Date(t).toLocaleString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dateIn = n => { const d = new Date(); return fdate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
const DAY = 864e5;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const rnd = n => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'przed chwilą';
  if (m < 60) return m + ' min temu';
  if (m < 1440) return Math.round(m / 60) + ' h temu';
  if (m < 2880) return 'wczoraj';
  return new Date(ts).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
}

/* ---------- dane pochodne ---------- */
const MOD = Object.fromEntries(MODULES.map(m => [m.id, m]));
const CATN = Object.fromEntries(CATS.map(c => [c.id, c.name]));
const ALLCMDS = [...MODULES.flatMap(m => m.commands.map(c => ({ c: c[0], d: c[1], p: c[2], m: m.id }))), ...CORE_COMMANDS.map(c => ({ c: c[0], d: c[1], p: c[2], m: 'core' }))];
const TR = { free: 0, premium: 1, business: 2 };
const PLAN_ACC = { free: 'darmową', premium: 'Premium', business: 'Business' };
const PERN = { m: 'Miesięcznie', y: 'Rocznie', l: 'Dożywotnio' };
const PERS = { m: 'miesiąc', y: 'rok', l: 'bez terminu' };
const PLAN = id => PLANS.find(p => p.id === id);
const SRV = id => SAMPLE.servers.find(s => s.id === id) || SAMPLE.servers[0];
const fieldOf = (mod, k) => (SETTINGS[mod] || []).flatMap(g => g[2]).find(f => f.k === k);
const PAIRS = fieldOf('exchange', 'pairs').d.map(p => [p.f, p.to, p.fee]);
const tierTag = t => `<span class="tier ${TIERS[t].cls}">${t !== 'free' ? ic('crown') : ''}${TIERS[t].name}</span>`;
const BOTSVG = '<svg viewBox="20 20 990 940" fill="currentColor" stroke="currentColor"><use href="#bot"/></svg>';
const PREVIEW = !CONFIG.apiUrl;
const PREVIEW_NOTE = `<span class="demo-note">${ic('info')}Tryb podglądu: dane zapisują się tylko w tej przeglądarce</span>`;

/* serwery dodane w podglądzie i licencje */
let ADDED = store.get('added', []);
const hasBot = s => !s.nobot || ADDED.includes(s.id);
let LIC = store.get('licenses', null);
if (!LIC) {
  LIC = SAMPLE.licenses.map(l => ({ key: l.key, plan: l.plan, period: l.period, servers: l.servers.slice(), created: Date.now() - (30 - Math.min(l.days, 29)) * DAY, exp: Date.now() + l.days * DAY, sample: true, auto: true }));
  store.set('licenses', LIC);
}
const saveLic = () => store.set('licenses', LIC);
const licActive = l => l.exp === null || l.exp > Date.now();
function licOf(srvId) {
  return LIC.filter(l => licActive(l) && l.servers.includes(srvId)).sort((a, b) => TR[b.plan] - TR[a.plan])[0] || null;
}
const planOf = srvId => (licOf(srvId) || { plan: 'free' }).plan;
const newKey = plan => 'CHALY-' + (plan === 'business' ? 'B' : 'P') + rnd(3) + '-' + rnd(4) + '-' + rnd(4);
const keyMask = k => k.slice(0, 6) + '••••-••••-' + k.slice(-4);

/* ---------- toasty, kopiowanie, API ---------- */
function toast(text, icon = 'circle-check-big', action) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = ic(icon) + '<span></span>';
  el.children[1].textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tbtn'; b.textContent = action[0];
    b.addEventListener('click', () => { action[1](); el.remove(); });
    el.append(b);
  }
  $('#toasts').append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, action ? 6000 : 3400);
}
async function copy(text, label) {
  try { await navigator.clipboard.writeText(text); toast(label || 'Skopiowano: ' + text, 'copy'); }
  catch (e) { toast('Nie udało się skopiować. Zaznacz tekst ręcznie.', 'info'); }
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const apiBase = () => CONFIG.apiUrl.replace(/\/$/, '');
async function api(path, body, method = 'POST') {
  if (!CONFIG.apiUrl) return null;
  const r = await fetch(apiBase() + path, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json().catch(() => ({}));
}

/* ---------- okno modalne i potwierdzenia ---------- */
let lastFocus = null;
function openModal(html, size = '') {
  lastFocus = document.activeElement;
  $('#mBody').innerHTML = html;
  $('#modal .m-box').className = 'm-box ' + size;
  $('#modal').hidden = false;
  document.body.style.overflow = 'hidden';
  const f = $('#mBody [autofocus]') || $('#modal .m-x');
  f.focus();
}
function closeModal() {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
}
/* ask({title, text, ok, icon, danger, type: 'USUŃ', onOk}) */
function ask(o) {
  openModal(`<div class="mh"><span class="ib ${o.danger ? 'bad' : ''}">${ic(o.icon || (o.danger ? 'triangle-alert' : 'circle-help'))}</span><div><h2 id="mTitle">${o.title}</h2></div></div>
    <p class="lead">${o.text}</p>
    ${o.type ? `<label class="fld" style="margin-top:18px"><span>Wpisz <b class="mono">${o.type}</b>, żeby potwierdzić</span><input class="in mono" id="askIn" autocomplete="off" autofocus></label>` : ''}
    <div class="mfoot"><button type="button" class="btn ${o.danger ? 'bad' : 'y'}" id="askOk" ${o.type ? 'disabled' : ''}>${o.ok || 'Potwierdź'}</button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`, 'sm');
  const ok = $('#askOk');
  if (o.type) $('#askIn').addEventListener('input', e => { ok.disabled = e.target.value.trim().toUpperCase() !== o.type; });
  ok.addEventListener('click', () => { closeModal(); o.onOk(); });
  if (!o.type) ok.focus();
}

/* ---------- wygląd strony: motyw, akcent, ruch, gęstość, rozmiar tekstu ---------- */
const SKINS = [['dark', 'Grafit', 'moon', 'Barwy logo: grafit i żółć'], ['black', 'Czarny', 'contrast', 'Głęboka czerń, dobra na OLED'], ['light', 'Jasny', 'sun', 'Jasne tło i ciemny tekst'], ['system', 'Systemowy', 'monitor', 'Jak w ustawieniach urządzenia']];
const ACCENTS = [['#F5C518', 'Żółty ChalyBot'], ['#FF9F1C', 'Pomarańczowy'], ['#3DD68C', 'Miętowy'], ['#4FC3F7', 'Błękitny'], ['#B794FF', 'Fioletowy'], ['#FF7AA2', 'Różowy']];
const UIDEF = { skin: 'dark', accent: '#F5C518', motion: 'auto', density: 'normal', font: 'm', glow: true };
let UI = Object.assign({}, UIDEF, store.get('ui', {}));
let reduce = false;
const mqLight = matchMedia('(prefers-color-scheme: light)');
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const skinNow = () => UI.skin === 'system' ? (mqLight.matches ? 'light' : 'dark') : UI.skin;
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
function applyUI() {
  const h = document.documentElement, s = skinNow();
  h.dataset.skin = s;
  h.dataset.density = UI.density;
  h.dataset.font = UI.font;
  reduce = UI.motion === 'off' || (UI.motion === 'auto' && mqReduce.matches);
  h.classList.toggle('no-motion', reduce);
  h.classList.toggle('no-glow', !UI.glow);
  h.style.setProperty('--y', UI.accent);
  h.style.setProperty('--yrgb', hexRgb(UI.accent).join(' '));
  h.style.setProperty('--y2', mixHex(UI.accent, '#ffffff', .28));
  h.style.setProperty('--yd', mixHex(UI.accent, '#000000', .42));
  const m = $('meta[name=theme-color]'); if (m) m.content = s === 'light' ? '#F6F5F1' : s === 'black' ? '#000000' : '#17181C';
}
function setUI(patch, from) {
  const before = skinNow();
  Object.assign(UI, patch);
  store.set('ui', UI);
  const h = document.documentElement;
  if (skinNow() !== before && document.startViewTransition && !reduce) {
    let x = innerWidth - 60, y = 30;
    if (from && from.getBoundingClientRect) { const r = from.getBoundingClientRect(); if (r.width) { x = r.left + r.width / 2; y = r.top + r.height / 2; } }
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    h.classList.add('vt-skin');
    const vt = document.startViewTransition(applyUI);
    vt.ready.then(() => h.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.finally(() => h.classList.remove('vt-skin'));
  } else applyUI();
  renderSkinPop();
  if (cur === 'konto' && typeof renderKonto === 'function') renderKonto(false);
}
mqLight.addEventListener('change', () => { if (UI.skin === 'system') applyUI(); });
mqReduce.addEventListener('change', applyUI);
function skinCards(attr) {
  return SKINS.map(([k, n, i, d]) => `<button type="button" class="skin s-${k} ${UI.skin === k ? 'on' : ''}" ${attr}="${k}" aria-pressed="${UI.skin === k}"><span class="sk-prev" aria-hidden="true"><i></i><i></i><i></i></span><span class="sk-t">${ic(i)}<b>${n}</b></span><small>${d}</small></button>`).join('');
}
function accentDots(attr) {
  return ACCENTS.map(([c, n]) => `<button type="button" class="acc ${UI.accent === c ? 'on' : ''}" ${attr}="${c}" style="--c:${c}" aria-label="Akcent: ${n}" aria-pressed="${UI.accent === c}" title="${n}"></button>`).join('');
}
function renderSkinPop() {
  const p = $('#skinPop'); if (!p) return;
  p.innerHTML = `<p class="pop-h">Motyw strony</p><div class="skins mini">${skinCards('data-skin-set')}</div><p class="pop-h">Kolor akcentu</p><div class="accs">${accentDots('data-acc-set')}</div><a class="pop-more" href="#konto-wyglad">${ic('sliders-horizontal')}Więcej ustawień wyglądu</a>`;
  const b = $('#skinBtn'); if (b) b.innerHTML = ic(SKINS.find(s => s[0] === UI.skin)[2]);
}

/* ---------- logowanie przez Discorda ---------- */
let AUTH = store.get('auth', null);
const AVC = ['#F5C518', '#5B9BFF', '#3DD68C', '#FF8A65', '#B794FF', '#FF7AA2'];
function openLogin(next) {
  if (CONFIG.apiUrl) { location.href = apiBase() + '/auth/discord?next=' + encodeURIComponent(next || location.hash || '#panel'); return; }
  const last = store.get('lastName', 'Kuba');
  openModal(`<div class="login">
    <div class="lg-top"><span class="lg-bot">${BOTSVG}</span><span class="lg-dots"><i></i><i></i><i></i></span><span class="lg-dc">${ic('messages-square')}</span></div>
    <h2 id="mTitle">Zaloguj się przez Discorda</h2>
    <p class="mut">Nie zakładasz konta i nie podajesz nam hasła. Discord zapyta, czy ChalyBot może zobaczyć kilka informacji o Tobie.</p>
    <div class="scopes"><div><p class="ok">${ic('check')}ChalyBot zobaczy</p><ul><li>Nick i avatar</li><li>Serwery, którymi zarządzasz</li></ul></div><div><p class="no">${ic('x')}Nie zobaczy</p><ul><li>Hasła i e-maila</li><li>Wiadomości prywatnych</li></ul></div></div>
    <div class="lg-prev">${ic('info')}<div><b>Tryb podglądu</b><p>API bota nie jest podłączone, więc logujesz się na konto demo. Wszystko zapisuje się tylko w tej przeglądarce.</p>
      <label class="fld"><span>Nazwa konta demo</span><input class="in" id="lgName" value="${esc(last)}" maxlength="24" autocomplete="off" autofocus></label></div></div>
    <button type="button" class="btn dcb lg full" id="lgGo">${ic('log-in')}<span>Kontynuuj z Discordem</span></button>
    <p class="lg-foot">Logując się, akceptujesz regulamin ChalyBota. Wylogujesz się w każdej chwili w Konto → Bezpieczeństwo.</p></div>`, 'sm');
  const go = $('#lgGo'), inp = $('#lgName');
  const run = () => {
    const name = (inp.value.trim() || 'Kuba').slice(0, 24);
    go.disabled = true; go.classList.add('busy'); go.lastChild.textContent = 'Łączenie z Discordem…';
    setTimeout(() => login(name, next), reduce ? 150 : 900);
  };
  go.addEventListener('click', run);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
}
function login(name, next) {
  store.set('lastName', name);
  const first = !store.get('wasLogged', false);
  AUTH = { name, handle: name.toLowerCase().replace(/[^a-z0-9_.]/g, '') || 'kuba', id: '7' + Array.from({ length: 17 }, () => Math.floor(Math.random() * 10)).join(''), color: AVC[name.length % AVC.length], since: Date.now(),
    sessions: [{ id: 'cur', dev: 'Ta przeglądarka', ico: 'laptop', where: 'Polska', t: Date.now(), cur: true }, { id: uid(), dev: 'Discord na telefonie', ico: 'smartphone', where: 'Polska', t: Date.now() - 2 * DAY, sample: true }] };
  store.set('auth', AUTH);
  store.set('wasLogged', true);
  closeModal();
  renderAcct();
  toast('Zalogowano jako ' + name, 'log-in');
  if (first) notify('party-popper', 'Witaj w ChalyBocie, ' + name + '!', 'Zacznij od panelu: wybierz serwer i włącz moduły. Wygląd strony zmienisz w Konto → Wygląd.', '#panel');
  if (typeof onAuthChange === 'function') onAuthChange();
  if (next) nav(next); else route();
}
function logout(everywhere) {
  AUTH = null;
  store.set('auth', null);
  renderAcct();
  toast(everywhere ? 'Wylogowano ze wszystkich urządzeń' : 'Wylogowano', 'log-out');
  if (typeof onAuthChange === 'function') onAuthChange();
  route();
}
const avHTML = (cls = '') => AUTH ? `<span class="av ${cls}" style="--ac:${AUTH.color}">${esc(AUTH.name[0].toUpperCase())}</span>` : '';
function renderAcct() {
  const box = $('#acct');
  if (!AUTH) {
    box.innerHTML = `<button type="button" class="btn ghost sm" data-login>${ic('log-in')}<span class="hide-m">Zaloguj</span></button>`;
    $('#acctPop').innerHTML = '';
    return;
  }
  box.innerHTML = `<button type="button" class="acc-btn" data-pop="acctPop" aria-haspopup="true" aria-expanded="false" aria-label="Konto: ${esc(AUTH.name)}">${avHTML()}<span class="nm hide-m">${esc(AUTH.name)}</span>${ic('chevron-down', 'hide-m')}</button>`;
  const owned = LIC.filter(licActive).length;
  $('#acctPop').innerHTML = `<div class="ap-h">${avHTML('lg')}<div><b>${esc(AUTH.name)}</b><small>@${esc(AUTH.handle)} · ${owned} ${plural(owned, 'aktywna licencja', 'aktywne licencje', 'aktywnych licencji')}</small></div></div>
    <a href="#panel" class="pi">${ic('layout-dashboard')}Moje serwery</a>
    <a href="#konto" class="pi">${ic('user-cog')}Konto</a>
    <a href="#konto-licencje" class="pi">${ic('key-round')}Licencje</a>
    <a href="#konto-zamowienia" class="pi">${ic('receipt')}Zamówienia</a>
    <a href="#konto-wyglad" class="pi">${ic('palette')}Wygląd strony</a>
    <a href="#profil" class="pi">${ic('id-card')}Profil gracza</a>
    <button type="button" class="pi bad" data-logout>${ic('log-out')}Wyloguj</button>`;
}
function gateHTML(v) {
  const t = { panel: ['layout-dashboard', 'Zaloguj się do panelu', 'Panel pokaże serwery, którymi zarządzasz. Włączysz w nim moduły, ustawisz kanały i role oraz zobaczysz statystyki.'], konto: ['user-cog', 'Zaloguj się do konta', 'W koncie są Twoje licencje, zamówienia, powiadomienia i ustawienia wyglądu strony.'] }[v];
  return `<div class="gate-in"><span class="gate-ic">${ic(t[0])}</span><h1>${t[1]}</h1><p class="lead">${t[2]}</p><div class="cta"><button type="button" class="btn dcb lg" data-login="${v}">${ic('log-in')}Kontynuuj z Discordem</button><a class="btn ghost lg" href="#docs-panel">${ic('book-open')}Jak działa panel</a></div>${PREVIEW ? `<p class="mut" style="font-size:14px">Tryb podglądu: logowanie tworzy konto demo w tej przeglądarce.</p>` : ''}</div>`;
}

/* ---------- powiadomienia ---------- */
let NOTIFS = store.get('notifs', []);
const NPREF_DEF = { tickets: true, licenses: true, panel: true, news: false, sound: false };
let actx = null;
function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880, actx.currentTime); o.frequency.setValueAtTime(1320, actx.currentTime + .08);
    g.gain.setValueAtTime(.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(.12, actx.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .25);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .26);
  } catch (e) {}
}
function notify(icon, title, text, href, cat) {
  const np = Object.assign({}, NPREF_DEF, store.get('nprefs', {}));
  if (cat && np[cat] === false) return;
  if (np.sound) beep();
  NOTIFS.unshift({ id: uid(), icon, title, text, href: href || '', t: Date.now(), read: false });
  NOTIFS = NOTIFS.slice(0, 30);
  store.set('notifs', NOTIFS);
  renderBell(true);
}
function renderBell(ring) {
  const n = NOTIFS.filter(x => !x.read).length, b = $('#bellBtn');
  $('#bellN').textContent = n > 9 ? '9+' : n;
  $('#bellN').hidden = !n;
  b.setAttribute('aria-label', n ? `Powiadomienia: ${n} nowe` : 'Powiadomienia');
  if (ring && !reduce) { b.classList.remove('ding'); void b.offsetWidth; b.classList.add('ding'); }
  $('#bellPop').innerHTML = `<div class="pop-row"><p class="pop-h">Powiadomienia</p>${n ? '<button type="button" class="lnk" data-nread>Oznacz jako przeczytane</button>' : ''}</div>
    ${NOTIFS.length ? `<ul class="nlist">${NOTIFS.slice(0, 8).map(x => `<li class="${x.read ? '' : 'new'}"><button type="button" data-nopen="${x.id}"><span class="ib">${ic(x.icon)}</span><span class="nt"><b>${esc(x.title)}</b><small>${esc(x.text)}</small><em>${ago(x.t)}</em></span></button></li>`).join('')}</ul>` : `<div class="nempty">${ic('bell')}<p>Brak powiadomień. Pojawią się tu odpowiedzi w ticketach, zakupy i zmiany w panelu.</p></div>`}
    <a class="pop-more" href="#konto-powiadomienia">${ic('settings')}Ustawienia powiadomień</a>`;
}

/* ---------- dymki (popovery) w nawigacji ---------- */
function closePops(except) {
  $$('.pop.open').forEach(p => { if (p.id !== except) { p.classList.remove('open'); const b = $(`[data-pop="${p.id}"]`); if (b) b.setAttribute('aria-expanded', 'false'); } });
}
function togglePop(btn) {
  const p = document.getElementById(btn.dataset.pop); if (!p) return;
  const open = !p.classList.contains('open');
  closePops(p.id);
  p.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open);
  if (open && p.id === 'bellPop') renderBell();
}

/* ---------- routing z płynnymi przejściami ---------- */
const VIEWS = ['start', 'moduly', 'komendy', 'docs', 'kreator', 'panel', 'profil', 'licencje', 'zakup', 'wsparcie', 'konto'];
const TITLES = { start: 'Start', moduly: 'Moduły', komendy: 'Komendy', docs: 'Dokumentacja', kreator: 'Kreator wiadomości', panel: 'Panel', profil: 'Profil gracza', licencje: 'Licencje', zakup: 'Zakup licencji', wsparcie: 'Wsparcie', konto: 'Konto' };
const VICON = { start: 'bot', moduly: 'layout-grid', komendy: 'terminal', docs: 'book-open', kreator: 'layout-template', panel: 'layout-dashboard', profil: 'id-card', licencje: 'key-round', zakup: 'shopping-cart', wsparcie: 'life-buoy', konto: 'user-cog' };
const GATED = { panel: 1, konto: 1 };
const NAVGROUP = { moduly: 'bot', komendy: 'bot', docs: 'bot', profil: 'bot', zakup: 'licencje', konto: '' };
const rendered = {};
let cur = null, curArg = '', pend = null, barT = 0;
function nav(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
function parseHash() {
  let h = location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch (e) {}
  if (VIEWS.includes(h)) return [h, ''];
  const i = h.indexOf('-');
  if (i > 0 && VIEWS.includes(h.slice(0, i))) return [h.slice(0, i), h.slice(i + 1)];
  return ['start', ''];
}
function route() {
  const [v, arg] = parseHash();
  const bar = $('#bar');
  bar.style.transition = 'none'; bar.className = ''; void bar.offsetWidth; bar.style.transition = ''; bar.className = 'go';
  clearTimeout(barT); barT = setTimeout(() => { bar.className = 'done'; }, 380);
  closeMenu(); closePops();
  if (v !== cur && cur !== null && document.startViewTransition && !reduce) {
    document.startViewTransition(() => showView(v, arg));
  } else showView(v, arg);
}
function showView(v, arg) {
  const changed = v !== cur;
  if (changed) {
    $$('.view').forEach(s => s.classList.toggle('on', s.dataset.view === v));
    const g = NAVGROUP[v] ?? v;
    $$('[data-nav]').forEach(a => { const on = a.dataset.nav === v || a.dataset.nav === g; a.classList.toggle('on', on); a.toggleAttribute('aria-current', a.dataset.nav === v); });
    document.title = v === 'start' ? 'ChalyBot · bot do Discorda' : TITLES[v] + ' · ChalyBot';
  }
  const sec = $('#v-' + v), gated = GATED[v] && !AUTH;
  sec.classList.toggle('gated', !!gated);
  if (gated) $('.gate', sec).innerHTML = gateHTML(v);
  else {
    if (!rendered[v]) { if (INIT[v]) INIT[v](arg); rendered[v] = 1; }
    if (SHOW[v]) SHOW[v](arg, changed);
  }
  cur = v; curArg = arg;
  if (pend) { const el = document.getElementById(pend); pend = null; setTimeout(() => el && el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 80); }
  else if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
}
function closeMenu() { const l = $('#links'); if (l) { l.classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); } }

/* ---------- wspólne fragmenty ---------- */
function modCard(m, i = 0) {
  const n = (SETTINGS[m.id] || []).reduce((a, g) => a + g[2].length, 0);
  return `<button type="button" class="mod spot" data-mod="${m.id}" style="animation-delay:${i * 30}ms">
    <span class="top"><span class="ib">${ic(m.icon)}</span>${tierTag(m.tier)}</span>
    <span class="nm">${m.name}</span><span class="ds">${m.short}</span>
    <span class="meta"><span>${m.commands.length} ${plural(m.commands.length, 'komenda', 'komendy', 'komend')} · ${n} ${plural(n, 'ustawienie', 'ustawienia', 'ustawień')}</span><span>Szczegóły${ic('arrow-right')}</span></span></button>`;
}
function faqHTML(list) {
  return list.map(([q, a]) => `<details><summary>${q}${ic('plus')}</summary><p>${a}</p></details>`).join('');
}
const total = (pl, p) => p === 'y' ? +(pl.price.y * 12).toFixed(2) : pl.price[p];
function planHTML(pl, p) {
  const v = pl.price[p], free = v === 0;
  const unit = free ? 'na zawsze' : p === 'l' ? 'jednorazowo' : '/ mies.';
  const sub = free ? 'Bez karty i bez limitu czasu' : p === 'y' ? money(total(pl, 'y')) + ' płatne raz w roku' : p === 'l' ? 'Płacisz raz, licencja nie wygasa' : 'Płatne co miesiąc, anulujesz kiedy chcesz';
  return `<article class="plan spot ${pl.popular ? 'hot' : ''}">${pl.popular ? '<span class="badge">Najczęściej wybierana</span>' : ''}
    <h3>${ic(free ? 'zap' : 'crown')}${pl.name}</h3><p class="desc">${pl.desc}</p>
    <div class="price"><b>${free ? '0 zł' : money(v)}</b><span>${unit}</span><small>${sub}</small></div>
    <ul>${pl.points.map(x => `<li>${ic('check')}<span>${x}</span></li>`).join('')}</ul>
    ${free ? `<a class="btn ghost full" href="${esc(CONFIG.inviteUrl)}" target="_blank" rel="noopener">${ic('user-plus')}Dodaj za darmo</a>` : `<button class="btn ${pl.popular ? 'y' : 'ghost'} full" type="button" data-buy="${pl.id}" data-per="${p}">${ic('shopping-cart')}Kup ${pl.name}</button>`}
  </article>`;
}
function openModule(id) {
  const m = MOD[id]; if (!m) return;
  const groups = SETTINGS[m.id] || [];
  const n = groups.reduce((a, g) => a + g[2].length, 0);
  openModal(`<div class="mh"><span class="ib">${ic(m.icon)}</span><div><h2 id="mTitle">${m.name}</h2>${tierTag(m.tier)} <span class="mut">· ${CATN[m.cat]}</span></div></div>
    <p class="lead">${m.short}</p>
    ${m.limit ? `<p class="limit">${ic('info')}<span>${m.limit}</span></p>` : ''}
    <div class="msec"><h3>Funkcje</h3><ul class="flist">${m.features.map(f => `<li>${ic('check')}<span>${f}</span></li>`).join('')}</ul></div>
    <div class="msec"><h3>Ustawienia w panelu (${n})</h3><div class="mgroups">${groups.map(g => `<div>${ic(g[1])}<b>${g[0]}</b><small>${g[2].map(f => f.l).join(' · ')}</small></div>`).join('')}</div></div>
    <div class="msec"><h3>Komendy</h3><div class="mcmds">${m.commands.map(c => `<div><button type="button" class="cmd" data-copy="${esc(c[0])}">${esc(c[0])}${ic('copy')}</button><span>${c[1]} · ${c[2]}</span></div>`).join('')}</div></div>
    <div class="mfoot"><button type="button" class="btn y" data-goto-mod="${m.id}">${ic('sliders-horizontal')}Ustaw w panelu</button><a class="btn ghost" href="#docs-${m.id}" data-close>${ic('book-open')}Dokumentacja</a>${m.tier !== 'free' ? `<a class="btn ghost" href="#zakup-${m.tier}" data-close>${ic('crown')}Kup ${TIERS[m.tier].name}</a>` : ''}</div>`, 'lg');
}
function gotoPanel(sec) { nav('panel-' + sec); }
