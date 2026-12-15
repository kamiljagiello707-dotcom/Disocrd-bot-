/* ChalyBot: logika strony (routing, panel, profil, tickety, licencje, symulator Discorda) */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const hyd = (r = document) => $$('i[data-i]', r).forEach(e => { if (!e.firstChild) e.innerHTML = ic(e.dataset.i); });
const store = {
  get(k, d) { try { const v = localStorage.getItem('chaly.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('chaly.' + k, JSON.stringify(v)); } catch (e) {} }
};
const clone = o => JSON.parse(JSON.stringify(o));
const fmt = n => Number(n).toLocaleString('pl-PL');
const money = n => Number(n).toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' zł';
const plural = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c;
const opts = (list, v) => list.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const hhmm = t => new Date(t || Date.now()).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
const dateIn = n => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }); };
const MOD = Object.fromEntries(MODULES.map(m => [m.id, m]));
const CATN = Object.fromEntries(CATS.map(c => [c.id, c.name]));
const ALLCMDS = [...MODULES.flatMap(m => m.commands.map(c => ({ c: c[0], d: c[1], p: c[2], m: m.id }))), ...CORE_COMMANDS.map(c => ({ c: c[0], d: c[1], p: c[2], m: 'core' }))];
const TR = { free: 0, premium: 1, business: 2 };
const PLAN_ACC = { free: 'darmową', premium: 'Premium', business: 'Business' };
const PERN = { m: 'Miesięcznie', y: 'Rocznie', l: 'Dożywotnio' };
const SRV = id => SAMPLE.servers.find(s => s.id === id) || SAMPLE.servers[0];
const planOf = id => (store.get('lic.' + id, null) || {}).plan || SRV(id).plan;
const tierTag = t => `<span class="tier ${TIERS[t].cls}">${t !== 'free' ? ic('crown') : ''}${TIERS[t].name}</span>`;
const BOTSVG = '<svg viewBox="20 20 990 940" fill="currentColor" stroke="currentColor"><use href="#bot"/></svg>';
const PAIRS = [['BLIK', 'PayPal', 8], ['PayPal', 'BLIK', 10], ['PSC', 'BLIK', 18], ['BLIK', 'USDT', 5], ['Revolut', 'BLIK', 4], ['BTC', 'BLIK', 6]];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- toasty, kopiowanie, API ---------- */
function toast(text, icon = 'circle-check-big') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = ic(icon) + '<span></span>';
  el.lastChild.textContent = text;
  $('#toasts').append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3400);
}
async function copy(text, label) {
  try { await navigator.clipboard.writeText(text); toast(label || 'Skopiowano: ' + text, 'copy'); }
  catch (e) { toast('Nie udało się skopiować. Zaznacz tekst ręcznie.', 'info'); }
}
async function api(path, body, method = 'POST') {
  if (!CONFIG.apiUrl) return null;
  const r = await fetch(CONFIG.apiUrl.replace(/\/$/, '') + path, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json().catch(() => ({}));
}

/* ---------- modal ---------- */
let lastFocus = null;
function openModal(html) {
  lastFocus = document.activeElement;
  $('#mBody').innerHTML = html;
  $('#modal').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#modal .m-x').focus();
}
function closeModal() {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

/* ---------- routing z przejściami ---------- */
const VIEWS = ['start', 'moduly', 'komendy', 'panel', 'profil', 'licencje', 'wsparcie'];
const TITLES = { start: 'Start', moduly: 'Moduły', komendy: 'Komendy', panel: 'Panel', profil: 'Profil gracza', licencje: 'Licencje', wsparcie: 'Wsparcie' };
const VICON = { start: 'bot', moduly: 'layout-grid', komendy: 'terminal', panel: 'layout-dashboard', profil: 'user', licencje: 'key-round', wsparcie: 'life-buoy' };
const rendered = {};
let cur = null, pend = null, barT = 0;
function nav(v) { if (location.hash === '#' + v) route(); else location.hash = v; }
function route() {
  const h = location.hash.slice(1);
  const v = VIEWS.includes(h) ? h : 'start';
  const bar = $('#bar');
  bar.style.transition = 'none'; bar.className = ''; void bar.offsetWidth; bar.style.transition = ''; bar.className = 'go';
  clearTimeout(barT); barT = setTimeout(() => { bar.className = 'done'; }, 380);
  if (v !== cur) {
    $$('.view').forEach(s => s.classList.toggle('on', s.dataset.view === v));
    $$('[data-nav]').forEach(a => { a.classList.toggle('on', a.dataset.nav === v); a.toggleAttribute('aria-current', a.dataset.nav === v); });
    if (!rendered[v]) { INIT[v](); rendered[v] = 1; }
    cur = v;
    document.title = v === 'start' ? 'ChalyBot' : TITLES[v] + ' · ChalyBot';
  }
  closeMenu();
  if (pend) { const el = document.getElementById(pend); pend = null; setTimeout(() => el && el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 80); }
  else window.scrollTo({ top: 0, behavior: 'instant' });
}
function closeMenu() { $('#links').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); }

/* ---------- wspólne fragmenty ---------- */
function modCard(m, i = 0) {
  return `<button type="button" class="mod spot" data-mod="${m.id}" style="animation-delay:${i * 30}ms">
    <span class="top"><span class="ib">${ic(m.icon)}</span>${tierTag(m.tier)}</span>
    <span class="nm">${m.name}</span><span class="ds">${m.short}</span>
    <span class="meta"><span>${m.commands.length} ${plural(m.commands.length, 'komenda', 'komendy', 'komend')}</span><span>Szczegóły${ic('arrow-right')}</span></span></button>`;
}
function faqHTML(list) {
  return list.map(([q, a]) => `<details><summary>${q}${ic('plus')}</summary><p>${a}</p></details>`).join('');
}
function planHTML(pl, p) {
  const v = pl.price[p], free = v === 0;
  const unit = free ? 'na zawsze' : p === 'l' ? 'jednorazowo' : '/ mies.';
  const sub = free ? 'Bez karty i bez limitu czasu' : p === 'y' ? money(+(v * 12).toFixed(2)) + ' płatne raz w roku' : p === 'l' ? 'Płacisz raz, licencja nie wygasa' : 'Płatne co miesiąc, anulujesz kiedy chcesz';
  return `<article class="plan spot ${pl.popular ? 'pop' : ''}">${pl.popular ? '<span class="badge">Najczęściej wybierana</span>' : ''}
    <h3>${ic(free ? 'zap' : 'crown')}${pl.name}</h3><p class="desc">${pl.desc}</p>
    <div class="price"><b>${free ? '0 zł' : money(v)}</b><span>${unit}</span><small>${sub}</small></div>
    <ul>${pl.points.map(x => `<li>${ic('check')}<span>${x}</span></li>`).join('')}</ul>
    ${free ? `<a class="btn ghost full" href="${esc(CONFIG.inviteUrl)}" target="_blank" rel="noopener">${ic('user-plus')}Dodaj za darmo</a>` : `<button class="btn ${pl.popular ? 'y' : 'ghost'} full" type="button" data-buy="${pl.id}">${ic('shopping-cart')}Kup ${pl.name}</button>`}
  </article>`;
}
function openModule(id) {
  const m = MOD[id]; if (!m) return;
  openModal(`<div class="mh"><span class="ib">${ic(m.icon)}</span><div><h2 id="mTitle">${m.name}</h2>${tierTag(m.tier)} <span class="mut">· ${CATN[m.cat]}</span></div></div>
    <p class="lead">${m.short}</p>
    ${m.limit ? `<p class="limit">${ic('info')}<span>${m.limit}</span></p>` : ''}
    <div class="msec"><h3>Funkcje</h3><ul class="flist">${m.features.map(f => `<li>${ic('check')}<span>${f}</span></li>`).join('')}</ul></div>
    <div class="msec"><h3>Komendy</h3><div class="mcmds">${m.commands.map(c => `<div><button type="button" class="cmd" data-copy="${esc(c[0])}">${esc(c[0])}${ic('copy')}</button><span>${c[1]} · ${c[2]}</span></div>`).join('')}</div></div>
    <div class="mfoot"><button type="button" class="btn y" data-goto-mod="${m.id}">${ic('sliders-horizontal')}Ustaw w panelu</button>${m.tier !== 'free' ? `<a class="btn ghost" href="#licencje" data-close>${ic('crown')}Licencje</a>` : ''}<button type="button" class="btn ghost" data-close>Zamknij</button></div>`);
}
const MOD2SEC = { moderation: 'moderation', automod: 'automod', tickets: 'tickets', exchange: 'exchange', welcome: 'welcome', levels: 'levels', logs: 'logs', channels: 'channels', embeds: 'buttons', roles: 'buttons' };
function gotoPanel(sec) {
  P.sec = sec;
  nav('panel');
  if (rendered.panel) showSec(sec);
}

/* =================================================================== START */
function initStart() {
  $('#fMods').textContent = MODULES.length;
  $('#fCmds').textContent = ALLCMDS.length;
  $('#segs').innerHTML = SEGMENTS.map(s => `<article class="sg spot"><span class="ib">${ic(s.icon)}</span><h3>${s.name}</h3><p>${s.text}</p><div class="mods">${s.mods.map(id => `<button type="button" data-mod="${id}">${MOD[id].name}</button>`).join('')}</div></article>`).join('');
  $('#homeMods').innerHTML = ['tickets', 'exchange', 'shop', 'moderation', 'automod', 'levels', 'verify', 'giveaway'].map((id, i) => modCard(MOD[id], i)).join('');
  $('#steps').innerHTML = STEPS.map(s => `<li><span class="ib">${ic(s.icon)}</span><h3>${s.name}</h3><p>${s.text}</p></li>`).join('');
  $('#homePlans').innerHTML = PLANS.map(p => planHTML(p, 'm')).join('');
  $('#homeFaq').innerHTML = faqHTML([FAQ[0], FAQ[3], FAQ[4], FAQ[5], FAQ[6]]);
  $('#demoTabs').innerHTML = DEMO_TABS.map(t => `<button type="button" role="tab" data-k="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  demoStart('ticket');
}

/* ---------- symulator Discorda ---------- */
const DEMO_TABS = [['ticket', 'Ticket', 'ticket', 'centrum-pomocy'], ['exchange', 'Exchange', 'arrow-left-right', 'exchange'], ['verify', 'Weryfikacja', 'badge-check', 'weryfikacja'], ['profile', 'Profil gracza', 'user', 'ogólny']];
let demoTimers = [];
const later = (fn, ms) => demoTimers.push(setTimeout(fn, ms));
function say(body, o = {}) {
  const log = $('#dcLog');
  const el = document.createElement('div');
  el.className = 'dmsg';
  const bot = !o.user;
  el.innerHTML = `${bot ? `<div class="dav">${BOTSVG}</div>` : `<div class="dav ${o.mod ? 'mod' : 'u'}">${o.user[0]}</div>`}<div class="dm-b">${o.slash ? `<p class="slash">${ic('command')} <b>${o.slash[0]}</b> użył(a) <b>${o.slash[1]}</b></p>` : ''}${o.eph ? `<p class="eph">${ic('eye')}Tylko Ty widzisz tę wiadomość</p>` : ''}<p class="dm-n">${bot ? '<b>ChalyBot</b><span class="app">APLIKACJA</span>' : `<b class="u">${o.user}</b>`}<span class="tm">dziś o ${hhmm()}</span></p>${body}</div>`;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}
function demoStart(k) {
  demoTimers.forEach(clearTimeout); demoTimers = [];
  const t = DEMO_TABS.find(x => x[0] === k);
  $('#dcLog').innerHTML = '';
  $('#dcTitle').textContent = t[3];
  $('#dcChan').lastChild.textContent = t[3];
  $('#dcHint').textContent = 'Napisz na #' + t[3];
  $$('#demoTabs button').forEach(b => { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-selected', b.dataset.k === k); });
  $('#demo').dataset.k = k;
  DEMO[k]();
}
const capCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
function captcha() {
  const code = capCode();
  const list = [code, capCode(), capCode()].sort(() => Math.random() - .5);
  say(`<p>Który kod widzisz na obrazku?</p><div class="capt" aria-label="Kod ${code.split('').join(' ')}">${code}</div><div class="dbtns">${list.map(c => `<button type="button" class="db sec" data-d="cap" data-ok="${c === code ? 1 : 0}">${c}</button>`).join('')}</div>`, { eph: 1 });
}
const DEMO = {
  ticket() {
    say(`<div class="cv2"><p class="cv-t">Centrum pomocy</p><p>Wybierz kategorię. Otworzymy prywatny kanał, który widzisz tylko Ty i obsługa.</p><hr><select class="dsel" data-ds="tcat" aria-label="Kategoria ticketa"><option value="">Wybierz kategorię ticketa</option><option>Zamówienie</option><option>Exchange</option><option>Pomoc</option><option>Partnerstwo</option></select><p class="tm">Limit: 2 otwarte tickety na osobę</p></div>`);
  },
  exchange() {
    const M = [...new Set(PAIRS.flatMap(p => [p[0], p[1]]))];
    say(`<div class="cv2"><p class="cv-t">Kalkulator wymiany</p><p>Wybierz metody i kwotę. Wynik uwzględnia prowizję.</p><div class="calc"><label>Wysyłam<select data-dx="from">${opts(M, 'BLIK')}</select></label><label>Chcę dostać<select data-dx="to">${opts(M, 'PayPal')}</select></label><label>Kwota (zł)<input type="number" data-dx="amt" value="200" min="1" inputmode="decimal"></label></div><div class="dbtns"><button type="button" class="db pri" data-d="calc">${ic('coins')}Przelicz</button><button type="button" class="db sec" data-d="rates">${ic('list')}Tabela kursów</button></div></div>`);
  },
  verify() {
    say(`<div class="cv2"><p class="cv-t">Weryfikacja</p><p>Kliknij przycisk, żeby dostać dostęp do kanałów serwera. Konto musi mieć co najmniej 7 dni.</p><div class="dbtns"><button type="button" class="db suc" data-d="ver">${ic('badge-check')}Zweryfikuj się</button></div></div>`);
  },
  profile() {
    say(`${dcardHTML()}<div class="dbtns" style="margin-top:8px"><button type="button" class="db sec" data-d="rank">${ic('trophy')}Ranking</button><button type="button" class="db sec" data-d="badges">${ic('award')}Odznaki</button><a class="db link" href="#profil">Pełny profil${ic('external-link')}</a></div>`, { slash: ['Kuba', '/profil'] });
  }
};
const DACT = {
  claim(b) {
    b.disabled = true;
    say('<p>Przejmuję ticket. W czym mogę pomóc?</p>', { user: 'Mati', mod: 1 });
    const st = $$('#dcLog [data-tstat]').pop(); if (st) st.textContent = 'Przejęty: Mati';
  },
  add(b) { b.disabled = true; say('<p>Dodano <span class="mention">@Ola.exchange</span> do ticketa.</p>', { eph: 1 }); },
  close(b) {
    $$('button', b.closest('.cv2')).forEach(x => x.disabled = true);
    say(`<div class="cv2" style="border-left-color:#DA373C"><p class="cv-t">Ticket zamknięty</p><p>Transkrypt wysłaliśmy na <span class="chan">#logi-ticketów</span> i do Ciebie w wiadomości prywatnej.</p><hr><p>Oceń obsługę:</p><div class="dbtns">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="db sec" data-d="rate" data-n="${n}">${n}${ic('star')}</button>`).join('')}</div></div>`);
  },
  rate(b) {
    $$('button', b.parentNode).forEach(x => x.disabled = true);
    b.classList.replace('sec', 'suc');
    say(`<p>Dzięki! Ocena <b>${b.dataset.n}/5</b> trafiła na <span class="chan">#opinie</span>.</p>`, { eph: 1 });
  },
  calc(b) {
    const box = b.closest('.cv2');
    const from = $('[data-dx=from]', box).value, to = $('[data-dx=to]', box).value, amt = parseFloat($('[data-dx=amt]', box).value);
    const p = PAIRS.find(x => x[0] === from && x[1] === to);
    if (!p) return say(`<p>Para <b>${from} → ${to}</b> nie jest obsługiwana. Sprawdź tabelę kursów.</p>`, { eph: 1 });
    if (!(amt >= 20 && amt <= 5000)) return say('<p>Kwota musi być między <b>20 zł</b> a <b>5 000 zł</b>.</p>', { eph: 1 });
    const fee = +(amt * p[2] / 100).toFixed(2), get = +(amt - fee).toFixed(2);
    say(`<div class="cv2"><p class="cv-t">Wynik</p><div class="res"><div><span>Wysyłasz (${from})</span><b>${money(amt)}</b></div><div><span>Prowizja ${p[2]}%</span><b>${money(fee)}</b></div><div><span>Dostajesz (${to})</span><b>${money(get)}</b></div></div><div class="dbtns"><button type="button" class="db suc" data-d="order" data-x="${amt}|${from}|${to}|${get}">${ic('check')}Złóż zlecenie</button></div></div>`, { eph: 1 });
  },
  rates() {
    say(`<div class="cv2"><p class="cv-t">Tabela kursów</p>${PAIRS.map(p => `<p>${p[0]} → ${p[1]}: prowizja <b>${p[2]}%</b></p>`).join('')}<p class="tm">Kwota od 20 zł do 5 000 zł</p></div>`, { eph: 1 });
  },
  order(b) {
    b.disabled = true;
    const [amt, from, to, get] = b.dataset.x.split('|');
    const el = say(`<div class="cv2"><p class="cv-t">Zlecenie E-0382</p><div class="res"><div><span>Wysyłasz</span><b>${money(+amt)} ${from}</b></div><div><span>Dostajesz</span><b>${money(+get)} ${to}</b></div><div><span>Status</span><b data-ostat>Przyjęte</b></div></div><p>Szczegóły ustalisz na <span class="chan">#exchange-0382</span>.</p></div>`);
    const st = $('[data-ostat]', el);
    later(() => { st.textContent = 'W realizacji'; }, 1600);
    later(() => { st.textContent = 'Zakończone'; st.style.color = '#3DD68C'; $('.cv2', el).style.borderLeftColor = '#248046'; }, 3600);
  },
  ver(b) { b.disabled = true; captcha(); },
  cap(b) {
    const row = b.parentNode;
    if (b.dataset.ok === '1') {
      $$('button', row).forEach(x => x.disabled = true);
      b.classList.replace('sec', 'suc');
      say('<p>Gotowe! Nadano rolę <span class="mention">@Zweryfikowany</span>. Masz dostęp do wszystkich kanałów.</p>', { eph: 1 });
    } else {
      $$('button', row).forEach(x => x.disabled = true);
      b.classList.replace('sec', 'dan');
      say('<p>To nie ten kod. Spróbuj jeszcze raz.</p>', { eph: 1 });
      later(captcha, 500);
    }
  },
  rank() {
    const top = board('level').slice(0, 5);
    say(`<div class="cv2"><p class="cv-t">Ranking poziomów</p>${top.map((r, i) => `<p><b>#${i + 1}</b> ${esc(r[0])} · poziom ${r[1]}</p>`).join('')}<hr><p>Ty: <b>#${rankOf('level')}</b>, poziom ${SAMPLE.profile.level}</p></div>`, { eph: 1 });
  },
  badges() {
    say(`<div class="cv2"><p class="cv-t">Odznaki Kuby</p>${SAMPLE.profile.badges.map(b => `<p>${ic(b[0])} ${b[1]}</p>`).join('')}</div>`, { eph: 1 });
  }
};
function demoSelect(sel) {
  const v = sel.value; if (!v) return;
  sel.disabled = true;
  const ch = v.toLowerCase() + '-0143';
  say(`<p>Utworzono ticket: <span class="chan">#${ch}</span></p>`, { eph: 1 });
  later(() => {
    $('#dcTitle').textContent = ch;
    say(`<div class="cv2"><p class="cv-t">Ticket #0143 · ${v}</p><p>Cześć <span class="mention">@Ty</span>! Opisz sprawę, a obsługa zaraz się odezwie.</p><hr><div class="res"><div><span>Kategoria</span><b>${v}</b></div><div><span>Numer</span><b>#0143</b></div><div><span>Status</span><b data-tstat>Otwarty</b></div></div><p class="tm">Wybierz akcję ticketa:</p><div class="dbtns"><button type="button" class="db suc" data-d="claim">${ic('hand')}Przejmij</button><button type="button" class="db sec" data-d="add">${ic('user-plus')}Dodaj osobę</button><button type="button" class="db dan" data-d="close">${ic('lock')}Zamknij</button></div></div>`);
  }, 800);
}

/* =================================================================== MODUŁY */
let modCat = 'all';
function initModuly() {
  $('#modCats').innerHTML = CATS.map(c => `<button type="button" role="tab" class="chip ${c.id === modCat ? 'on' : ''}" data-cat="${c.id}">${c.name}<small>${c.id === 'all' ? MODULES.length : MODULES.filter(m => m.cat === c.id).length}</small></button>`).join('');
  $('#modQ').addEventListener('input', renderMods);
  $('#modCats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    modCat = b.dataset.cat;
    $$('#modCats .chip').forEach(x => x.classList.toggle('on', x === b));
    renderMods();
  });
  renderMods();
}
function renderMods() {
  const q = $('#modQ').value.trim().toLowerCase();
  const list = MODULES.filter(m => (modCat === 'all' || m.cat === modCat) && (!q || [m.name, m.short, ...m.features, ...m.commands.map(c => c[0])].join(' ').toLowerCase().includes(q)));
  $('#modGrid').innerHTML = list.map(modCard).join('');
  $('#modEmpty').hidden = list.length > 0;
}

/* =================================================================== KOMENDY */
function initKomendy() {
  $('#cmdMod').innerHTML = '<option value="">Wszystkie moduły</option>' + MODULES.map(m => `<option value="${m.id}">${m.name}</option>`).join('') + '<option value="core">Ogólne</option>';
  ['cmdQ', 'cmdMod', 'cmdPerm'].forEach(id => $('#' + id).addEventListener('input', renderCmds));
  renderCmds();
}
function renderCmds() {
  const q = $('#cmdQ').value.trim().toLowerCase(), mod = $('#cmdMod').value, perm = $('#cmdPerm').value;
  const list = ALLCMDS.filter(c => (!mod || c.m === mod) && (!perm || c.p === perm) && (!q || (c.c + ' ' + c.d).toLowerCase().includes(q)));
  $('#cmdCount').textContent = `${list.length} z ${ALLCMDS.length} komend`;
  $('#cmdTable tbody').innerHTML = list.length ? list.map(c => `<tr><td data-l="Komenda"><button type="button" class="cmd" data-copy="${esc(c.c)}">${esc(c.c)}${ic('copy')}</button></td><td data-l="Opis">${c.d}</td><td data-l="Moduł">${c.m === 'core' ? 'Ogólne' : `<button type="button" class="mlink" data-mod="${c.m}">${MOD[c.m].name}</button>`}</td><td data-l="Uprawnienia"><span class="perm">${c.p}</span></td></tr>`).join('') : '<tr><td colspan="4" class="empty">Brak komend dla tego filtra.</td></tr>';
}

/* =================================================================== LICENCJE */
let PER = 'm';
function initLicencje() {
  renderPlans();
  $('#period').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    PER = b.dataset.p;
    $$('#period button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    renderPlans();
  });
  $('#ltypes').innerHTML = LICENSE_TYPES.map(t => `<article class="lt"><i>${ic(t.icon)}</i><h3>${t.name}</h3><p>${t.text}</p></article>`).join('');
  const cell = v => v === true ? `<span class="yes">${ic('check')}<span class="sr">Tak</span></span>` : v === false ? `<span class="no">${ic('minus')}<span class="sr">Nie</span></span>` : v;
  $('#cmp').innerHTML = `<thead><tr><th>Funkcja</th><th>Darmowa</th><th class="pop">Premium</th><th>Business</th></tr></thead><tbody>${COMPARE.map(r => `<tr><td>${r[0]}</td><td>${cell(r[1])}</td><td>${cell(r[2])}</td><td>${cell(r[3])}</td></tr>`).join('')}</tbody>`;
  $('#bens').innerHTML = BENEFITS.map(b => `<article class="bn"><i>${ic(b.icon)}</i><div><h3>${b.name}</h3><p>${b.text}</p></div></article>`).join('');
  $('#actSrv').innerHTML = SAMPLE.servers.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
  $('#licFaq').innerHTML = faqHTML([FAQ[1], FAQ[2], ['Jak zapłacić?', 'Kliknij „Kup” przy planie. Utworzymy ticket z zamówieniem, a obsługa poda w nim dane do płatności wybraną metodą: BLIK, PayPal, przelew, PSC albo krypto.']]);
  const key = $('#actKey');
  key.addEventListener('input', () => {
    const v = key.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
    key.value = [v.slice(0, 5), v.slice(5, 9), v.slice(9, 13), v.slice(13, 17)].filter(Boolean).join('-');
    key.classList.remove('err');
  });
  $('#actForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#actMsg'), k = key.value, sid = $('#actSrv').value;
    if (!/^CHALY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k)) {
      key.classList.add('err'); key.focus();
      msg.className = 'msg bad'; msg.textContent = 'Klucz ma format CHALY-XXXX-XXXX-XXXX.';
      return;
    }
    try {
      const res = await api('/licenses/activate', { key: k, guild: sid });
      const plan = (res && res.plan) || (k[6] === 'B' ? 'business' : 'premium');
      const until = (res && res.until) || dateIn(30);
      store.set('lic.' + sid, { plan, key: k, until });
      msg.className = 'msg ok';
      msg.textContent = `Licencja ${TIERS[plan].name} jest aktywna na ${SRV(sid).name} do ${until}.` + (CONFIG.apiUrl ? '' : ' Tryb podglądu: zapisano tylko w tej przeglądarce.');
      toast('Licencja aktywowana', 'key-round');
      if (rendered.panel && P.srv === sid) renderPanel();
    } catch (err) {
      msg.className = 'msg bad'; msg.textContent = 'Nie udało się aktywować klucza. Sprawdź go i spróbuj ponownie.';
    }
  });
}
function renderPlans() { $('#plans').innerHTML = PLANS.map(p => planHTML(p, PER)).join(''); }
function openBuy(id) {
  const pl = PLANS.find(p => p.id === id);
  let per = PER, meth = 'BLIK';
  openModal(`<div class="mh"><span class="ib">${ic('crown')}</span><div><h2 id="mTitle">Kup ${pl.name}</h2><p class="mut">Zamówienie otworzy ticket, w którym obsługa poda dane do płatności.</p></div></div>
    <form id="buyForm" class="act" novalidate>
      <label class="fld"><span>Serwer</span><select class="in" id="bSrv">${SAMPLE.servers.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
      <p class="lbl">Okres</p><div class="seg" id="bPer">${Object.entries(PERN).map(([k, n]) => `<button type="button" data-bp="${k}" class="${k === per ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="lbl">Metoda płatności</p><div class="pick st" id="bMeth">${['BLIK', 'PayPal', 'Przelew', 'PSC', 'Krypto'].map(m => `<button type="button" data-bm="${m}" class="${m === meth ? 'on' : ''}">${m}</button>`).join('')}</div>
      <div class="sum" id="bSum"></div>
      <button class="btn y lg" type="submit">${ic('send')}Złóż zamówienie</button>
    </form>`);
  const total = () => per === 'y' ? +(pl.price.y * 12).toFixed(2) : pl.price[per];
  const sum = () => { $('#bSum').innerHTML = `<div><span>Plan</span><b>${pl.name}</b></div><div><span>Okres</span><b>${PERN[per]}</b></div><div><span>Do zapłaty</span><b class="tot">${money(total())}</b></div>`; };
  sum();
  $('#bPer').addEventListener('click', e => { const b = e.target.closest('[data-bp]'); if (!b) return; per = b.dataset.bp; $$('#bPer button').forEach(x => x.classList.toggle('on', x === b)); sum(); });
  $('#bMeth').addEventListener('click', e => { const b = e.target.closest('[data-bm]'); if (!b) return; meth = b.dataset.bm; $$('#bMeth button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#buyForm').addEventListener('submit', e => {
    e.preventDefault();
    const srv = SRV($('#bSrv').value);
    const t = createTicket({ cat: 'buy', subject: `Zakup ${pl.name}, ${PERN[per].toLowerCase()}`, desc: `Plan: ${pl.name}\nOkres: ${PERN[per]}\nSerwer: ${srv.name}\nMetoda płatności: ${meth}\nKwota: ${money(total())}`, prio: 'Normalny', nick: (store.get('tdraft', {}) || {}).nick || '', files: [] });
    closeModal();
    T.view = t.id;
    nav('wsparcie');
    if (rendered.wsparcie) renderT();
    toast(`Zamówienie przyjęte: ticket ${t.no}`, 'shopping-cart');
  });
}

/* =================================================================== PANEL */
const R = SAMPLE.roles, CH = SAMPLE.channels;
const ACTIONS = ['Usuń', 'Usuń i ostrzeż', 'Wycisz 10 min', 'Wycisz 1 h', 'Wyrzuć'];
const COLORS = ['#F5C518', '#FF8A3D', '#F2645C', '#E770B8', '#9D7BFF', '#5B9BFF', '#2FC6B4', '#7BD36A'];
const BSTYLES = [['pri', 'Niebieski'], ['sec', 'Szary'], ['suc', 'Zielony'], ['dan', 'Czerwony'], ['link', 'Link']];
const BACTS = ['Ticket', 'Exchange', 'Rola', 'Weryfikacja', 'Link'];
const SECS = [
  { g: 'Serwer' }, { id: 'overview', n: 'Przegląd', i: 'layout-dashboard' }, { id: 'modules', n: 'Moduły', i: 'layout-grid' },
  { g: 'Ustawienia modułów' }, { id: 'moderation', n: 'Moderacja', i: 'gavel', mod: 'moderation' }, { id: 'automod', n: 'AutoMod', i: 'shield-alert', mod: 'automod' },
  { id: 'tickets', n: 'Tickety', i: 'ticket', mod: 'tickets' }, { id: 'exchange', n: 'Exchange', i: 'arrow-left-right', mod: 'exchange' },
  { id: 'welcome', n: 'Powitania', i: 'door-open', mod: 'welcome' }, { id: 'levels', n: 'Poziomy', i: 'trophy', mod: 'levels' }, { id: 'logs', n: 'Logi', i: 'scroll-text', mod: 'logs' },
  { g: 'Narzędzia' }, { id: 'channels', n: 'Kanały', i: 'hash', mod: 'channels' }, { id: 'buttons', n: 'Kreator przycisków', i: 'mouse-pointer-click', mod: 'embeds' }, { id: 'license', n: 'Licencja', i: 'key-round' }
];
function defaults(s) {
  const prem = s.plan !== 'free', biz = s.plan === 'business';
  return {
    mods: Object.fromEntries(MODULES.map(m => [m.id, ['tickets', 'vouch', 'moderation', 'automod', 'verify', 'welcome', 'roles', 'levels', 'giveaway', 'logs', 'channels', 'embeds'].includes(m.id) || (prem && ['exchange', 'security'].includes(m.id)) || (biz && ['shop', 'backup'].includes(m.id))])),
    moderation: { modRoles: ['@Moderator', '@Administrator'], logChannel: '#logi-kar', dm: true, reason: true, warnMute: 3, muteTime: '1 h', warnKick: 5, warnBan: 7, warnExpire: '30 dni' },
    automod: { links: { on: true, a: 'Usuń' }, invites: { on: true, a: 'Usuń i ostrzeż' }, spam: { on: true, a: 'Wycisz 10 min' }, caps: { on: false, a: 'Usuń' }, mentions: { on: prem, a: 'Wycisz 1 h' }, words: { on: prem, a: 'Usuń i ostrzeż' }, spamCount: 6, capsPct: 70, mentionLimit: 5, wordList: ['scam', 'free nitro'], domains: ['youtube.com', 'tenor.com'], exempt: ['@Moderator', '@Administrator'] },
    tickets: { category: 'TICKETY', staff: ['@Obsługa', '@Moderator'], limit: 2, format: '{kategoria}-{nick}', transcripts: true, ratings: true, autoClose: '24 h',
      cats: [{ n: 'Zamówienie', d: 'Zakup produktu lub usługi', q: 3 }, { n: 'Exchange', d: 'Wymiana środków', q: 4 }, { n: 'Pomoc', d: 'Pytania i problemy', q: 2 }, { n: 'Reklamacja', d: 'Problem z zamówieniem', q: 3 }].slice(0, prem ? 4 : 3) },
    exchange: { pairs: clone(PAIRS), min: 20, max: 5000, hours: '10:00–23:00', channel: '#exchange' },
    welcome: { on: true, channel: '#powitania', msg: 'Hej {user}, witaj na {server}! Jesteś {count}. osobą na serwerze.', color: '#F5C518', autoroles: ['@Klient'], dm: false, dmMsg: 'Dzięki za dołączenie! Zajrzyj na #regulamin.' },
    levels: { xpMin: 15, xpMax: 25, cooldown: '60 s', voice: true, lvlMsg: 'Na kanale', noXp: ['#ogłoszenia'], rewards: [[5, '@Klient'], [10, '@VIP'], [25, '@Exchanger']] },
    logs: { msg: { on: true, ch: '#logi-serwera' }, members: { on: true, ch: '#logi-serwera' }, roles: { on: true, ch: '#logi-serwera' }, channels: { on: false, ch: '#logi-serwera' }, voice: { on: false, ch: '#logi-serwera' }, mod: { on: true, ch: '#logi-kar' } },
    channels: { voice: 'Utwórz kanał', voiceName: 'Kanał {user}', voiceLimit: 0, counters: ['Członkowie: {members}', 'Online: {online}', 'Boosty: {boosts}'] },
    buttons: { channel: '#ogłoszenia', title: 'Centrum pomocy', text: 'Wybierz, w czym możemy pomóc. Kliknij przycisk poniżej.', color: '#F5C518', btns: [{ l: 'Otwórz ticket', s: 'pri', a: 'Ticket' }, { l: 'Kurs wymiany', s: 'sec', a: 'Exchange' }, { l: 'Regulamin', s: 'link', a: 'Link' }] }
  };
}
const SCHEMA = {
  moderation: [
    ['Ogólne', 'settings', [
      { k: 'modRoles', t: 'pick', l: 'Role moderacji', h: 'Mogą używać komend kar.', o: R },
      { k: 'logChannel', t: 'select', l: 'Kanał logów kar', o: CH },
      { k: 'dm', t: 'toggle', l: 'Wiadomość do ukaranej osoby', h: 'Powód, czas kary i numer sprawy w DM.' },
      { k: 'reason', t: 'toggle', l: 'Wymagaj powodu kary', h: 'Komenda bez powodu nie zadziała.' }]],
    ['Progi ostrzeżeń', 'gavel', [
      { k: 'warnMute', t: 'range', l: 'Wyciszenie po', min: 1, max: 10, u: ' ostrz.' },
      { k: 'muteTime', t: 'select', l: 'Czas wyciszenia', o: ['10 min', '1 h', '6 h', '12 h', '24 h', '7 dni'] },
      { k: 'warnKick', t: 'range', l: 'Wyrzucenie po', min: 2, max: 15, u: ' ostrz.' },
      { k: 'warnBan', t: 'range', l: 'Ban po', min: 3, max: 20, u: ' ostrz.' },
      { k: 'warnExpire', t: 'select', l: 'Ostrzeżenia wygasają po', o: ['7 dni', '30 dni', '90 dni', 'Nigdy'] }]]
  ],
  automod: [
    ['Filtry i kary', 'shield-alert', [
      { k: 'links', t: 'filter', l: 'Linki', h: 'Poza dozwolonymi domenami' },
      { k: 'invites', t: 'filter', l: 'Zaproszenia Discord', h: 'Linki do innych serwerów' },
      { k: 'spam', t: 'filter', l: 'Spam', h: 'Za dużo wiadomości w krótkim czasie' },
      { k: 'caps', t: 'filter', l: 'CAPS LOCK', h: 'Wiadomości pisane wielkimi literami', prem: 1 },
      { k: 'mentions', t: 'filter', l: 'Masowe wzmianki', h: 'Wiele oznaczeń w jednej wiadomości', prem: 1 },
      { k: 'words', t: 'filter', l: 'Zakazane słowa', h: 'Lista słów poniżej', prem: 1 }]],
    ['Progi', 'sliders-horizontal', [
      { k: 'spamCount', t: 'range', l: 'Spam: wiadomości w 5 s', min: 3, max: 15, u: '' },
      { k: 'capsPct', t: 'range', l: 'CAPS: udział wielkich liter', min: 50, max: 100, u: '%' },
      { k: 'mentionLimit', t: 'range', l: 'Limit wzmianek w wiadomości', min: 2, max: 20, u: '' }]],
    ['Listy', 'list', [
      { k: 'wordList', t: 'tags', l: 'Zakazane słowa', h: 'Enter dodaje słowo.' },
      { k: 'domains', t: 'tags', l: 'Dozwolone domeny', h: 'Linki do nich przechodzą.' },
      { k: 'exempt', t: 'pick', l: 'Role bez filtrów', o: R }]]
  ],
  tickets: [
    ['Ogólne', 'ticket', [
      { k: 'category', t: 'select', l: 'Kategoria na kanały ticketów', o: SAMPLE.categories },
      { k: 'staff', t: 'pick', l: 'Role obsługi', h: 'Widzą wszystkie tickety.', o: R },
      { k: 'limit', t: 'range', l: 'Otwarte tickety na osobę', min: 1, max: 5, u: '' },
      { k: 'format', t: 'text', l: 'Nazwa kanału', h: 'Zmienne: {kategoria}, {nick}, {numer}', pv: v => '#' + v.replace(/\{kategoria\}/g, 'zamówienie').replace(/\{nick\}/g, 'kuba').replace(/\{numer\}/g, '0143').toLowerCase().replace(/\s+/g, '-') },
      { k: 'transcripts', t: 'toggle', l: 'Transkrypt HTML po zamknięciu', h: 'Na kanał logów i w DM do klienta.' },
      { k: 'ratings', t: 'toggle', l: 'Prośba o ocenę obsługi', h: 'Gwiazdki 1–5 po zamknięciu.' },
      { k: 'autoClose', t: 'select', l: 'Zamknij nieaktywny ticket po', o: ['Nigdy', '12 h', '24 h', '48 h', '7 dni'] }]]
  ],
  exchange: [
    ['Limity i kanał', 'settings', [
      { k: 'min', t: 'num', l: 'Kwota minimalna', u: 'zł', min: 1, max: 100000 },
      { k: 'max', t: 'num', l: 'Kwota maksymalna', u: 'zł', min: 1, max: 1000000 },
      { k: 'hours', t: 'text', l: 'Godziny pracy', h: 'Poza nimi panel pokaże informację.' },
      { k: 'channel', t: 'select', l: 'Kanał panelu wymiany', o: CH }]]
  ],
  welcome: [
    ['Powitania', 'door-open', [
      { k: 'on', t: 'toggle', l: 'Wysyłaj powitania' },
      { k: 'channel', t: 'select', l: 'Kanał', o: CH },
      { k: 'msg', t: 'area', l: 'Treść', h: 'Zmienne: {user}, {server}, {count}' },
      { k: 'color', t: 'color', l: 'Kolor karty' },
      { k: 'autoroles', t: 'pick', l: 'Autorole', h: 'Nadawane od razu po dołączeniu.', o: R }]],
    ['Wiadomość prywatna', 'send', [
      { k: 'dm', t: 'toggle', l: 'Wysyłaj DM po dołączeniu' },
      { k: 'dmMsg', t: 'area', l: 'Treść DM' }]]
  ],
  levels: [
    ['XP', 'trophy', [
      { k: 'xpMin', t: 'range', l: 'Minimalne XP za wiadomość', min: 5, max: 50, u: ' XP' },
      { k: 'xpMax', t: 'range', l: 'Maksymalne XP za wiadomość', min: 5, max: 100, u: ' XP' },
      { k: 'cooldown', t: 'select', l: 'Odstęp między nagrodami', o: ['30 s', '60 s', '2 min', '5 min'] },
      { k: 'voice', t: 'toggle', l: 'XP za czas na głosowym' },
      { k: 'lvlMsg', t: 'select', l: 'Wiadomość o awansie', o: ['Na kanale', 'W DM', 'Wyłączona'] },
      { k: 'noXp', t: 'pick', l: 'Kanały bez XP', o: CH }]]
  ],
  logs: [
    ['Grupy zdarzeń', 'scroll-text', [
      { k: 'msg', t: 'logrow', l: 'Wiadomości', h: 'Edycje i usunięcia' },
      { k: 'members', t: 'logrow', l: 'Członkowie', h: 'Dołączenia, wyjścia, nicki' },
      { k: 'roles', t: 'logrow', l: 'Role', h: 'Nadania i zmiany ról' },
      { k: 'channels', t: 'logrow', l: 'Kanały', h: 'Tworzenie, zmiany, uprawnienia' },
      { k: 'voice', t: 'logrow', l: 'Kanały głosowe', h: 'Wejścia i wyjścia' },
      { k: 'mod', t: 'logrow', l: 'Moderacja', h: 'Kary i sprawy' }]]
  ],
  channels: [
    ['Kanały głosowe na żądanie', 'volume-2', [
      { k: 'voice', t: 'select', l: 'Kanał „Dołącz, aby utworzyć”', o: SAMPLE.voice },
      { k: 'voiceName', t: 'text', l: 'Nazwa nowego kanału', h: 'Zmienna: {user}', pv: v => v.replace(/\{user\}/g, 'Kuba') },
      { k: 'voiceLimit', t: 'range', l: 'Domyślny limit osób', min: 0, max: 25, u: '', z: 'Bez limitu' }]],
    ['Kanały-liczniki', 'chart-column', [
      { k: 'counters', t: 'tags', l: 'Szablony nazw', h: 'Zmienne: {members}, {online}, {boosts}' }]]
  ]
};
let P = { srv: store.get('srv', 'hub'), sec: 'overview', saved: null, draft: null, calc: { i: 0, amt: 200 } };
function loadSrv(id) {
  P.srv = SRV(id).id;
  store.set('srv', P.srv);
  const def = defaults(SRV(P.srv));
  const sv = store.get('set.' + P.srv, null);
  P.saved = sv ? Object.assign(def, sv) : def;
  P.draft = clone(P.saved);
}
const dirty = () => JSON.stringify(P.draft) !== JSON.stringify(P.saved);
function initPanel() {
  loadSrv(P.srv);
  $('#srvSel').innerHTML = SAMPLE.servers.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
  const root = $('#v-panel');
  $('#srvSel').addEventListener('change', e => {
    if (dirty()) {
      e.target.value = P.srv;
      const sb = $('#savebar'); sb.classList.remove('shake'); void sb.offsetWidth; sb.classList.add('shake');
      return toast('Zapisz albo zresetuj zmiany przed zmianą serwera.', 'triangle-alert');
    }
    loadSrv(e.target.value);
    renderPanel();
  });
  $('#dnav').addEventListener('click', e => { const b = e.target.closest('[data-sec]'); if (b) showSec(b.dataset.sec); });
  root.addEventListener('input', panelInput);
  root.addEventListener('click', panelClick);
  root.addEventListener('keydown', e => {
    const t = e.target.closest('[data-tadd]');
    if (t && e.key === 'Enter') { e.preventDefault(); addTag(t); }
    if (t && e.key === 'Backspace' && !t.value) { const arr = P.draft[P.sec][t.dataset.tadd]; if (arr.length) { arr.pop(); redrawTags(t.dataset.tadd, true); changed(); } }
  });
  $('#sbSave').addEventListener('click', async () => {
    P.saved = clone(P.draft);
    store.set('set.' + P.srv, P.saved);
    changed();
    try { await api(`/guilds/${P.srv}/settings`, P.saved, 'PUT'); } catch (e) { toast('API nie przyjęło zmian. Zapisano lokalnie.', 'triangle-alert'); }
    toast('Zapisano ustawienia: ' + SRV(P.srv).name, 'save');
    if (P.sec === 'overview' || P.sec === 'modules') renderSec(false);
  });
  $('#sbReset').addEventListener('click', () => { P.draft = clone(P.saved); changed(); renderSec(false); toast('Przywrócono zapisane ustawienia', 'rotate-ccw'); });
  renderPanel();
}
function renderPanel() {
  const s = SRV(P.srv);
  $('#srvSel').value = s.id;
  $('#srvIc').textContent = s.name[0];
  $('#srvIc').style.background = s.color;
  renderNav();
  renderSec(true);
  changed();
}
function renderNav() {
  const plan = planOf(P.srv);
  $('#dnav').innerHTML = SECS.map(s => s.g ? `<p>${s.g}</p>` : `<button type="button" data-sec="${s.id}" class="${s.id === P.sec ? 'on' : ''}">${ic(s.i)}<span>${s.n}</span>${s.mod && TR[MOD[s.mod].tier] > TR[plan] ? `<span class="lk">${ic('lock')}</span>` : ''}</button>`).join('');
}
function showSec(id) {
  if (!SECS.some(s => s.id === id)) id = 'overview';
  P.sec = id;
  $$('#dnav button').forEach(b => b.classList.toggle('on', b.dataset.sec === id));
  const b = $(`#dnav [data-sec="${id}"]`);
  if (b && innerWidth <= 900) b.scrollIntoView({ inline: 'center', block: 'nearest' });
  renderSec(true);
  if (innerWidth <= 900) window.scrollTo({ top: 0, behavior: 'instant' });
}
function renderSec(anim) {
  const s = SECS.find(x => x.id === P.sec), srv = SRV(P.srv), plan = planOf(P.srv);
  const m = s.mod && MOD[s.mod];
  const locked = m && TR[m.tier] > TR[plan];
  $('#dTitle').textContent = s.id === 'overview' ? srv.name : s.n;
  $('#dSub').innerHTML = s.id === 'overview' ? `${fmt(srv.members)} członków · ${tierTag(plan)}`
    : m ? `${tierTag(m.tier)}${locked ? '' : `<label class="swi"><input type="checkbox" data-modsw="${m.id}" ${P.draft.mods[m.id] ? 'checked' : ''} aria-label="Moduł ${m.name} włączony"><span></span></label><span>${P.draft.mods[m.id] ? 'Moduł włączony' : 'Moduł wyłączony'}</span>`}`
    : s.id === 'modules' ? 'Włącz moduły, których używa serwer.' : `${srv.name} · ${tierTag(plan)}`;
  const body = $('#dBody');
  body.innerHTML = locked ? lockHTML(m) : (m && !P.draft.mods[m.id] ? `<p class="limit" style="margin:0 0 16px">${ic('info')}<span>Moduł jest wyłączony. Ustawienia zapiszą się, ale bot nie będzie ich używał, dopóki go nie włączysz.</span></p>` : '') + SEC_HTML[s.id]();
  if (anim && !reduce) { body.style.animation = 'none'; void body.offsetWidth; body.style.animation = ''; }
}
const lockHTML = m => `<div class="lockbox"><i>${ic('lock')}</i><h2>${m.name} wymaga licencji ${TIERS[m.tier].name}</h2><p>Ten serwer ma licencję ${PLAN_ACC[planOf(P.srv)]}. Zmień plan albo aktywuj klucz, żeby odblokować moduł.</p><div class="cta"><a class="btn y" href="#licencje">${ic('crown')}Zobacz licencje</a><button type="button" class="btn ghost" data-mod="${m.id}">Co daje ten moduł</button></div></div>`;

/* pola ustawień z SCHEMA */
function fieldHTML(sec, f) {
  const D = P.draft[sec], v = D[f.k], plan = planOf(P.srv);
  const lockedF = f.prem && plan === 'free';
  let c = '';
  switch (f.t) {
    case 'toggle': c = `<label class="swi"><input type="checkbox" data-f="${f.k}" ${v ? 'checked' : ''} aria-label="${esc(f.l)}"><span></span></label>`; break;
    case 'select': c = `<select class="in" data-f="${f.k}" aria-label="${esc(f.l)}">${opts(f.o, v)}</select>`; break;
    case 'num': c = `<label class="pct"><input class="in" type="number" data-f="${f.k}" min="${f.min}" max="${f.max}" value="${esc(v)}" aria-label="${esc(f.l)}"><span class="mut">${f.u}</span></label>`; break;
    case 'range': c = `<div class="rng"><input type="range" data-f="${f.k}" min="${f.min}" max="${f.max}" value="${v}" aria-label="${esc(f.l)}"><output data-o="${f.k}">${rngTxt(f, v)}</output></div>`; break;
    case 'text': c = `<input class="in" data-f="${f.k}" value="${esc(v)}" maxlength="60" aria-label="${esc(f.l)}">`; break;
    case 'area': c = `<textarea class="in" rows="3" data-f="${f.k}" maxlength="500" aria-label="${esc(f.l)}">${esc(v)}</textarea>`; break;
    case 'pick': c = `<div class="pick" role="group" aria-label="${esc(f.l)}">${f.o.map(x => `<button type="button" data-pk="${f.k}" data-pv="${esc(x)}" class="${v.includes(x) ? 'on' : ''}" aria-pressed="${v.includes(x)}">${esc(x)}</button>`).join('')}</div>`; break;
    case 'tags': c = `<div class="tagin" data-tags="${f.k}">${tagsHTML(f.k, v)}</div>`; break;
    case 'color': c = `<div class="sw-c" role="group" aria-label="${esc(f.l)}">${COLORS.map(x => `<button type="button" data-ck="${f.k}" data-cv="${x}" style="background:${x}" class="${x === v ? 'on' : ''}" aria-label="Kolor ${x}" aria-pressed="${x === v}"></button>`).join('')}</div>`; break;
    case 'filter': c = `<select class="in" data-ff="${f.k}" style="max-width:190px" aria-label="Kara: ${esc(f.l)}" ${lockedF ? 'disabled' : ''}>${opts(ACTIONS, v.a)}</select><label class="swi"><input type="checkbox" data-fo="${f.k}" ${v.on && !lockedF ? 'checked' : ''} ${lockedF ? 'disabled' : ''} aria-label="${esc(f.l)}"><span></span></label>`; break;
    case 'logrow': c = `<select class="in" data-lc="${f.k}" style="max-width:200px" aria-label="Kanał: ${esc(f.l)}">${opts(CH, v.ch)}</select><label class="swi"><input type="checkbox" data-lo="${f.k}" ${v.on ? 'checked' : ''} aria-label="${esc(f.l)}"><span></span></label>`; break;
  }
  const pv = f.pv ? `<small>Podgląd: <code data-pv="${f.k}">${esc(f.pv(v))}</code></small>` : '';
  return `<div class="srow ${f.t === 'toggle' ? 'tg-r' : ''}"><div><p>${f.l}${lockedF ? ' ' + tierTag('premium') : ''}</p>${f.h ? `<small>${f.h}</small>` : ''}${pv}</div><div class="ctl">${c}</div></div>`;
}
const rngTxt = (f, v) => (f.z && +v === 0) ? f.z : v + f.u;
const tagsHTML = (k, arr) => arr.map((x, i) => `<span>${esc(x)}<button type="button" data-tdel="${k}" data-i="${i}" aria-label="Usuń ${esc(x)}">${ic('x')}</button></span>`).join('') + `<input data-tadd="${k}" placeholder="Dodaj i wciśnij Enter" maxlength="60" aria-label="Dodaj">`;
function redrawTags(k, focus) {
  const box = $(`[data-tags="${k}"]`);
  box.innerHTML = tagsHTML(k, P.draft[P.sec][k]);
  if (focus) $('input', box).focus();
}
function addTag(inp) {
  const v = inp.value.trim(); if (!v) return;
  const arr = P.draft[P.sec][inp.dataset.tadd];
  if (!arr.includes(v)) arr.push(v);
  redrawTags(inp.dataset.tadd, true);
  changed();
}
const schemaHTML = sec => SCHEMA[sec].map(([t, i, fs]) => `<div class="sbox"><h3>${ic(i)}${t}</h3>${fs.map(f => fieldHTML(sec, f)).join('')}</div>`).join('');
const fieldDef = (sec, k) => SCHEMA[sec] && SCHEMA[sec].flatMap(x => x[2]).find(f => f.k === k);

/* sekcje panelu */
function last7() {
  const n = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'], d = new Date(), out = [];
  for (let i = 6; i >= 0; i--) out.push(i === 0 ? 'dziś' : n[new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getDay()]);
  return out;
}
const SEC_HTML = {
  overview() {
    const s = SRV(P.srv), on = Object.values(P.draft.mods).filter(Boolean).length, days = last7(), max = Math.max(...s.week), sum = s.week.reduce((a, b) => a + b, 0);
    return `<div class="kpis">
      <div class="kpi hl"><span>${ic('users')}Członkowie</span><b>${fmt(s.members)}</b><small>${fmt(s.online)} online teraz</small></div>
      <div class="kpi"><span>${ic('ticket')}Otwarte tickety</span><b>${s.stats.tickets}</b><small>kategorie w panelu: ${P.draft.tickets.cats.length}</small></div>
      <div class="kpi"><span>${ic('gavel')}Akcje moderacji</span><b>${s.stats.actions}</b><small>ostatnie 7 dni</small></div>
      <div class="kpi"><span>${ic('arrow-left-right')}Zlecenia exchange</span><b>${s.stats.orders}</b><small>${s.stats.volume ? money(s.stats.volume) + ' obrotu w 7 dni' : 'moduł poza licencją'}</small></div>
    </div>
    <div class="g2">
      <div class="card"><div class="ch-h"><h3>Wiadomości dziennie</h3><p>${fmt(sum)} w 7 dni</p></div><div class="bars">${s.week.map((v, i) => `<div><b>${fmt(v)}</b><i style="height:${(v / max * 100).toFixed(1)}%;animation-delay:${i * 60}ms"></i><span>${days[i]}</span></div>`).join('')}</div></div>
      <div class="card"><div class="ch-h"><h3>Ostatnie zdarzenia</h3></div><ul class="feed">${SAMPLE.activity.map(a => `<li><span class="ib">${ic(a[0])}</span><p>${a[1]}</p><small>${a[2]} temu</small></li>`).join('')}</ul></div>
    </div>
    <div class="card wide"><div><h3>Włączone moduły: ${on} z ${MODULES.length}</h3><p class="mut">Licencja ${TIERS[planOf(P.srv)].name}. Wyłączone moduły nie pokazują komend na serwerze.</p></div><button type="button" class="btn y sm" data-sec="modules">${ic('layout-grid')}Zarządzaj modułami</button></div>`;
  },
  modules() {
    const plan = planOf(P.srv), D = P.draft.mods;
    return `<p class="count">Włączone: <b id="modOn">${Object.values(D).filter(Boolean).length}</b> z ${MODULES.length}. Kłódka oznacza moduł spoza obecnej licencji.</p><div class="togs">${MODULES.map(m => {
      const lk = TR[m.tier] > TR[plan], v = !!D[m.id] && !lk;
      return `<div class="tg ${v ? 'on' : ''} ${lk ? 'locked' : ''}"><span class="ib">${ic(lk ? 'lock' : m.icon)}</span><div><p>${m.name}${lk ? tierTag(m.tier) : ''}</p><small>${m.short}</small></div><label class="swi"><input type="checkbox" data-modt="${m.id}" ${v ? 'checked' : ''} ${lk ? 'disabled' : ''} aria-label="Moduł ${m.name}"><span></span></label></div>`;
    }).join('')}</div>`;
  },
  moderation() {
    return `<div class="sets">${schemaHTML('moderation')}<div class="sbox"><h3>${ic('file-text')}Ostatnie sprawy</h3><div class="scroll"><table class="tbl stack cases"><thead><tr><th>Nr</th><th>Kara</th><th>Osoba</th><th>Powód</th><th>Moderator</th><th>Kiedy</th></tr></thead><tbody>${SAMPLE.cases.map(c => `<tr><td data-l="Nr">#${c[0]}</td><td data-l="Kara">${c[1]}</td><td data-l="Osoba">${c[2]}</td><td data-l="Powód">${c[3]}</td><td data-l="Moderator">${c[4]}</td><td data-l="Kiedy">${c[5]}</td></tr>`).join('')}</tbody></table></div></div></div>`;
  },
  automod() { return `<div class="sets">${schemaHTML('automod')}</div>`; },
  tickets() {
    const D = P.draft.tickets, free = planOf(P.srv) === 'free', max = free ? 3 : 25;
    return `<div class="sets">${schemaHTML('tickets')}
      <div class="sbox"><h3>${ic('list')}Kategorie w panelu<span class="h3r">${D.cats.length} / ${free ? 3 : 25}</span></h3><div class="lst">${D.cats.map((c, i) => `<div class="lst-r"><input class="in" value="${esc(c.n)}" data-cn="${i}" maxlength="40" aria-label="Nazwa kategorii"><input class="in" value="${esc(c.d)}" data-cd="${i}" maxlength="80" aria-label="Opis kategorii"><span class="mut">${c.q} ${plural(c.q, 'pytanie', 'pytania', 'pytań')}</span><button type="button" class="iconbtn" data-cdel="${i}" aria-label="Usuń kategorię">${ic('trash-2')}</button></div>`).join('')}</div>
      <div class="lst-add"><button type="button" class="btn ghost sm" data-cadd ${D.cats.length >= max ? 'disabled' : ''}>${ic('plus')}Dodaj kategorię</button>${free && D.cats.length >= 3 ? '<span class="mut">Więcej kategorii w Premium.</span>' : ''}</div></div>
      <div class="sbox"><h3>${ic('eye')}Podgląd panelu na Discordzie</h3><div class="prev" id="pv-tickets">${PREV.tickets()}</div></div></div>`;
  },
  exchange() {
    const D = P.draft.exchange, M = SAMPLE.methods;
    return `<div class="sets"><div class="sbox"><h3>${ic('percent')}Pary i prowizje</h3><div class="lst">${D.pairs.map((p, i) => `<div class="lst-r"><select class="in" data-pf="${i}" aria-label="Wysyłam">${opts(M, p[0])}</select><select class="in" data-pt="${i}" aria-label="Dostaję">${opts(M, p[1])}</select><label class="pct"><input class="in" type="number" min="0" max="50" step="0.5" value="${p[2]}" data-pc="${i}" aria-label="Prowizja w procentach"><span>%</span></label><button type="button" class="iconbtn" data-pdel="${i}" aria-label="Usuń parę">${ic('trash-2')}</button></div>`).join('')}</div>
      <div class="lst-add"><button type="button" class="btn ghost sm" data-padd>${ic('plus')}Dodaj parę</button></div></div>
      ${schemaHTML('exchange')}
      <div class="sbox"><h3>${ic('coins')}Kalkulator na Discordzie</h3><div class="prev" id="pv-exchange">${PREV.exchange()}</div></div></div>`;
  },
  welcome() { return `<div class="sets">${schemaHTML('welcome')}<div class="sbox"><h3>${ic('eye')}Podgląd powitania</h3><div class="prev" id="pv-welcome">${PREV.welcome()}</div></div></div>`; },
  levels() {
    const rw = P.draft.levels.rewards;
    return `<div class="sets">${schemaHTML('levels')}<div class="sbox"><h3>${ic('gift')}Nagrody za poziomy</h3><div class="lst">${rw.map(([l, r], i) => `<div class="lvl-r"><label class="pct"><span class="mut">Poziom</span><input class="in" type="number" min="1" max="500" value="${l}" data-rl="${i}" aria-label="Poziom"></label><select class="in" data-rr="${i}" aria-label="Rola">${opts(R, r)}</select><button type="button" class="iconbtn" data-rdel="${i}" aria-label="Usuń nagrodę">${ic('trash-2')}</button></div>`).join('')}</div><div class="lst-add"><button type="button" class="btn ghost sm" data-radd>${ic('plus')}Dodaj nagrodę</button></div></div></div>`;
  },
  logs() { return `<div class="sets">${schemaHTML('logs')}</div>`; },
  channels() { return `<div class="sets">${schemaHTML('channels')}<div class="sbox"><h3>${ic('eye')}Podgląd listy kanałów</h3><div class="prev" id="pv-channels">${PREV.channels()}</div></div></div>`; },
  buttons() {
    const B = P.draft.buttons;
    return `<div class="bb"><div class="bb-form">
      <div class="sbox"><h3>${ic('pencil')}Treść wiadomości</h3>${fieldHTML('buttons', { k: 'channel', t: 'select', l: 'Kanał', o: CH })}${fieldHTML('buttons', { k: 'title', t: 'text', l: 'Tytuł' })}${fieldHTML('buttons', { k: 'text', t: 'area', l: 'Opis' })}${fieldHTML('buttons', { k: 'color', t: 'color', l: 'Kolor paska' })}</div>
      <div class="sbox"><h3>${ic('mouse-pointer-click')}Przyciski<span class="h3r">${B.btns.length} / 5</span></h3><div class="lst bbl">${B.btns.map((b, i) => `<div class="bb-btn"><input class="in" value="${esc(b.l)}" data-bl="${i}" maxlength="80" aria-label="Etykieta przycisku"><select class="in" data-bs="${i}" aria-label="Kolor przycisku">${BSTYLES.map(([v, n]) => `<option value="${v}" ${v === b.s ? 'selected' : ''}>${n}</option>`).join('')}</select><select class="in" data-ba="${i}" aria-label="Akcja przycisku">${opts(BACTS, b.a)}</select><button type="button" class="iconbtn" data-bdel="${i}" aria-label="Usuń przycisk">${ic('trash-2')}</button></div>`).join('')}</div>
      <div class="lst-add"><button type="button" class="btn ghost sm" data-badd ${B.btns.length >= 5 ? 'disabled' : ''}>${ic('plus')}Dodaj przycisk</button></div></div>
    </div><div class="bb-prev"><div class="sbox"><h3>${ic('eye')}Podgląd na Discordzie</h3><div class="prev" id="pv-buttons">${PREV.buttons()}</div></div>
      <div class="codebox"><pre id="bbJson">${esc(builderJSON())}</pre><button type="button" class="btn ghost sm" data-bjson>${ic('copy')}Kopiuj JSON</button></div>
      <button type="button" class="btn y" data-bsend>${ic('send')}<span id="bbSendL">Wyślij na ${esc(B.channel)}</span></button></div></div>`;
  },
  license() {
    const plan = planOf(P.srv), lic = store.get('lic.' + P.srv, null), pl = PLANS.find(p => p.id === plan);
    const until = plan === 'free' ? 'Bez terminu' : (lic && lic.until) || dateIn(23);
    const key = plan === 'free' ? 'Nie wymaga klucza' : lic ? lic.key.slice(0, 6) + '••••-••••-' + lic.key.slice(-4) : 'CHALY-••••-••••-7Q2K';
    const up = MODULES.filter(m => TR[m.tier] > TR[plan]);
    return `<div class="g2"><div class="sbox"><h3>${ic('key-round')}Aktualna licencja</h3>
      <div class="srow tg-r"><div><p>Plan</p></div><div class="ctl">${tierTag(plan)}</div></div>
      <div class="srow tg-r"><div><p>Ważna do</p></div><div class="ctl"><b>${until}</b></div></div>
      <div class="srow tg-r"><div><p>Klucz</p></div><div class="ctl"><code>${esc(key)}</code></div></div>
      <div class="srow"><div><p>W planie</p></div><div class="ctl"><ul class="plist">${pl.points.map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></div></div>
      <div class="lst-add row"><a class="btn y sm" href="#licencje">${ic('crown')}${plan === 'business' ? 'Przedłuż' : 'Zmień plan'}</a><a class="btn ghost sm" href="#licencje" data-scroll="actForm">${ic('key-round')}Aktywuj klucz</a></div></div>
      <div class="sbox"><h3>${ic('lock-open')}Wyższy plan odblokuje</h3>${up.length ? `<ul class="feed pad">${up.map(m => `<li><span class="ib">${ic(m.icon)}</span><p>${m.name}<br><small>${m.short}</small></p>${tierTag(m.tier)}</li>`).join('')}</ul>` : `<p class="pad mut">Masz najwyższy plan. Wszystkie moduły są odblokowane.</p>`}</div></div>`;
  }
};
/* podglądy na żywo */
const PREV = {
  tickets() {
    const D = P.draft.tickets, f = fieldDef('tickets', 'format');
    return `<div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span><span class="tm">dziś o ${hhmm()}</span></p><div class="cv2"><p class="cv-t">Centrum pomocy</p><p>Wybierz kategorię. Otworzymy prywatny kanał z obsługą.</p><div class="dsel">Wybierz kategorię ticketa${ic('chevron-down')}</div><div class="dopts">${D.cats.map(c => `<div><b>${esc(c.n) || 'Bez nazwy'}</b><small>${esc(c.d)}</small></div>`).join('')}</div><p class="tm">Nowy kanał: ${esc(f.pv(D.format))} · limit ${D.limit} na osobę</p></div></div></div>`;
  },
  exchange() {
    const D = P.draft.exchange;
    if (!D.pairs.length) return '<p class="mut">Dodaj parę, żeby zobaczyć kalkulator.</p>';
    const i = Math.min(P.calc.i, D.pairs.length - 1);
    return `<div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span></p><div class="cv2"><p class="cv-t">Kalkulator wymiany</p><p>Czynne ${esc(D.hours)} · od ${money(+D.min || 0)} do ${money(+D.max || 0)}</p><div class="calc c2"><label>Para<select data-calc="i">${D.pairs.map((p, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(p[0])} → ${esc(p[1])}</option>`).join('')}</select></label><label>Kwota (zł)<input type="number" data-calc="amt" value="${P.calc.amt}" min="0" inputmode="decimal"></label></div><div id="calcRes">${calcRes()}</div></div></div></div>`;
  },
  welcome() {
    const D = P.draft.welcome, s = SRV(P.srv);
    const msg = esc(D.msg).replace(/\{user\}/g, '<span class="mention">@Kuba</span>').replace(/\{server\}/g, esc(s.name)).replace(/\{count\}/g, fmt(s.members + 1));
    return `<div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span><span class="tm">w ${esc(D.channel)}</span></p><p>${msg}</p><div class="wcard" style="background:linear-gradient(135deg,${D.color},#17181C 85%)"><div class="wav">K</div><b>Witaj, Kuba!</b><span>Członek nr ${fmt(s.members + 1)} na ${esc(s.name)}</span></div></div></div>${D.on ? '' : '<p class="mut" style="margin-top:10px">Powitania są wyłączone.</p>'}`;
  },
  channels() {
    const D = P.draft.channels, s = SRV(P.srv);
    const fill = t => t.replace(/\{members\}/g, fmt(s.members)).replace(/\{online\}/g, fmt(s.online)).replace(/\{boosts\}/g, '14');
    return `<div class="chlist"><p class="dc-cat">Statystyki</p>${D.counters.map(c => `<p class="dc-ch">${ic('volume-2')}${esc(fill(c))}</p>`).join('') || '<p class="dc-ch">Brak liczników</p>'}<p class="dc-cat">Kanały głosowe</p><p class="dc-ch">${ic('plus')}${esc(D.voice)}</p><p class="dc-ch">${ic('volume-2')}${esc(D.voiceName.replace(/\{user\}/g, 'Kuba'))}${+D.voiceLimit ? ` <small>0/${D.voiceLimit}</small>` : ''}</p></div>`;
  },
  buttons() {
    const B = P.draft.buttons;
    return `<div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span><span class="tm">dziś o ${hhmm()}</span></p><div class="cv2" style="border-left-color:${B.color}"><p class="cv-t">${esc(B.title) || 'Bez tytułu'}</p><p>${esc(B.text)}</p>${B.btns.length ? `<div class="dbtns">${B.btns.map(b => `<span class="db ${b.s}">${esc(b.l) || 'Przycisk'}${b.s === 'link' ? ic('external-link') : ''}</span>`).join('')}</div>` : ''}</div></div></div>`;
  }
};
function calcRes() {
  const D = P.draft.exchange, p = D.pairs[Math.min(P.calc.i, D.pairs.length - 1)], amt = +P.calc.amt || 0;
  if (amt < +D.min || amt > +D.max) return `<p class="tm">Kwota poza limitem ${money(+D.min)}–${money(+D.max)}.</p>`;
  const fee = +(amt * p[2] / 100).toFixed(2);
  return `<div class="res"><div><span>Wysyłasz (${esc(p[0])})</span><b>${money(amt)}</b></div><div><span>Prowizja ${p[2]}%</span><b>${money(fee)}</b></div><div><span>Dostajesz (${esc(p[1])})</span><b>${money(+(amt - fee).toFixed(2))}</b></div></div>`;
}
function builderJSON() {
  const B = P.draft.buttons, st = { pri: 1, sec: 2, suc: 3, dan: 4, link: 5 };
  const row = B.btns.map((b, i) => b.s === 'link' ? { type: 2, style: 5, label: b.l, url: 'https://example.com' } : { type: 2, style: st[b.s], label: b.l, custom_id: `chaly:${b.a.toLowerCase()}:${i}` });
  return JSON.stringify({ flags: 32768, components: [{ type: 17, accent_color: parseInt(B.color.slice(1), 16), components: [{ type: 10, content: `## ${B.title}\n${B.text}` }, ...(row.length ? [{ type: 1, components: row }] : [])] }] }, null, 2);
}
function changed() {
  $('#savebar').classList.toggle('show', dirty());
  const pv = PREV[P.sec], el = $('#pv-' + P.sec);
  if (pv && el && !el.contains(document.activeElement)) el.innerHTML = pv();
  if (P.sec === 'buttons' && $('#bbJson')) { $('#bbJson').textContent = builderJSON(); $('#bbSendL').textContent = 'Wyślij na ' + P.draft.buttons.channel; }
}
function panelInput(e) {
  const t = e.target, d = t.dataset, sec = P.sec, D = P.draft[sec];
  if (d.calc) { P.calc[d.calc] = d.calc === 'i' ? +t.value : t.value; $('#calcRes').innerHTML = calcRes(); return; }
  if (d.modsw) { P.draft.mods[d.modsw] = t.checked; renderSec(false); renderNav(); return changed(); }
  if (d.modt) { P.draft.mods[d.modt] = t.checked; t.closest('.tg').classList.toggle('on', t.checked); $('#modOn').textContent = Object.values(P.draft.mods).filter(Boolean).length; return changed(); }
  if (d.f) {
    const f = fieldDef(sec, d.f) || { t: t.type };
    D[d.f] = t.type === 'checkbox' ? t.checked : (t.type === 'range' || t.type === 'number') ? +t.value : t.value;
    if (t.type === 'range') {
      if (sec === 'levels' && d.f === 'xpMin' && D.xpMin > D.xpMax) { D.xpMax = D.xpMin; const o = $('[data-f=xpMax]'); o.value = D.xpMax; $('[data-o=xpMax]').textContent = rngTxt(fieldDef(sec, 'xpMax'), D.xpMax); }
      if (sec === 'levels' && d.f === 'xpMax' && D.xpMax < D.xpMin) { D.xpMin = D.xpMax; const o = $('[data-f=xpMin]'); o.value = D.xpMin; $('[data-o=xpMin]').textContent = rngTxt(fieldDef(sec, 'xpMin'), D.xpMin); }
      $(`[data-o="${d.f}"]`).textContent = rngTxt(f, D[d.f]);
    }
    if (f.pv) $(`[data-pv="${d.f}"]`).textContent = f.pv(D[d.f]);
    return changed();
  }
  if (d.fo) { D[d.fo].on = t.checked; return changed(); }
  if (d.ff) { D[d.ff].a = t.value; return changed(); }
  if (d.lo) { D[d.lo].on = t.checked; return changed(); }
  if (d.lc) { D[d.lc].ch = t.value; return changed(); }
  if (d.cn) { D.cats[+d.cn].n = t.value; return changed(); }
  if (d.cd) { D.cats[+d.cd].d = t.value; return changed(); }
  if (d.pf) { D.pairs[+d.pf][0] = t.value; return exChanged(); }
  if (d.pt) { D.pairs[+d.pt][1] = t.value; return exChanged(); }
  if (d.pc) { D.pairs[+d.pc][2] = Math.max(0, Math.min(50, +t.value || 0)); return exChanged(); }
  if (d.rl) { D.rewards[+d.rl][0] = +t.value; return changed(); }
  if (d.rr) { D.rewards[+d.rr][1] = t.value; return changed(); }
  if (d.bl) { D.btns[+d.bl].l = t.value; return changed(); }
  if (d.bs) { D.btns[+d.bs].s = t.value; return changed(); }
  if (d.ba) { D.btns[+d.ba].a = t.value; return changed(); }
}
const exChanged = changed;
function panelClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, sec = P.sec, D = P.draft[sec];
  if (d.sec && !b.closest('#dnav')) return showSec(d.sec);
  if (d.pk) { const arr = D[d.pk], i = arr.indexOf(d.pv); i < 0 ? arr.push(d.pv) : arr.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); return changed(); }
  if (d.ck) { D[d.ck] = d.cv; $$(`[data-ck="${d.ck}"]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return changed(); }
  if (d.tdel) { D[d.tdel].splice(+d.i, 1); redrawTags(d.tdel, true); return changed(); }
  const rebuild = () => { renderSec(false); changed(); };
  if ('cadd' in d) { D.cats.push({ n: 'Nowa kategoria', d: 'Opis kategorii', q: 2 }); return rebuild(); }
  if (d.cdel) { D.cats.splice(+d.cdel, 1); return rebuild(); }
  if ('padd' in d) { D.pairs.push(['BLIK', 'PayPal', 8]); return rebuild(); }
  if (d.pdel) { D.pairs.splice(+d.pdel, 1); P.calc.i = 0; return rebuild(); }
  if ('radd' in d) { const last = D.rewards[D.rewards.length - 1]; D.rewards.push([last ? last[0] + 5 : 5, '@VIP']); return rebuild(); }
  if (d.rdel) { D.rewards.splice(+d.rdel, 1); return rebuild(); }
  if ('badd' in d) { if (D.btns.length < 5) D.btns.push({ l: 'Nowy przycisk', s: 'sec', a: 'Rola' }); return rebuild(); }
  if (d.bdel) { D.btns.splice(+d.bdel, 1); return rebuild(); }
  if ('bjson' in d) return copy(builderJSON(), 'Skopiowano JSON wiadomości');
  if ('bsend' in d) {
    if (CONFIG.apiUrl) { api(`/guilds/${P.srv}/messages`, JSON.parse(builderJSON())).then(() => toast('Wysłano na ' + D.channel, 'send')).catch(() => toast('Nie udało się wysłać wiadomości.', 'triangle-alert')); }
    else toast('Podgląd: po podłączeniu bota wiadomość trafi na ' + D.channel, 'info');
  }
}

/* =================================================================== PROFIL */
const PATS = { none: 'none', dots: 'radial-gradient(rgba(0,0,0,.55) 2px,transparent 2.6px) 0 0/16px 16px', stripes: 'repeating-linear-gradient(45deg,rgba(0,0,0,.45) 0 8px,transparent 8px 20px)', grid: 'linear-gradient(rgba(0,0,0,.45) 1px,transparent 1px) 0 0/20px 20px,linear-gradient(90deg,rgba(0,0,0,.45) 1px,transparent 1px) 0 0/20px 20px' };
const PATN = { none: 'Gładkie', dots: 'Kropki', stripes: 'Paski', grid: 'Kratka' };
const PDEF = { color: '#F5C518', pat: 'dots', bio: SAMPLE.profile.bio, badges: true };
const ME = [SAMPLE.profile.name, SAMPLE.profile.level, 392420, 12850, 17, 4.9];
const RKEY = { level: [1, 'Poziom'], balance: [3, 'Monety'], invites: [4, 'Zaproszenia'], vouch: [5, 'Opinie'] };
let PR = { tab: 'overview', rank: 'level', hist: 'all', cfg: Object.assign({}, PDEF, store.get('prof', {})) };
function board(k) { const i = RKEY[k][0]; return [...SAMPLE.board, ME].sort((a, b) => b[i] - a[i] || b[2] - a[2]); }
const rankOf = k => board(k).indexOf(ME) + 1;
function dcardHTML() {
  const p = SAMPLE.profile, c = PR.cfg;
  return `<div class="dcard" style="--pc:${c.color};--pat:${PATS[c.pat]}"><div class="top"></div><div class="bd"><div class="av">${p.name[0]}</div><div class="row"><b>${esc(p.name)}</b><span>Poziom ${p.level} · #${rankOf('level')}</span></div><p class="bio">${esc(c.bio)}</p><div class="xp"><i style="width:${(p.xp / p.xpNext * 100).toFixed(1)}%"></i></div><div class="g"><div>Wiadomości<b>18 432</b></div><div>Wymiany<b>61</b></div><div>Ocena<b>4,9 / 5</b></div></div></div></div>`;
}
function initProfil() {
  $('#pTabs').innerHTML = [['overview', 'Przegląd', 'layout-dashboard'], ['ach', 'Osiągnięcia', 'award'], ['hist', 'Historia', 'clock'], ['rank', 'Ranking', 'trophy'], ['cust', 'Personalizacja', 'palette']].map(([k, n, i]) => `<button type="button" role="tab" data-ptab="${k}" class="${k === PR.tab ? 'on' : ''}">${ic(i)}${n}</button>`).join('');
  const root = $('#v-profil');
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.ptab) { PR.tab = d.ptab; $$('#pTabs button').forEach(x => x.classList.toggle('on', x.dataset.ptab === d.ptab)); renderPBody(); if (b.closest('.pact')) $('#pTabs').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
    if (d.rk) { PR.rank = d.rk; renderPBody(); return; }
    if (d.hf) { PR.hist = d.hf; renderPBody(); return; }
    if (d.pcol) { PR.cfg.color = d.pcol; return applyCfg(true); }
    if (d.ppat) { PR.cfg.pat = d.ppat; return applyCfg(true); }
    if (b.id === 'pSave') { store.set('prof', PR.cfg); return toast('Zapisano wygląd profilu', 'save'); }
    if (b.id === 'pReset') { PR.cfg = Object.assign({}, PDEF); renderPCard(); renderPBody(); return toast('Przywrócono domyślny wygląd', 'rotate-ccw'); }
    if (b.id === 'pLogin') {
      if (CONFIG.apiUrl) location.href = CONFIG.apiUrl.replace(/\/$/, '') + '/auth/discord';
      else toast('Tryb podglądu: logowanie przez Discorda zadziała po podłączeniu API bota.', 'info');
    }
  });
  root.addEventListener('input', e => {
    if (e.target.id === 'pBio') { PR.cfg.bio = e.target.value; $('#pBioC').textContent = e.target.value.length + ' / 160'; applyCfg(false); }
    if (e.target.id === 'pBadges') { PR.cfg.badges = e.target.checked; applyCfg(false); renderPCard(); }
  });
  renderPCard();
  renderPBody();
}
function renderPCard() {
  const p = SAMPLE.profile, c = PR.cfg, C = 2 * Math.PI * 52, off = C * (1 - p.xp / p.xpNext);
  const el = $('#pcard');
  el.style.setProperty('--pc', c.color);
  el.style.setProperty('--pat', PATS[c.pat]);
  el.innerHTML = `<div class="pban"></div><div class="pinfo"><div class="pav">${p.name[0]}</div><div class="pname"><h1>${esc(p.name)} ${tierTag('premium')}</h1><p class="h">@${esc(p.handle)} · na serwerze od ${p.joined} · #${rankOf('level')} w rankingu</p><p class="bio" id="pBioTxt">${esc(c.bio)}</p>${c.badges ? `<div class="badges">${p.badges.map(b => `<span>${ic(b[0])}${b[1]}</span>`).join('')}</div>` : ''}</div>
    <div class="plvl"><div class="ring"><svg viewBox="0 0 120 120"><circle class="bgc" cx="60" cy="60" r="52"/><circle class="fgc" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${reduce ? off : C}"/></svg><div><small>Poziom</small><b>${p.level}</b></div></div><p>${fmt(p.xp)} / ${fmt(p.xpNext)} XP</p></div></div>
    <div class="pact"><button type="button" class="btn y sm" data-ptab="cust">${ic('palette')}Personalizuj</button><button type="button" class="btn ghost sm" id="pLogin">${ic('log-in')}Zaloguj przez Discord</button><span class="demo-note">${ic('info')}Przykładowy profil</span></div>`;
  if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => { const f = $('#pcard .fgc'); if (f) f.style.strokeDashoffset = off; }));
}
function applyCfg(redrawPickers) {
  const c = PR.cfg, el = $('#pcard');
  el.style.setProperty('--pc', c.color);
  el.style.setProperty('--pat', PATS[c.pat]);
  const bio = $('#pBioTxt'); if (bio) bio.textContent = c.bio;
  const pv = $('#pPrev'); if (pv) pv.innerHTML = dcardHTML();
  if (redrawPickers) {
    $$('[data-pcol]').forEach(x => { x.classList.toggle('on', x.dataset.pcol === c.color); x.setAttribute('aria-pressed', x.dataset.pcol === c.color); });
    $$('[data-ppat]').forEach(x => { x.classList.toggle('on', x.dataset.ppat === c.pat); x.setAttribute('aria-pressed', x.dataset.ppat === c.pat); });
  }
}
const histRows = list => list.map(h => `<li><span class="ib">${ic(h[0])}</span><div>${h[1]}<small>${h[2]}</small></div><span class="st">${h[3]}</span></li>`).join('');
function renderPBody() {
  const p = SAMPLE.profile, el = $('#pBody');
  let h = '';
  if (PR.tab === 'overview') {
    h = `<div class="pstats">${p.stats.map(s => `<div class="pst"><span>${s[1]}</span><b>${s[2]}</b></div>`).join('')}</div><div class="sub-h"><h2 class="h2s">Ostatnia aktywność</h2><button type="button" class="btn ghost sm" data-ptab="hist">Cała historia${ic('arrow-right')}</button></div><ul class="hist">${histRows(SAMPLE.history.slice(0, 4))}</ul>`;
  } else if (PR.tab === 'ach') {
    const done = SAMPLE.achievements.filter(a => a[3] >= a[4]).length;
    h = `<p class="count">Zdobyte: <b>${done}</b> z ${SAMPLE.achievements.length}</p><div class="ach">${SAMPLE.achievements.map(a => `<div class="ac ${a[3] >= a[4] ? 'done' : ''}"><i>${ic(a[0])}</i><div><p>${a[1]}</p><small>${a[2]}</small><div class="xp"><i style="width:${Math.min(100, a[3] / a[4] * 100).toFixed(1)}%"></i></div><em>${a[3] >= a[4] ? 'Zdobyte' : fmt(a[3]) + ' / ' + fmt(a[4])}</em></div></div>`).join('')}</div>`;
  } else if (PR.tab === 'hist') {
    const F = { all: ['Wszystko'], 'arrow-left-right': ['Wymiany'], ticket: ['Tickety'], 'shopping-bag': ['Sklep'], other: ['Inne'] };
    const list = SAMPLE.history.filter(x => PR.hist === 'all' || (PR.hist === 'other' ? !['arrow-left-right', 'ticket', 'shopping-bag'].includes(x[0]) : x[0] === PR.hist));
    h = `<div class="chips" style="margin-bottom:18px">${Object.entries(F).map(([k, n]) => `<button type="button" class="chip ${PR.hist === k ? 'on' : ''}" data-hf="${k}">${n[0]}</button>`).join('')}</div>${list.length ? `<ul class="hist">${histRows(list)}</ul>` : '<p class="empty">Brak wpisów.</p>'}`;
  } else if (PR.tab === 'rank') {
    const k = PR.rank, idx = RKEY[k][0], all = board(k), top = all.slice(0, 10), me = all.indexOf(ME), max = all[0][idx];
    const val = r => k === 'level' ? 'Poziom ' + r[1] : k === 'balance' ? fmt(r[3]) + ' monet' : k === 'invites' ? r[4] + ' ' + plural(r[4], 'osoba', 'osoby', 'osób') : r[5].toFixed(1).replace('.', ',') + ' / 5';
    const row = (r, i) => `<div class="br ${r === ME ? 'me' : ''}" style="animation-delay:${i * 35}ms"><span class="pos">${i + 1}</span><span class="nm"><i>${esc(r[0][0])}</i>${esc(r[0])}${r === ME ? ' (Ty)' : ''}</span><div class="xp"><i style="width:${(r[idx] / max * 100).toFixed(1)}%"></i></div><span class="val">${val(r)}</span></div>`;
    h = `<div class="seg" style="margin-bottom:18px">${Object.entries(RKEY).map(([kk, v]) => `<button type="button" data-rk="${kk}" class="${kk === k ? 'on' : ''}">${v[1]}</button>`).join('')}</div><div class="board">${top.map(row).join('')}${me >= 10 ? `<p class="gap">···</p>${row(ME, me)}` : ''}</div>`;
  } else if (PR.tab === 'cust') {
    const c = PR.cfg;
    h = `<div class="cust"><div class="sbox"><h3>${ic('palette')}Wygląd karty</h3>
      <div class="srow"><div><p>Kolor</p><small>Pasek, poziom i odznaki.</small></div><div class="ctl"><div class="sw-c">${COLORS.map(x => `<button type="button" data-pcol="${x}" style="background:${x}" class="${x === c.color ? 'on' : ''}" aria-label="Kolor ${x}" aria-pressed="${x === c.color}"></button>`).join('')}</div></div></div>
      <div class="srow"><div><p>Tło banera</p></div><div class="ctl"><div class="pats">${Object.keys(PATS).map(k => `<button type="button" data-ppat="${k}" class="${k === c.pat ? 'on' : ''}" style="background:${PATS[k] === 'none' ? '' : PATS[k] + ','}${c.color}" aria-label="${PATN[k]}" aria-pressed="${k === c.pat}" title="${PATN[k]}"></button>`).join('')}</div></div></div>
      <div class="srow"><div><p>Opis</p><small id="pBioC">${c.bio.length} / 160</small></div><div class="ctl"><textarea class="in" id="pBio" rows="3" maxlength="160" aria-label="Opis profilu">${esc(c.bio)}</textarea></div></div>
      <div class="srow tg-r"><div><p>Pokazuj odznaki</p></div><div class="ctl"><label class="swi"><input type="checkbox" id="pBadges" ${c.badges ? 'checked' : ''} aria-label="Pokazuj odznaki"><span></span></label></div></div>
      <div class="lst-add row"><button type="button" class="btn y sm" id="pSave">${ic('save')}Zapisz</button><button type="button" class="btn ghost sm" id="pReset">${ic('rotate-ccw')}Domyślne</button></div></div>
      <div class="sbox"><h3>${ic('eye')}Tak wygląda /profil na Discordzie</h3><div class="prev"><div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span></p><div id="pPrev">${dcardHTML()}</div></div></div><p class="mut" style="margin-top:12px;font-size:14px">Kolor i tło karty to funkcja Premium serwera.</p></div></div></div>`;
  }
  el.innerHTML = h;
  if (!reduce) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}

/* =================================================================== WSPARCIE */
const ST = { wait: ['Czeka na obsługę', 'wait'], open: ['Otwarty', 'open'], closed: ['Zamknięty', 'closed'] };
const TCAT = Object.fromEntries(TICKET_CATS.map(c => [c.id, c]));
let T = { list: store.get('tickets', []), view: null, filter: 'all', files: [], cat: 'help', prio: 'Normalny', closing: false, typing: null };
const saveT = () => store.set('tickets', T.list);
function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'przed chwilą';
  if (m < 60) return m + ' min temu';
  if (m < 1440) return Math.round(m / 60) + ' h temu';
  return new Date(ts).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
}
function botReply(t, text, ms) {
  T.typing = t.id;
  setTimeout(() => {
    t.msgs.push({ who: 'bot', text, t: Date.now() });
    saveT();
    if (T.typing === t.id) T.typing = null;
    if (cur === 'wsparcie' && T.view === t.id) renderT();
  }, ms);
}
function createTicket(d) {
  const n = (store.get('tno', 0) || 0) + 1;
  store.set('tno', n);
  const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), no: '#' + String(n).padStart(4, '0'), cat: d.cat, subject: d.subject, prio: d.prio, nick: d.nick, guild: d.guild || '', status: 'wait', created: Date.now(), msgs: [{ who: 'me', text: d.desc, t: Date.now(), files: d.files || [] }] };
  T.list.unshift(t);
  saveT();
  botReply(t, `Cześć${d.nick ? ' ' + d.nick : ''}! Ticket ${t.no} (${TCAT[d.cat].name}) jest otwarty. Obsługa odpisze tutaj i w wiadomości prywatnej od bota. Godziny pracy: ${CONFIG.supportHours}.`, 1100);
  if (CONFIG.apiUrl) api('/tickets', { category: d.cat, subject: d.subject, description: d.desc, priority: d.prio, nick: d.nick, guild: d.guild, files: d.files }).catch(() => toast('API nie przyjęło ticketa. Zapisaliśmy go w przeglądarce.', 'triangle-alert'));
  return t;
}
function initWsparcie() {
  $('#supHours').textContent = CONFIG.supportHours;
  const dr = store.get('tdraft', {}) || {};
  if (dr.cat && TCAT[dr.cat]) T.cat = dr.cat;
  if (dr.prio) T.prio = dr.prio;
  ['nick', 'guild', 'subj', 'desc'].forEach(k => { if (dr[k]) $('#t' + k[0].toUpperCase() + k.slice(1)).value = dr[k]; });
  $('#tCnt').textContent = $('#tDesc').value.length + ' / 1000';
  $('#tCats').innerHTML = TICKET_CATS.map(c => `<button type="button" role="radio" data-tc="${c.id}" class="${c.id === T.cat ? 'on' : ''}" aria-checked="${c.id === T.cat}">${ic(c.icon)}${c.name}</button>`).join('');
  $$('#tPrio button').forEach(b => { b.classList.toggle('on', b.dataset.v === T.prio); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.v === T.prio); });
  const form = $('#tForm');
  const saveDraft = () => store.set('tdraft', { nick: $('#tNick').value, guild: $('#tGuild').value, subj: $('#tSubj').value, desc: $('#tDesc').value, cat: T.cat, prio: T.prio });
  form.addEventListener('input', e => { if (e.target.id === 'tDesc') $('#tCnt').textContent = e.target.value.length + ' / 1000'; e.target.classList && e.target.classList.remove('err'); saveDraft(); });
  form.addEventListener('click', e => {
    const c = e.target.closest('[data-tc]'), p = e.target.closest('#tPrio [data-v]'), x = e.target.closest('[data-fdel]');
    if (c) { T.cat = c.dataset.tc; $$('#tCats button').forEach(b => { b.classList.toggle('on', b === c); b.setAttribute('aria-checked', b === c); }); saveDraft(); }
    if (p) { T.prio = p.dataset.v; $$('#tPrio button').forEach(b => { b.classList.toggle('on', b === p); b.setAttribute('aria-checked', b === p); }); saveDraft(); }
    if (x) { T.files.splice(+x.dataset.fdel, 1); renderFiles(); }
  });
  const addFiles = list => {
    for (const f of list) {
      if (T.files.length >= 3) { toast('Możesz dodać najwyżej 3 pliki.', 'paperclip'); break; }
      if (f.size > 8 * 1024 * 1024) { toast(f.name + ' ma ponad 8 MB.', 'triangle-alert'); continue; }
      T.files.push({ name: f.name, size: f.size });
    }
    renderFiles();
  };
  $('#tFiles').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  const drop = $('#tDrop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nick = $('#tNick'), guild = $('#tGuild'), subj = $('#tSubj'), desc = $('#tDesc'), ok = $('#tOk'), msg = $('#tMsg');
    const errs = [];
    if (!/^[a-z0-9_.]{2,32}$/i.test(nick.value.trim())) errs.push([nick, 'Podaj nick z Discorda (2–32 znaki: litery, cyfry, _ i .).']);
    if (guild.value.trim() && !/^\d{17,20}$/.test(guild.value.trim())) errs.push([guild, 'ID serwera to 17–20 cyfr. Skopiujesz je po włączeniu trybu dewelopera.']);
    if (subj.value.trim().length < 5) errs.push([subj, 'Temat musi mieć co najmniej 5 znaków.']);
    if (desc.value.trim().length < 20) errs.push([desc, 'Opisz sprawę w co najmniej 20 znakach.']);
    if (!ok.checked) errs.push([ok, 'Zaznacz zgodę na kontakt przez wiadomość prywatną.']);
    errs.forEach(([el]) => el.classList.add('err'));
    if (errs.length) { msg.className = 'msg bad'; msg.textContent = errs[0][1]; errs[0][0].focus(); return; }
    const t = createTicket({ cat: T.cat, subject: subj.value.trim(), desc: desc.value.trim(), prio: T.prio, nick: nick.value.trim(), guild: guild.value.trim(), files: T.files.map(f => f.name) });
    subj.value = ''; desc.value = ''; ok.checked = false; T.files = []; renderFiles();
    $('#tCnt').textContent = '0 / 1000';
    saveDraft();
    msg.className = 'msg ok'; msg.textContent = `Utworzono ticket ${t.no}. Odpowiedź pojawi się obok.`;
    T.view = t.id; T.filter = 'all';
    renderT();
    toast('Utworzono ticket ' + t.no, 'ticket');
    if (innerWidth < 980) $('#tPane').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  const pane = $('#tPane');
  pane.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, t = T.list.find(x => x.id === T.view);
    if (d.tf) { T.filter = d.tf; return renderT(); }
    if (d.topen) { T.view = d.topen; T.closing = false; return renderT(); }
    if ('tback' in d) { T.view = null; return renderT(); }
    if ('tsend' in d) return sendReply();
    if ('tclose' in d && t) {
      if (!T.closing) { T.closing = true; renderT(); setTimeout(() => { if (T.closing) { T.closing = false; if (T.view === t.id) renderT(); } }, 4000); return; }
      T.closing = false; t.status = 'closed'; T.typing = null;
      t.msgs.push({ who: 'bot', text: 'Ticket zamknięty. Transkrypt rozmowy wysłaliśmy w wiadomości prywatnej.', t: Date.now() });
      saveT(); return renderT();
    }
    if (d.trate && t) { t.rating = +d.trate; saveT(); toast('Dziękujemy za ocenę ' + d.trate + '/5', 'star'); return renderT(); }
  });
  pane.addEventListener('keydown', e => { if (e.target.id === 'tReply' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } });
  renderFiles();
  renderT();
}
function sendReply() {
  const ta = $('#tReply'), t = T.list.find(x => x.id === T.view);
  if (!ta || !t || !ta.value.trim()) return;
  t.msgs.push({ who: 'me', text: ta.value.trim(), t: Date.now() });
  saveT();
  botReply(t, 'Dodano do ticketa. Powiadomimy Cię w wiadomości prywatnej, gdy obsługa odpisze.', 1300);
  renderT();
  $('#tReply').focus();
}
function renderFiles() {
  $('#tFileList').innerHTML = T.files.map((f, i) => `<li>${ic('paperclip')}<span>${esc(f.name)}</span><small>${(f.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB</small><button type="button" data-fdel="${i}" aria-label="Usuń ${esc(f.name)}">${ic('x')}</button></li>`).join('');
}
function renderT() {
  const pane = $('#tPane'), t = T.view && T.list.find(x => x.id === T.view);
  if (t) {
    const bub = m => `<div class="bub ${m.who === 'me' ? 'me' : ''}"><span class="who">${m.who === 'bot' ? ic('bot') + 'ChalyBot' : 'Ty'} · ${hhmm(m.t)}</span><div class="tx">${esc(m.text)}${m.files && m.files.length ? `<span class="att">${m.files.map(f => `<span>${ic('paperclip')}${esc(f)}</span>`).join('')}</span>` : ''}</div></div>`;
    const foot = t.status === 'closed'
      ? (t.rating ? `<div class="rate"><p>Twoja ocena obsługi: <b>${t.rating}/5</b>. Dziękujemy!</p></div>` : `<div class="rate"><p>Jak oceniasz obsługę?</p><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-trate="${n}" aria-label="Ocena ${n} na 5">${ic('star')}</button>`).join('')}</div></div>`)
      : `<div class="reply"><textarea class="in" id="tReply" rows="1" maxlength="1000" placeholder="Napisz odpowiedź (Enter wysyła)" aria-label="Odpowiedź"></textarea><button type="button" class="btn y" data-tsend aria-label="Wyślij">${ic('send')}</button></div><button type="button" class="btn ${T.closing ? 'y' : 'ghost'} sm self-s" data-tclose>${ic('lock')}${T.closing ? 'Kliknij jeszcze raz, żeby zamknąć' : 'Zamknij ticket'}</button>`;
    pane.innerHTML = `<div class="thr"><div class="thr-h"><button type="button" class="iconbtn" data-tback aria-label="Wróć do listy">${ic('arrow-left')}</button><h3>${t.no} · ${esc(t.subject)}<small>${TCAT[t.cat].name} · priorytet ${esc(t.prio.toLowerCase())} · ${ago(t.created)}</small></h3><span class="st ${ST[t.status][1]}">${ST[t.status][0]}</span></div>
      <div class="msgs" id="tMsgs">${t.msgs.map(bub).join('')}${T.typing === t.id ? '<div class="typing" aria-label="Bot pisze"><i></i><i></i><i></i></div>' : ''}</div>${foot}</div>`;
    const ms = $('#tMsgs'); ms.scrollTop = ms.scrollHeight;
    return;
  }
  const cnt = { all: T.list.length, open: T.list.filter(x => x.status !== 'closed').length, closed: T.list.filter(x => x.status === 'closed').length };
  const items = T.list.filter(x => T.filter === 'all' || (T.filter === 'open' ? x.status !== 'closed' : x.status === 'closed'));
  pane.innerHTML = `<div class="tl-h"><h2 class="h2s" style="margin:0">Moje tickety</h2><div class="seg sm">${[['all', 'Wszystkie'], ['open', 'Otwarte'], ['closed', 'Zamknięte']].map(([k, l]) => `<button type="button" data-tf="${k}" class="${T.filter === k ? 'on' : ''}">${l}<em>${cnt[k]}</em></button>`).join('')}</div></div>
    ${items.length ? `<div class="titems">${items.map((x, i) => `<button type="button" class="ti" data-topen="${x.id}" style="animation-delay:${i * 40}ms"><span class="ib">${ic(TCAT[x.cat].icon)}</span><span><span class="tt">${x.no} · ${esc(x.subject)}</span><small>${TCAT[x.cat].name} · ${ago(x.created)}</small></span><span class="st ${ST[x.status][1]}">${ST[x.status][0]}</span></button>`).join('')}</div>`
      : `<div class="tempty"><i>${ic('inbox')}</i><p>${T.list.length ? 'Brak ticketów z tym statusem.' : 'Nie masz jeszcze ticketów. Wypełnij formularz, a ticket pojawi się tutaj razem z odpowiedziami.'}</p></div>`}
    ${CONFIG.apiUrl ? '' : `<p class="demo-note">${ic('info')}Tryb podglądu: tickety zapisują się w tej przeglądarce.</p>`}`;
}

/* =================================================================== PALETA (Ctrl+K) */
let palSel = 0, palItems = [];
function palAll() {
  return [
    ...VIEWS.map(v => ({ t: TITLES[v], s: 'Strona', i: VICON[v], go: () => nav(v) })),
    { t: 'Utwórz ticket', s: 'Wsparcie', i: 'send', go: () => { nav('wsparcie'); setTimeout(() => $('#tSubj').focus(), 300); } },
    { t: 'Dodaj ChalyBota na serwer', s: 'Zaproszenie', i: 'user-plus', href: CONFIG.inviteUrl },
    ...MODULES.map(m => ({ t: m.name, s: 'Moduł · ' + m.short, i: m.icon, go: () => openModule(m.id) })),
    ...SECS.filter(s => s.id).map(s => ({ t: 'Panel: ' + s.n, s: 'Ustawienia serwera', i: s.i, go: () => gotoPanel(s.id) })),
    ...ALLCMDS.map(c => ({ t: c.c, s: c.d, i: 'terminal', go: () => { $('#cmdQ').value = c.c.split(' ').slice(0, 2).filter(x => !/[<[]/.test(x)).join(' '); nav('komendy'); if (rendered.komendy) renderCmds(); } }))
  ];
}
function openPal() { $('#pal').hidden = false; $('#palQ').value = ''; renderPal(); $('#palQ').focus(); }
function closePal() { $('#pal').hidden = true; }
function renderPal() {
  const q = $('#palQ').value.trim().toLowerCase(), all = palAll();
  palItems = q ? all.map(x => ({ x, s: x.t.toLowerCase().startsWith(q) ? 0 : x.t.toLowerCase().includes(q) ? 1 : x.s.toLowerCase().includes(q) ? 2 : 9 })).filter(o => o.s < 9).sort((a, b) => a.s - b.s).slice(0, 9).map(o => o.x) : all.slice(0, 9);
  palSel = 0;
  $('#palList').innerHTML = palItems.length ? palItems.map((x, i) => `<li role="option" data-pi="${i}" class="${i === 0 ? 'on' : ''}" aria-selected="${i === 0}"><span class="pi">${ic(x.i)}</span><span>${esc(x.t)}<small>${esc(x.s)}</small></span><em>${x.s.split(' ·')[0]}</em></li>`).join('') : '<li class="none">Nic nie znaleziono</li>';
}
function palMove(n) {
  if (!palItems.length) return;
  palSel = (palSel + n + palItems.length) % palItems.length;
  $$('#palList li').forEach((li, i) => { li.classList.toggle('on', i === palSel); li.setAttribute('aria-selected', i === palSel); });
  const li = $$('#palList li')[palSel]; if (li) li.scrollIntoView({ block: 'nearest' });
}
function palRun(i) {
  const x = palItems[i]; if (!x) return;
  closePal();
  if (x.href) { const a = document.createElement('a'); a.href = x.href; a.target = '_blank'; a.rel = 'noopener'; a.click(); return; }
  x.go();
}

/* =================================================================== GLOBALNE ZDARZENIA */
const INIT = { start: initStart, moduly: initModuly, komendy: initKomendy, panel: initPanel, profil: initProfil, licencje: initLicencje, wsparcie: initWsparcie };
function boot() {
  hyd();
  $('#year').textContent = new Date().getFullYear();
  $$('[data-invite]').forEach(a => { a.href = CONFIG.inviteUrl; a.target = '_blank'; a.rel = 'noopener'; });
  $$('[data-support], #supLink').forEach(a => { a.href = CONFIG.supportUrl; });
  $('#burger').addEventListener('click', () => {
    const o = $('#links').classList.toggle('open');
    $('#burger').setAttribute('aria-expanded', o);
  });
  $('#openPal').addEventListener('click', openPal);
  $('#palQ').addEventListener('input', renderPal);
  $('#palQ').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); palMove(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); palMove(-1); }
    if (e.key === 'Enter') { e.preventDefault(); palRun(palSel); }
  });
  $('#palList').addEventListener('click', e => { const li = e.target.closest('[data-pi]'); if (li) palRun(+li.dataset.pi); });
  $('#palList').addEventListener('pointermove', e => { const li = e.target.closest('[data-pi]'); if (li && +li.dataset.pi !== palSel) palMove(+li.dataset.pi - palSel); });

  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-pclose]')) return closePal();
    const sc = t.closest('[data-scroll]');
    if (sc) {
      const v = (sc.getAttribute('href') || '').slice(1);
      if (v === cur) { e.preventDefault(); const el = document.getElementById(sc.dataset.scroll); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
      pend = sc.dataset.scroll;
    }
    const gm = t.closest('[data-goto-mod]');
    if (gm) { closeModal(); return gotoPanel(MOD2SEC[gm.dataset.gotoMod] || 'modules'); }
    if (t.closest('[data-close]')) closeModal();
    const m = t.closest('[data-mod]');
    if (m) return openModule(m.dataset.mod);
    const cp = t.closest('[data-copy]');
    if (cp) return copy(cp.dataset.copy);
    const buy = t.closest('[data-buy]');
    if (buy) return openBuy(buy.dataset.buy);
    if (t.closest('[data-nav]') || (t.closest('a[href^="#"]') && innerWidth <= 900)) closeMenu();
  });
  $('#demoTabs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) demoStart(b.dataset.k); });
  $('#demoReset').addEventListener('click', () => demoStart($('#demo').dataset.k || 'ticket'));
  $('#dcLog').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b && !b.disabled) DACT[b.dataset.d](b); });
  $('#dcLog').addEventListener('change', e => { if (e.target.dataset.ds === 'tcat') demoSelect(e.target); });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); return; }
    if (e.key === 'Escape') { if (!$('#pal').hidden) return closePal(); if (!$('#modal').hidden) return closeModal(); closeMenu(); }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#modal').hidden) { e.preventDefault(); openPal(); }
  });

  /* poświata kart i oczy maskotki śledzące kursor */
  const eyes = $('#eyes'), art = $('#heroArt');
  let raf = 0, lx = 0, ly = 0;
  addEventListener('pointermove', e => {
    const s = e.target.closest && e.target.closest('.spot');
    if (s) { const r = s.getBoundingClientRect(); s.style.setProperty('--mx', (e.clientX - r.left) + 'px'); s.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    if (reduce || cur !== 'start') return;
    lx = e.clientX; ly = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = art.getBoundingClientRect(); if (!r.width) return;
      const dx = Math.max(-1, Math.min(1, (lx - (r.left + r.width * .52)) / r.width));
      const dy = Math.max(-1, Math.min(1, (ly - (r.top + r.height * .55)) / r.height));
      eyes.style.transform = `translate(${(dx * 46).toFixed(1)}px,${(dy * 34).toFixed(1)}px)`;
    });
  }, { passive: true });

  addEventListener('hashchange', route);
  route();
}
boot();
}
