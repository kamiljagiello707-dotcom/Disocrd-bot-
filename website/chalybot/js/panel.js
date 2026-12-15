/* ChalyBot: panel serwera. Ustawienia każdego modułu pochodzą z js/settings.js. */
const COLORS = ['#F5C518', '#FF8A3D', '#F2645C', '#E770B8', '#9D7BFF', '#5B9BFF', '#2FC6B4', '#7BD36A'];
const DEF_ON = ['tickets', 'vouch', 'moderation', 'automod', 'verify', 'welcome', 'roles', 'levels', 'giveaway', 'suggestions', 'logs', 'channels', 'embeds'];
const BASE_SECS = [['servers', 'Moje serwery', 'server'], ['overview', 'Przegląd', 'layout-dashboard'], ['modules', 'Moduły', 'layout-grid'], ['general', 'Ogólne', 'settings']];
const TOOL_SECS = [['audit', 'Dziennik zmian', 'history'], ['license', 'Licencja', 'key-round']];
const secInfo = id => { const b = [...BASE_SECS, ...TOOL_SECS].find(x => x[0] === id); return b ? { id, n: b[1], i: b[2] } : MOD[id] ? { id, n: MOD[id].name, i: MOD[id].icon, mod: MOD[id] } : null; };
const secName = k => k === 'mods' ? 'Moduły' : k === 'general' ? 'Ogólne' : MOD[k] ? MOD[k].name : k;
let P = { srv: store.get('srv', 'hub'), sec: 'overview', saved: null, draft: null, def: null, q: '', hl: '', mq: '', mcat: 'all', calc: { i: 0, amt: 200 } };

function defaultsFor(id) {
  const plan = planOf(id), D = { mods: {} };
  MODULES.forEach(m => { D.mods[m.id] = TR[m.tier] <= TR[plan] && (DEF_ON.includes(m.id) || (plan !== 'free' && ['exchange', 'security', 'invites'].includes(m.id)) || (plan === 'business' && ['shop', 'backup'].includes(m.id))); });
  Object.entries(SETTINGS).forEach(([k, groups]) => { D[k] = {}; groups.forEach(g => g[2].forEach(f => { D[k][f.k] = clone(f.d); })); });
  if (plan === 'free') D.tickets.cats = D.tickets.cats.slice(0, 3);
  return D;
}
function loadSrv(id) {
  P.srv = SRV(id).id;
  store.set('srv', P.srv);
  P.def = defaultsFor(P.srv);
  const D = clone(P.def), sv = store.get('set2.' + P.srv, null);
  if (sv) Object.keys(D).forEach(k => { if (sv[k] && typeof sv[k] === 'object') Object.assign(D[k], sv[k]); });
  P.saved = D;
  P.draft = clone(D);
}
const dirtyKeys = () => Object.keys(P.draft).filter(k => !same(P.draft[k], P.saved[k]));
const dirty = () => dirtyKeys().length > 0;
const secDirty = id => id === 'modules' ? !same(P.draft.mods, P.saved.mods) : P.draft[id] ? !same(P.draft[id], P.saved[id]) : false;
const isLocked = id => MOD[id] && TR[MOD[id].tier] > TR[planOf(P.srv)];
const curSrv = () => SRV(P.srv);

/* ---------- start i nawigacja ---------- */
function initPanel() {
  loadSrv(P.srv);
  const root = $('#v-panel');
  $('#srvSel').addEventListener('change', e => {
    if (dirty()) { e.target.value = P.srv; return nudgeSave(); }
    switchSrv(e.target.value);
  });
  $('#dnToggle').addEventListener('click', () => { const o = $('.dside').classList.toggle('open'); $('#dnToggle').setAttribute('aria-expanded', o); });
  root.addEventListener('input', panelInput);
  root.addEventListener('click', panelClick);
  root.addEventListener('keydown', e => {
    const t = e.target.closest('[data-tadd]');
    if (t && e.key === 'Enter') { e.preventDefault(); addTag(t); }
    if (t && e.key === 'Backspace' && !t.value) { const arr = P.draft[P.sec][t.dataset.tadd]; if (arr.length) { arr.pop(); redrawTags(t.dataset.tadd, true); changed(); } }
  });
  $('#sbSave').addEventListener('click', savePanel);
  $('#sbReset').addEventListener('click', () => { P.draft = clone(P.saved); renderSec(false); renderNav(); changed(); toast('Przywrócono zapisane ustawienia', 'rotate-ccw'); });
  renderPanel();
}
function showPanel(arg) {
  if (arg && secInfo(arg)) { if (arg !== P.sec || !$('#dBody').innerHTML || P.hl) showSec(arg, true); }
  else if (!$('#dBody').innerHTML) renderPanel();
}
function switchSrv(id) {
  loadSrv(id);
  P.sec = hasBot(curSrv()) ? 'overview' : 'servers';
  renderPanel();
  syncHash();
  toast('Panel serwera: ' + curSrv().name, 'server');
}
function nudgeSave() {
  const sb = $('#savebar'); sb.classList.remove('shake'); void sb.offsetWidth; sb.classList.add('shake');
  toast('Zapisz albo zresetuj zmiany przed zmianą serwera.', 'triangle-alert');
}
function renderPanel() {
  const s = curSrv();
  $('#srvSel').innerHTML = SAMPLE.servers.map(x => `<option value="${x.id}">${esc(x.name)}${hasBot(x) ? '' : ' (bez bota)'}</option>`).join('');
  $('#srvSel').value = s.id;
  $('#srvIc').textContent = s.name[0];
  $('#srvIc').style.background = s.color;
  $('#srvPlan').innerHTML = tierTag(planOf(s.id));
  if (!hasBot(s) && P.sec !== 'servers') P.sec = 'servers';
  renderNav();
  renderSec(true);
  changed();
}
function renderNav() {
  const plan = planOf(P.srv), q = P.q.trim().toLowerCase(), nobot = !hasBot(curSrv());
  const match = id => {
    if (!q) return true;
    const si = secInfo(id), txt = [si.n, si.mod ? si.mod.short : '', ...(SETTINGS[id] || []).flatMap(g => [g[0], ...g[2].map(f => f.l + ' ' + (f.h || ''))])].join(' ');
    return fuzzy(q, txt);
  };
  const btn = (id, extra = '') => {
    const si = secInfo(id), lk = isLocked(id), dis = nobot && id !== 'servers';
    const st = lk ? `<span class="lk">${ic('lock')}</span>` : secDirty(id) ? '<span class="dot ch" title="Niezapisane zmiany"></span>' : si.mod ? `<span class="dot ${P.draft.mods[id] ? 'on' : ''}" title="${P.draft.mods[id] ? 'Włączony' : 'Wyłączony'}"></span>` : '';
    return `<button type="button" data-sec="${id}" class="${id === P.sec ? 'on' : ''} ${lk ? 'locked' : ''}" ${dis ? 'disabled' : ''}>${ic(si.i)}<span>${si.n}</span>${extra}${st}</button>`;
  };
  let h = `<p>Serwer</p>${BASE_SECS.filter(b => match(b[0])).map(b => btn(b[0])).join('')}`;
  let hits = 0;
  CATS.filter(c => c.id !== 'all').forEach(c => {
    const list = MODULES.filter(m => m.cat === c.id && match(m.id));
    hits += list.length;
    if (list.length) h += `<p>${c.name}</p>` + list.map(m => btn(m.id)).join('');
  });
  h += `<p>Narzędzia</p><a class="dn-a" href="#kreator">${ic('layout-template')}<span>Kreator wiadomości</span>${ic('arrow-right', 'go')}</a>${TOOL_SECS.map(t => btn(t[0])).join('')}`;
  if (q && !hits && !BASE_SECS.some(b => match(b[0]))) h += `<p class="dn-none">Nic nie pasuje do „${esc(P.q)}”.</p>`;
  $('#dnav').innerHTML = h;
  const si = secInfo(P.sec);
  $('#dnCur').innerHTML = `${ic(si.i)}<span>${si.n}</span>`;
}
function showSec(id, fromRoute) {
  if (!secInfo(id)) id = 'overview';
  if (!hasBot(curSrv()) && id !== 'servers') id = 'servers';
  P.sec = id;
  $('.dside').classList.remove('open');
  $('#dnToggle').setAttribute('aria-expanded', 'false');
  renderNav();
  renderSec(true);
  if (!fromRoute) syncHash();
  const top = $('#v-panel .dmain').getBoundingClientRect().top;
  if (top < 0 || innerWidth <= 900) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  if (P.q || P.hl) { const hit = $('#dBody .hit'); if (hit) setTimeout(() => { hit.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); const f = $('input,select,textarea,button', hit); if (f && P.hl) f.focus({ preventScroll: true }); }, 140); }
  if (P.hl) setTimeout(() => { P.hl = ''; $$('#dBody .hit').forEach(x => { if (!P.q) x.classList.remove('hit'); }); }, 2600);
}
function syncHash() { try { history.replaceState(null, '', '#panel-' + P.sec); } catch (e) {} }

/* ---------- nagłówek i sekcje ---------- */
function renderSec(anim) {
  const si = secInfo(P.sec), s = curSrv(), plan = planOf(P.srv), m = si.mod;
  $('#dCrumb').innerHTML = `<span>${esc(s.name)}</span>${ic('chevron-right')}<span>${si.n}</span>`;
  $('#dTitle').textContent = P.sec === 'overview' ? s.name : si.n;
  $('#dSub').innerHTML = P.sec === 'overview' ? `${fmt(s.members)} członków · ${fmt(s.online)} online · ${tierTag(plan)}` : m ? `${tierTag(m.tier)}<span>${CATN[m.cat]}</span>` : SUBS[P.sec] || '';
  const body = $('#dBody');
  let h = '';
  if (m) {
    h = modHead(m) + (isLocked(m.id) ? lockHTML(m) : (!P.draft.mods[m.id] ? `<p class="limit off">${ic('info')}<span>Moduł jest wyłączony. Ustawienia zapiszą się, ale bot nie użyje ich, dopóki nie włączysz modułu.</span></p>` : '') + modBody(m.id));
  } else h = SEC_HTML[P.sec]();
  body.innerHTML = h;
  if (anim && !reduce) { body.style.animation = 'none'; void body.offsetWidth; body.style.animation = ''; }
}
const SUBS = { servers: 'Serwery, na których masz uprawnienie Zarządzanie serwerem.', modules: 'Włącz moduły, których używa serwer. Wyłączony moduł ukrywa swoje komendy.', general: 'Język, kolor wiadomości, dostęp do panelu i przenoszenie ustawień.', audit: 'Kto i kiedy zapisał zmiany w panelu tego serwera.', license: 'Plan serwera, ważność i moduły do odblokowania.' };
function modHead(m) {
  const lk = isLocked(m.id), on = !!P.draft.mods[m.id] && !lk;
  const n = (SETTINGS[m.id] || []).reduce((a, g) => a + g[2].length, 0);
  return `<div class="mhead ${on ? 'on' : ''}"><span class="mh-ic">${ic(m.icon)}</span>
    <div class="mh-t"><p class="lead">${m.short}</p><div class="mh-cmds">${m.commands.slice(0, 6).map(c => `<button type="button" class="cmd" data-copy="${esc(c[0].split(' <')[0].split(' [')[0])}">${esc(c[0].split(' <')[0].split(' [')[0])}</button>`).join('')}${m.commands.length > 6 ? `<a class="cmd more" href="#docs-${m.id}">+${m.commands.length - 6}</a>` : ''}</div></div>
    <div class="mh-a">${lk ? '' : `<label class="swl"><span>${on ? 'Włączony' : 'Wyłączony'}</span><span class="swi"><input type="checkbox" data-modsw="${m.id}" ${on ? 'checked' : ''} aria-label="Moduł ${m.name}"><span></span></span></label>`}
      <div class="mh-b"><span class="mut">${n} ${plural(n, 'ustawienie', 'ustawienia', 'ustawień')}</span>${lk ? '' : `<button type="button" class="btn ghost sm" data-modreset="${m.id}">${ic('rotate-ccw')}Domyślne</button>`}<a class="btn ghost sm" href="#docs-${m.id}">${ic('book-open')}Opis</a></div></div></div>`;
}
const lockHTML = m => `<div class="lockbox"><i>${ic('lock')}</i><h2>${m.name} wymaga licencji ${TIERS[m.tier].name}</h2><p>Ten serwer ma licencję ${PLAN_ACC[planOf(P.srv)]}. Kup licencję albo aktywuj klucz, żeby odblokować moduł i jego ${(SETTINGS[m.id] || []).reduce((a, g) => a + g[2].length, 0)} ustawień.</p>
  <ul class="plist center">${m.features.slice(0, 4).map(f => `<li>${ic('check')}${f}</li>`).join('')}</ul>
  <div class="cta"><a class="btn y" href="#zakup-${m.tier}">${ic('shopping-cart')}Kup ${TIERS[m.tier].name}</a><a class="btn ghost" href="#licencje" data-scroll="actForm">${ic('key-round')}Mam klucz</a></div></div>`;
const HAS_PREV = id => !!PREV[id];
function modBody(id) {
  const groups = (SETTINGS[id] || []).map(([t, i, fs]) => groupHTML(id, t, i, fs)).join('');
  const extra = EXTRA[id] ? EXTRA[id]() : '';
  if (!HAS_PREV(id)) return `<div class="sgrid">${groups}${extra}</div>`;
  return `<div class="mlay"><div class="mcol">${groups}${extra}</div><aside class="mside"><div class="sbox pvbox"><h3>${ic('eye')}Podgląd na Discordzie<span class="h3r live"><i></i>na żywo</span></h3><div class="prev" id="pv">${PREV[id]()}</div></div></aside></div>`;
}
function groupHTML(sec, t, i, fs) {
  return `<div class="sbox"><h3>${ic(i)}${t}</h3>${fs.map(f => fieldHTML(sec, f)).join('')}</div>`;
}

/* ---------- pola ustawień ---------- */
const rngTxt = (f, v) => (f.z && +v === 0) ? f.z : fmt(v) + (f.u || '');
const pvText = (kind, v) => kind === 'chan' ? '#' + String(v).replace(/\{kategoria\}/g, 'zamówienie').replace(/\{nick\}/g, 'kuba').replace(/\{numer\}/g, '0143').toLowerCase().replace(/\s+/g, '-') : String(v).replace(/\{user\}/g, 'Kuba');
function fieldHTML(sec, f) {
  const D = P.draft[sec], v = D[f.k], free = planOf(P.srv) === 'free';
  const lockedF = f.prem && free, dis = lockedF ? 'disabled' : '';
  const q = P.q.trim().toLowerCase(), hit = P.hl === sec + '.' + f.k || (q && fuzzy(q, f.l + ' ' + (f.h || '')));
  const L = esc(f.l);
  let c = '';
  switch (f.t) {
    case 'toggle': c = `<label class="swi"><input type="checkbox" data-f="${f.k}" ${v ? 'checked' : ''} ${dis} aria-label="${L}"><span></span></label>`; break;
    case 'select': c = `<select class="in" data-f="${f.k}" ${dis} aria-label="${L}">${opts(f.o, v)}</select>`; break;
    case 'num': c = `<label class="pct"><input class="in" type="number" data-f="${f.k}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${esc(v)}" ${dis} aria-label="${L}">${f.u ? `<span class="mut">${f.u}</span>` : ''}</label>`; break;
    case 'range': c = `<div class="rng"><input type="range" data-f="${f.k}" min="${f.min}" max="${f.max}" value="${v}" ${dis} aria-label="${L}" style="--p:${((v - f.min) / (f.max - f.min) * 100).toFixed(1)}%"><output data-o="${f.k}">${rngTxt(f, v)}</output></div>`; break;
    case 'text': c = `<input class="in" data-f="${f.k}" value="${esc(v)}" maxlength="100" ${dis} aria-label="${L}" placeholder="${f.k === 'nick' ? 'ChalyBot' : ''}">`; break;
    case 'area': c = `<textarea class="in" rows="3" data-f="${f.k}" maxlength="500" ${dis} aria-label="${L}">${esc(v)}</textarea>`; break;
    case 'pick': c = `<div class="pick" role="group" aria-label="${L}">${f.o.map(x => `<button type="button" data-pk="${f.k}" data-pv="${esc(x)}" class="${v.includes(x) ? 'on' : ''}" aria-pressed="${v.includes(x)}" ${dis}>${esc(x)}</button>`).join('')}</div>`; break;
    case 'tags': c = `<div class="tagin" data-tags="${f.k}">${tagsHTML(f.k, v)}</div>`; break;
    case 'color': c = `<div class="sw-c" role="group" aria-label="${L}">${COLORS.map(x => `<button type="button" data-ck="${f.k}" data-cv="${x}" style="background:${x}" class="${x === v ? 'on' : ''}" aria-label="Kolor ${x}" aria-pressed="${x === v}" ${dis}></button>`).join('')}<label class="cpick ${COLORS.includes(v) ? '' : 'on'}" title="Własny kolor" style="--c:${esc(v)}"><input type="color" data-ccol="${f.k}" value="${esc(v)}" aria-label="Własny kolor" ${dis}>${ic('plus')}</label></div>`; break;
    case 'filter': c = `<select class="in" data-ff="${f.k}" aria-label="Kara: ${L}" ${dis}>${opts(_PUN, v.a)}</select><label class="swi"><input type="checkbox" data-fo="${f.k}" ${v.on && !lockedF ? 'checked' : ''} ${dis} aria-label="${L}"><span></span></label>`; break;
    case 'logrow': c = `<select class="in" data-lc="${f.k}" aria-label="Kanał: ${L}">${opts(_C, v.ch)}</select><label class="swi"><input type="checkbox" data-lo="${f.k}" ${v.on ? 'checked' : ''} aria-label="${L}"><span></span></label>`; break;
    case 'rows': return `<div class="srow full ${hit ? 'hit' : ''}"><div><p>${f.l}<span class="cnt">${v.length} / ${rowsMax(f)}</span></p>${f.h ? `<small>${f.h}</small>` : ''}</div><div class="rows" data-rows="${f.k}">${rowsHTML(f, v)}</div></div>`;
  }
  const pv = f.pv ? `<small class="pvl">Wynik: <code data-pv="${f.k}">${esc(pvText(f.pv, v))}</code></small>` : '';
  const wide = ['filter', 'logrow', 'pick', 'tags', 'area'].includes(f.t);
  return `<div class="srow ${f.t === 'toggle' ? 'tg-r' : ''} ${wide ? 'wd' : ''} ${lockedF ? 'lockf' : ''} ${hit ? 'hit' : ''}"><div><p>${f.l}${lockedF ? ' ' + tierTag('premium') : ''}</p>${f.h ? `<small>${f.h}</small>` : ''}${pv}</div><div class="ctl">${c}</div></div>`;
}
const rowsMax = f => planOf(P.srv) === 'free' && f.freeMax !== undefined ? f.freeMax : f.max;
function rowsHTML(f, arr) {
  const cols = f.cols.map(c => c.w ? c.w + 'px' : 'minmax(0,1fr)').join(' ') + ' auto';
  const max = rowsMax(f), free = planOf(P.srv) === 'free';
  const cell = (c, v, i) => {
    const a = `data-rk="${f.k}" data-ri="${i}" data-rc="${c.k}" aria-label="${esc(c.l)} ${i + 1}"`;
    if (c.t === 'select') return `<select class="in" ${a}>${opts(c.o, v)}</select>`;
    if (c.t === 'num') return `<input class="in" type="number" ${a} min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${esc(v)}">`;
    return `<input class="in" ${a} value="${esc(v)}" maxlength="80">`;
  };
  return `<div class="rw rh" style="grid-template-columns:${cols}">${f.cols.map(c => `<span>${c.l}</span>`).join('')}<span></span></div>
    ${arr.map((r, i) => `<div class="rw" style="grid-template-columns:${cols}">${f.cols.map(c => cell(c, r[c.k], i)).join('')}<span class="rw-a"><button type="button" class="iconbtn sm" data-rup="${f.k}" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Przesuń wyżej">${ic('arrow-up')}</button><button type="button" class="iconbtn sm" data-rdown="${f.k}" data-i="${i}" ${i === arr.length - 1 ? 'disabled' : ''} aria-label="Przesuń niżej">${ic('arrow-down')}</button><button type="button" class="iconbtn sm del" data-rdel="${f.k}" data-i="${i}" aria-label="Usuń">${ic('trash-2')}</button></span></div>`).join('')}
    ${arr.length ? '' : '<p class="rw-empty">Lista jest pusta.</p>'}
    <div class="rw-add"><button type="button" class="btn ghost sm" data-radd="${f.k}" ${arr.length >= max ? 'disabled' : ''}>${ic('plus')}Dodaj</button>${free && f.freeMax !== undefined && arr.length >= f.freeMax ? `<a class="mut" href="#zakup-premium">Więcej w Premium (do ${f.max})</a>` : ''}</div>`;
}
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
function redrawRows(k) {
  const f = fieldOf(P.sec, k), box = $(`[data-rows="${k}"]`);
  box.innerHTML = rowsHTML(f, P.draft[P.sec][k]);
  const cnt = box.parentNode.querySelector('.cnt'); if (cnt) cnt.textContent = `${P.draft[P.sec][k].length} / ${rowsMax(f)}`;
}

/* ---------- sekcje stałe ---------- */
function last7() {
  const n = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'], d = new Date(), out = [];
  for (let i = 6; i >= 0; i--) out.push(i === 0 ? 'dziś' : n[new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getDay()]);
  return out;
}
function checklist() {
  const S = P.saved, plan = planOf(P.srv);
  return [
    ['Bot jest na serwerze', true, 'servers'],
    ['Tickety: kategorie i role obsługi', S.mods.tickets && S.tickets.staff.length > 0, 'tickets'],
    ['Weryfikacja nowych osób', S.mods.verify, 'verify'],
    ['Logi zdarzeń serwera', S.mods.logs && ['msg', 'members', 'mod'].some(k => S.logs[k].on), 'logs'],
    ['Powitania i autorole', S.mods.welcome && S.welcome.on, 'welcome'],
    ['AutoMod: filtry spamu i linków', S.mods.automod && S.automod.spam.on, 'automod'],
    ['Licencja Premium albo Business', plan !== 'free', 'license']
  ];
}
const SEC_HTML = {
  servers() {
    const list = SAMPLE.servers;
    return `<div class="srvs">${list.map((s, i) => {
      const bot = hasBot(s), plan = planOf(s.id), sv = store.get('set2.' + s.id, null);
      const on = bot ? Object.values(Object.assign(defaultsFor(s.id).mods, sv ? sv.mods : {})).filter(Boolean).length : 0;
      return `<article class="srv ${s.id === P.srv ? 'cur' : ''}" style="--sc:${s.color};animation-delay:${i * 50}ms"><div class="srv-ban"></div><span class="srv-av">${esc(s.name[0])}</span>
        <div class="srv-b"><h3>${esc(s.name)}</h3><p class="mut">${fmt(s.members)} członków · ${fmt(s.online)} online</p><div class="srv-t">${tierTag(plan)}${bot ? `<span class="chipx">${on} modułów</span>` : '<span class="chipx warn">Bot nie jest dodany</span>'}</div></div>
        <div class="srv-a">${bot ? `<button type="button" class="btn ${s.id === P.srv ? 'y' : 'ghost'} sm full" data-srv="${s.id}">${ic('sliders-horizontal')}${s.id === P.srv ? 'Otwarty' : 'Zarządzaj'}</button>` : `<a class="btn y sm full" href="${esc(CONFIG.inviteUrl)}" target="_blank" rel="noopener">${ic('user-plus')}Dodaj bota</a>${PREVIEW ? `<button type="button" class="btn ghost sm full" data-addbot="${s.id}">${ic('plug')}Symuluj dodanie</button>` : ''}`}</div></article>`;
    }).join('')}
    <a class="srv add" href="${esc(CONFIG.inviteUrl)}" target="_blank" rel="noopener"><span class="srv-plus">${ic('plus')}</span><b>Dodaj na nowy serwer</b><small>Potrzebujesz uprawnienia Zarządzanie serwerem.</small></a></div>
    ${PREVIEW ? `<p class="demo-note mt">${ic('info')}Przykładowe serwery. Po podłączeniu API pojawią się tu Twoje serwery z Discorda.</p>` : ''}`;
  },
  overview() {
    const s = curSrv(), on = Object.values(P.draft.mods).filter(Boolean).length, days = last7(), max = Math.max(...s.week), sum = s.week.reduce((a, b) => a + b, 0);
    const cl = checklist(), done = cl.filter(x => x[1]).length, C = 2 * Math.PI * 34, pct = done / cl.length;
    return `<div class="kpis">
      <div class="kpi hl"><span>${ic('users')}Członkowie</span><b>${fmt(s.members)}</b><small>${fmt(s.online)} online teraz</small></div>
      <div class="kpi"><span>${ic('ticket')}Otwarte tickety</span><b>${s.stats.tickets}</b><small>${P.saved.tickets.cats.length} kategorie w panelu</small></div>
      <div class="kpi"><span>${ic('gavel')}Akcje moderacji</span><b>${s.stats.actions}</b><small>ostatnie 7 dni</small></div>
      <div class="kpi"><span>${ic('arrow-left-right')}Zlecenia exchange</span><b>${s.stats.orders}</b><small>${s.stats.volume ? money(s.stats.volume) + ' obrotu w 7 dni' : 'moduł poza licencją'}</small></div>
    </div>
    <div class="g2">
      <div class="card"><div class="ch-h"><h3>Wiadomości dziennie</h3><p>${fmt(sum)} w 7 dni</p></div><div class="bars">${s.week.map((v, i) => `<div><b>${fmt(v)}</b><i style="height:${(max ? v / max * 100 : 0).toFixed(1)}%;animation-delay:${i * 60}ms"></i><span>${days[i]}</span></div>`).join('')}</div></div>
      <div class="card setup"><div class="ch-h"><h3>Konfiguracja serwera</h3><div class="ring sm"><svg viewBox="0 0 80 80"><circle class="bgc" cx="40" cy="40" r="34"/><circle class="fgc" cx="40" cy="40" r="34" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg><div><b>${Math.round(pct * 100)}%</b></div></div></div>
        <ul class="steps2">${cl.map(([t, ok, sec]) => `<li class="${ok ? 'ok' : ''}"><button type="button" data-sec="${sec}"><span class="ck">${ic(ok ? 'check' : 'circle-dot')}</span>${t}${ic('chevron-right', 'go')}</button></li>`).join('')}</ul></div>
    </div>
    <div class="g2 rev">
      <div class="card"><div class="ch-h"><h3>Ostatnie zdarzenia</h3><span class="tier free">przykładowe</span></div><ul class="feed">${SAMPLE.activity.map(a => `<li><span class="ib">${ic(a[0])}</span><p>${a[1]}</p><small>${a[2]} temu</small></li>`).join('')}</ul></div>
      <div class="card"><div class="ch-h"><h3>Szybkie akcje</h3></div><div class="qa">
        <button type="button" data-sec="modules">${ic('layout-grid')}<b>Moduły</b><small>${on} z ${MODULES.length} włączonych</small></button>
        <a href="#kreator">${ic('layout-template')}<b>Kreator wiadomości</b><small>Panel z przyciskami</small></a>
        <button type="button" data-sec="tickets">${ic('ticket')}<b>Tickety</b><small>Kategorie i obsługa</small></button>
        <button type="button" data-sec="license">${ic('key-round')}<b>Licencja</b><small>${TIERS[planOf(P.srv)].name}</small></button>
        <button type="button" data-sec="audit">${ic('history')}<b>Dziennik</b><small>${store.get('audit.' + P.srv, []).length} wpisów</small></button>
        <a href="#wsparcie">${ic('life-buoy')}<b>Pomoc</b><small>Utwórz ticket</small></a></div></div>
    </div>`;
  },
  modules() {
    const plan = planOf(P.srv), D = P.draft.mods, q = P.mq.trim().toLowerCase();
    const list = MODULES.filter(m => (P.mcat === 'all' || m.cat === P.mcat) && (!q || fuzzy(q, (m.name + ' ' + m.short))));
    return `<div class="mtools"><label class="search sm"><i>${ic('search')}</i><input id="mQ" type="search" placeholder="Szukaj modułu" value="${esc(P.mq)}" autocomplete="off"></label>
      <div class="chips">${CATS.map(c => `<button type="button" class="chip ${P.mcat === c.id ? 'on' : ''}" data-mcat="${c.id}">${c.name}</button>`).join('')}</div>
      <div class="mt-r"><button type="button" class="btn ghost sm" data-mall>${ic('toggle-right')}Włącz dostępne</button><button type="button" class="btn ghost sm" data-mnone>Wyłącz wszystkie</button></div></div>
      <p class="count">Włączone: <b id="modOn">${Object.values(D).filter(Boolean).length}</b> z ${MODULES.length}. Kłódka oznacza moduł spoza licencji ${TIERS[plan].name}.</p>
      <div class="togs">${list.map((m, i) => {
        const lk = TR[m.tier] > TR[plan], v = !!D[m.id] && !lk;
        return `<div class="tg ${v ? 'on' : ''} ${lk ? 'locked' : ''}" style="animation-delay:${i * 20}ms"><span class="ib">${ic(lk ? 'lock' : m.icon)}</span><div><p>${m.name}${lk ? tierTag(m.tier) : ''}</p><small>${m.short}</small><button type="button" class="lnk" data-sec="${m.id}">${lk ? 'Co odblokujesz' : 'Ustawienia'}${ic('arrow-right')}</button></div><label class="swi"><input type="checkbox" data-modt="${m.id}" ${v ? 'checked' : ''} ${lk ? 'disabled' : ''} aria-label="Moduł ${m.name}"><span></span></label></div>`;
      }).join('') || '<p class="empty">Brak modułów dla tego filtra.</p>'}</div>`;
  },
  general() {
    return `<div class="mlay"><div class="mcol">${SETTINGS.general.map(([t, i, fs]) => groupHTML('general', t, i, fs)).join('')}
      <div class="sbox"><h3>${ic('file-json')}Eksport i import ustawień</h3><div class="pad2"><p class="mut">Skopiuj ustawienia wszystkich modułów i wklej je na innym serwerze. Import zmienia tylko szkic: sprawdzisz go przed zapisem.</p>
        <div class="btnrow"><button type="button" class="btn ghost sm" data-exp>${ic('copy')}Kopiuj JSON</button><button type="button" class="btn ghost sm" data-dl>${ic('download')}Pobierz plik</button><button type="button" class="btn ghost sm" data-imp>${ic('upload')}Importuj</button></div></div></div>
      <div class="sbox danger"><h3>${ic('triangle-alert')}Strefa resetu</h3><div class="pad2"><p class="mut">Przywraca domyślne ustawienia wszystkich modułów na tym serwerze. Zmiana trafi do szkicu, więc możesz ją jeszcze cofnąć.</p><div class="btnrow"><button type="button" class="btn bad-g sm" data-resetall>${ic('rotate-ccw')}Przywróć wszystko</button></div></div></div></div>
      <aside class="mside"><div class="sbox pvbox"><h3>${ic('eye')}Podgląd na Discordzie<span class="h3r live"><i></i>na żywo</span></h3><div class="prev" id="pv">${PREV.general()}</div></div></aside></div>`;
  },
  audit() {
    const a = store.get('audit.' + P.srv, []);
    return `<div class="card">${a.length ? `<ul class="audit">${a.map(x => `<li><span class="av" style="--ac:${AUTH ? AUTH.color : '#F5C518'}">${esc((x.who || '?')[0])}</span><div><p><b>${esc(x.who)}</b> zapisał(a) zmiany: ${x.secs.map(k => `<span class="chipx">${esc(secName(k))}</span>`).join(' ')}</p><small>${fdt(x.t)} · ${ago(x.t)}</small></div></li>`).join('')}</ul>
      <div class="btnrow mt"><button type="button" class="btn ghost sm" data-audclr>${ic('trash-2')}Wyczyść dziennik</button></div>`
      : `<div class="tempty"><i>${ic('history')}</i><p>Dziennik jest pusty. Każdy zapis panelu pojawi się tutaj z listą zmienionych modułów.</p></div>`}</div>
      ${P.saved.general.audit ? '' : `<p class="limit">${ic('info')}<span>Dziennik jest wyłączony w sekcji Ogólne, więc nowe zapisy się tu nie pojawią.</span></p>`}`;
  },
  license() {
    const plan = planOf(P.srv), lic = licOf(P.srv), pl = PLAN(plan);
    const until = !lic ? 'Bez terminu' : lic.exp === null ? 'Dożywotnio' : fdate(lic.exp);
    const left = lic && lic.exp ? Math.max(0, Math.ceil((lic.exp - Date.now()) / DAY)) : null;
    const up = MODULES.filter(m => TR[m.tier] > TR[plan]);
    return `<div class="g2"><div class="sbox"><h3>${ic('key-round')}Aktualna licencja</h3>
      <div class="srow tg-r"><div><p>Plan</p></div><div class="ctl">${tierTag(plan)}</div></div>
      <div class="srow tg-r"><div><p>Ważna do</p>${left !== null ? `<small>${left} ${plural(left, 'dzień', 'dni', 'dni')} do końca</small>` : ''}</div><div class="ctl"><b>${until}</b></div></div>
      <div class="srow tg-r"><div><p>Klucz</p></div><div class="ctl"><code>${lic ? esc(keyMask(lic.key)) : 'Nie wymaga klucza'}</code></div></div>
      ${lic && lic.exp ? `<div class="srow"><div><p>Wykorzystano okres</p></div><div class="ctl full"><div class="xp big"><i style="width:${Math.min(100, Math.max(4, (Date.now() - lic.created) / (lic.exp - lic.created) * 100)).toFixed(1)}%"></i></div></div></div>` : ''}
      <div class="srow"><div><p>W planie</p></div><div class="ctl"><ul class="plist">${pl.points.map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></div></div>
      <div class="lst-add row"><a class="btn y sm" href="#zakup-${plan === 'free' ? 'premium' : plan}">${ic('crown')}${plan === 'free' ? 'Kup licencję' : 'Przedłuż'}</a>${plan === 'premium' ? `<a class="btn ghost sm" href="#zakup-business">Przejdź na Business</a>` : ''}<a class="btn ghost sm" href="#licencje" data-scroll="actForm">${ic('key-round')}Aktywuj klucz</a></div></div>
      <div class="sbox"><h3>${ic('lock-open')}Wyższy plan odblokuje</h3>${up.length ? `<ul class="feed pad">${up.map(m => `<li><span class="ib">${ic(m.icon)}</span><p>${m.name}<br><small>${m.short}</small></p>${tierTag(m.tier)}</li>`).join('')}</ul>` : `<p class="pad mut">Masz najwyższy plan. Wszystkie moduły są odblokowane.</p>`}</div></div>`;
  }
};
/* dodatkowe karty pod ustawieniami niektórych modułów */
const EXTRA = {
  moderation: () => `<div class="sbox"><h3>${ic('file-text')}Ostatnie sprawy<span class="h3r"><span class="tier free">przykładowe</span></span></h3><div class="scroll"><table class="tbl stack cases"><thead><tr><th>Nr</th><th>Kara</th><th>Osoba</th><th>Powód</th><th>Moderator</th><th>Kiedy</th></tr></thead><tbody>${SAMPLE.cases.map(c => `<tr><td data-l="Nr">#${c[0]}</td><td data-l="Kara">${c[1]}</td><td data-l="Osoba">${c[2]}</td><td data-l="Powód">${c[3]}</td><td data-l="Moderator">${c[4]}</td><td data-l="Kiedy">${c[5]}</td></tr>`).join('')}</tbody></table></div></div>`,
  backup: () => `<div class="sbox"><h3>${ic('archive')}Zapisane kopie<span class="h3r"><span class="tier free">przykładowe</span></span></h3><ul class="feed pad">${[0, 1, 2, 3].map(i => `<li><span class="ib">${ic('archive')}</span><p>Kopia ${i === 0 ? 'automatyczna' : i === 2 ? 'ręczna' : 'automatyczna'}<br><small>${fdt(Date.now() - (i + 0.3) * DAY)} · ${84 - i * 2} kanałów, ${23 - (i > 1 ? 1 : 0)} ról</small></p><button type="button" class="btn ghost sm" data-pvact="Przywracanie kopii zadziała po podłączeniu bota.">Przywróć</button></li>`).join('')}</ul></div>`,
  embeds: () => `<div class="sbox"><h3>${ic('layout-template')}Kreator wiadomości</h3><div class="pad2"><p class="mut">Ogłoszenia, panele z przyciskami, menu wyboru i obrazy złożysz z bloków w kreatorze. Gotowe wiadomości wyślesz od razu albo zaplanujesz.</p><div class="btnrow"><a class="btn y sm" href="#kreator">${ic('layout-template')}Otwórz kreator</a></div></div></div>`
};

/* ---------- podglądy na Discordzie ---------- */
const wl = () => P.draft.mods.whitelabel && planOf(P.srv) === 'business';
const bname = () => (wl() && P.draft.whitelabel.name) || P.draft.general.nick || 'ChalyBot';
const bcolor = () => (wl() && P.draft.whitelabel.color) || P.draft.general.color || '#F5C518';
function dm(body, o = {}) {
  return `<div class="dmsg">${o.user ? `<div class="dav u">${esc(o.user[0])}</div>` : `<div class="dav">${BOTSVG}</div>`}<div class="dm-b">${o.slash ? `<p class="slash">${ic('command')} <b>${esc(o.slash[0])}</b> użył(a) <b>${esc(o.slash[1])}</b></p>` : ''}${o.eph ? `<p class="eph">${ic('eye')}Tylko Ty widzisz tę wiadomość</p>` : ''}<p class="dm-n">${o.user ? `<b class="u">${esc(o.user)}</b>` : `<b>${esc(o.name || bname())}</b><span class="app">APLIKACJA</span>`}<span class="tm">${o.ch ? 'w ' + esc(o.ch) + ' · ' : ''}dziś o ${hhmm()}</span></p>${body}</div></div>`;
}
const cv = (body, color) => `<div class="cv2" style="border-left-color:${color || bcolor()}">${body}</div>`;
const pbtn = (l, s = 'sec', icn) => `<button type="button" class="db ${s}" data-pvact="Podgląd: tak zareaguje przycisk „${esc(l)}” na serwerze.">${icn ? ic(icn) : ''}${esc(l)}</button>`;
const fill = (t, map) => esc(t).replace(/\{(\w+)\}/g, (m, k) => map[k] !== undefined ? map[k] : m);
const mention = n => `<span class="mention">@${esc(n)}</span>`;
const off = t => `<p class="pv-off">${ic('info')}${t}</p>`;
const STYLE_MAP = { Niebieski: 'pri', Szary: 'sec', Zielony: 'suc', Czerwony: 'dan' };
const PREV = {
  general() {
    const G = P.draft.general;
    return dm(cv(`<p class="cv-t">Zapisano ustawienia</p><p>Tak wyglądają odpowiedzi ${esc(bname())} na tym serwerze. Język: ${esc(G.lang)}, data: ${esc(G.dateFmt)}.</p>`), { eph: G.ephemeral, slash: ['Kuba', '/ustawienia'] })
      + (G.maint ? dm(cv(`<p class="cv-t">${ic('wrench')} Przerwa techniczna</p><p>${esc(G.maintMsg)}</p>`, '#FFB547'), { eph: 1 }) : '');
  },
  tickets() {
    const D = P.draft.tickets;
    return dm(cv(`<p class="cv-t">Centrum pomocy</p><p>Wybierz kategorię. Otworzymy prywatny kanał, który widzisz tylko Ty i obsługa.</p><div class="dsel">Wybierz kategorię ticketa${ic('chevron-down')}</div><div class="dopts">${D.cats.map(c => `<div><b>${esc(c.n) || 'Bez nazwy'}</b><small>${esc(c.d)}</small></div>`).join('') || '<div><small>Brak kategorii</small></div>'}</div><p class="tm">Godziny pracy: ${esc(D.hours)} · limit ${D.limit} na osobę</p>`), { ch: '#centrum-pomocy' })
      + dm(cv(`<p class="cv-t">Ticket ${esc(pvText('chan', D.format))}</p><p>${D.pingStaff !== 'Nikogo' ? mention(D.pingStaff.replace('@', '')) + ' ' : ''}Nowy ticket od ${mention('Kuba')}.</p><div class="dbtns">${D.claim ? pbtn('Przejmij', 'suc', 'hand') : ''}${pbtn('Zamknij', 'dan', 'lock')}</div>${D.autoClose !== 'Nigdy' ? `<p class="tm">Zamknie się po ${esc(D.autoClose)} bez odpowiedzi${D.remind ? ', z przypomnieniem' : ''}.</p>` : ''}`));
  },
  exchange() {
    const D = P.draft.exchange;
    if (!D.pairs.length) return off('Dodaj parę, żeby zobaczyć kalkulator.');
    const i = Math.min(P.calc.i, D.pairs.length - 1);
    return dm(cv(`<p class="cv-t">Kalkulator wymiany</p><p>Czynne ${esc(D.hours)} · od ${money(+D.min || 0)} do ${money(+D.max || 0)}${+D.daily ? ` · dziennie do ${money(+D.daily)}` : ''}</p><div class="calc c2"><label>Para<select data-calc="i">${D.pairs.map((p, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(p.f)} → ${esc(p.to)} (${p.fee}%)</option>`).join('')}</select></label><label>Kwota (zł)<input type="number" data-calc="amt" value="${P.calc.amt}" min="0" inputmode="decimal"></label></div><div id="calcRes">${calcRes()}</div><div class="dbtns">${pbtn('Złóż zlecenie', 'suc', 'check')}${pbtn('Tabela kursów', 'sec', 'list')}</div>${D.verifiedOnly ? '<p class="tm">Zlecenia tylko dla zweryfikowanych.</p>' : ''}`), { ch: D.channel });
  },
  shop() {
    const D = P.draft.shop, cur = { PLN: 'zł', EUR: '€', USD: '$' }[D.currency];
    const price = p => Number(p).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + cur;
    return dm(cv(`<p class="cv-t">Sklep</p>${D.products.map(p => `<div class="pv-prod"><div><b>${esc(p.n)}</b><small>${price(p.p)}${D.showStock ? ` · ${+p.s ? 'stan: ' + p.s : '<span class="red">brak</span>'}` : ''}</small></div>${pbtn(+p.s || !D.showStock ? 'Kup' : 'Powiadom', +p.s || !D.showStock ? 'suc' : 'sec')}</div>`).join('') || '<p>Brak produktów.</p>'}<div class="dbtns">${D.cart ? pbtn('Koszyk (0)', 'pri', 'shopping-cart') : ''}${D.codes.length ? pbtn('Mam kod rabatowy', 'sec', 'badge-percent') : ''}</div>`), { ch: D.channel });
  },
  vouch() {
    const D = P.draft.vouch;
    return dm(cv(`<p class="cv-t">Nowa opinia ${'★'.repeat(5)}</p><p>„Szybka wymiana, wszystko jasno opisane. Polecam!”</p><div class="res"><div><span>Od</span><b>${D.anon ? 'Anonim' : '@Kuba'}</b></div><div><span>Dla</span><b>@Ola.exchange</b></div><div><span>Transakcja</span><b>${D.requireTx ? 'E-0381' : 'nie wymagana'}</b></div></div>`, '#3DD68C'), { ch: D.counter ? D.channel + '-1248' : D.channel })
      + (D.minLen ? `<p class="pv-note">Komentarz musi mieć co najmniej ${D.minLen} znaków. Limit: ${esc(D.cooldown.toLowerCase())}.</p>` : '');
  },
  moderation() {
    const D = P.draft.moderation, s = curSrv();
    return `<p class="pv-cap">Wiadomość prywatna do ukaranej osoby</p>` + (D.dm ? dm(cv(`<p class="cv-t">Wyciszenie na ${esc(D.muteTime)} · ${esc(s.name)}</p><div class="res"><div><span>Powód</span><b>Spam</b></div><div><span>Sprawa</span><b>#319</b></div><div><span>Moderator</span><b>${D.hideMod ? 'ukryty' : 'Mati'}</b></div></div><p class="tm">Ostrzeżenia: ${D.warnMute} = wyciszenie, ${D.warnKick} = wyrzucenie, ${D.warnBan} = ban. Wygasają: ${esc(D.warnExpire.toLowerCase())}.</p>${D.appeal ? `<div class="dbtns">${pbtn('Odwołaj się', 'sec', 'hand')}</div>` : ''}`, '#F2645C')) : off('Wiadomości prywatne o karach są wyłączone.'));
  },
  automod() {
    const D = P.draft.automod, f = ['links', 'invites', 'spam'].find(k => D[k].on) || 'links';
    const L = { links: 'link spoza dozwolonych domen', invites: 'zaproszenie na inny serwer', spam: `${D.spamCount} wiadomości w 5 sekund` };
    return (D.notify ? dm(`<p>${mention('nowy.user')}, wiadomość usunięta: ${L[f]}. Kara: <b>${esc(D[f].a.toLowerCase())}</b>.</p><p class="tm">Ta wiadomość zniknie za 5 sekund.</p>`) : off('Informacja na kanale jest wyłączona: bot działa po cichu.'))
      + `<div class="pv-list">${SETTINGS.automod[0][2].map(x => `<span class="${D[x.k].on ? 'on' : ''}">${ic(D[x.k].on ? 'check' : 'minus')}${x.l}</span>`).join('')}</div>`;
  },
  security() {
    const D = P.draft.security;
    return dm(cv(`<p class="cv-t">${ic('shield-alert')} Wykryto raid</p><p>${D.joins + 4} nowych kont w 10 sekund (próg: ${D.joins}). Reakcja: <b>${esc(D.action.toLowerCase())}</b>.</p>${D.action === 'Włącz lockdown' ? `<p class="tm">Zablokowano ${D.lockCh.length || 'wszystkie'} ${D.lockCh.length ? plural(D.lockCh.length, 'kanał', 'kanały', 'kanałów') : 'kanały'}. Odblokowanie: ${esc(D.autoUnlock.toLowerCase())}.</p>` : ''}<div class="dbtns">${pbtn('Zakończ lockdown', 'suc', 'lock-open')}${pbtn('Pokaż konta', 'sec', 'users')}</div>`, '#F2645C'), { ch: '#logi-serwera' }) + `<p class="pv-note">Powiadomienie dla: ${D.alert.map(esc).join(', ') || 'nikogo'}</p>`;
  },
  verify() {
    const D = P.draft.verify;
    const how = { 'Sam przycisk': 'Kliknij przycisk, żeby dostać dostęp.', 'Captcha z kodem': 'Kliknij przycisk i wybierz kod z obrazka.', 'Pytanie z odpowiedzią': 'Kliknij przycisk i odpowiedz na pytanie z regulaminu.' }[D.method];
    return dm(cv(`<p class="cv-t">Weryfikacja</p><p>${how}${D.accAge !== 'Bez limitu' ? ` Konto musi mieć co najmniej ${esc(D.accAge)}.` : ''}</p><div class="dbtns">${pbtn('Zweryfikuj się', 'suc', 'badge-check')}</div>`), { ch: D.channel })
      + (D.method === 'Captcha z kodem' ? dm(`<p>Który kod widzisz?</p><div class="capt">K7PX</div><div class="dbtns">${pbtn('K7PX')}${pbtn('M4TA')}${pbtn('Q2ZN')}</div><p class="tm">Pozostało prób: ${D.attempts}. Potem: ${esc(D.failAction.toLowerCase())}.</p>`, { eph: 1 }) : '')
      + dm(`<p>Gotowe! Nadano rolę ${mention(D.role.replace('@', ''))}${D.remove !== 'Brak' ? ` i zdjęto ${mention(D.remove.replace('@', ''))}` : ''}.</p>`, { eph: 1 });
  },
  welcome() {
    const D = P.draft.welcome, s = curSrv();
    const msg = fill(D.msg, { user: mention('Kuba'), server: esc(s.name), count: fmt(s.members + 1) });
    return (D.on ? dm(`<p>${msg}</p>${D.card ? `<div class="wcard" style="background:linear-gradient(135deg,${esc(D.color)},#17181C 85%)"><div class="wav">K</div><b>${fill(D.cardText, { user: 'Kuba' })}</b><span>Członek nr ${fmt(s.members + 1)} na ${esc(s.name)}</span></div>` : ''}`, { ch: D.channel }) : off('Powitania są wyłączone.'))
      + (D.dm ? `<p class="pv-cap">Wiadomość prywatna</p>` + dm(`<p>${esc(D.dmMsg)}</p>`) : '')
      + (D.bye ? `<p class="pv-cap">Pożegnanie na ${esc(D.byeCh)}</p>` + dm(`<p>${fill(D.byeMsg, { user: '<b>Kuba</b>', count: fmt(s.members) })}</p>`) : '')
      + `<p class="pv-note">Autorole: ${D.autoroles.map(esc).join(', ') || 'brak'} · ${esc(D.delay.toLowerCase())}</p>`;
  },
  roles() {
    const D = P.draft.roles;
    const body = D.type === 'Przyciski' ? `<div class="dbtns">${D.items.map(x => pbtn(x.l, STYLE_MAP[x.s])).join('')}</div>` : `<div class="dsel">Wybierz role${ic('chevron-down')}</div><div class="dopts">${D.items.map(x => `<div><b>${esc(x.l)}</b><small>${esc(x.r)}</small></div>`).join('')}</div>`;
    return dm(cv(`<p class="cv-t">Wybierz role</p><p>${D.mode === 'Jedna z grupy' ? 'Możesz mieć jedną rolę z tego panelu.' : D.mode === 'Tylko dodaj' ? 'Kliknij, żeby dodać rolę.' : 'Kliknij, żeby dodać albo zdjąć rolę.'}${D.maxRoles ? ` Limit: ${D.maxRoles}.` : ''}</p>${D.items.length ? body : '<p>Dodaj role do panelu.</p>'}`), { ch: D.channel })
      + (D.confirm ? dm(`<p>Dodano rolę ${mention((D.items[0] || { r: '@VIP' }).r.replace('@', ''))}.</p>`, { eph: 1 }) : '');
  },
  levels() {
    const D = P.draft.levels, r = [...D.rewards].sort((a, b) => a.lv - b.lv);
    return (D.lvlMsg !== 'Wyłączona' ? dm(`<p>${fill(D.lvlText, { user: mention('Kuba'), level: '<b>28</b>' })}</p>`, { ch: D.lvlMsg === 'W DM' ? 'wiadomości prywatnej' : D.lvlCh }) : off('Wiadomości o awansie są wyłączone.'))
      + dm(`<div class="dcard" style="--pc:${esc(D.cardColor)}"><div class="top"></div><div class="bd"><div class="av">K</div><div class="row"><b>Kuba</b><span>Poziom 27${D.showRank ? ' · #11' : ''}</span></div><div class="xp"><i style="width:80%"></i></div><div class="g"><div>XP za wiadomość<b>${D.xpMin}–${D.xpMax}</b></div><div>Odstęp<b>${esc(D.cooldown)}</b></div><div>Głosowy<b>${D.voice ? D.voiceXp + ' XP/min' : 'brak'}</b></div></div></div></div>`, { slash: ['Kuba', '/profil'] })
      + `<div class="pv-list">${r.map(x => `<span class="on">${ic('gift')}Poziom ${x.lv}: ${esc(x.r)}</span>`).join('') || '<span>Brak nagród</span>'}</div>`;
  },
  economy() {
    const D = P.draft.economy;
    return dm(cv(`<p class="cv-t">Nagroda dzienna</p><p>Dostajesz <b>${fmt(D.daily)} ${esc(D.name)}</b>${D.streak ? ' + 30% za serię 3 dni' : ''}. Saldo: <b>${fmt(D.start + D.daily)} ${esc(D.name)}</b>.</p><p class="tm">Następna nagroda za 24 h.</p>`), { slash: ['Kuba', '/daily'] })
      + (D.items.length ? dm(cv(`<p class="cv-t">Sklep ról</p>${D.items.map(x => `<div class="pv-prod"><div><b>${esc(x.n)}</b><small>${fmt(x.p)} ${esc(D.name)}${x.r !== 'Brak' ? ' · ' + esc(x.r) : ''}</small></div>${pbtn('Kup', 'suc')}</div>`).join('')}`), { slash: ['Kuba', '/sklep'] }) : '');
  },
  giveaway() {
    const D = P.draft.giveaway, req = [D.reqRole !== 'Brak' ? 'rola ' + esc(D.reqRole) : '', D.reqLevel ? 'poziom ' + D.reqLevel : '', D.reqInv ? D.reqInv + ' zaproszeń' : '', D.accAge !== 'Bez limitu' ? 'konto od ' + esc(D.accAge) : ''].filter(Boolean);
    return dm(`${D.ping !== 'Brak' ? `<p><span class="mention">${esc(D.ping)}</span></p>` : ''}` + cv(`<p class="cv-t">${ic('gift')} Konkurs: Nitro na miesiąc</p><div class="res"><div><span>Zwycięzcy</span><b>1</b></div><div><span>Koniec</span><b>za 2 dni</b></div><div><span>Uczestnicy</span><b>184</b></div></div><p>Wymagania: ${req.join(', ') || 'brak'}.${D.bonus.length ? ` Dodatkowe losy: ${D.bonus.map(b => esc(b.r) + ' ×' + b.x).join(', ')}.` : ''}</p><div class="dbtns">${pbtn('Weź udział', 'suc', 'party-popper')}</div>`), { ch: D.channel });
  },
  invites() {
    const D = P.draft.invites;
    return dm(`<p>${fill(D.msg, { user: mention('Ola'), inviter: '<b>Kuba</b>', invites: '17' })}</p>`, { ch: D.channel })
      + `<div class="pv-list">${[...D.rewards].sort((a, b) => a.n - b.n).map(x => `<span class="on">${ic('gift')}${x.n} ${plural(x.n, 'zaproszenie', 'zaproszenia', 'zaproszeń')}: ${esc(x.r)}</span>`).join('') || '<span>Brak nagród</span>'}</div>`;
  },
  suggestions() {
    const D = P.draft.suggestions;
    return dm(cv(`<p class="cv-t">Sugestia #57</p><p>Dodajcie kanał z ofertami pracy dla grafików.</p><p class="tm">Autor: ${D.anon ? 'anonim' : '@Kuba'} · status: oczekuje${D.autoAccept ? ` · akceptacja przy ${D.autoAccept} głosach` : ''}</p><div class="dbtns">${pbtn('24', 'suc', 'check')}${pbtn('3', 'dan', 'x')}</div>`), { ch: D.channel })
      + (D.thread ? `<p class="pv-note">${ic('messages-square')}Wątek: „Sugestia #57: dyskusja”</p>` : '');
  },
  logs() {
    const D = P.draft.logs, ev = { msg: ['Wiadomość usunięta', '@Kuba w #ogólny: „cześć wszystkim”'], members: ['Nowa osoba', '@Ola dołączyła · konto ma 2 lata'], roles: ['Zmiana ról', '@Kuba dostał @VIP'], channels: ['Kanał utworzony', '#promocje'], voice: ['Kanał głosowy', '@Mati dołączył do Lobby'], mod: ['Kara #319', 'Wyciszenie @spamer na 1 h'], invites: ['Zaproszenie', 'Kuba utworzył discord.gg/xyz'], server: ['Serwer', 'Nowy boost od @Ola'] };
    const on = Object.keys(ev).filter(k => D[k].on);
    return on.length ? on.slice(0, 4).map(k => dm(cv(`<p class="cv-t">${ev[k][0]}</p><p>${esc(ev[k][1])}</p>`, '#5B9BFF'), { ch: D[k].ch })).join('') + (on.length > 4 ? `<p class="pv-note">i ${on.length - 4} ${plural(on.length - 4, 'inna grupa', 'inne grupy', 'innych grup')}</p>` : '') : off('Wszystkie grupy logów są wyłączone.');
  },
  channels() {
    const D = P.draft.channels, s = curSrv();
    const f = t => esc(t).replace(/\{members\}/g, fmt(s.members)).replace(/\{online\}/g, fmt(s.online)).replace(/\{boosts\}/g, '14').replace(/\{bots\}/g, '6');
    return `<div class="chlist"><p class="dc-cat">Statystyki</p>${D.counters.map(c => `<p class="dc-ch">${ic(c.type === 'Głosowy' ? 'volume-2' : 'hash')}${f(c.t)}</p>`).join('') || '<p class="dc-ch">Brak liczników</p>'}<p class="dc-cat">Kanały głosowe</p><p class="dc-ch">${ic('plus')}${esc(D.voice)}</p><p class="dc-ch">${ic('volume-2')}${esc(pvText('voice', D.voiceName))}${+D.voiceLimit ? ` <small>0/${D.voiceLimit}</small>` : ''}</p></div><p class="pv-note">Właściciel kanału: ${D.ownerPerms.map(x => x.toLowerCase()).join(', ') || 'brak uprawnień'}.</p>`;
  },
  custom() {
    const D = P.draft.custom, c = D.cmds[0], a = D.auto[0];
    return (c ? dm(`<p>${esc(c.r)}</p>`, { slash: ['Kuba', '/' + c.n], eph: c.v === 'Tylko wywołujący' }) : off('Brak własnych komend.'))
      + (a ? dm(`<p>${esc(a.p)}?</p>`, { user: 'Ola' }) + dm(`<p>${esc(a.r)}</p>`) : '');
  },
  whitelabel() {
    const D = P.draft.whitelabel, dot = { Dostępny: '#3DD68C', 'Zaraz wracam': '#FFB547', 'Nie przeszkadzać': '#F2645C' }[D.status];
    return `<div class="wlcard" style="--pc:${esc(D.color)}"><div class="wl-top"></div><div class="wl-b"><span class="wl-av">${BOTSVG}<i style="background:${dot}"></i></span><b>${esc(D.name)}</b><span class="app">APLIKACJA</span><p>${D.actType === 'Własny' ? '' : esc(D.actType) + ' '}<b>${esc(D.activity)}</b></p></div></div>`
      + dm(cv(`<p class="cv-t">Zamówienie przyjęte</p><p>Dziękujemy! Obsługa odezwie się w tickecie.</p><p class="tm">${esc(D.footer)}</p>`, D.color), { name: D.name });
  }
};
function calcRes() {
  const D = P.draft.exchange, p = D.pairs[Math.min(P.calc.i, D.pairs.length - 1)], amt = +P.calc.amt || 0;
  if (!p) return '';
  if (amt < +D.min || amt > +D.max) return `<p class="tm">Kwota poza limitem ${money(+D.min)}–${money(+D.max)}.</p>`;
  const fee = +(amt * p.fee / 100).toFixed(2);
  let get = +(amt - fee).toFixed(2);
  if (D.round === 'Do złotówki w dół') get = Math.floor(get); else if (D.round === 'Do złotówki w górę') get = Math.ceil(get);
  return `<div class="res"><div><span>Wysyłasz (${esc(p.f)})</span><b>${money(amt)}</b></div><div><span>Prowizja ${p.fee}%</span><b>${money(fee)}</b></div><div><span>Dostajesz (${esc(p.to)})</span><b>${money(get)}</b></div></div>`;
}

/* ---------- zmiany, zapis ---------- */
function changed() {
  const keys = dirtyKeys();
  $('#savebar').classList.toggle('show', keys.length > 0);
  $('#sbTxt').textContent = keys.length ? `Niezapisane zmiany: ${keys.map(secName).slice(0, 3).join(', ')}${keys.length > 3 ? ` i ${keys.length - 3} więcej` : ''}` : '';
  const pv = PREV[P.sec], el = $('#pv');
  if (pv && el && !el.contains(document.activeElement) && !isLocked(P.sec)) el.innerHTML = pv();
  const b = $(`#dnav [data-sec="${P.sec}"]`);
  if (b) {
    const d = b.querySelector('.dot'), want = secDirty(P.sec);
    if (d) { d.className = want ? 'dot ch' : MOD[P.sec] ? 'dot ' + (P.draft.mods[P.sec] ? 'on' : '') : 'dot'; if (!want && !MOD[P.sec]) d.remove(); }
    else if (want) b.insertAdjacentHTML('beforeend', '<span class="dot ch" title="Niezapisane zmiany"></span>');
  }
}
async function savePanel() {
  const keys = dirtyKeys();
  if (!keys.length) return;
  P.saved = clone(P.draft);
  store.set('set2.' + P.srv, P.saved);
  if (P.saved.general.audit) {
    const a = store.get('audit.' + P.srv, []);
    a.unshift({ t: Date.now(), who: AUTH ? AUTH.name : 'Ty', secs: keys });
    store.set('audit.' + P.srv, a.slice(0, 60));
  }
  try { await api(`/guilds/${P.srv}/settings`, P.saved, 'PUT'); } catch (e) { toast('API nie przyjęło zmian. Zapisano lokalnie.', 'triangle-alert'); }
  toast(`Zapisano: ${keys.map(secName).slice(0, 3).join(', ')}${keys.length > 3 ? '…' : ''}`, 'save');
  renderNav();
  changed();
  if (['overview', 'modules', 'audit', 'servers'].includes(P.sec)) renderSec(false);
}
function setModule(id, on) {
  P.draft.mods[id] = on;
  renderNav();
}
function panelInput(e) {
  const t = e.target, d = t.dataset, sec = P.sec, D = P.draft[sec];
  if (t.id === 'dnQ') { P.q = t.value; return renderNav(); }
  if (t.id === 'mQ') { P.mq = t.value; const pos = t.selectionStart; renderSec(false); const n = $('#mQ'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (d.calc) { P.calc[d.calc] = d.calc === 'i' ? +t.value : t.value; const r = $('#calcRes'); if (r) r.innerHTML = calcRes(); return; }
  if (d.modsw) { setModule(d.modsw, t.checked); renderSec(false); return changed(); }
  if (d.modt) { setModule(d.modt, t.checked); t.closest('.tg').classList.toggle('on', t.checked); $('#modOn').textContent = Object.values(P.draft.mods).filter(Boolean).length; return changed(); }
  if (!D) return;
  if (d.f) {
    const f = fieldOf(sec, d.f) || { t: t.type };
    D[d.f] = t.type === 'checkbox' ? t.checked : (t.type === 'range' || t.type === 'number') ? +t.value : t.value;
    if (t.type === 'range') {
      t.style.setProperty('--p', ((D[d.f] - f.min) / (f.max - f.min) * 100).toFixed(1) + '%');
      const pair = sec === 'levels' && { xpMin: 'xpMax', xpMax: 'xpMin' }[d.f];
      if (pair && (d.f === 'xpMin' ? D.xpMin > D.xpMax : D.xpMax < D.xpMin)) {
        D[pair] = D[d.f]; const o = $(`[data-f=${pair}]`), pf = fieldOf(sec, pair);
        o.value = D[pair]; o.style.setProperty('--p', ((D[pair] - pf.min) / (pf.max - pf.min) * 100).toFixed(1) + '%'); $(`[data-o=${pair}]`).textContent = rngTxt(pf, D[pair]);
      }
      $(`[data-o="${d.f}"]`).textContent = rngTxt(f, D[d.f]);
    }
    if (f.pv) $(`[data-pv="${d.f}"]`).textContent = pvText(f.pv, D[d.f]);
    return changed();
  }
  if (d.ccol) { D[d.ccol] = t.value; $$(`[data-ck="${d.ccol}"]`).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); const l = t.closest('.cpick'); l.classList.add('on'); l.style.setProperty('--c', t.value); return changed(); }
  if (d.fo) { D[d.fo].on = t.checked; return changed(); }
  if (d.ff) { D[d.ff].a = t.value; return changed(); }
  if (d.lo) { D[d.lo].on = t.checked; return changed(); }
  if (d.lc) { D[d.lc].ch = t.value; return changed(); }
  if (d.rk) {
    const f = fieldOf(sec, d.rk), c = f.cols.find(x => x.k === d.rc);
    D[d.rk][+d.ri][d.rc] = c.t === 'num' ? (t.value === '' ? 0 : +t.value) : t.value;
    if (sec === 'exchange') P.calc.i = Math.min(P.calc.i, D.pairs.length - 1);
    return changed();
  }
}
function panelClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset, sec = P.sec, D = P.draft[sec];
  if (d.sec) return showSec(d.sec);
  if (d.srv) {
    if (d.srv === P.srv) return showSec('overview');
    if (dirty()) return nudgeSave();
    return switchSrv(d.srv);
  }
  if (d.addbot) {
    ADDED.push(d.addbot); store.set('added', ADDED);
    notify('plug', 'Dodano bota: ' + SRV(d.addbot).name, 'Serwer pojawił się w panelu. Włącz moduły i ustaw kanały.', '#panel-overview', 'panel');
    toast('Podgląd: ChalyBot dodany na ' + SRV(d.addbot).name, 'plug');
    if (dirty()) { renderSec(false); return; }
    return switchSrv(d.addbot);
  }
  if (d.pvact) return toast(d.pvact, 'mouse-pointer-click');
  if (d.mcat) { P.mcat = d.mcat; return renderSec(false); }
  if ('mall' in d) { const plan = planOf(P.srv); MODULES.forEach(m => { if (TR[m.tier] <= TR[plan]) P.draft.mods[m.id] = true; }); renderSec(false); renderNav(); return changed(); }
  if ('mnone' in d) { MODULES.forEach(m => { P.draft.mods[m.id] = false; }); renderSec(false); renderNav(); return changed(); }
  if (d.modreset) return ask({ title: 'Przywrócić domyślne?', text: `Ustawienia modułu ${MOD[d.modreset].name} wrócą do wartości fabrycznych. Zmiana trafi do szkicu, więc możesz ją jeszcze zresetować przed zapisem.`, ok: 'Przywróć domyślne', icon: 'rotate-ccw', onOk: () => { P.draft[d.modreset] = clone(P.def[d.modreset]); renderSec(false); changed(); toast('Przywrócono domyślne: ' + MOD[d.modreset].name, 'rotate-ccw'); } });
  if ('resetall' in d) return ask({ title: 'Przywrócić wszystkie ustawienia?', text: 'Wszystkie moduły i sekcja Ogólne wrócą do wartości domyślnych. Zapisz, żeby zatwierdzić, albo kliknij Resetuj na pasku zmian.', ok: 'Przywróć wszystko', danger: 1, onOk: () => { P.draft = clone(P.def); renderSec(false); renderNav(); changed(); } });
  if ('exp' in d) return copy(exportJSON(), 'Skopiowano ustawienia jako JSON');
  if ('dl' in d) { download(`chalybot-${P.srv}-ustawienia.json`, exportJSON()); return toast('Pobrano plik z ustawieniami', 'download'); }
  if ('imp' in d) return openImport();
  if ('audclr' in d) return ask({ title: 'Wyczyścić dziennik?', text: 'Wpisy dziennika zmian dla tego serwera zostaną usunięte.', ok: 'Wyczyść', danger: 1, onOk: () => { store.set('audit.' + P.srv, []); renderSec(false); } });
  if (!D) return;
  if (d.pk) { const arr = D[d.pk], i = arr.indexOf(d.pv); i < 0 ? arr.push(d.pv) : arr.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); return changed(); }
  if (d.ck) { D[d.ck] = d.cv; $$(`[data-ck="${d.ck}"]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const cp = b.parentNode.querySelector('.cpick'); if (cp) { cp.classList.remove('on'); cp.querySelector('input').value = d.cv; } return changed(); }
  if (d.tdel) { D[d.tdel].splice(+d.i, 1); redrawTags(d.tdel, true); return changed(); }
  if (d.radd) { const f = fieldOf(sec, d.radd); if (D[d.radd].length < rowsMax(f)) D[d.radd].push(clone(f.add)); redrawRows(d.radd); const last = $$(`[data-rows="${d.radd}"] .rw:not(.rh)`).pop(); if (last) $('input,select', last).focus(); return changed(); }
  if (d.rdel) { const arr = D[d.rdel], i = +d.i, gone = arr.splice(i, 1)[0]; redrawRows(d.rdel); if (sec === 'exchange') P.calc.i = 0; changed(); return toast('Usunięto pozycję', 'trash-2', ['Cofnij', () => { arr.splice(i, 0, gone); if (P.sec === sec) redrawRows(d.rdel); changed(); }]); }
  if (d.rup || d.rdown) { const k = d.rup || d.rdown, arr = D[k], i = +d.i, j = d.rup ? i - 1 : i + 1; [arr[i], arr[j]] = [arr[j], arr[i]]; redrawRows(k); const btn = $(`[data-rows="${k}"] [data-${d.rup ? 'rup' : 'rdown'}][data-i="${j}"]`); if (btn && !btn.disabled) btn.focus(); return changed(); }
}
function exportJSON() {
  return JSON.stringify({ chalybot: 2, server: curSrv().name, exported: new Date().toISOString(), settings: P.draft }, null, 2);
}
function openImport() {
  openModal(`<div class="mh"><span class="ib">${ic('upload')}</span><div><h2 id="mTitle">Import ustawień</h2><p class="mut">Wklej JSON z „Kopiuj JSON” albo wybierz pobrany plik.</p></div></div>
    <textarea class="in mono" id="impTxt" rows="9" placeholder='{"chalybot":2,"settings":{...}}' autofocus></textarea>
    <label class="drop" style="margin-top:12px"><input type="file" id="impFile" accept=".json,application/json">${ic('paperclip')}<span>Wybierz plik .json</span></label>
    <p class="msg" id="impMsg" role="status"></p>
    <div class="mfoot"><button type="button" class="btn y" id="impGo">${ic('upload')}Wczytaj do szkicu</button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`);
  $('#impFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) f.text().then(t => { $('#impTxt').value = t; }); });
  $('#impGo').addEventListener('click', () => {
    const msg = $('#impMsg');
    let o;
    try { o = JSON.parse($('#impTxt').value); } catch (err) { msg.className = 'msg bad'; msg.textContent = 'To nie jest poprawny JSON. Sprawdź nawiasy i cudzysłowy.'; return; }
    const S = o && (o.settings || o);
    if (!S || typeof S !== 'object' || !Object.keys(S).some(k => k in P.def)) { msg.className = 'msg bad'; msg.textContent = 'Nie znaleziono ustawień ChalyBota w tym pliku.'; return; }
    let n = 0;
    Object.keys(P.def).forEach(k => { if (S[k] && typeof S[k] === 'object') { P.draft[k] = Object.assign(clone(P.def[k]), S[k]); n++; } });
    closeModal();
    renderSec(false); renderNav(); changed();
    toast(`Wczytano ${n} ${plural(n, 'sekcję', 'sekcje', 'sekcji')}. Sprawdź i zapisz.`, 'upload');
  });
}
