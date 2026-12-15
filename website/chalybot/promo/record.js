// Film promocyjny ChalyBota: prawdziwa strona, plansze, podpisy i kursor.
// Klatki z CDP screencast (1920x1080), ffmpeg składa je w MP4 (30 kl./s, H.264).
// Uruchomienie: w website/chalybot `python3 -m http.server 8765`, potem `node promo/record.js`.
// Wymaga Playwright (Chromium) i ffmpeg. Adres strony można zmienić zmienną URL.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const DIR = path.join(os.tmpdir(), 'chalybot-promo-frames');
const OUT = path.join(__dirname, 'chalybot-promo.mp4');
const URL = process.env.URL || 'http://localhost:8765/index.html#start';
const ZOOM = 4 / 3;
fs.rmSync(DIR, { recursive: true, force: true });
fs.mkdirSync(DIR, { recursive: true });

const OVERLAY = () => {
  const css = `
  body{zoom:${4 / 3}}
  #pr-cur,#pr-cap,#pr-card,#pr-rip{font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  #pr-cur{position:fixed;left:0;top:0;z-index:2147483646;width:44px;height:44px;pointer-events:none;transform:translate(-200px,-200px);view-transition-name:pr-cur;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
  #pr-cur svg{width:44px;height:44px;transition:transform .12s}
  #pr-cur.down svg{transform:scale(.84)}
  .pr-rip{position:fixed;z-index:2147483645;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;border:4px solid #F5C518;pointer-events:none;animation:prrip .55s cubic-bezier(.2,.8,.2,1) forwards}
  @keyframes prrip{from{transform:scale(.2);opacity:1}to{transform:scale(1.25);opacity:0}}
  #pr-cap{position:fixed;left:56px;bottom:52px;z-index:2147483640;display:flex;align-items:center;gap:18px;max-width:1300px;padding:20px 32px 20px 22px;border-radius:20px;background:rgba(14,15,18,.92);border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 60px -20px rgba(0,0,0,.7);color:#F3F2EE;font:600 31px/1.25 Poppins,Inter,sans-serif;letter-spacing:-.01em;opacity:0;transform:translateY(40px);transition:opacity .45s,transform .55s cubic-bezier(.2,.8,.2,1);view-transition-name:pr-cap;pointer-events:none}
  #pr-cap.on{opacity:1;transform:none}
  body:has(.view.on .savebar.show)~#pr-cap{bottom:176px}
  #pr-cap{transition:opacity .45s,transform .55s cubic-bezier(.2,.8,.2,1),bottom .45s cubic-bezier(.2,.8,.2,1)}
  #pr-cap i{flex:none;width:7px;align-self:stretch;border-radius:9px;background:#F5C518}
  #pr-card{position:fixed;inset:0;z-index:2147483630;display:grid;place-items:center;text-align:center;color:#F3F2EE;background:radial-gradient(1000px 600px at 50% 42%,rgba(245,197,24,.17),transparent 70%),radial-gradient(rgba(245,197,24,.13) 1.5px,transparent 1.6px) 0 0/36px 36px,#17181C;opacity:0;transition:opacity .45s;view-transition-name:pr-card;pointer-events:none}
  #pr-card.on{opacity:1}
  #pr-card .in{display:grid;justify-items:center;gap:26px}
  #pr-card .in>*{opacity:0;transform:translateY(46px)}
  #pr-card.on .in>*{animation:prup .8s cubic-bezier(.2,.8,.2,1) forwards}
  #pr-card.on .in>*:nth-child(2){animation-delay:.09s}#pr-card.on .in>*:nth-child(3){animation-delay:.18s}#pr-card.on .in>*:nth-child(4){animation-delay:.27s}#pr-card.on .in>*:nth-child(5){animation-delay:.36s}
  #pr-card.out .in>*{animation:prout .4s ease forwards!important}
  @keyframes prup{to{opacity:1;transform:none}}
  @keyframes prout{from{opacity:1;transform:none}to{opacity:0;transform:translateY(-30px)}}
  .pr-brand{display:flex;align-items:flex-end;gap:4px;color:#F5C518;font:700 168px/1 Poppins,sans-serif;letter-spacing:-.03em}
  .pr-brand svg{width:238px;height:226px;margin-bottom:-6px}
  .pr-brand span{padding-bottom:10px}
  .pr-brand.sm{font-size:96px}.pr-brand.sm svg{width:136px;height:129px;margin-bottom:-3px}.pr-brand.sm span{padding-bottom:6px}
  .pr-tag{font:500 42px/1.35 Inter,sans-serif;color:#C9CAD1;max-width:1300px}
  .pr-tag b{color:#F5C518;font-weight:600}
  .pr-eye{display:inline-flex;align-items:center;gap:12px;padding:12px 24px;border-radius:99px;background:#F5C518;color:#17181C;font:700 28px/1 Poppins,sans-serif}
  .pr-eye svg{width:30px;height:30px}
  .pr-t{font:800 128px/1.02 Poppins,sans-serif;letter-spacing:-.03em;color:#fff;max-width:1600px}
  .pr-t em{font-style:normal;color:#F5C518}
  .pr-s{font:500 40px/1.4 Inter,sans-serif;color:#A4A5AE;max-width:1400px}
  .pr-chips{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
  .pr-chips span{padding:14px 26px;border-radius:99px;border:2px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);font:600 30px/1 Inter,sans-serif;color:#E6E6EA}
  .pr-btn{display:inline-flex;align-items:center;gap:16px;padding:28px 52px;border-radius:24px;background:#F5C518;color:#17181C;font:700 44px/1 Poppins,sans-serif;box-shadow:0 30px 80px -20px rgba(245,197,24,.6)}
  .pr-btn svg{width:46px;height:46px}
  `;
  const add = () => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const root = document.documentElement;
    const cur = document.createElement('div'); cur.id = 'pr-cur';
    cur.innerHTML = '<svg viewBox="0 0 32 32"><path d="M6 3.5v22.2c0 .9 1.1 1.4 1.8.7l5.1-5.1 3.6 8.1c.3.6 1 .9 1.6.6l3-1.3c.6-.3.9-1 .6-1.6l-3.6-8h7.2c.9 0 1.4-1.1.7-1.8L7.8 2.8C7.1 2.1 6 2.6 6 3.5z" fill="#fff" stroke="#17181C" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const cap = document.createElement('div'); cap.id = 'pr-cap';
    const card = document.createElement('div'); card.id = 'pr-card'; card.className = 'on';
    root.append(card, cap, cur);
    addEventListener('mousemove', e => { cur.style.transform = `translate(${e.clientX - 9}px,${e.clientY - 5}px)`; }, true);
    addEventListener('mousedown', e => {
      cur.classList.add('down');
      const r = document.createElement('div'); r.className = 'pr-rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      root.appendChild(r); setTimeout(() => r.remove(), 700);
    }, true);
    addEventListener('mouseup', () => cur.classList.remove('down'), true);
    const bot = '<svg viewBox="20 20 990 940" fill="currentColor" stroke="currentColor"><use href="#bot"/></svg>';
    window.__brand = (sm) => `<div class="pr-brand ${sm ? 'sm' : ''}">${bot}<span>halybot</span></div>`;
    window.__card = (html) => {
      card.classList.remove('on', 'out');
      card.innerHTML = `<div class="in">${html}</div>`;
      void card.offsetWidth; card.classList.add('on');
    };
    window.__cardHide = () => { card.classList.add('out'); setTimeout(() => card.classList.remove('on'), 250); };
    window.__cap = (t) => {
      if (!t) { cap.classList.remove('on'); return; }
      const show = () => { cap.innerHTML = `<i></i><span>${t}</span>`; cap.classList.add('on'); };
      if (cap.classList.contains('on')) { cap.classList.remove('on'); setTimeout(show, 380); } else show();
    };
    window.__ic = (n) => (window.ICONS && ICONS[n]) ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>` : '';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', locale: 'pl-PL' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(OVERLAY);
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  // ---------- nagrywanie klatek ----------
  const cdp = await ctx.newCDPSession(page);
  const frames = []; let n = 0; const writes = [];
  cdp.on('Page.screencastFrame', f => {
    const file = path.join(DIR, `f${String(n++).padStart(5, '0')}.jpg`);
    frames.push({ file, t: f.metadata.timestamp });
    writes.push(fs.promises.writeFile(file, Buffer.from(f.data, 'base64')));
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });

  const sleep = ms => page.waitForTimeout(ms);
  let mx = 1500, my = 1300;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  async function glide(x, y, dur = 650) {
    // ruch odmierzany zegarem, a nie liczbą kroków, żeby tempo filmu się zgadzało
    const sx = mx, sy = my, t0 = Date.now();
    const bend = Math.min(80, Math.hypot(x - sx, y - sy) * .12);
    for (;;) {
      const p = Math.min(1, (Date.now() - t0) / dur), t = ease(p), arc = Math.sin(Math.PI * t) * bend;
      await page.mouse.move(sx + (x - sx) * t, sy + (y - sy) * t - arc);
      if (p >= 1) break;
      await sleep(8);
    }
    mx = x; my = y;
  }
  async function smoothScroll(top, dur = 900) {
    await page.evaluate(([top, dur]) => new Promise(res => {
      const s = scrollY, d = top - s, t0 = performance.now();
      const e = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const f = now => { const t = Math.min(1, (now - t0) / dur); scrollTo({ top: s + d * e(t), behavior: 'instant' }); t < 1 ? requestAnimationFrame(f) : res(); };
      requestAnimationFrame(f);
    }), [top, dur]);
  }
  // czekamy, aż strona przestanie się przewijać, żeby kursor nie celował w ruchomy przycisk
  const settle = () => page.evaluate(() => new Promise(res => { let last = scrollY, same = 0; const f = () => { if (scrollY === last) { if (++same >= 3) return res(); } else { same = 0; last = scrollY; } requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  async function box(sel) {
    const l = page.locator(sel).first();
    await l.waitFor({ state: 'visible', timeout: 8000 });
    await settle();
    let b = await l.boundingBox();
    // przyciski na stałym pasku (np. Zapisz) są zawsze widoczne, więc strony nie przewijamy
    const fixed = await l.evaluate(e => { for (let n = e; n; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; });
    if (!fixed && (b.y < 100 || b.y + b.height > 1030)) {
      const y = await page.evaluate(() => scrollY);
      await smoothScroll(Math.max(0, y + (b.y + b.height / 2 - 560) / ZOOM), 600);
      await sleep(80);
      b = await l.boundingBox();
    }
    return b;
  }
  async function moveTo(sel, ox = .5, oy = .5, dur) {
    const b = await box(sel);
    await glide(b.x + b.width * ox, b.y + b.height * oy, dur);
    return b;
  }
  async function click(sel, opt = {}) {
    const ox = opt.ox ?? .5, oy = opt.oy ?? .5, c0 = Date.now();
    await moveTo(sel, ox, oy, opt.dur);
    const c1 = Date.now();
    const b = await page.locator(sel).first().boundingBox();
    const tx = b.x + b.width * ox, ty = b.y + b.height * oy;
    if (Math.hypot(tx - mx, ty - my) > 4) await glide(tx, ty, 200);
    await sleep(opt.pause ?? 90);
    const c2 = Date.now();
    await page.mouse.down(); await sleep(80); await page.mouse.up();
    await sleep(opt.after ?? 250);
  }
  async function type(text, delay = 38) { await page.keyboard.type(text, { delay }); }
  const card = html => page.evaluate(h => __card(h), html);
  const cardHide = () => page.evaluate(() => __cardHide());
  const cap = t => page.evaluate(t => __cap(t), t || '');
  const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await sleep(550); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); };
  const section = async (eye, icon, title, sub) => {
    await cap('');
    await card(`<span class="pr-eye">${await page.evaluate(n => __ic(n), icon)}${eye}</span><div class="pr-t">${title}</div><div class="pr-s">${sub}</div>`);
  };

  // ---------- SCENARIUSZ ----------
  // pod planszą przechodzimy na kolejną stronę, żeby widz nie widział przeładowania
  const under = async (hash, extra) => { await sleep(350); await go(hash); if (extra) await extra(); await sleep(1000); await cardHide(); await sleep(250); };

  // 1. Intro
  await page.evaluate(() => { const c = document.getElementById('pr-card'); c.innerHTML = ''; });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const T0 = Date.now();
  let TL = T0; const mark = n => { const now = Date.now(); console.log(n.padEnd(12), ((now - TL) / 1000).toFixed(1) + 's', 'at', ((now - T0) / 1000).toFixed(1)); TL = now; };
  await sleep(200);
  await card(`${await page.evaluate(() => __brand())}<div class="pr-tag">Bot do Discorda dla <b>sklepów</b>, <b>exchange</b> i <b>społeczności</b></div>`);
  await sleep(3100);
  mark('intro');

  // 2. Strona startowa
  await cardHide();
  await page.mouse.move(mx, my);
  await sleep(250);
  await glide(1480, 640, 800);
  await cap('Tickety, exchange, sklep, moderacja i profil gracza w jednym bocie');
  await glide(1150, 430, 800);
  await glide(1640, 340, 700);
  await moveTo('#v-start .hero .btn.y', .5, .5, 800);
  await sleep(500);
  await smoothScroll(980, 1300);
  await glide(820, 640, 600);
  await sleep(700);
  mark('start');

  // 3. Panel
  await section('Panel w przeglądarce', 'layout-dashboard', '21 modułów.<br><em>211 ustawień.</em>', 'Każdy moduł ustawiasz w panelu i od razu widzisz, jak wygląda na Discordzie.');
  await under('panel');
  await cap('Logowanie przez Discorda, bez zakładania konta');
  await click('#v-panel .gate [data-login]', { dur: 700, after: 600 });
  await click('#modal .login .btn.dcb', { dur: 650, after: 1700 });
  await cap('Przegląd serwera: statystyki i lista rzeczy do ustawienia');
  await glide(1100, 600, 700);
  await sleep(900);
  mark('login');

  await click('#dnav button[data-sec="general"]', { dur: 700, after: 500 });
  await cap('Każda zmiana od razu w podglądzie na Discordzie');
  await click('#dBody input[data-f="nick"]', { dur: 600, after: 120 });
  await type('Exchange Hub');
  await click('#dBody [data-ck="color"][data-cv="#9D7BFF"]', { dur: 550, after: 450 });
  await click('#dBody [data-ck="color"][data-cv="#2FC6B4"]', { dur: 400, after: 600 });
  mark('general');

  await click('#dnav button[data-sec="exchange"]', { dur: 700, after: 600 });
  await cap('Exchange: pary, prowizje i kalkulator dla klienta');
  await click('#dBody input[data-rk="pairs"][data-ri="0"][data-rc="fee"]', { dur: 700, after: 100 });
  await page.keyboard.press('Control+a');
  await type('5', 60);
  await sleep(250);
  await glide(1870, 650, 650);
  await sleep(1000);
  await click('#sbSave', { dur: 700, after: 1000 });
  mark('exchange');

  // 4. Kreator
  await section('Kreator wiadomości', 'mouse-pointer-click', 'Przyciski i menu<br><em>bez pisania kodu</em>', 'Szablony, przeciąganie bloków, podgląd na komputerze i telefonie.');
  await under('kreator');
  await cap('Gotowe szablony: tickety, weryfikacja, role, kantor, konkurs');
  await click('#kTpl [data-tpl="exchange"]', { dur: 700, after: 900 });
  await cap('Dodajesz blok, wpisujesz tekst, podgląd zmienia się na żywo');
  await click('#kAdd [data-addb="buttons"]', { dur: 700, after: 900 });
  await click('#kBlocks .kb:last-child [data-it="l"]', { dur: 600, after: 100 });
  await page.keyboard.press('Control+a');
  await type('Cennik usług');
  await moveTo('#kBlocks .kb:last-child [data-it="s"]', .5, .5, 500);
  await sleep(200);
  await page.selectOption('#kBlocks .kb:last-child [data-it="s"]', 'suc');
  await sleep(500);
  await click('#kDev [data-dev="phone"]', { dur: 800, after: 1600 });
  mark('kreator');

  // 5. Licencje i koszyk
  await section('Licencje', 'key-round', 'Darmowa na start.<br><em>Premium w 4 krokach.</em>', 'Plan, serwer, płatność i klucz, który aktywuje się sam.');
  await under('licencje', () => page.evaluate(() => { const p = document.getElementById('plans'); scrollTo({ top: p.getBoundingClientRect().top + scrollY - 70, behavior: 'instant' }); }));
  await cap('Darmowa, Premium i Business: miesięcznie, rocznie albo raz na zawsze');
  await glide(560, 560, 700);
  await glide(1380, 560, 900);
  await click('#plans [data-buy="premium"]', { dur: 700, after: 900 });
  await cap('Koszyk: plan, serwer, płatność i gotowe');
  await click('[data-zper="y"]', { dur: 650, after: 450 });
  await click('#zBody [data-znext]', { dur: 650, after: 1000 });
  await click('#zBody [data-znext]', { dur: 650, after: 1000 });
  await click('[data-zm="blik"]', { dur: 650, after: 300 });
  await click('#zEmail', { dur: 550, after: 100 });
  await type('kuba@example.com', 28);
  await click('label:has(#zOk)', { ox: .05, dur: 550, after: 300 });
  await click('[data-zpay]', { dur: 700, after: 200 });
  await cap('Klucz licencji od razu po zakupie');
  await sleep(2900);
  await glide(1340, 900, 700);
  await sleep(1500);
  mark('zakup');

  // 6. Motywy
  await section('Wygląd strony', 'palette', 'Twój motyw,<br><em>twój kolor</em>', 'Grafit, Czarny, Jasny albo systemowy i 6 kolorów akcentu.');
  await under('start');
  await cap('Motyw zmieniasz jednym kliknięciem');
  await click('#skinBtn', { dur: 800, after: 450 });
  await click('#skinPop [data-skin-set="light"]', { dur: 600, after: 1400 });
  await click('#skinPop [data-acc-set="#4FC3F7"]', { dur: 600, after: 1000 });
  await click('#skinPop [data-acc-set="#F5C518"]', { dur: 500, after: 300 });
  await click('#skinPop [data-skin-set="dark"]', { dur: 500, after: 1000 });
  await page.keyboard.press('Escape');
  await glide(1300, 700, 600);
  await sleep(200);
  mark('motyw');

  // 7. Zakończenie
  await cap('');
  await card(`${await page.evaluate(() => __brand(true))}<div class="pr-t" style="font-size:96px">Dodaj ChalyBota<br>na swój serwer</div><span class="pr-btn">${await page.evaluate(() => __ic('user-plus'))}Dodaj ChalyBota</span><div class="pr-chips"><span>Darmowa licencja</span><span>Panel</span><span>Kreator</span><span>Licencje</span><span>Wsparcie</span></div>`);
  await sleep(4400);
  mark('outro');
  const T1 = Date.now();
  await cdp.send('Page.stopScreencast');
  await Promise.all(writes);
  // czas trwania każdej klatki z prawdziwych znaczników czasu
  const list = [];
  for (let i = 0; i < frames.length; i++) {
    const d = i + 1 < frames.length ? frames[i + 1].t - frames[i].t : 0.5;
    list.push(`file '${frames[i].file}'`, `duration ${Math.max(0.001, d).toFixed(4)}`);
  }
  list.push(`file '${frames[frames.length - 1].file}'`);
  const LIST = path.join(DIR, 'list.txt');
  fs.writeFileSync(LIST, list.join('\n'));
  console.log('frames', frames.length, 'length', ((T1 - T0) / 1000).toFixed(1) + 's', 'fps', (frames.length / ((T1 - T0) / 1000)).toFixed(1));
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors');
  await browser.close();
  const dur = frames.length ? frames[frames.length - 1].t - frames[0].t + 0.5 : 0;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', LIST,
    '-vf', `fps=30,format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st=${(dur - 0.8).toFixed(2)}:d=0.8`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-movflags', '+faststart', '-an', OUT], { stdio: 'inherit' });
  fs.rmSync(DIR, { recursive: true, force: true });
  console.log('zapisano', OUT);
})();
