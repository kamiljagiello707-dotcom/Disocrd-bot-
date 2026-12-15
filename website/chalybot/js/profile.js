/* ChalyBot: profil gracza */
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
    if (b.id === 'pLogin') openLogin('profil');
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
    <div class="pact"><button type="button" class="btn y sm" data-ptab="cust">${ic('palette')}Personalizuj</button>${AUTH ? `<a class="btn ghost sm" href="#konto">${ic('user-cog')}Konto: ${esc(AUTH.name)}</a>` : `<button type="button" class="btn ghost sm" id="pLogin">${ic('log-in')}Zaloguj przez Discord</button>`}<span class="demo-note">${ic('info')}Przykładowy profil z danymi demo</span></div>`;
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

