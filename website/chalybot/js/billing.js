/* ChalyBot: licencje, koszyk i aktywacja klucza */
let PER = 'm';
/* ---------- widok Licencje ---------- */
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
  $('#cmp').innerHTML = `<thead><tr><th>Funkcja</th><th>Darmowa</th><th class="hot">Premium</th><th>Business</th></tr></thead><tbody>${COMPARE.map(r => `<tr><td>${r[0]}</td><td>${cell(r[1])}</td><td>${cell(r[2])}</td><td>${cell(r[3])}</td></tr>`).join('')}</tbody>`;
  $('#bens').innerHTML = BENEFITS.map(b => `<article class="bn"><i>${ic(b.icon)}</i><div><h3>${b.name}</h3><p>${b.text}</p></div></article>`).join('');
  $('#payList').innerHTML = CONFIG.payMethods.map(m => `<span>${ic(m.icon)}${m.name}</span>`).join('');
  $('#licFaq').innerHTML = faqHTML([FAQ[1], FAQ[2], ['Jak zapłacić?', `Kliknij „Kup” przy planie. W koszyku wybierasz serwer i metodę płatności: ${CONFIG.payMethods.filter(m => m.id !== 'ticket').map(m => m.name).join(', ')}. Klucz pojawi się od razu po opłaceniu i aktywuje się sam. Wolisz inną metodę? Wybierz „Przez ticket”.`], ['Czy mogę zrezygnować?', 'Tak. Licencję miesięczną i roczną wyłączysz w Konto → Licencje (automatyczne odnawianie). Działa wtedy do końca opłaconego okresu.']]);
  const key = $('#actKey');
  key.addEventListener('input', () => {
    const v = key.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
    key.value = [v.slice(0, 5), v.slice(5, 9), v.slice(9, 13), v.slice(13, 17)].filter(Boolean).join('-');
    key.classList.remove('err');
  });
  $('#actForm').addEventListener('submit', e => { e.preventDefault(); activateKey(); });
}
function showLicencje() {
  $('#actSrv').innerHTML = SAMPLE.servers.filter(hasBot).map(s => `<option value="${s.id}">${esc(s.name)} (${TIERS[planOf(s.id)].name})</option>`).join('');
  $('#actLogin').hidden = !!AUTH;
}
function renderPlans() { $('#plans').innerHTML = PLANS.map(p => planHTML(p, PER)).join(''); }
async function activateKey() {
  const msg = $('#actMsg'), key = $('#actKey'), k = key.value, sid = $('#actSrv').value;
  if (!AUTH) return openLogin('licencje');
  if (!/^CHALY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k)) {
    key.classList.add('err'); key.focus();
    msg.className = 'msg bad'; msg.textContent = 'Klucz ma format CHALY-XXXX-XXXX-XXXX.';
    return;
  }
  try {
    const res = await api('/licenses/activate', { key: k, guild: sid });
    let l = LIC.find(x => x.key === k);
    if (l && !licActive(l)) { msg.className = 'msg bad'; msg.textContent = 'Ten klucz wygasł ' + fdate(l.exp) + '. Przedłuż go w Konto → Licencje.'; return; }
    if (l) {
      if (l.servers.includes(sid)) { msg.className = 'msg ok'; msg.textContent = `Klucz już działa na ${SRV(sid).name}.`; return; }
      if (l.plan === 'business' && l.servers.length < 5) l.servers.push(sid); else l.servers = [sid];
    } else {
      const plan = (res && res.plan) || (k[6] === 'B' ? 'business' : 'premium');
      l = { key: k, plan, period: 'm', servers: [sid], created: Date.now(), exp: res && res.until ? new Date(res.until).getTime() : Date.now() + 30 * DAY, auto: false };
      LIC.push(l);
    }
    saveLic();
    msg.className = 'msg ok';
    msg.textContent = `Licencja ${TIERS[l.plan].name} działa na ${SRV(sid).name} do ${l.exp ? fdate(l.exp) : 'końca świata'}.` + (CONFIG.apiUrl ? '' : ' Tryb podglądu: zapisano w tej przeglądarce.');
    key.value = '';
    toast('Licencja aktywowana', 'key-round');
    notify('key-round', `Aktywowano ${TIERS[l.plan].name}`, `${SRV(sid).name}, klucz ${keyMask(l.key)}.`, '#konto-licencje', 'licenses');
    licChanged();
  } catch (err) {
    msg.className = 'msg bad'; msg.textContent = 'Nie udało się aktywować klucza. Sprawdź go i spróbuj ponownie.';
  }
}
function licChanged() {
  showLicencje();
  if (rendered.panel) renderPanel();
  renderAcct();
  if (cur === 'konto') renderKonto(false);
}

/* ---------- koszyk ---------- */
const KDEF = () => ({ step: 1, plan: 'premium', per: 'm', srvs: [], method: '', email: store.get('email', ''), inv: false, invD: { n: '', nip: '', a: '' }, code: '', disc: 0, ok: false, renew: null, order: null });
let K = KDEF();
const STEPS = [['Plan i okres', 'crown'], ['Serwer', 'server'], ['Płatność', 'wallet'], ['Gotowe', 'party-popper']];
function buy(plan, per) {
  K = Object.assign(KDEF(), { plan: plan || 'premium', per: per || PER });
  nav('zakup');
}
function renew(key) {
  const l = LIC.find(x => x.key === key); if (!l) return;
  K = Object.assign(KDEF(), { plan: l.plan, per: l.period === 'l' ? 'y' : l.period, srvs: l.servers.slice(), renew: key, step: 1 });
  nav('zakup');
}
function initZakup() {
  const root = $('#v-zakup');
  root.addEventListener('click', zClick);
  root.addEventListener('input', zInput);
}
function showZakup(arg, changed) {
  if (arg && PLAN(arg) && arg !== 'free' && (K.order || K.plan !== arg)) K = Object.assign(KDEF(), { plan: arg, per: PER });
  else if (changed && K.order) K = KDEF();
  renderZakup();
}
const unitPrice = () => total(PLAN(K.plan), K.per);
function priceCalc() {
  const base = unitPrice(), monthly12 = K.per === 'y' ? +(PLAN(K.plan).price.m * 12).toFixed(2) : 0;
  const disc = K.disc ? +(base * K.disc / 100).toFixed(2) : 0, sum = +(base - disc).toFixed(2);
  return { base, save: monthly12 ? +(monthly12 - base).toFixed(2) : 0, disc, sum, net: +(sum / 1.23).toFixed(2), vat: +(sum - sum / 1.23).toFixed(2) };
}
const maxSrv = () => K.plan === 'business' ? 5 : 1;
function renderZakup() {
  const box = $('#zBody');
  $('#zSteps').innerHTML = STEPS.map(([n, i], j) => `<li class="${K.step === j + 1 ? 'on' : ''} ${K.step > j + 1 ? 'done' : ''}"><span>${ic(K.step > j + 1 ? 'check' : i)}</span><b>${n}</b></li>`).join('');
  $('#zTitle').textContent = K.renew ? 'Przedłużenie licencji' : 'Zakup licencji';
  let h = '';
  if (K.step === 1) h = zStep1();
  if (K.step === 2) h = zStep2();
  if (K.step === 3) h = zStep3();
  if (K.step === 4) h = zDone();
  box.innerHTML = K.step === 4 ? h : `<div class="zlay"><div class="zmain">${h}</div><aside class="zside">${zSummary()}</aside></div>`;
  if (!reduce) { box.style.animation = 'none'; void box.offsetWidth; box.style.animation = ''; }
}
function zStep1() {
  return `<h2 class="h2s">Wybierz plan</h2><div class="zplans">${PLANS.filter(p => p.id !== 'free').map(p => `<button type="button" class="zplan ${K.plan === p.id ? 'on' : ''}" data-zplan="${p.id}" aria-pressed="${K.plan === p.id}" ${K.renew && TR[p.id] < TR[LIC.find(l => l.key === K.renew).plan] ? 'disabled' : ''}>
      <span class="zp-h">${ic('crown')}<b>${p.name}</b>${p.popular ? '<em>Polecana</em>' : ''}<span class="radio"></span></span><span class="zp-p">${money(p.price[K.per])}<small>${K.per === 'l' ? 'jednorazowo' : '/ mies.'}</small></span>
      <ul>${p.points.slice(0, 4).map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></button>`).join('')}</div>
    <h2 class="h2s mt">Okres</h2><div class="zpers">${Object.entries(PERN).map(([k, n]) => { const pl = PLAN(K.plan); return `<button type="button" class="zper ${K.per === k ? 'on' : ''}" data-zper="${k}" aria-pressed="${K.per === k}"><b>${n}</b><span>${money(total(pl, k))}</span><small>${k === 'm' ? 'Co miesiąc, anulujesz kiedy chcesz' : k === 'y' ? `Oszczędzasz ${money(+(pl.price.m * 12 - total(pl, 'y')).toFixed(2))} (−${CONFIG.yearlyDiscount}%)` : 'Płacisz raz, licencja nie wygasa'}</small></button>`; }).join('')}</div>
    <div class="znav"><a class="btn ghost" href="#licencje">${ic('arrow-left')}Porównaj plany</a><button type="button" class="btn y lg" data-znext>Dalej: serwer${ic('arrow-right')}</button></div>`;
}
function zStep2() {
  if (!AUTH) return `<div class="gate-in sm"><span class="gate-ic">${ic('log-in')}</span><h2>Zaloguj się, żeby wybrać serwer</h2><p class="mut">Pokażemy serwery, którymi zarządzasz. Licencja zostanie przypisana do wybranego serwera.</p><div class="cta"><button type="button" class="btn dcb lg" data-login="zakup">${ic('log-in')}Kontynuuj z Discordem</button><button type="button" class="btn ghost lg" data-zback>${ic('arrow-left')}Wróć</button></div></div>`;
  const max = maxSrv();
  return `<h2 class="h2s">Na który serwer?</h2><p class="mut zp">${K.plan === 'business' ? 'Licencja Business obejmuje do 5 serwerów. Zaznacz wszystkie, na których ma działać.' : 'Licencja Premium działa na jednym serwerze. Przeniesiesz ją później w Konto → Licencje.'}</p>
    <div class="zsrvs">${SAMPLE.servers.map(s => {
      const bot = hasBot(s), on = K.srvs.includes(s.id), plan = planOf(s.id), lic = licOf(s.id);
      return `<button type="button" class="zsrv ${on ? 'on' : ''}" data-zsrv="${s.id}" ${bot ? '' : 'disabled'} aria-pressed="${on}" style="--sc:${s.color}"><span class="srv-av">${esc(s.name[0])}</span><span class="zs-b"><b>${esc(s.name)}</b><small>${bot ? `Teraz: ${TIERS[plan].name}${lic && lic.exp ? ' do ' + fdate(lic.exp) : ''}` : 'Najpierw dodaj bota na serwer'}</small></span><span class="${max > 1 ? 'cbox' : 'radio'}"></span></button>`;
    }).join('')}</div>
    ${K.srvs.some(id => TR[planOf(id)] >= TR[K.plan]) && !K.renew ? `<p class="limit">${ic('info')}<span>Wybrany serwer ma już taki sam albo wyższy plan. Nowa licencja zacznie działać od razu, a obecna zostanie na koncie.</span></p>` : ''}
    <div class="znav"><button type="button" class="btn ghost" data-zback>${ic('arrow-left')}Wstecz</button><button type="button" class="btn y lg" data-znext ${K.srvs.length ? '' : 'disabled'}>Dalej: płatność${ic('arrow-right')}</button></div>`;
}
function zStep3() {
  const M = CONFIG.payMethods;
  return `<h2 class="h2s">Metoda płatności</h2><div class="zpay" role="radiogroup" aria-label="Metoda płatności">${M.map(m => `<button type="button" role="radio" class="zm ${K.method === m.id ? 'on' : ''}" data-zm="${m.id}" aria-checked="${K.method === m.id}">${ic(m.icon)}<b>${m.name}</b><small>${m.note}</small></button>`).join('')}</div>
    <p class="zsafe">${ic('shield-check')}${K.method === 'ticket' ? 'Zamówienie otworzy ticket. Obsługa poda w nim dane do płatności.' : 'Dane płatności podajesz na stronie operatora płatności. ChalyBot ich nie widzi.'}</p>
    <h2 class="h2s mt">Dane do potwierdzenia</h2>
    <div class="zform"><label class="fld"><span>E-mail do potwierdzenia i paragonu</span><input class="in" type="email" id="zEmail" value="${esc(K.email)}" placeholder="ty@example.com" autocomplete="email"></label>
      <label class="check"><input type="checkbox" id="zInv" ${K.inv ? 'checked' : ''}><span>Potrzebuję faktury na firmę</span></label>
      <div class="zinv" ${K.inv ? '' : 'hidden'}><div class="row2"><label class="fld"><span>Nazwa firmy</span><input class="in" data-inv="n" value="${esc(K.invD.n)}" autocomplete="organization"></label><label class="fld"><span>NIP</span><input class="in mono" data-inv="nip" value="${esc(K.invD.nip)}" inputmode="numeric" placeholder="10 cyfr"></label></div><label class="fld"><span>Adres</span><input class="in" data-inv="a" value="${esc(K.invD.a)}" autocomplete="street-address"></label></div>
      <label class="check"><input type="checkbox" id="zOk" ${K.ok ? 'checked' : ''}><span>Akceptuję regulamin ChalyBota i proszę o dostęp do licencji od razu po opłaceniu.</span></label>
      <p class="msg" id="zMsg" role="status"></p></div>
    <div class="znav"><button type="button" class="btn ghost" data-zback>${ic('arrow-left')}Wstecz</button><button type="button" class="btn y lg" data-zpay>${ic(K.method === 'ticket' ? 'ticket' : 'lock')}${K.method === 'ticket' ? 'Złóż zamówienie' : 'Zapłać ' + money(priceCalc().sum)}</button></div>`;
}
function zSummary() {
  const pl = PLAN(K.plan), c = priceCalc();
  return `<div class="card zsum"><h3>Podsumowanie</h3>
    <div class="zs-row"><span>${ic('crown')}${pl.name}${K.renew ? ' · przedłużenie' : ''}</span><b>${money(c.base)}</b></div>
    <div class="zs-row sub"><span>${PERN[K.per]}${K.per === 'y' ? ' (12 mies.)' : ''}</span>${c.save ? `<em>−${money(c.save)}</em>` : ''}</div>
    <div class="zs-row sub"><span>${K.srvs.length ? K.srvs.map(id => esc(SRV(id).name)).join(', ') : 'Serwer: jeszcze nie wybrano'}</span></div>
    ${K.step === 3 ? `<div class="zcode"><input class="in mono" id="zCode" placeholder="Kod rabatowy" value="${esc(K.code)}" aria-label="Kod rabatowy" autocomplete="off"><button type="button" class="btn ghost sm" data-zcode>${K.disc ? 'Usuń' : 'Użyj'}</button></div>` : ''}
    ${c.disc ? `<div class="zs-row ok"><span>${ic('badge-percent')}Kod ${esc(K.code)} (−${K.disc}%)</span><b>−${money(c.disc)}</b></div>` : ''}
    <div class="zs-tot"><span>Do zapłaty</span><b>${money(c.sum)}</b></div>
    <p class="zs-vat">W tym VAT 23%: ${money(c.vat)} · netto ${money(c.net)}</p>
    <ul class="zs-pts">${pl.points.slice(0, 3).map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul>
    ${PREVIEW ? `<p class="demo-note">${ic('info')}Tryb podglądu: płatność jest symulowana</p>` : ''}</div>`;
}
function zDone() {
  const o = K.order, pl = PLAN(o.plan);
  if (o.status === 'pending') return `<div class="zdone"><span class="zd-ic">${ic('ticket')}</span><h2>Zamówienie ${o.id} przyjęte</h2><p class="lead">Otworzyliśmy ticket ${o.ticket}. Obsługa poda w nim dane do płatności. Po opłaceniu klucz pojawi się w Konto → Licencje.</p><div class="cta"><a class="btn y lg" href="#wsparcie">${ic('ticket')}Przejdź do ticketa</a><a class="btn ghost lg" href="#konto-zamowienia">${ic('receipt')}Zamówienia</a></div></div>`;
  return `<div class="zdone"><span class="zd-ic">${ic('party-popper')}</span><h2>${o.renew ? 'Licencja przedłużona' : 'Licencja ' + pl.name + ' aktywna'}</h2><p class="lead">${o.servers.map(id => esc(SRV(id).name)).join(', ')} · ${o.exp ? 'ważna do ' + fdate(o.exp) : 'bez terminu'}. Klucz aktywował się sam, a potwierdzenie wysłaliśmy${o.email ? ' na ' + esc(o.email) : ' w wiadomości prywatnej'}.</p>
    <div class="zkey"><code>${esc(o.key)}</code><button type="button" class="btn ghost sm" data-copy="${esc(o.key)}">${ic('copy')}Kopiuj klucz</button></div>
    <div class="cta"><a class="btn y lg" href="#panel-overview">${ic('layout-dashboard')}Otwórz panel</a><button type="button" class="btn ghost lg" data-receipt="${o.id}">${ic('receipt')}Paragon</button><a class="btn ghost lg" href="#konto-licencje">${ic('key-round')}Moje licencje</a></div>
    ${PREVIEW ? `<p class="demo-note">${ic('info')}Tryb podglądu: nie pobrano żadnej opłaty, a klucz działa tylko w tej przeglądarce.</p>` : ''}</div>`;
}
function zClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.zplan) { K.plan = d.zplan; if (K.srvs.length > maxSrv()) K.srvs = K.srvs.slice(0, 1); return renderZakup(); }
  if (d.zper) { K.per = d.zper; return renderZakup(); }
  if ('znext' in d) { K.step++; if (K.step === 2 && AUTH && !K.srvs.length) { const s = SAMPLE.servers.find(x => hasBot(x) && x.id === P.srv) || SAMPLE.servers.find(hasBot); if (s) K.srvs = [s.id]; } renderZakup(); return window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
  if ('zback' in d) { K.step--; renderZakup(); return window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
  if (d.zsrv) {
    const id = d.zsrv, i = K.srvs.indexOf(id);
    if (maxSrv() === 1) K.srvs = [id];
    else if (i >= 0) K.srvs.splice(i, 1);
    else if (K.srvs.length < 5) K.srvs.push(id); else toast('Business obejmuje najwyżej 5 serwerów.', 'info');
    return renderZakup();
  }
  if (d.zm) { K.method = d.zm; return renderZakup(); }
  if ('zcode' in d) {
    if (K.disc) { K.disc = 0; K.code = ''; return renderZakup(); }
    const c = ($('#zCode').value || '').trim().toUpperCase(), v = CONFIG.promoCodes[c];
    if (!c) return toast('Wpisz kod rabatowy.', 'badge-percent');
    if (!v) { K.code = c; renderZakup(); const z = $('#zCode'); z.classList.add('err'); z.focus(); return toast('Kod „' + c + '” nie działa albo wygasł.', 'triangle-alert'); }
    K.code = c; K.disc = v; renderZakup(); return toast(`Kod ${c}: −${v}%`, 'badge-percent');
  }
  if ('zpay' in d) return pay();
  if (d.receipt) return openReceipt(d.receipt);
}
function zInput(e) {
  const t = e.target;
  if (t.id === 'zEmail') { K.email = t.value.trim(); t.classList.remove('err'); }
  if (t.id === 'zInv') { K.inv = t.checked; $('.zinv').hidden = !t.checked; }
  if (t.id === 'zOk') K.ok = t.checked;
  if (t.dataset.inv) { K.invD[t.dataset.inv] = t.value; t.classList.remove('err'); }
  if (t.id === 'zCode') t.classList.remove('err');
}
async function pay() {
  const msg = $('#zMsg'), bad = (el, m) => { msg.className = 'msg bad'; msg.textContent = m; if (el) { el.classList.add('err'); el.focus(); } };
  if (!K.method) { $('.zpay').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return bad(null, 'Wybierz metodę płatności.'); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(K.email)) return bad($('#zEmail'), 'Podaj poprawny e-mail. Wyślemy na niego potwierdzenie.');
  if (K.inv) {
    if (K.invD.n.trim().length < 2) return bad($('[data-inv=n]'), 'Podaj nazwę firmy do faktury.');
    if (!/^\d{10}$/.test(K.invD.nip.replace(/[\s-]/g, ''))) return bad($('[data-inv=nip]'), 'NIP ma 10 cyfr.');
    if (K.invD.a.trim().length < 5) return bad($('[data-inv=a]'), 'Podaj adres firmy.');
  }
  if (!K.ok) return bad($('#zOk'), 'Zaznacz akceptację regulaminu.');
  store.set('email', K.email);
  const c = priceCalc(), id = 'ZAM-' + String((store.get('ono', 1040) || 1040) + 1);
  store.set('ono', +id.slice(4));
  const order = { id, t: Date.now(), plan: K.plan, per: K.per, servers: K.srvs.slice(), method: K.method, amount: c.sum, disc: c.disc, code: K.disc ? K.code : '', email: K.email, invoice: K.inv ? clone(K.invD) : null, renew: K.renew, status: 'paid', preview: PREVIEW };
  if (CONFIG.apiUrl && K.method !== 'ticket') {
    try { const r = await api('/checkout', { plan: K.plan, period: K.per, servers: K.srvs, method: K.method, email: K.email, invoice: order.invoice, code: order.code, renew: K.renew }); if (r && r.url) { location.href = r.url; return; } }
    catch (err) { return bad(null, 'Nie udało się rozpocząć płatności. Spróbuj ponownie albo wybierz „Przez ticket”.'); }
  }
  if (K.method === 'ticket') {
    order.status = 'pending';
    const t = createTicket({ cat: 'buy', subject: `Zamówienie ${id}: ${PLAN(K.plan).name}, ${PERN[K.per].toLowerCase()}`, desc: `Zamówienie: ${id}\nPlan: ${PLAN(K.plan).name}${K.renew ? ' (przedłużenie ' + keyMask(K.renew) + ')' : ''}\nOkres: ${PERN[K.per]}\nSerwery: ${K.srvs.map(x => SRV(x).name).join(', ')}\nKwota: ${money(c.sum)}${order.code ? ' (kod ' + order.code + ')' : ''}\nE-mail: ${K.email}${order.invoice ? `\nFaktura: ${order.invoice.n}, NIP ${order.invoice.nip}` : ''}`, prio: 'Normalny', nick: AUTH ? AUTH.handle : '', files: [] });
    order.ticket = t.no;
    T.view = t.id;
    saveOrder(order);
    K.order = order; K.step = 4; renderZakup();
    return notify('ticket', `Zamówienie ${id} przyjęte`, `Ticket ${t.no}: obsługa poda dane do płatności.`, '#wsparcie', 'licenses');
  }
  processing(() => {
    const now = Date.now(), days = K.per === 'm' ? 30 : 365;
    let l;
    if (K.renew && (l = LIC.find(x => x.key === K.renew))) {
      l.plan = K.plan; l.period = K.per; l.servers = K.srvs.slice(0, maxSrv());
      l.exp = K.per === 'l' ? null : Math.max(l.exp || now, now) + days * DAY; l.sample = false;
    } else {
      l = { key: newKey(K.plan), plan: K.plan, period: K.per, servers: K.srvs.slice(), created: now, exp: K.per === 'l' ? null : now + days * DAY, auto: K.per !== 'l' };
      LIC.push(l);
    }
    saveLic();
    Object.assign(order, { key: l.key, exp: l.exp });
    saveOrder(order);
    K.order = order; K.step = 4;
    renderZakup();
    window.scrollTo({ top: 0, behavior: 'instant' });
    notify('key-round', `${PLAN(K.plan).name} aktywna`, `${K.srvs.map(x => SRV(x).name).join(', ')} · klucz ${keyMask(l.key)}`, '#konto-licencje', 'licenses');
    licChanged();
  });
}
function saveOrder(o) { const list = store.get('orders', []); list.unshift(o); store.set('orders', list.slice(0, 50)); }
function processing(done) {
  const M = CONFIG.payMethods.find(m => m.id === K.method);
  openModal(`<div class="proc"><span class="spin">${ic('loader-circle')}</span><h2 id="mTitle">Przetwarzanie płatności</h2><ol class="psteps"><li class="on">${ic('circle-dot')}Łączenie z operatorem: ${M.name}</li><li>${ic('circle-dot')}Potwierdzanie płatności</li><li>${ic('circle-dot')}Generowanie i aktywacja klucza</li></ol>${PREVIEW ? '<p class="mut">Tryb podglądu: nic nie jest pobierane.</p>' : ''}</div>`, 'sm');
  $('#modal .m-x').hidden = true;
  const li = $$('.psteps li'), step = reduce ? 200 : 750;
  li.forEach((x, i) => setTimeout(() => { if (i) li[i - 1].classList.replace('on', 'done'); x.classList.add('on'); }, i * step));
  setTimeout(() => { $('#modal .m-x').hidden = false; closeModal(); done(); }, li.length * step + 250);
}
function openReceipt(id) {
  const o = store.get('orders', []).find(x => x.id === id); if (!o) return;
  const pl = PLAN(o.plan), M = CONFIG.payMethods.find(m => m.id === o.method);
  openModal(`<div class="rcpt"><div class="rc-h"><div><h2 id="mTitle">Potwierdzenie ${o.id}</h2><p class="mut">${fdt(o.t)}</p></div><span class="st ${o.status === 'paid' ? '' : 'wait'}">${o.status === 'paid' ? 'Opłacone' : 'Czeka na płatność'}</span></div>
    <table class="tbl rc"><tbody>
      <tr><td>Produkt</td><td>Licencja ${pl.name}${o.renew ? ' (przedłużenie)' : ''}</td></tr>
      <tr><td>Okres</td><td>${PERN[o.per]}</td></tr>
      <tr><td>Serwery</td><td>${o.servers.map(x => esc(SRV(x).name)).join(', ')}</td></tr>
      <tr><td>Metoda</td><td>${M ? M.name : o.method}</td></tr>
      ${o.key ? `<tr><td>Klucz</td><td><code>${esc(keyMask(o.key))}</code></td></tr>` : ''}
      ${o.disc ? `<tr><td>Rabat</td><td>−${money(o.disc)} (kod ${esc(o.code)})</td></tr>` : ''}
      <tr><td>Netto</td><td>${money(+(o.amount / 1.23).toFixed(2))}</td></tr>
      <tr><td>VAT 23%</td><td>${money(+(o.amount - o.amount / 1.23).toFixed(2))}</td></tr>
      <tr class="tot"><td>Razem</td><td>${money(o.amount)}</td></tr>
      ${o.invoice ? `<tr><td>Faktura</td><td>${esc(o.invoice.n)}, NIP ${esc(o.invoice.nip)}<br>${esc(o.invoice.a)}</td></tr>` : ''}
      <tr><td>E-mail</td><td>${esc(o.email)}</td></tr>
    </tbody></table>
    ${o.preview ? `<p class="demo-note">${ic('info')}Zamówienie z trybu podglądu. Nie jest dokumentem księgowym.</p>` : ''}
    <div class="mfoot"><button type="button" class="btn y" id="rcPrint">${ic('download')}Drukuj lub zapisz PDF</button><button type="button" class="btn ghost" data-close>Zamknij</button></div></div>`);
  $('#rcPrint').addEventListener('click', () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 300); });
}
