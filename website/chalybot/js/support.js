/* ChalyBot: wsparcie i tickety */
/* =================================================================== WSPARCIE */
const ST = { wait: ['Czeka na obsługę', 'wait'], open: ['Otwarty', 'open'], closed: ['Zamknięty', 'closed'] };
const TCAT = Object.fromEntries(TICKET_CATS.map(c => [c.id, c]));
let T = { list: store.get('tickets', []), view: null, filter: 'all', files: [], cat: 'help', prio: 'Normalny', closing: false, typing: null };
const saveT = () => store.set('tickets', T.list);
function botReply(t, text, ms) {
  T.typing = t.id;
  setTimeout(() => {
    t.msgs.push({ who: 'bot', text, t: Date.now() });
    saveT();
    if (T.typing === t.id) T.typing = null;
    if (cur === 'wsparcie' && T.view === t.id) renderT();
    else notify('messages-square', 'Odpowiedź w tickecie ' + t.no, text.length > 90 ? text.slice(0, 88) + '…' : text, '#wsparcie', 'tickets');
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
  if (!dr.nick && AUTH) $('#tNick').value = AUTH.handle;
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

