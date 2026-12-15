/* ChalyBot: moduły, komendy, dokumentacja */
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
  const list = MODULES.filter(m => (modCat === 'all' || m.cat === modCat) && (!q || fuzzy(q, [m.name, m.short, ...m.features, ...m.commands.map(c => c[0])].join(' '))));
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
  const list = ALLCMDS.filter(c => (!mod || c.m === mod) && (!perm || c.p === perm) && (!q || fuzzy(q, (c.c + ' ' + c.d))));
  $('#cmdCount').textContent = `${list.length} z ${ALLCMDS.length} komend`;
  $('#cmdTable tbody').innerHTML = list.length ? list.map(c => `<tr><td data-l="Komenda"><button type="button" class="cmd" data-copy="${esc(c.c)}">${esc(c.c)}${ic('copy')}</button></td><td data-l="Opis">${c.d}</td><td data-l="Moduł">${c.m === 'core' ? 'Ogólne' : `<button type="button" class="mlink" data-mod="${c.m}">${MOD[c.m].name}</button>`}</td><td data-l="Uprawnienia"><span class="perm">${c.p}</span></td></tr>`).join('') : '<tr><td colspan="4" class="empty">Brak komend dla tego filtra.</td></tr>';
}

/* =================================================================== DOKUMENTACJA */
const FT = { toggle: 'Przełącznik', select: 'Lista', num: 'Liczba', range: 'Suwak', text: 'Tekst', area: 'Tekst', pick: 'Wybór kilku', tags: 'Lista słów', color: 'Kolor', filter: 'Filtr i kara', logrow: 'Kanał logów', rows: 'Lista pozycji' };
function fmtDef(f) {
  const v = f.d;
  switch (f.t) {
    case 'toggle': return v ? 'Włączone' : 'Wyłączone';
    case 'pick': case 'tags': return v.length ? v.map(esc).join(', ') : 'brak';
    case 'rows': return `${v.length} ${plural(v.length, 'pozycja', 'pozycje', 'pozycji')}${f.freeMax !== undefined ? ` (darmowa: do ${f.freeMax}, płatna: do ${f.max})` : ` (do ${f.max})`}`;
    case 'filter': return v.on ? 'Włączony, ' + esc(v.a.toLowerCase()) : 'Wyłączony';
    case 'logrow': return v.on ? esc(v.ch) : 'Wyłączone';
    case 'color': return `<span class="cdot" style="background:${v}"></span>${v}`;
    case 'range': return (f.z && !v) ? f.z : fmt(v) + (f.u || '') + ` <small class="mut">(${f.min}–${f.max})</small>`;
    case 'num': return fmt(v) + (f.u ? ' ' + f.u : '');
    default: return v === '' ? '<span class="mut">puste</span>' : `„${esc(v)}”`;
  }
}
const DOCS = () => [...GUIDES.map(g => ({ id: g.id, n: g.name, i: g.icon, g: 'Poradniki', txt: [g.name, g.intro, ...(g.body || []).flat(), ...(g.table || []).flat()].join(' ') })),
  ...MODULES.map(m => ({ id: m.id, n: m.name, i: m.icon, g: CATN[m.cat], tier: m.tier, txt: [m.name, m.short, ...m.features, ...m.commands.map(c => c[0] + ' ' + c[1]), ...(SETTINGS[m.id] || []).flatMap(g => g[2].map(f => f.l + ' ' + (f.h || '')))].join(' ') }))];
let DOC = 'start', DQ = '';
function initDocs() {
  $('#docQ').addEventListener('input', e => { DQ = e.target.value; renderDocNav(); });
  $('#docQ').addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('#docNav a'); if (a) { e.preventDefault(); a.click(); } } });
}
function showDocs(arg) {
  const all = DOCS(), id = all.some(d => d.id === arg) ? arg : DOC;
  const moved = id !== DOC || !$('#docArt').innerHTML;
  DOC = id;
  renderDocNav();
  if (moved) {
    renderDoc();
    const t = $('#v-docs .docs').getBoundingClientRect().top;
    if (t < 0) window.scrollTo({ top: scrollY + t - 80, behavior: reduce ? 'auto' : 'smooth' });
  }
}
function renderDocNav() {
  const q = DQ.trim().toLowerCase(), all = DOCS().filter(d => !q || fuzzy(q, d.txt));
  const groups = [...new Set(all.map(d => d.g))];
  $('#docNav').innerHTML = (q ? `<p class="dn-res">${all.length} ${plural(all.length, 'wynik', 'wyniki', 'wyników')}</p>` : '') + groups.map(g => `<p>${g}</p>${all.filter(d => d.g === g).map(d => `<a href="#docs-${d.id}" class="${d.id === DOC ? 'on' : ''}" ${d.id === DOC ? 'aria-current="page"' : ''}>${ic(d.i)}<span>${d.n}</span>${d.tier && d.tier !== 'free' ? ic('crown', 'cr') : ''}</a>`).join('')}`).join('') || '<p class="dn-none">Brak wyników. Spróbuj innego słowa albo <a href="#wsparcie">zapytaj w tickecie</a>.</p>';
}
function renderDoc() {
  const all = DOCS(), i = all.findIndex(d => d.id === DOC), prev = all[i - 1], next = all[i + 1];
  const g = GUIDES.find(x => x.id === DOC), m = MOD[DOC];
  let h = '';
  if (g) {
    h = `<p class="crumb">Dokumentacja ${ic('chevron-right')} Poradniki</p><div class="doc-h"><span class="ib">${ic(g.icon)}</span><h1>${g.name}</h1></div><p class="lead">${g.intro}</p>`;
    if (g.body) h += `<ol class="dsteps">${g.body.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join('')}</ol>`;
    if (g.table) h += `<div class="scroll tbl-w"><table class="tbl stack"><thead><tr><th>Uprawnienie</th><th>Do czego</th></tr></thead><tbody>${g.table.map(r => `<tr><td data-l="Uprawnienie"><b>${r[0]}</b></td><td data-l="Do czego">${r[1]}</td></tr>`).join('')}</tbody></table></div>`;
    if (g.note) h += `<p class="limit">${ic('info')}<span>${g.note}</span></p>`;
    if (g.md) h += `<h2>Formatowanie tekstu</h2><div class="scroll tbl-w"><table class="tbl stack"><thead><tr><th>Wpisujesz</th><th>Efekt</th></tr></thead><tbody>${g.md.map(r => `<tr><td data-l="Wpisujesz"><code>${esc(r[0])}</code></td><td data-l="Efekt">${r[1]}</td></tr>`).join('')}</tbody></table></div>`;
    if (g.id === 'start') h += `<div class="doc-cta"><a class="btn y" data-invite href="${esc(CONFIG.inviteUrl)}" target="_blank" rel="noopener">${ic('user-plus')}Dodaj bota</a><a class="btn ghost" href="#panel">${ic('layout-dashboard')}Otwórz panel</a></div>`;
    if (g.id === 'builder') h += `<div class="doc-cta"><a class="btn y" href="#kreator">${ic('layout-template')}Otwórz kreator</a></div>`;
    if (g.id === 'licenses') h += `<div class="doc-cta"><a class="btn y" href="#zakup">${ic('shopping-cart')}Kup licencję</a><a class="btn ghost" href="#licencje">Porównaj plany</a></div>`;
  } else if (m) {
    const groups = SETTINGS[m.id] || [], n = groups.reduce((a, x) => a + x[2].length, 0);
    h = `<p class="crumb">Dokumentacja ${ic('chevron-right')} ${CATN[m.cat]}</p><div class="doc-h"><span class="ib">${ic(m.icon)}</span><div><h1>${m.name}</h1><p>${tierTag(m.tier)} <span class="mut">${m.commands.length} ${plural(m.commands.length, 'komenda', 'komendy', 'komend')} · ${n} ${plural(n, 'ustawienie', 'ustawienia', 'ustawień')}</span></p></div></div>
      <p class="lead">${m.short}</p>${m.limit ? `<p class="limit">${ic('info')}<span>${m.limit}</span></p>` : ''}
      <h2>Co potrafi</h2><ul class="flist">${m.features.map(f => `<li>${ic('check')}<span>${f}</span></li>`).join('')}</ul>
      <h2>Ustawienia w panelu</h2><p class="mut">Panel → ${m.name}. Każde ustawienie ma wartość domyślną, którą przywrócisz przyciskiem „Domyślne”.</p>
      ${groups.map(([t, icn, fs]) => `<h3 class="dg">${ic(icn)}${t}</h3><div class="scroll tbl-w"><table class="tbl stack dtbl"><thead><tr><th>Ustawienie</th><th>Opis</th><th>Domyślnie</th></tr></thead><tbody>${fs.map(f => `<tr><td data-l="Ustawienie"><b>${f.l}</b><small>${FT[f.t]}${f.prem ? ' · Premium' : ''}</small></td><td data-l="Opis">${f.h || (f.t === 'rows' ? 'Kolumny: ' + f.cols.map(c => c.l).join(', ') + '.' : '<span class="mut">—</span>')}</td><td data-l="Domyślnie">${fmtDef(f)}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      <h2>Komendy</h2><div class="scroll tbl-w"><table class="tbl stack"><thead><tr><th>Komenda</th><th>Opis</th><th>Dla kogo</th></tr></thead><tbody>${m.commands.map(c => `<tr><td data-l="Komenda"><button type="button" class="cmd" data-copy="${esc(c[0])}">${esc(c[0])}${ic('copy')}</button></td><td data-l="Opis">${c[1]}</td><td data-l="Dla kogo"><span class="perm">${c[2]}</span></td></tr>`).join('')}</tbody></table></div>
      <div class="doc-cta"><button type="button" class="btn y" data-goto-mod="${m.id}">${ic('sliders-horizontal')}Ustaw w panelu</button>${m.tier !== 'free' ? `<a class="btn ghost" href="#zakup-${m.tier}">${ic('crown')}Kup ${TIERS[m.tier].name}</a>` : ''}<a class="btn ghost" href="#wsparcie">${ic('life-buoy')}Zapytaj obsługę</a></div>`;
  }
  h += `<nav class="doc-pn" aria-label="Sąsiednie strony">${prev ? `<a href="#docs-${prev.id}"><small>Poprzednia</small><span>${ic('arrow-left')}${prev.n}</span></a>` : '<span></span>'}${next ? `<a class="nx" href="#docs-${next.id}"><small>Następna</small><span>${next.n}${ic('arrow-right')}</span></a>` : ''}</nav>`;
  const art = $('#docArt');
  art.innerHTML = h;
  if (!reduce) { art.style.animation = 'none'; void art.offsetWidth; art.style.animation = ''; }
  document.title = (g ? g.name : m.name) + ' · Dokumentacja · ChalyBot';
}
