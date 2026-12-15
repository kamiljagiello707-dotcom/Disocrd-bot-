/* ChalyBot: kreator wiadomości z przyciskami (Discord Components V2) */
const BT = {
  text: ['Tekst', 'type', 'Nagłówki, pogrubienia, listy i linki'],
  sep: ['Separator', 'separator-horizontal', 'Linia albo odstęp między blokami'],
  buttons: ['Rząd przycisków', 'mouse-pointer-click', 'Do 5 przycisków z akcją'],
  select: ['Menu wyboru', 'list', 'Lista do 25 opcji'],
  image: ['Obraz', 'image', 'Grafika z linku https'],
  section: ['Sekcja z przyciskiem', 'panel-left', 'Tekst z przyciskiem obok']
};
const BSTY = [['pri', 'Niebieski'], ['sec', 'Szary'], ['suc', 'Zielony'], ['dan', 'Czerwony'], ['link', 'Link']];
const BACT = [['ticket', 'Otwórz ticket'], ['role', 'Nadaj rolę'], ['verify', 'Weryfikacja'], ['exchange', 'Kalkulator exchange'], ['link', 'Otwórz link'], ['custom', 'Własne ID']];
const STYLE_NUM = { pri: 1, sec: 2, suc: 3, dan: 4, link: 5 };
const NEWB = {
  text: () => ({ t: 'text', v: '## Nowy blok\nNapisz treść. **Pogrubienie**, *kursywa* i `kod` też działają.' }),
  sep: () => ({ t: 'sep', line: true, big: false }),
  buttons: () => ({ t: 'buttons', items: [{ l: 'Przycisk', e: '', s: 'pri', a: 'ticket', v: 'Pomoc' }] }),
  select: () => ({ t: 'select', ph: 'Wybierz opcję', multi: false, items: [{ l: 'Opcja 1', d: 'Opis opcji' }, { l: 'Opcja 2', d: '' }] }),
  image: () => ({ t: 'image', url: '', alt: '' }),
  section: () => ({ t: 'section', v: '**Tytuł sekcji**\nKrótki opis obok przycisku.', btn: { l: 'Więcej', e: '', s: 'sec', a: 'link', v: 'https://example.com' } })
};
const TEMPLATES = [
  { id: 'tickets', n: 'Panel ticketów', i: 'ticket', color: '#F5C518', blocks: [
    { t: 'text', v: '# Centrum pomocy\nWybierz kategorię poniżej. Otworzymy prywatny kanał, który widzisz tylko Ty i obsługa.' },
    { t: 'sep', line: true, big: false },
    { t: 'select', ph: 'Wybierz kategorię ticketa', multi: false, items: [{ l: 'Zamówienie', d: 'Zakup produktu lub usługi' }, { l: 'Exchange', d: 'Wymiana środków' }, { l: 'Pomoc', d: 'Pytania i problemy' }, { l: 'Reklamacja', d: 'Problem z zamówieniem' }] },
    { t: 'text', v: '-# Odpowiadamy codziennie 10:00–22:00. Limit: 2 otwarte tickety na osobę.' }] },
  { id: 'verify', n: 'Weryfikacja', i: 'badge-check', color: '#3DD68C', blocks: [
    { t: 'text', v: '## Weryfikacja\nKliknij przycisk, żeby dostać dostęp do kanałów serwera. Konto musi mieć co najmniej 7 dni.' },
    { t: 'buttons', items: [{ l: 'Zweryfikuj się', e: '✅', s: 'suc', a: 'verify', v: '' }, { l: 'Regulamin', e: '', s: 'link', a: 'link', v: 'https://example.com/regulamin' }] }] },
  { id: 'roles', n: 'Role do wyboru', i: 'user-check', color: '#9D7BFF', blocks: [
    { t: 'text', v: '## Wybierz role\nKliknij, żeby dodać albo zdjąć rolę.' },
    { t: 'buttons', items: [{ l: 'Promocje', e: '🔔', s: 'pri', a: 'role', v: '@Klient' }, { l: 'Exchange', e: '💱', s: 'suc', a: 'role', v: '@Exchanger' }, { l: 'VIP', e: '⭐', s: 'sec', a: 'role', v: '@VIP' }] }] },
  { id: 'exchange', n: 'Kantor exchange', i: 'arrow-left-right', color: '#F5C518', blocks: [
    { t: 'text', v: '# Exchange\nWymieniamy BLIK, PayPal, PSC i krypto. Czynne **10:00–23:00**, od 20 zł do 5 000 zł.' },
    { t: 'section', v: '**BLIK → PayPal**\nProwizja 8%', btn: { l: 'Przelicz', e: '', s: 'pri', a: 'exchange', v: '' } },
    { t: 'section', v: '**PayPal → BLIK**\nProwizja 10%', btn: { l: 'Przelicz', e: '', s: 'pri', a: 'exchange', v: '' } },
    { t: 'sep', line: true, big: false },
    { t: 'buttons', items: [{ l: 'Złóż zlecenie', e: '', s: 'suc', a: 'ticket', v: 'Exchange' }, { l: 'Opinie', e: '', s: 'link', a: 'link', v: 'https://example.com/opinie' }] }] },
  { id: 'rules', n: 'Regulamin', i: 'scroll-text', color: '#5B9BFF', blocks: [
    { t: 'text', v: '# Regulamin serwera\n1. Szanuj innych członków.\n2. Bez reklam i zaproszeń na inne serwery.\n3. Transakcje tylko przez tickety.\n4. Spam kończy się wyciszeniem.' },
    { t: 'sep', line: true, big: true },
    { t: 'text', v: '-# Akceptując regulamin, dostajesz dostęp do kanałów.' },
    { t: 'buttons', items: [{ l: 'Akceptuję', e: '', s: 'suc', a: 'verify', v: '' }] }] },
  { id: 'news', n: 'Ogłoszenie', i: 'megaphone', color: '#FF8A3D', blocks: [
    { t: 'text', v: '# Promocja weekendowa\nDo niedzieli **−20%** na wszystkie produkty w sklepie. Kod: `WEEKEND20`.' },
    { t: 'image', url: '', alt: 'Baner promocji' },
    { t: 'buttons', items: [{ l: 'Przejdź do sklepu', e: '🛒', s: 'pri', a: 'ticket', v: 'Zamówienie' }] }] },
  { id: 'give', n: 'Konkurs', i: 'gift', color: '#E770B8', blocks: [
    { t: 'text', v: '# Konkurs: Nitro na miesiąc\nKliknij przycisk, żeby wziąć udział. Losowanie w piątek o 20:00.' },
    { t: 'text', v: '- Wymagana rola @Zweryfikowany\n- Konto starsze niż 7 dni\n- Booster ma 2 losy' },
    { t: 'buttons', items: [{ l: 'Weź udział', e: '🎉', s: 'suc', a: 'custom', v: 'giveaway_join' }] }] }
];
let B = Object.assign({ blocks: clone(TEMPLATES[0].blocks), color: TEMPLATES[0].color, box: true, dev: 'desk' }, store.get('kreator', {}));
const BH = { hist: [], fut: [], last: '', t: 0 };
const bsnap = () => JSON.stringify({ blocks: B.blocks, color: B.color, box: B.box });
function brec(force) {
  const s = bsnap(); if (s === BH.last) return;
  const now = Date.now();
  if (force || now - BH.t > 800) { BH.hist.push(BH.last); if (BH.hist.length > 80) BH.hist.shift(); BH.fut = []; }
  BH.last = s; BH.t = force ? 0 : now;
  store.set('kreator', { blocks: B.blocks, color: B.color, box: B.box, dev: B.dev });
  undoState();
}
function bload(s) { const o = JSON.parse(s); B.blocks = o.blocks; B.color = o.color; B.box = o.box; BH.last = s; store.set('kreator', { blocks: B.blocks, color: B.color, box: B.box, dev: B.dev }); renderKreator(); }
function undo() { if (!BH.hist.length) return; BH.fut.push(bsnap()); bload(BH.hist.pop()); BH.t = 0; toast('Cofnięto', 'undo-2'); }
function redo() { if (!BH.fut.length) return; BH.hist.push(bsnap()); bload(BH.fut.pop()); BH.t = 0; toast('Przywrócono', 'redo-2'); }
function undoState() { const u = $('#kUndo'), r = $('#kRedo'); if (u) { u.disabled = !BH.hist.length; r.disabled = !BH.fut.length; } }

/* ---------- liczenie i walidacja ---------- */
function countComp() {
  let n = B.box ? 1 : 0;
  B.blocks.forEach(b => { n += b.t === 'buttons' ? 1 + b.items.length : b.t === 'select' ? 2 : b.t === 'image' ? 2 : b.t === 'section' ? 3 : 1; });
  return n;
}
const countChars = () => B.blocks.reduce((a, b) => a + (b.t === 'text' || b.t === 'section' ? b.v.length : 0), 0);
const isUrl = u => /^https:\/\/[^\s]+\.[^\s]+/.test(u);
function issues() {
  const out = [];
  if (!B.blocks.length) out.push('Wiadomość jest pusta. Dodaj pierwszy blok.');
  if (countComp() > 40) out.push(`Za dużo komponentów: ${countComp()} z 40.`);
  if (countChars() > 4000) out.push(`Za dużo tekstu: ${countChars()} z 4000 znaków.`);
  B.blocks.forEach((b, i) => {
    const n = `Blok ${i + 1}`;
    if (b.t === 'text' && !b.v.trim()) out.push(`${n}: pusty tekst.`);
    if (b.t === 'buttons') { if (!b.items.length) out.push(`${n}: rząd bez przycisków.`); b.items.forEach((x, j) => { if (!x.l.trim() && !x.e) out.push(`${n}: przycisk ${j + 1} nie ma etykiety.`); if ((x.s === 'link' || x.a === 'link') && !isUrl(x.v)) out.push(`${n}: przycisk „${x.l || j + 1}” potrzebuje linku https.`); }); }
    if (b.t === 'select') { if (!b.items.length) out.push(`${n}: menu bez opcji.`); if (b.items.some(o => !o.l.trim())) out.push(`${n}: opcja menu bez nazwy.`); }
    if (b.t === 'image' && !isUrl(b.url)) out.push(`${n}: wklej link do obrazu (https).`);
    if (b.t === 'section' && (b.btn.s === 'link' || b.btn.a === 'link') && !isUrl(b.btn.v)) out.push(`${n}: przycisk sekcji potrzebuje linku https.`);
  });
  return out;
}

/* ---------- JSON Components V2 ---------- */
function btnJSON(x, key) {
  const o = x.s === 'link' || x.a === 'link' ? { type: 2, style: 5, label: x.l, url: x.v } : { type: 2, style: STYLE_NUM[x.s], label: x.l, custom_id: `chaly:${x.a}:${(x.v || key).toString().replace(/\s+/g, '_').slice(0, 60)}` };
  if (x.e) o.emoji = { name: x.e };
  return o;
}
function toJSON() {
  const comps = B.blocks.map((b, i) => {
    if (b.t === 'text') return { type: 10, content: b.v };
    if (b.t === 'sep') return { type: 14, divider: b.line, spacing: b.big ? 2 : 1 };
    if (b.t === 'buttons') return { type: 1, components: b.items.map((x, j) => btnJSON(x, i + '_' + j)) };
    if (b.t === 'select') return { type: 1, components: [{ type: 3, custom_id: 'chaly:select:' + i, placeholder: b.ph, min_values: 1, max_values: b.multi ? b.items.length : 1, options: b.items.map((o, j) => Object.assign({ label: o.l, value: 'opt_' + j }, o.d ? { description: o.d } : {})) }] };
    if (b.t === 'image') return { type: 12, items: [Object.assign({ media: { url: b.url } }, b.alt ? { description: b.alt } : {})] };
    if (b.t === 'section') return { type: 9, components: [{ type: 10, content: b.v }], accessory: btnJSON(b.btn, 's' + i) };
  });
  return { flags: 32768, components: B.box ? [{ type: 17, accent_color: parseInt(B.color.slice(1), 16), components: comps }] : comps };
}
const RSTY = { 1: 'pri', 2: 'sec', 3: 'suc', 4: 'dan', 5: 'link' };
function fromBtn(c) {
  const s = RSTY[c.style] || 'sec', id = (c.custom_id || '').split(':');
  return { l: c.label || '', e: c.emoji && c.emoji.name || '', s, a: s === 'link' ? 'link' : BACT.some(a => a[0] === id[1]) ? id[1] : 'custom', v: s === 'link' ? c.url || '' : id[1] === 'custom' || !BACT.some(a => a[0] === id[1]) ? c.custom_id || '' : (id[2] || '').replace(/_/g, ' ') };
}
function fromJSON(o) {
  let list = o.components || [], color = B.color, box = false, skipped = 0;
  if (list[0] && list[0].type === 17) { box = true; if (list[0].accent_color != null) color = '#' + list[0].accent_color.toString(16).padStart(6, '0').toUpperCase(); list = list[0].components || []; }
  const blocks = [];
  list.forEach(c => {
    if (c.type === 10) blocks.push({ t: 'text', v: c.content || '' });
    else if (c.type === 14) blocks.push({ t: 'sep', line: c.divider !== false, big: c.spacing === 2 });
    else if (c.type === 1 && c.components && c.components[0] && c.components[0].type === 3) { const s = c.components[0]; blocks.push({ t: 'select', ph: s.placeholder || '', multi: (s.max_values || 1) > 1, items: (s.options || []).map(x => ({ l: x.label || '', d: x.description || '' })) }); }
    else if (c.type === 1) blocks.push({ t: 'buttons', items: (c.components || []).filter(x => x.type === 2).slice(0, 5).map(fromBtn) });
    else if (c.type === 12) blocks.push({ t: 'image', url: (c.items && c.items[0] && c.items[0].media && c.items[0].media.url) || '', alt: (c.items && c.items[0] && c.items[0].description) || '' });
    else if (c.type === 9) blocks.push({ t: 'section', v: ((c.components || []).find(x => x.type === 10) || {}).content || '', btn: c.accessory && c.accessory.type === 2 ? fromBtn(c.accessory) : NEWB.section().btn });
    else skipped++;
  });
  return { blocks, color, box, skipped };
}

/* ---------- mini markdown Discorda ---------- */
function mdInline(s) {
  return s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<u>$1</u>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<span class="dlink">$1</span>').replace(/(^|\s)@(\w[\w.]*)/g, '$1<span class="mention">@$2</span>').replace(/(^|\s)#([\w-ąćęłńóśźż]+)/g, '$1<span class="chan">#$2</span>');
}
function md(src) {
  const lines = esc(src).split('\n');
  let h = '', list = false;
  lines.forEach(l => {
    const li = /^[-*] (.*)/.exec(l);
    if (li && !/^-# /.test(l)) { if (!list) { h += '<ul>'; list = true; } h += `<li>${mdInline(li[1])}</li>`; return; }
    if (list) { h += '</ul>'; list = false; }
    let m;
    if ((m = /^### (.*)/.exec(l))) h += `<h5>${mdInline(m[1])}</h5>`;
    else if ((m = /^## (.*)/.exec(l))) h += `<h4>${mdInline(m[1])}</h4>`;
    else if ((m = /^# (.*)/.exec(l))) h += `<h3>${mdInline(m[1])}</h3>`;
    else if ((m = /^-# (.*)/.exec(l))) h += `<p class="sub">${mdInline(m[1])}</p>`;
    else if ((m = /^&gt; (.*)/.exec(l))) h += `<blockquote>${mdInline(m[1])}</blockquote>`;
    else h += l.trim() ? `<p>${mdInline(l)}</p>` : '<p class="br"></p>';
  });
  if (list) h += '</ul>';
  return h;
}

/* ---------- widok ---------- */
function initKreator() {
  BH.last = bsnap();
  const root = $('#v-kreator');
  root.addEventListener('click', kClick);
  root.addEventListener('input', kInput);
  $('#kPrevBox').addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.parentNode.classList.add('err'); }, true);
  /* przeciąganie bloków za uchwyt */
  const list = $('#kBlocks');
  let drag = null;
  list.addEventListener('pointerdown', e => { const g = e.target.closest('.grip'); if (g) g.closest('.kb').draggable = true; });
  list.addEventListener('dragstart', e => { const c = e.target.closest('.kb'); if (!c) return; drag = +c.dataset.bi; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(drag)); } catch (err) {} });
  list.addEventListener('dragover', e => {
    if (drag === null) return; e.preventDefault();
    const c = e.target.closest('.kb'); $$('.kb', list).forEach(x => x.classList.remove('dropb', 'dropa'));
    if (!c) return; const r = c.getBoundingClientRect(); c.classList.add(e.clientY < r.top + r.height / 2 ? 'dropb' : 'dropa');
  });
  list.addEventListener('drop', e => {
    if (drag === null) return; e.preventDefault();
    const c = e.target.closest('.kb'); let to = c ? +c.dataset.bi : B.blocks.length - 1;
    if (c && c.classList.contains('dropa')) to++;
    const [m] = B.blocks.splice(drag, 1); if (to > drag) to--;
    B.blocks.splice(to, 0, m); drag = null; brec(true); renderKreator();
  });
  list.addEventListener('dragend', () => { drag = null; $$('.kb', list).forEach(x => { x.classList.remove('drag', 'dropb', 'dropa'); x.draggable = false; }); });
  renderKreator();
}
function renderKreator() {
  $('#kTpl').innerHTML = TEMPLATES.map(t => `<button type="button" data-tpl="${t.id}" style="--tc:${t.color}">${ic(t.i)}<span>${t.n}</span></button>`).join('');
  const mine = store.get('tpl', []);
  $('#kMine').innerHTML = mine.length ? mine.map(t => `<div class="kmine"><button type="button" data-mytpl="${t.id}">${ic('layout-template')}<span>${esc(t.n)}<small>${t.blocks.length} ${plural(t.blocks.length, 'blok', 'bloki', 'bloków')} · ${ago(t.t)}</small></span></button><button type="button" class="iconbtn sm del" data-mydel="${t.id}" aria-label="Usuń szablon ${esc(t.n)}">${ic('trash-2')}</button></div>`).join('') : '<p class="mut sm">Zapisz wiadomość jako szablon, żeby wrócić do niej później.</p>';
  $('#kAdd').innerHTML = Object.entries(BT).map(([k, v]) => `<button type="button" data-addb="${k}">${ic(v[1])}<span><b>${v[0]}</b><small>${v[2]}</small></span>${ic('plus', 'pl')}</button>`).join('');
  $('#kColor').innerHTML = COLORS.map(c => `<button type="button" data-kcol="${c}" style="background:${c}" class="${B.color === c ? 'on' : ''}" aria-label="Kolor ${c}" aria-pressed="${B.color === c}"></button>`).join('') + `<label class="cpick ${COLORS.includes(B.color) ? '' : 'on'}" style="--c:${B.color}" title="Własny kolor"><input type="color" id="kColIn" value="${B.color}" aria-label="Własny kolor">${ic('plus')}</label>`;
  $('#kBox').checked = B.box;
  $('#kBlocks').innerHTML = B.blocks.length ? B.blocks.map(blockHTML).join('') : `<div class="tempty"><i>${ic('layout-template')}</i><p>Pusta wiadomość. Dodaj blok z listy albo wybierz szablon.</p></div>`;
  $$('#kDev button').forEach(b => { b.classList.toggle('on', b.dataset.dev === B.dev); b.setAttribute('aria-pressed', b.dataset.dev === B.dev); });
  kUpdate();
  undoState();
}
function blockHTML(b, i) {
  const [n, icon] = BT[b.t], last = B.blocks.length - 1;
  let body = '';
  if (b.t === 'text') body = `<div class="mdbar" role="toolbar" aria-label="Formatowanie">${[['**', 'B', 'Pogrubienie'], ['*', 'I', 'Kursywa'], ['__', 'U', 'Podkreślenie'], ['~~', 'S', 'Przekreślenie'], ['`', '&lt;/&gt;', 'Kod']].map(([w, l, t]) => `<button type="button" data-wrap="${w}" title="${t}" aria-label="${t}">${l}</button>`).join('')}<button type="button" data-pre="## " title="Nagłówek" aria-label="Nagłówek">${ic('heading')}</button><button type="button" data-pre="- " title="Lista" aria-label="Lista">${ic('list')}</button><button type="button" data-pre="-# " title="Mały tekst" aria-label="Mały tekst">-#</button><span class="mut">${b.v.length} zn.</span></div><textarea class="in mono" rows="${Math.min(10, Math.max(3, b.v.split('\n').length + 1))}" data-bf="v" maxlength="4000" aria-label="Treść bloku ${i + 1}">${esc(b.v)}</textarea>`;
  if (b.t === 'sep') body = `<div class="kopts"><label class="check"><input type="checkbox" data-bf="line" ${b.line ? 'checked' : ''}><span>Pokaż linię</span></label><label class="check"><input type="checkbox" data-bf="big" ${b.big ? 'checked' : ''}><span>Duży odstęp</span></label></div>`;
  if (b.t === 'buttons') body = `<div class="kitems">${b.items.map((x, j) => btnRow(x, j, b.items.length)).join('')}</div><div class="rw-add"><button type="button" class="btn ghost sm" data-iadd ${b.items.length >= 5 ? 'disabled' : ''}>${ic('plus')}Dodaj przycisk</button><span class="mut">${b.items.length} / 5</span></div>`;
  if (b.t === 'select') body = `<label class="fld"><span>Tekst w polu</span><input class="in" data-bf="ph" value="${esc(b.ph)}" maxlength="150"></label><label class="check"><input type="checkbox" data-bf="multi" ${b.multi ? 'checked' : ''}><span>Wielokrotny wybór</span></label>
    <div class="kitems">${b.items.map((o, j) => `<div class="kit opt"><input class="in" data-it="l" data-ii="${j}" value="${esc(o.l)}" maxlength="100" placeholder="Nazwa opcji" aria-label="Nazwa opcji ${j + 1}"><input class="in" data-it="d" data-ii="${j}" value="${esc(o.d)}" maxlength="100" placeholder="Opis (opcjonalnie)" aria-label="Opis opcji ${j + 1}"><button type="button" class="iconbtn sm del" data-idel="${j}" aria-label="Usuń opcję">${ic('x')}</button></div>`).join('')}</div>
    <div class="rw-add"><button type="button" class="btn ghost sm" data-oadd ${b.items.length >= 25 ? 'disabled' : ''}>${ic('plus')}Dodaj opcję</button><span class="mut">${b.items.length} / 25</span></div>`;
  if (b.t === 'image') body = `<label class="fld"><span>Link do obrazu</span><input class="in" data-bf="url" value="${esc(b.url)}" placeholder="https://…/baner.png" inputmode="url"></label><label class="fld"><span>Opis obrazu <em>(dla czytników ekranu)</em></span><input class="in" data-bf="alt" value="${esc(b.alt)}" maxlength="200"></label>`;
  if (b.t === 'section') body = `<textarea class="in mono" rows="3" data-bf="v" maxlength="4000" aria-label="Tekst sekcji">${esc(b.v)}</textarea><p class="lbl">Przycisk obok</p>${btnRow(b.btn, 's', 1)}`;
  return `<article class="kb" data-bi="${i}" style="animation-delay:${Math.min(i, 8) * 25}ms"><header><span class="grip" title="Przeciągnij" aria-hidden="true">${ic('grip-vertical')}</span><span class="kb-t">${ic(icon)}<b>${n}</b><small>#${i + 1}</small></span>
    <span class="kb-a"><button type="button" class="iconbtn sm" data-bup ${i === 0 ? 'disabled' : ''} aria-label="Wyżej">${ic('arrow-up')}</button><button type="button" class="iconbtn sm" data-bdown ${i === last ? 'disabled' : ''} aria-label="Niżej">${ic('arrow-down')}</button><button type="button" class="iconbtn sm" data-bdup aria-label="Duplikuj">${ic('copy-plus')}</button><button type="button" class="iconbtn sm del" data-bdel aria-label="Usuń blok">${ic('trash-2')}</button></span></header><div class="kb-b">${body}</div></article>`;
}
function btnRow(x, j, n) {
  const link = x.s === 'link' || x.a === 'link';
  const val = link ? `<input class="in" data-it="v" data-ii="${j}" value="${esc(x.v)}" placeholder="https://…" inputmode="url" aria-label="Link">`
    : x.a === 'role' ? `<select class="in" data-it="v" data-ii="${j}" aria-label="Rola">${opts(SAMPLE.roles, x.v)}</select>`
    : x.a === 'ticket' ? `<input class="in" data-it="v" data-ii="${j}" value="${esc(x.v)}" placeholder="Kategoria ticketa" aria-label="Kategoria ticketa">`
    : x.a === 'custom' ? `<input class="in mono" data-it="v" data-ii="${j}" value="${esc(x.v)}" placeholder="custom_id" aria-label="Własne ID">`
    : `<span class="mut kv">Bez dodatkowych opcji</span>`;
  return `<div class="kit btn-r ${x.s}"><span class="bdot" aria-hidden="true"></span>
    <input class="in em" data-it="e" data-ii="${j}" value="${esc(x.e)}" maxlength="4" placeholder="😀" aria-label="Emoji">
    <input class="in" data-it="l" data-ii="${j}" value="${esc(x.l)}" maxlength="80" placeholder="Etykieta" aria-label="Etykieta przycisku">
    <select class="in" data-it="s" data-ii="${j}" aria-label="Kolor">${optsKV(BSTY, x.s)}</select>
    <select class="in" data-it="a" data-ii="${j}" aria-label="Akcja" ${x.s === 'link' ? 'disabled' : ''}>${optsKV(x.s === 'link' ? BACT.filter(a => a[0] === 'link') : BACT, link ? 'link' : x.a)}</select>
    ${val}${j === 's' ? '' : `<button type="button" class="iconbtn sm del" data-idel="${j}" aria-label="Usuń przycisk" ${n <= 1 ? 'disabled' : ''}>${ic('x')}</button>`}</div>`;
}
function kUpdate() {
  const c = countComp(), ch = countChars(), is = issues();
  $('#kStat').innerHTML = `<span class="${c > 40 ? 'bad' : ''}">${ic('layers')}${c} / 40 komponentów</span><span class="${ch > 4000 ? 'bad' : ''}">${ic('type')}${fmt(ch)} / 4 000 znaków</span><span class="${is.length ? 'warn' : 'ok'}">${ic(is.length ? 'triangle-alert' : 'circle-check-big')}${is.length ? is.length + ' ' + plural(is.length, 'uwaga', 'uwagi', 'uwag') : 'Gotowe do wysłania'}</span>`;
  $('#kIssues').innerHTML = is.map(x => `<li>${ic('triangle-alert')}${esc(x)}</li>`).join('');
  $('#kIssues').hidden = !is.length;
  const box = $('#kPrevBox');
  if (!box.contains(document.activeElement)) box.innerHTML = kPreview();
  $('#kPrevBox').classList.toggle('phone', B.dev === 'phone');
  $('#kJson').textContent = JSON.stringify(toJSON(), null, 2);
}
function pbtnK(x, key) {
  const link = x.s === 'link' || x.a === 'link';
  return `<button type="button" class="db ${link ? 'link' : x.s}" data-kact="${key}">${x.e ? `<span class="emo">${esc(x.e)}</span>` : ''}${esc(x.l) || (x.e ? '' : 'Przycisk')}${link ? ic('external-link') : ''}</button>`;
}
function kPreview() {
  const parts = B.blocks.map((b, i) => {
    if (b.t === 'text') return `<div class="kv-t">${md(b.v)}</div>`;
    if (b.t === 'sep') return `<hr class="kv-sep ${b.line ? '' : 'nl'} ${b.big ? 'big' : ''}">`;
    if (b.t === 'buttons') return `<div class="dbtns">${b.items.map((x, j) => pbtnK(x, i + ':' + j)).join('')}</div>`;
    if (b.t === 'select') return `<select class="dsel" data-ksel="${i}" aria-label="${esc(b.ph)}"><option value="">${esc(b.ph) || 'Wybierz'}</option>${b.items.map((o, j) => `<option value="${j}">${esc(o.l)}${o.d ? ' · ' + esc(o.d) : ''}</option>`).join('')}</select>`;
    if (b.t === 'image') return isUrl(b.url) ? `<div class="kv-img"><img src="${esc(b.url)}" alt="${esc(b.alt)}" loading="lazy" referrerpolicy="no-referrer"><span>${ic('image')}Nie udało się wczytać obrazu</span></div>` : `<div class="kv-img ph">${ic('image')}<span>${esc(b.alt) || 'Tu pojawi się obraz'}</span></div>`;
    if (b.t === 'section') return `<div class="kv-sec"><div class="kv-t">${md(b.v)}</div>${pbtnK(b.btn, i + ':s')}</div>`;
  }).join('');
  const inner = parts || '<p class="mut">Pusta wiadomość</p>';
  return `<div class="dmsg"><div class="dav">${BOTSVG}</div><div class="dm-b"><p class="dm-n"><b>ChalyBot</b><span class="app">APLIKACJA</span><span class="tm">dziś o ${hhmm()}</span></p>${B.box ? `<div class="cv2 kv" style="border-left-color:${esc(B.color)}">${inner}</div>` : `<div class="kv nobox">${inner}</div>`}</div></div>`;
}
const ACT_TXT = { ticket: v => `Otworzy ticket${v ? ' w kategorii „' + v + '”' : ''}.`, role: v => `Doda albo zdejmie rolę ${v}.`, verify: () => 'Uruchomi weryfikację z captchą.', exchange: () => 'Otworzy kalkulator wymiany.', link: v => `Otworzy link ${v || '(brak)'}.`, custom: v => `Wyśle zdarzenie ${v || 'bez ID'} do bota.` };
function kClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset, card = b.closest('.kb'), i = card ? +card.dataset.bi : -1, blk = B.blocks[i];
  if (d.kact) { const [bi, j] = d.kact.split(':'), bl = B.blocks[+bi], x = j === 's' ? bl.btn : bl.items[+j]; return toast('Podgląd: ' + ACT_TXT[x.s === 'link' ? 'link' : x.a](x.v), 'mouse-pointer-click'); }
  if (d.tpl) { const t = TEMPLATES.find(x => x.id === d.tpl); B.blocks = clone(t.blocks); B.color = t.color; B.box = true; brec(true); renderKreator(); return toast('Wczytano szablon: ' + t.n, 'layout-template', ['Cofnij', undo]); }
  if (d.mytpl) { const t = store.get('tpl', []).find(x => x.id === d.mytpl); if (t) { B.blocks = clone(t.blocks); B.color = t.color; B.box = t.box !== false; brec(true); renderKreator(); toast('Wczytano: ' + t.n, 'layout-template'); } return; }
  if (d.mydel) { store.set('tpl', store.get('tpl', []).filter(x => x.id !== d.mydel)); renderKreator(); return toast('Usunięto szablon', 'trash-2'); }
  if (d.addb) { if (countComp() >= 40) return toast('Osiągnięto limit 40 komponentów.', 'triangle-alert'); B.blocks.push(NEWB[d.addb]()); brec(true); renderKreator(); const last = $$('#kBlocks .kb').pop(); if (last) { last.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); const f = $('textarea,input', last); if (f) f.focus({ preventScroll: true }); } return; }
  if (d.kcol) { B.color = d.kcol; brec(true); return renderKreator(); }
  if (d.dev) { B.dev = d.dev; store.set('kreator', { blocks: B.blocks, color: B.color, box: B.box, dev: B.dev }); return renderKreator(); }
  if (b.id === 'kUndo') return undo();
  if (b.id === 'kRedo') return redo();
  if (b.id === 'kCopy') return copy(JSON.stringify(toJSON(), null, 2), 'Skopiowano JSON wiadomości');
  if (b.id === 'kImport') return openKImport();
  if (b.id === 'kSave') return saveTpl();
  if (b.id === 'kClear') return ask({ title: 'Wyczyścić wiadomość?', text: 'Wszystkie bloki zostaną usunięte. Możesz to cofnąć skrótem Ctrl+Z.', ok: 'Wyczyść', danger: 1, onOk: () => { B.blocks = []; brec(true); renderKreator(); } });
  if (b.id === 'kSend') return openSend();
  if (b.id === 'kJsonT') { const w = $('#kJsonW'); w.hidden = !w.hidden; b.setAttribute('aria-expanded', !w.hidden); return; }
  if (!blk) return;
  if ('bup' in d || 'bdown' in d) { const j = 'bup' in d ? i - 1 : i + 1; [B.blocks[i], B.blocks[j]] = [B.blocks[j], B.blocks[i]]; brec(true); renderKreator(); const nb = $(`#kBlocks .kb[data-bi="${j}"] [data-${'bup' in d ? 'bup' : 'bdown'}]`); if (nb && !nb.disabled) nb.focus(); return; }
  if ('bdup' in d) { if (countComp() >= 40) return toast('Osiągnięto limit 40 komponentów.', 'triangle-alert'); B.blocks.splice(i + 1, 0, clone(blk)); brec(true); return renderKreator(); }
  if ('bdel' in d) { B.blocks.splice(i, 1); brec(true); renderKreator(); return toast('Usunięto blok', 'trash-2', ['Cofnij', undo]); }
  if ('iadd' in d) { if (blk.items.length < 5) blk.items.push({ l: 'Przycisk', e: '', s: 'sec', a: 'custom', v: '' }); brec(true); return redrawBlock(i); }
  if ('oadd' in d) { if (blk.items.length < 25) blk.items.push({ l: 'Opcja ' + (blk.items.length + 1), d: '' }); brec(true); return redrawBlock(i); }
  if (d.idel !== undefined) { blk.items.splice(+d.idel, 1); brec(true); return redrawBlock(i); }
  if (d.wrap || d.pre) {
    const ta = $('textarea', card), s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    if (d.wrap) { const sel = v.slice(s, en) || 'tekst'; ta.value = v.slice(0, s) + d.wrap + sel + d.wrap + v.slice(en); ta.setSelectionRange(s + d.wrap.length, s + d.wrap.length + sel.length); }
    else { const ls = v.lastIndexOf('\n', s - 1) + 1; ta.value = v.slice(0, ls) + d.pre + v.slice(ls); ta.setSelectionRange(s + d.pre.length, en + d.pre.length); }
    ta.focus(); blk.v = ta.value; brec(true); return kUpdate();
  }
}
function redrawBlock(i) {
  const old = $(`#kBlocks .kb[data-bi="${i}"]`); if (!old) return renderKreator();
  const t = document.createElement('div'); t.innerHTML = blockHTML(B.blocks[i], i);
  const nw = t.firstElementChild; nw.style.animation = 'none'; old.replaceWith(nw);
  kUpdate();
}
function kInput(e) {
  const t = e.target, d = t.dataset;
  if (t.id === 'kColIn') { B.color = t.value.toUpperCase(); $$('#kColor [data-kcol]').forEach(x => x.classList.remove('on')); const l = t.closest('.cpick'); l.classList.add('on'); l.style.setProperty('--c', t.value); brec(); return kUpdate(); }
  if (t.id === 'kBox') { B.box = t.checked; brec(true); return kUpdate(); }
  if (d.ksel !== undefined) { if (t.value !== '') toast('Podgląd: wybrano „' + B.blocks[+d.ksel].items[+t.value].l + '”.', 'list'); return; }
  const card = t.closest('.kb'); if (!card) return;
  const i = +card.dataset.bi, blk = B.blocks[i];
  if (d.bf) {
    blk[d.bf] = t.type === 'checkbox' ? t.checked : t.value;
    if (d.bf === 'v' && blk.t === 'text') { const c = $('.mdbar .mut', card); if (c) c.textContent = t.value.length + ' zn.'; }
    brec(t.type === 'checkbox'); return kUpdate();
  }
  if (d.it) {
    const j = d.ii, x = j === 's' ? blk.btn : blk.items[+j];
    x[d.it] = t.value;
    if (d.it === 's' && t.value === 'link') { x.a = 'link'; if (!isUrl(x.v)) x.v = 'https://'; }
    if (d.it === 's' && t.value !== 'link' && x.a === 'link') { x.a = 'custom'; x.v = ''; }
    if (d.it === 'a') { x.v = x.a === 'role' ? '@VIP' : x.a === 'link' ? 'https://' : ''; if (x.a === 'link') x.s = 'link'; }
    brec(d.it === 's' || d.it === 'a');
    if (d.it === 's' || d.it === 'a') return redrawBlock(i);
    return kUpdate();
  }
}
function saveTpl() {
  if (!B.blocks.length) return toast('Dodaj coś do wiadomości, zanim ją zapiszesz.', 'info');
  openModal(`<div class="mh"><span class="ib">${ic('save')}</span><div><h2 id="mTitle">Zapisz szablon</h2><p class="mut">Szablon trafi do sekcji „Moje szablony” w kreatorze.</p></div></div>
    <label class="fld"><span>Nazwa</span><input class="in" id="tplN" maxlength="40" value="${esc((B.blocks.find(b => b.t === 'text') || { v: 'Mój szablon' }).v.split('\n')[0].replace(/^#+\s*/, '').slice(0, 40))}" autofocus></label>
    <div class="mfoot"><button type="button" class="btn y" id="tplGo">${ic('save')}Zapisz</button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`, 'sm');
  const go = () => { const n = $('#tplN').value.trim() || 'Mój szablon'; const list = store.get('tpl', []); list.unshift({ id: uid(), n, t: Date.now(), blocks: clone(B.blocks), color: B.color, box: B.box }); store.set('tpl', list.slice(0, 20)); closeModal(); renderKreator(); toast('Zapisano szablon: ' + n, 'save'); };
  $('#tplGo').addEventListener('click', go);
  $('#tplN').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}
function openKImport() {
  openModal(`<div class="mh"><span class="ib">${ic('file-json')}</span><div><h2 id="mTitle">Import JSON</h2><p class="mut">Wklej wiadomość w formacie Components V2 (pole components).</p></div></div>
    <textarea class="in mono" id="kiTxt" rows="10" placeholder='{"flags":32768,"components":[...]}' autofocus></textarea><p class="msg" id="kiMsg" role="status"></p>
    <div class="mfoot"><button type="button" class="btn y" id="kiGo">${ic('upload')}Wczytaj</button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`);
  $('#kiGo').addEventListener('click', () => {
    const msg = $('#kiMsg');
    let o; try { o = JSON.parse($('#kiTxt').value); } catch (err) { msg.className = 'msg bad'; msg.textContent = 'To nie jest poprawny JSON.'; return; }
    const r = fromJSON(o || {});
    if (!r.blocks.length) { msg.className = 'msg bad'; msg.textContent = 'Nie znaleziono komponentów, które kreator obsługuje.'; return; }
    B.blocks = r.blocks; B.color = r.color; B.box = r.box; brec(true); closeModal(); renderKreator();
    toast(`Wczytano ${r.blocks.length} ${plural(r.blocks.length, 'blok', 'bloki', 'bloków')}${r.skipped ? `, pominięto ${r.skipped}` : ''}`, 'upload', ['Cofnij', undo]);
  });
}
function openSend() {
  const is = issues();
  if (is.length) { toast('Popraw uwagi przed wysłaniem: ' + is[0], 'triangle-alert'); $('#kIssues').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; }
  if (!AUTH) return openLogin('kreator');
  const srvs = SAMPLE.servers.filter(hasBot);
  const now = new Date(Date.now() + 3600e3), pad = n => String(n).padStart(2, '0');
  const dt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:00`;
  openModal(`<div class="mh"><span class="ib">${ic('send')}</span><div><h2 id="mTitle">Wyślij wiadomość</h2><p class="mut">${countComp()} komponentów · ${fmt(countChars())} znaków</p></div></div>
    <div class="row2"><label class="fld"><span>Serwer</span><select class="in" id="sSrv">${srvs.map(s => `<option value="${s.id}" ${s.id === P.srv ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <label class="fld"><span>Kanał</span><select class="in" id="sCh">${opts(SAMPLE.channels, '#ogłoszenia')}</select></label></div>
    <label class="fld" style="margin-top:14px"><span>Oznaczenie</span><select class="in" id="sPing">${opts(['Brak', '@here', '@everyone'], 'Brak')}</select></label>
    <p class="lbl" style="margin-top:14px">Kiedy</p><div class="seg sm" id="sWhen"><button type="button" data-w="now" class="on">Teraz</button><button type="button" data-w="later">Zaplanuj</button></div>
    <div class="row2" id="sLater" hidden style="margin-top:12px"><label class="fld"><span>Data i godzina</span><input class="in" type="datetime-local" id="sAt" value="${dt}"></label><label class="fld"><span>Powtarzaj</span><select class="in" id="sRep">${opts(['Raz', 'Codziennie', 'Co tydzień', 'Co miesiąc'], 'Raz')}</select></label></div>
    <div class="mfoot"><button type="button" class="btn y" id="sGo">${ic('send')}<span>Wyślij teraz</span></button><button type="button" class="btn ghost" data-close>Anuluj</button></div>`);
  let when = 'now';
  $('#sWhen').addEventListener('click', e => { const x = e.target.closest('[data-w]'); if (!x) return; when = x.dataset.w; $$('#sWhen button').forEach(y => y.classList.toggle('on', y === x)); $('#sLater').hidden = when === 'now'; $('#sGo').lastChild.textContent = when === 'now' ? 'Wyślij teraz' : 'Zaplanuj'; });
  $('#sGo').addEventListener('click', async () => {
    const srv = $('#sSrv').value, ch = $('#sCh').value, ping = $('#sPing').value, at = $('#sAt').value, rep = $('#sRep').value;
    if (when === 'later' && (!at || new Date(at) < new Date())) return toast('Wybierz datę w przyszłości.', 'calendar-clock');
    const payload = { channel: ch, ping: ping === 'Brak' ? null : ping, schedule: when === 'later' ? { at, repeat: rep } : null, message: toJSON() };
    closeModal();
    if (CONFIG.apiUrl) {
      try { await api(`/guilds/${srv}/messages`, payload); toast(when === 'now' ? 'Wysłano na ' + ch : 'Zaplanowano na ' + fdt(new Date(at)), 'send'); }
      catch (err) { return toast('Nie udało się wysłać wiadomości.', 'triangle-alert'); }
    } else toast(`Podgląd: ${when === 'now' ? 'wiadomość trafiłaby na ' + ch : 'zaplanowano na ' + fdt(new Date(at))} (${SRV(srv).name})`, 'send');
    if (when === 'later') {
      const name = (B.blocks.find(b => b.t === 'text') || { v: 'Wiadomość' }).v.split('\n')[0].replace(/^[#\-\s]+/, '').slice(0, 40) || 'Wiadomość';
      addScheduled(srv, { n: name, when: new Date(at).toLocaleString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), rep });
      notify('calendar-clock', 'Zaplanowano wiadomość', `${name} · ${SRV(srv).name}, ${ch}. Lista w Panel → Ogłoszenia.`, '#panel-embeds', 'panel');
    }
  });
}
function addScheduled(srv, item) {
  if (rendered.panel && P.srv === srv) {
    P.saved.embeds.scheduled.push(item); P.draft.embeds.scheduled.push(clone(item));
    store.set('set2.' + srv, P.saved);
    if (cur === 'panel' && P.sec === 'embeds') renderSec(false);
    return;
  }
  const def = defaultsFor(srv), sv = store.get('set2.' + srv, null);
  if (sv) Object.keys(def).forEach(k => { if (sv[k]) Object.assign(def[k], sv[k]); });
  def.embeds.scheduled.push(item);
  store.set('set2.' + srv, def);
}
