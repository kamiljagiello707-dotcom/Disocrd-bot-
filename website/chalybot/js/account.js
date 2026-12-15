/* ChalyBot: konto użytkownika (licencje, zamówienia, wygląd, powiadomienia, bezpieczeństwo) */
const KTABS = [['', 'Przegląd', 'layout-dashboard'], ['licencje', 'Licencje', 'key-round'], ['zamowienia', 'Zamówienia', 'receipt'], ['wyglad', 'Wygląd', 'palette'], ['powiadomienia', 'Powiadomienia', 'bell'], ['bezpieczenstwo', 'Bezpieczeństwo', 'shield-check']];
let KT = '', SHOWKEY = {};
function initKonto() {
  const root = $('#v-konto');
  root.addEventListener('click', kontoClick);
  root.addEventListener('input', kontoInput);
}
function showKonto(arg) {
  KT = KTABS.some(t => t[0] === arg) ? arg : '';
  renderKonto(true);
}
function renderKonto(anim) {
  if (!AUTH) return;
  $('#kHead').innerHTML = `${avHTML('xl')}<div><h1>${esc(AUTH.name)}</h1><p class="mut">@${esc(AUTH.handle)} · konto Discord połączone ${fdate(AUTH.since)}</p></div><div class="kh-a"><a class="btn ghost sm" href="#profil">${ic('id-card')}Profil gracza</a><button type="button" class="btn ghost sm" data-logout>${ic('log-out')}Wyloguj</button></div>`;
  $('#kTabs').innerHTML = KTABS.map(([k, n, i]) => `<a href="#konto${k ? '-' + k : ''}" role="tab" class="${KT === k ? 'on' : ''}" aria-selected="${KT === k}">${ic(i)}${n}</a>`).join('');
  const el = $('#kBodyK');
  el.innerHTML = KBODY[KT || 'home']();
  if (anim && !reduce) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}
function licCard(l, i) {
  const pl = PLAN(l.plan), act = licActive(l), left = l.exp ? Math.ceil((l.exp - Date.now()) / DAY) : null;
  const pct = l.exp ? Math.min(100, Math.max(3, (Date.now() - l.created) / (l.exp - l.created) * 100)) : 100;
  const show = SHOWKEY[l.key];
  return `<article class="lic ${act ? '' : 'exp'} ${l.plan}" style="animation-delay:${i * 50}ms">
    <div class="lic-h">${tierTag(l.plan)}<span class="st ${act ? (left !== null && left <= 7 ? 'wait' : '') : 'closed'}">${act ? (left === null ? 'Dożywotnia' : left <= 7 ? `Wygasa za ${left} ${plural(left, 'dzień', 'dni', 'dni')}` : 'Aktywna') : 'Wygasła'}</span>${l.sample ? '<span class="tier free">przykładowa</span>' : ''}</div>
    <div class="lic-k"><code>${esc(show ? l.key : keyMask(l.key))}</code><button type="button" class="iconbtn sm" data-kshow="${l.key}" aria-label="${show ? 'Ukryj' : 'Pokaż'} klucz">${ic(show ? 'eye' : 'eye')}</button><button type="button" class="iconbtn sm" data-copy="${esc(l.key)}" aria-label="Kopiuj klucz">${ic('copy')}</button></div>
    <div class="lic-g"><div><span>Okres</span><b>${PERN[l.period]}</b></div><div><span>Ważna do</span><b>${l.exp ? fdate(l.exp) : 'Bez terminu'}</b></div><div><span>Serwery</span><b>${l.servers.map(id => esc(SRV(id).name)).join(', ') || 'brak'}</b></div></div>
    ${l.exp ? `<div class="xp big"><i style="width:${pct.toFixed(1)}%"></i></div>` : ''}
    <div class="lic-a">${l.period !== 'l' ? `<label class="swl sm"><span class="swi"><input type="checkbox" data-auto="${l.key}" ${l.auto ? 'checked' : ''} aria-label="Automatyczne odnawianie"><span></span></span><span>Odnawiaj automatycznie</span></label>` : '<span class="mut">Nie wymaga odnawiania</span>'}
      <span class="lic-b">${l.period !== 'l' ? `<button type="button" class="btn y sm" data-renew="${l.key}">${ic('refresh-cw')}Przedłuż</button>` : ''}<button type="button" class="btn ghost sm" data-move="${l.key}" ${act ? '' : 'disabled'}>${ic('arrow-left-right')}Przenieś</button></span></div></article>`;
}
const KBODY = {
  home() {
    const act = LIC.filter(licActive), orders = store.get('orders', []), tickets = store.get('tickets', []).filter(t => t.status !== 'closed').length, srv = SAMPLE.servers.filter(hasBot).length;
    const soon = act.filter(l => l.exp && l.exp - Date.now() < 30 * DAY);
    return `<div class="kpis"><div class="kpi hl"><span>${ic('key-round')}Aktywne licencje</span><b>${act.length}</b><small>${LIC.length - act.length} wygasłe</small></div>
      <div class="kpi"><span>${ic('server')}Serwery z botem</span><b>${srv}</b><small>z ${SAMPLE.servers.length} zarządzanych</small></div>
      <div class="kpi"><span>${ic('receipt')}Zamówienia</span><b>${orders.length}</b><small>${orders.length ? 'ostatnie ' + ago(orders[0].t) : 'jeszcze brak'}</small></div>
      <div class="kpi"><span>${ic('ticket')}Otwarte tickety</span><b>${tickets}</b><small>w zakładce Wsparcie</small></div></div>
      <div class="g2"><div class="card"><div class="ch-h"><h3>Licencje do odnowienia</h3><a class="lnk" href="#konto-licencje">Wszystkie${ic('arrow-right')}</a></div>${soon.length ? `<ul class="feed">${soon.map(l => `<li><span class="ib">${ic('key-round')}</span><p>${TIERS[l.plan].name} · ${l.servers.map(id => esc(SRV(id).name)).join(', ')}<br><small>wygasa ${fdate(l.exp)}</small></p><button type="button" class="btn y sm" data-renew="${l.key}">Przedłuż</button></li>`).join('')}</ul>` : '<p class="mut">Żadna licencja nie wygasa w ciągu 30 dni.</p>'}</div>
      <div class="card"><div class="ch-h"><h3>Ostatnie powiadomienia</h3><a class="lnk" href="#konto-powiadomienia">Wszystkie${ic('arrow-right')}</a></div>${NOTIFS.length ? `<ul class="feed">${NOTIFS.slice(0, 4).map(n => `<li><span class="ib">${ic(n.icon)}</span><p>${esc(n.title)}<br><small>${esc(n.text)}</small></p><small>${ago(n.t)}</small></li>`).join('')}</ul>` : '<p class="mut">Brak powiadomień.</p>'}</div></div>
      <div class="qa wide"><a href="#panel">${ic('layout-dashboard')}<b>Panel serwerów</b><small>Moduły i ustawienia</small></a><a href="#zakup">${ic('shopping-cart')}<b>Kup licencję</b><small>Premium albo Business</small></a><a href="#kreator">${ic('layout-template')}<b>Kreator</b><small>Wiadomości z przyciskami</small></a><a href="#konto-wyglad">${ic('palette')}<b>Wygląd strony</b><small>Motyw i akcent</small></a></div>`;
  },
  licencje() {
    const list = [...LIC].sort((a, b) => licActive(b) - licActive(a) || (a.exp || 9e15) - (b.exp || 9e15));
    return `<div class="sub-h first"><h2 class="h2s">Twoje licencje</h2><div class="btnrow"><a class="btn ghost sm" href="#licencje" data-scroll="actForm">${ic('key-round')}Aktywuj klucz</a><a class="btn y sm" href="#zakup">${ic('plus')}Kup nową</a></div></div>
      ${list.length ? `<div class="lics">${list.map(licCard).join('')}</div>` : `<div class="tempty card"><i>${ic('key-round')}</i><p>Nie masz jeszcze licencji. Darmowa działa bez klucza.</p><a class="btn y" href="#zakup">Kup Premium</a></div>`}
      <p class="limit">${ic('info')}<span>Licencję przeniesiesz na inny serwer raz na 30 dni. Business działa na maksymalnie 5 serwerach naraz.</span></p>`;
  },
  zamowienia() {
    const list = store.get('orders', []);
    return `<div class="sub-h first"><h2 class="h2s">Historia zamówień</h2><a class="btn y sm" href="#zakup">${ic('shopping-cart')}Nowe zamówienie</a></div>
      ${list.length ? `<div class="scroll tbl-w"><table class="tbl stack"><thead><tr><th>Numer</th><th>Data</th><th>Produkt</th><th>Kwota</th><th>Metoda</th><th>Status</th><th></th></tr></thead><tbody>${list.map(o => `<tr><td data-l="Numer"><b>${o.id}</b></td><td data-l="Data">${fdt(o.t)}</td><td data-l="Produkt">${PLAN(o.plan).name}, ${PERN[o.per].toLowerCase()}${o.renew ? ' (przedłużenie)' : ''}</td><td data-l="Kwota">${money(o.amount)}</td><td data-l="Metoda">${(CONFIG.payMethods.find(m => m.id === o.method) || { name: o.method }).name}</td><td data-l="Status"><span class="st ${o.status === 'paid' ? '' : 'wait'}">${o.status === 'paid' ? 'Opłacone' : 'Czeka na płatność'}</span></td><td><button type="button" class="btn ghost sm" data-receipt="${o.id}">${ic('receipt')}Szczegóły</button></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="tempty card"><i>${ic('receipt')}</i><p>Brak zamówień. Po zakupie licencji pojawi się tu potwierdzenie z paragonem.</p></div>`}`;
  },
  wyglad() {
    const seg = (k, list) => `<div class="seg sm" role="radiogroup">${list.map(([v, n]) => `<button type="button" role="radio" data-ui="${k}" data-v="${v}" class="${UI[k] === v ? 'on' : ''}" aria-checked="${UI[k] === v}">${n}</button>`).join('')}</div>`;
    return `<div class="sbox"><h3>${ic('palette')}Motyw strony</h3><div class="pad2"><div class="skins">${skinCards('data-skin-set')}</div></div></div>
      <div class="sbox"><h3>${ic('sparkles')}Kolor akcentu</h3><div class="pad2"><p class="mut">Zmienia kolor przycisków, linków i wyróżnień na stronie. Logo zostaje żółte.</p><div class="accs big">${accentDots('data-acc-set')}</div></div></div>
      <div class="sbox"><h3>${ic('sliders-horizontal')}Wygoda</h3>
        <div class="srow"><div><p>Animacje i przejścia</p><small>„Auto” wyłącza je, gdy system prosi o mniej ruchu.</small></div><div class="ctl">${seg('motion', [['auto', 'Auto'], ['on', 'Włączone'], ['off', 'Wyłączone']])}</div></div>
        <div class="srow"><div><p>Gęstość</p><small>Kompaktowa zmniejsza odstępy w panelu i listach.</small></div><div class="ctl">${seg('density', [['normal', 'Normalna'], ['compact', 'Kompaktowa']])}</div></div>
        <div class="srow"><div><p>Rozmiar tekstu</p></div><div class="ctl">${seg('font', [['s', 'Mały'], ['m', 'Średni'], ['l', 'Duży']])}</div></div>
        <div class="srow tg-r"><div><p>Poświata pod kursorem</p><small>Delikatne podświetlenie kart po najechaniu.</small></div><div class="ctl"><label class="swi"><input type="checkbox" data-glow ${UI.glow ? 'checked' : ''} aria-label="Poświata pod kursorem"><span></span></label></div></div>
        <div class="lst-add row"><button type="button" class="btn ghost sm" data-uireset>${ic('rotate-ccw')}Przywróć domyślny wygląd</button></div></div>`;
  },
  powiadomienia() {
    const np = Object.assign({}, NPREF_DEF, store.get('nprefs', {}));
    const row = (k, l, h) => `<div class="srow tg-r"><div><p>${l}</p><small>${h}</small></div><div class="ctl"><label class="swi"><input type="checkbox" data-np="${k}" ${np[k] ? 'checked' : ''} aria-label="${l}"><span></span></label></div></div>`;
    return `<div class="g2"><div class="sbox"><h3>${ic('bell')}Co ma trafiać do dzwonka</h3>${row('tickets', 'Odpowiedzi w ticketach', 'Gdy obsługa lub bot odpisze w Twoim tickecie.')}${row('licenses', 'Licencje i płatności', 'Zakup, aktywacja i koniec ważności licencji.')}${row('panel', 'Zmiany na serwerach', 'Dodanie bota, zaplanowane wiadomości.')}${row('news', 'Nowości w ChalyBocie', 'Nowe moduły i zmiany w licencjach.')}${row('sound', 'Dźwięk powiadomienia', 'Krótki dźwięk przy nowym powiadomieniu.')}</div>
      <div class="sbox"><h3>${ic('inbox')}Wszystkie powiadomienia<span class="h3r">${NOTIFS.length}</span></h3>${NOTIFS.length ? `<ul class="feed pad">${NOTIFS.map(n => `<li class="${n.read ? '' : 'new'}"><span class="ib">${ic(n.icon)}</span><p>${esc(n.title)}<br><small>${esc(n.text)}</small></p><small>${ago(n.t)}</small></li>`).join('')}</ul><div class="lst-add row"><button type="button" class="btn ghost sm" data-nread>${ic('check-check')}Oznacz jako przeczytane</button><button type="button" class="btn ghost sm" data-nclear>${ic('trash-2')}Usuń wszystkie</button></div>` : '<p class="pad mut">Brak powiadomień.</p>'}</div></div>`;
  },
  bezpieczenstwo() {
    const s = AUTH.sessions || [];
    return `<div class="g2"><div class="sbox"><h3>${ic('laptop')}Aktywne sesje</h3><ul class="feed pad">${s.map(x => `<li><span class="ib">${ic(x.ico)}</span><p>${esc(x.dev)}${x.cur ? ' <span class="st">Ta sesja</span>' : ''}${x.sample ? ' <span class="tier free">przykładowa</span>' : ''}<br><small>${esc(x.where)} · ${x.cur ? 'teraz' : ago(x.t)}</small></p>${x.cur ? '' : `<button type="button" class="btn ghost sm" data-sesout="${x.id}">Wyloguj</button>`}</li>`).join('')}</ul>
        <div class="lst-add row"><button type="button" class="btn ghost sm" data-logall>${ic('log-out')}Wyloguj ze wszystkich urządzeń</button></div></div>
      <div class="sbox"><h3>${ic('fingerprint')}Konto i dane</h3>
        <div class="srow tg-r"><div><p>ID konta Discord</p></div><div class="ctl"><code>${AUTH.id.slice(0, 4)}•••••••${AUTH.id.slice(-4)}</code></div></div>
        <div class="srow tg-r"><div><p>Uprawnienia aplikacji</p><small>Nick, avatar i lista serwerów.</small></div><div class="ctl"><span class="st">identify, guilds</span></div></div>
        <div class="srow"><div><p>Pobierz moje dane</p><small>Ustawienia, licencje, zamówienia i tickety zapisane w tej przeglądarce, jako plik JSON.</small></div><div class="ctl"><button type="button" class="btn ghost sm" data-mydata>${ic('download')}Pobierz</button></div></div>
        <div class="srow"><div><p>Usuń dane z tej przeglądarki</p><small>Wyloguje Cię i usunie wszystko, co strona zapisała lokalnie.</small></div><div class="ctl"><button type="button" class="btn bad-g sm" data-wipe>${ic('trash-2')}Usuń dane</button></div></div></div></div>`;
  }
};
function kontoClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.kshow) { SHOWKEY[d.kshow] = !SHOWKEY[d.kshow]; return renderKonto(false); }
  if (d.renew) return renew(d.renew);
  if (d.move) return openMove(d.move);
  if (d.receipt) return openReceipt(d.receipt);
  if (d.ui) { setUI({ [d.ui]: d.v }); return; }
  if ('uireset' in d) { setUI(Object.assign({}, UIDEF), b); return toast('Przywrócono domyślny wygląd', 'palette'); }
  if ('nclear' in d) { NOTIFS = []; store.set('notifs', NOTIFS); renderBell(); return renderKonto(false); }
  if (d.sesout) { AUTH.sessions = AUTH.sessions.filter(x => x.id !== d.sesout); store.set('auth', AUTH); toast('Wylogowano sesję', 'log-out'); return renderKonto(false); }
  if ('logall' in d) return ask({ title: 'Wylogować wszędzie?', text: 'Zakończysz sesje na wszystkich urządzeniach, także tę.', ok: 'Wyloguj wszędzie', danger: 1, icon: 'log-out', onOk: () => logout(true) });
  if ('mydata' in d) { const o = {}; store.keys().forEach(k => { o[k.slice(6)] = store.get(k.slice(6)); }); download('chalybot-moje-dane.json', JSON.stringify(o, null, 2)); return toast('Pobrano plik z danymi', 'download'); }
  if ('wipe' in d) return ask({ title: 'Usunąć dane z tej przeglądarki?', text: 'Usuniemy ustawienia paneli, licencje, zamówienia, tickety, szablony i wygląd strony zapisane lokalnie. Tego nie da się cofnąć.', ok: 'Usuń wszystko', danger: 1, type: 'USUŃ', onOk: () => { store.keys().forEach(k => { try { localStorage.removeItem(k); } catch (err) {} }); location.hash = 'start'; location.reload(); } });
}
function kontoInput(e) {
  const t = e.target, d = t.dataset;
  if (d.auto) { const l = LIC.find(x => x.key === d.auto); l.auto = t.checked; saveLic(); return toast(t.checked ? 'Automatyczne odnawianie włączone' : 'Odnawianie wyłączone. Licencja działa do końca okresu.', 'refresh-cw'); }
  if (d.np) { const np = Object.assign({}, NPREF_DEF, store.get('nprefs', {})); np[d.np] = t.checked; store.set('nprefs', np); return toast('Zapisano ustawienia powiadomień', 'bell'); }
  if ('glow' in d) setUI({ glow: t.checked });
}
function openMove(key) {
  const l = LIC.find(x => x.key === key); if (!l) return;
  const wait = l.moved ? Math.ceil((l.moved + 30 * DAY - Date.now()) / DAY) : 0;
  const max = l.plan === 'business' ? 5 : 1;
  let sel = l.servers.slice();
  openModal(`<div class="mh"><span class="ib">${ic('arrow-left-right')}</span><div><h2 id="mTitle">Przenieś licencję</h2><p class="mut">${TIERS[l.plan].name} · ${esc(keyMask(l.key))}</p></div></div>
    ${wait > 0 ? `<p class="limit">${ic('clock')}<span>Następne przeniesienie możliwe za ${wait} ${plural(wait, 'dzień', 'dni', 'dni')}.</span></p>` : `<p class="mut">${max > 1 ? 'Zaznacz do 5 serwerów.' : 'Wybierz serwer, na którym ma działać licencja.'} Przeniesienie jest możliwe raz na 30 dni.</p>
    <div class="zsrvs" id="mvList">${SAMPLE.servers.map(s => `<button type="button" class="zsrv ${sel.includes(s.id) ? 'on' : ''}" data-mv="${s.id}" ${hasBot(s) ? '' : 'disabled'} style="--sc:${s.color}"><span class="srv-av">${esc(s.name[0])}</span><span class="zs-b"><b>${esc(s.name)}</b><small>${hasBot(s) ? 'Teraz: ' + TIERS[planOf(s.id)].name : 'Bot nie jest dodany'}</small></span><span class="${max > 1 ? 'cbox' : 'radio'}"></span></button>`).join('')}</div>
    <div class="mfoot"><button type="button" class="btn y" id="mvGo">${ic('arrow-left-right')}Przenieś</button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`}`, 'sm');
  if (wait > 0) return;
  $('#mvList').addEventListener('click', e => {
    const b = e.target.closest('[data-mv]'); if (!b || b.disabled) return;
    const id = b.dataset.mv, i = sel.indexOf(id);
    if (max === 1) sel = [id]; else if (i >= 0) sel.splice(i, 1); else if (sel.length < max) sel.push(id);
    $$('#mvList [data-mv]').forEach(x => x.classList.toggle('on', sel.includes(x.dataset.mv)));
  });
  $('#mvGo').addEventListener('click', () => {
    if (!sel.length) return toast('Wybierz serwer.', 'info');
    if (same([...sel].sort(), [...l.servers].sort())) return closeModal();
    l.servers = sel.slice(); l.moved = Date.now(); saveLic(); closeModal();
    toast('Przeniesiono licencję: ' + sel.map(id => SRV(id).name).join(', '), 'arrow-left-right');
    notify('arrow-left-right', 'Licencja przeniesiona', `${TIERS[l.plan].name} działa teraz na: ${sel.map(id => SRV(id).name).join(', ')}.`, '#konto-licencje', 'licenses');
    licChanged();
  });
}
