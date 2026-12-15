/* ChalyBot: paleta Ctrl+K, zdarzenia globalne i start strony */
const INIT = { start: initStart, moduly: initModuly, komendy: initKomendy, docs: initDocs, kreator: initKreator, panel: initPanel, profil: initProfil, licencje: initLicencje, zakup: initZakup, wsparcie: initWsparcie, konto: initKonto };
const SHOW = { panel: showPanel, docs: showDocs, licencje: showLicencje, zakup: showZakup, konto: showKonto, profil: () => renderPCard() };
function onAuthChange() {
  if (rendered.profil) renderPCard();
  if (rendered.licencje) showLicencje();
}

/* ---------- paleta poleceń ---------- */
let palSel = 0, palItems = [];
function palAll() {
  const fields = Object.entries(SETTINGS).flatMap(([mod, groups]) => groups.flatMap(g => g[2].map(f => ({ t: f.l, s: `Ustawienie · ${mod === 'general' ? 'Ogólne' : MOD[mod].name} · ${g[0]}`, i: 'sliders-horizontal', k: 'Ustawienie', go: () => { P.hl = mod + '.' + f.k; gotoPanel(mod); } }))));
  return [
    ...VIEWS.filter(v => v !== 'zakup').map(v => ({ t: TITLES[v], s: 'Strona', i: VICON[v], k: 'Strona', go: () => nav(v) })),
    { t: 'Utwórz ticket', s: 'Wsparcie', i: 'send', k: 'Akcja', go: () => { nav('wsparcie'); setTimeout(() => $('#tSubj') && $('#tSubj').focus(), 350); } },
    { t: 'Kup Premium', s: 'Licencje', i: 'crown', k: 'Akcja', go: () => buy('premium') },
    { t: 'Kup Business', s: 'Licencje', i: 'crown', k: 'Akcja', go: () => buy('business') },
    { t: 'Aktywuj klucz licencji', s: 'Licencje', i: 'key-round', k: 'Akcja', go: () => { pend = 'actForm'; nav('licencje'); } },
    AUTH ? { t: 'Wyloguj', s: 'Konto ' + AUTH.name, i: 'log-out', k: 'Akcja', go: () => logout() } : { t: 'Zaloguj przez Discorda', s: 'Konto', i: 'log-in', k: 'Akcja', go: () => openLogin() },
    { t: 'Dodaj ChalyBota na serwer', s: 'Zaproszenie', i: 'user-plus', k: 'Akcja', href: CONFIG.inviteUrl },
    ...SKINS.map(([k, n, i]) => ({ t: 'Motyw: ' + n, s: 'Wygląd strony', i, k: 'Wygląd', go: () => setUI({ skin: k }) })),
    ...TEMPLATES.map(t => ({ t: 'Szablon: ' + t.n, s: 'Kreator wiadomości', i: t.i, k: 'Kreator', go: () => { nav('kreator'); setTimeout(() => { const b = $(`[data-tpl="${t.id}"]`); if (b) b.click(); }, 60); } })),
    ...MODULES.map(m => ({ t: m.name, s: 'Moduł · ' + m.short, i: m.icon, k: 'Moduł', go: () => openModule(m.id) })),
    ...MODULES.map(m => ({ t: 'Panel: ' + m.name, s: 'Ustawienia modułu', i: 'layout-dashboard', k: 'Panel', go: () => gotoPanel(m.id) })),
    ...[...BASE_SECS, ...TOOL_SECS].map(b => ({ t: 'Panel: ' + b[1], s: 'Panel serwera', i: b[2], k: 'Panel', go: () => gotoPanel(b[0]) })),
    ...GUIDES.map(g => ({ t: g.name, s: 'Dokumentacja · ' + g.intro, i: g.icon, k: 'Poradnik', go: () => nav('docs-' + g.id) })),
    ...fields,
    ...ALLCMDS.map(c => ({ t: c.c, s: c.d, i: 'terminal', k: 'Komenda', go: () => { nav('komendy'); setTimeout(() => { $('#cmdQ').value = c.c.split(' ').slice(0, 2).filter(x => !/[<[]/.test(x)).join(' '); renderCmds(); }, 60); } }))
  ];
}
function openPal() { closePops(); $('#pal').hidden = false; $('#palQ').value = ''; renderPal(); $('#palQ').focus(); }
function closePal() { $('#pal').hidden = true; }
function renderPal() {
  const q = norm($('#palQ').value.trim()), all = palAll(), ws = qWords(q);
  const score = x => {
    const t = norm(x.t), all2 = t + ' ' + norm(x.s);
    return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : ws.every(w => t.includes(w)) ? 3 : all2.includes(q) ? 4 : ws.every(w => all2.includes(w)) ? 5 : 9;
  };
  palItems = q ? all.map(x => ({ x, s: score(x) })).filter(o => o.s < 9).sort((a, b) => a.s - b.s).slice(0, 10).map(o => o.x) : all.slice(0, 10);
  palSel = 0;
  $('#palList').innerHTML = palItems.length ? palItems.map((x, i) => `<li role="option" data-pi="${i}" class="${i === 0 ? 'on' : ''}" aria-selected="${i === 0}"><span class="pi">${ic(x.i)}</span><span>${esc(x.t)}<small>${esc(x.s)}</small></span><em>${x.k}</em></li>`).join('') : '<li class="none">Nic nie znaleziono</li>';
  $('#palHint').textContent = q ? `${palItems.length} z ${all.length}` : `${all.length} pozycji: strony, moduły, ustawienia, komendy`;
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

/* ---------- start ---------- */
function boot() {
  applyUI();
  hyd();
  $('#year').textContent = new Date().getFullYear();
  $$('[data-invite]').forEach(a => { a.href = CONFIG.inviteUrl; a.target = '_blank'; a.rel = 'noopener'; });
  $$('[data-support], #supLink').forEach(a => { a.href = CONFIG.supportUrl; });
  renderAcct();
  renderBell();
  renderSkinPop();
  $('#burger').addEventListener('click', () => {
    const o = $('#links').classList.toggle('open');
    $('#burger').setAttribute('aria-expanded', o);
    document.body.classList.toggle('menu-open', o);
    closePops();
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
    const pb = t.closest('[data-pop]');
    if (pb) { e.preventDefault(); return togglePop(pb); }
    if (!t.closest('.pop')) closePops();
    else if (t.closest('.pop a[href]')) closePops();
    const sk = t.closest('[data-skin-set]');
    if (sk) return setUI({ skin: sk.dataset.skinSet }, sk);
    const ac = t.closest('[data-acc-set]');
    if (ac) return setUI({ accent: ac.dataset.accSet });
    if (t.closest('[data-nread]')) { NOTIFS.forEach(n => { n.read = true; }); store.set('notifs', NOTIFS); renderBell(); if (cur === 'konto') renderKonto(false); return; }
    const no = t.closest('[data-nopen]');
    if (no) { const n = NOTIFS.find(x => x.id === no.dataset.nopen); if (n) { n.read = true; store.set('notifs', NOTIFS); renderBell(); closePops(); if (n.href) location.hash = n.href.slice(1); } return; }
    const lg = t.closest('[data-login]');
    if (lg) { closePops(); closeMenu(); return openLogin(lg.dataset.login || undefined); }
    if (t.closest('[data-logout]')) { closePops(); return logout(); }
    const sc = t.closest('[data-scroll]');
    if (sc) {
      const v = (sc.getAttribute('href') || '').slice(1);
      if (v === cur) { e.preventDefault(); const el = document.getElementById(sc.dataset.scroll); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
      pend = sc.dataset.scroll;
    }
    const gm = t.closest('[data-goto-mod]');
    if (gm) { closeModal(); return gotoPanel(gm.dataset.gotoMod); }
    if (t.closest('[data-close]')) closeModal();
    const m = t.closest('[data-mod]');
    if (m) return openModule(m.dataset.mod);
    const cp = t.closest('[data-copy]');
    if (cp) return copy(cp.dataset.copy);
    const by = t.closest('[data-buy]');
    if (by) return buy(by.dataset.buy, by.dataset.per);
    if (t.closest('#links a[href^="#"]')) closeMenu();
  });
  $('#demoTabs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) demoStart(b.dataset.k); });
  $('#demoReset').addEventListener('click', () => demoStart($('#demo').dataset.k || 'ticket'));
  $('#dcLog').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b && !b.disabled) DACT[b.dataset.d](b); });
  $('#dcLog').addEventListener('change', e => { if (e.target.dataset.ds === 'tcat') demoSelect(e.target); });

  document.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey, typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (mod && k === 'k') { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); return; }
    if (mod && k === 's' && cur === 'panel' && rendered.panel && AUTH) { e.preventDefault(); if (dirty()) savePanel(); else toast('Brak zmian do zapisania', 'save'); return; }
    if (cur === 'kreator' && mod && !typing && $('#modal').hidden && (k === 'z' || k === 'y')) { e.preventDefault(); (k === 'y' || e.shiftKey) ? redo() : undo(); return; }
    if (e.key === 'Escape') { if (!$('#pal').hidden) return closePal(); if (!$('#modal').hidden) return closeModal(); if ($('.pop.open')) return closePops(); closeMenu(); }
    if (e.key === '/' && !typing && $('#modal').hidden) { e.preventDefault(); openPal(); }
  });
  addEventListener('beforeunload', e => { if (rendered.panel && P.draft && dirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* poświata kart i oczy maskotki śledzące kursor */
  const eyes = $('#eyes'), art = $('#heroArt');
  let raf = 0, lx = 0, ly = 0;
  addEventListener('pointermove', e => {
    const s = UI.glow && e.target.closest && e.target.closest('.spot');
    if (s) { const r = s.getBoundingClientRect(), z = s.currentCSSZoom || 1; s.style.setProperty('--mx', (e.clientX - r.left) / z + 'px'); s.style.setProperty('--my', (e.clientY - r.top) / z + 'px'); }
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
  /* pasek nawigacji gęstnieje po przewinięciu */
  const navEl = $('.nav');
  addEventListener('scroll', () => navEl.classList.toggle('scrolled', scrollY > 8), { passive: true });

  addEventListener('hashchange', route);
  route();
}
boot();
