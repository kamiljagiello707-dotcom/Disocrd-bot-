/* ChalyBot: strona główna i symulator Discorda */
/* =================================================================== START */
function initStart() {
  $('#fMods').textContent = MODULES.length;
  $('#fCmds').textContent = ALLCMDS.length;
  $('#fSets').textContent = Object.values(SETTINGS).reduce((a, g) => a + g.reduce((b, x) => b + x[2].length, 0), 0);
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

