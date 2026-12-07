/* OVERHUB.PL – strona główna: postać 3D w hero, pływające kostki, tryby, ostatnie zakupy, top wspierających. */
(() => {
  const { C, $, $$, zl, esc, glowa, iskry, obserwuj, malyRuch } = window.OH;
  const SKIN = 'assets/img/skin-overhub.png';
  const ma3d = (() => {
    try {
      const c = document.createElement('canvas');
      return Boolean(window.skinview3d && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      return false;
    }
  })();

  // ───────── wspólne: gdzie jest kursor (−1…1 względem elementu) ─────────
  const mysz = { x: 0, y: 0, jest: false };
  addEventListener(
    'pointermove',
    (e) => {
      mysz.x = (e.clientX / innerWidth) * 2 - 1;
      mysz.y = (e.clientY / innerHeight) * 2 - 1;
      mysz.jest = true;
    },
    { passive: true },
  );

  /* Tworzy podgląd 3D postaci. poza: 'hero' (radosna, ręce w górze) albo 'podium' (spokojna). */
  function postac(box, { skin = SKIN, poza = 'podium', obrot = 0, zoom = 0.86 } = {}) {
    if (!ma3d) {
      const img = document.createElement('img');
      img.className = 'zastepczy pix';
      img.alt = '';
      img.src = 'assets/img/logo-512.png';
      box.append(img);
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Postać 3D – złap i obróć');
    box.append(canvas);
    const r = box.getBoundingClientRect();
    const v = new skinview3d.SkinViewer({
      canvas,
      width: Math.max(10, r.width),
      height: Math.max(10, r.height),
      zoom,
      fov: 38,
      pixelRatio: Math.min(devicePixelRatio || 1, 2),
    });
    v.controls.enableZoom = false;
    v.controls.enablePan = false;
    v.playerObject.rotation.y = obrot;
    v.loadSkin(skin).catch(() => v.loadSkin(SKIN));

    // animacja: oddech + głowa za kursorem + skok/machanie po kliknięciu
    const stan = { skok: -1, macha: -1 };
    v.animation = new skinview3d.FunctionAnimation((p, progress, delta) => {
      const s = p.skin;
      const t = progress * 2;
      const oddech = Math.sin(t * 1.4) * 0.04;
      if (poza === 'hero') {
        s.leftArm.rotation.z = 1.05 + Math.cos(t) * 0.08;
        s.rightArm.rotation.z = -1.05 - Math.cos(t + 0.6) * 0.08;
        s.leftArm.rotation.x = 0.25;
        s.rightArm.rotation.x = -0.25;
        s.leftLeg.rotation.z = 0.12;
        s.rightLeg.rotation.z = -0.12;
        s.rightLeg.rotation.x = -0.22 + Math.sin(t) * 0.05;
        s.leftLeg.rotation.x = 0.18 - Math.sin(t) * 0.05;
      } else {
        s.leftArm.rotation.z = Math.cos(t) * 0.03 + Math.PI * 0.02;
        s.rightArm.rotation.z = Math.cos(t + Math.PI) * 0.03 - Math.PI * 0.02;
        s.leftArm.rotation.x = 0;
        s.rightArm.rotation.x = 0;
      }
      s.body.rotation.x = oddech * 0.3;

      // głowa patrzy w stronę kursora
      const bok = mysz.jest ? mysz.x * 0.65 - p.rotation.y * 0.4 : Math.sin(t / 4) * 0.25;
      const gora = mysz.jest ? mysz.y * 0.35 : Math.sin(t / 5) * 0.08;
      s.head.rotation.y += (bok - s.head.rotation.y) * Math.min(1, delta * 7);
      s.head.rotation.x += (gora - s.head.rotation.x) * Math.min(1, delta * 7);

      // skok (0.7 s) + machanie prawą ręką (1.2 s)
      if (stan.skok >= 0) {
        stan.skok += delta / 0.7;
        const k = Math.min(1, stan.skok);
        p.position.y = Math.sin(k * Math.PI) * 5;
        s.leftLeg.rotation.x = -Math.sin(k * Math.PI) * 0.6;
        s.rightLeg.rotation.x = Math.sin(k * Math.PI) * 0.6;
        if (k >= 1) {
          stan.skok = -1;
          p.position.y = 0;
        }
      }
      if (stan.macha >= 0) {
        stan.macha += delta / 1.2;
        const k = Math.min(1, stan.macha);
        s.rightArm.rotation.x = Math.PI;
        s.rightArm.rotation.z = Math.sin(k * Math.PI * 4) * 0.5;
        if (k >= 1) stan.macha = -1;
      }
    });

    // pauza, gdy nie widać – oszczędza baterię
    new IntersectionObserver(([w]) => (v.renderPaused = !w.isIntersecting)).observe(box);
    new ResizeObserver(() => {
      const b = box.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) v.setSize(b.width, b.height);
    }).observe(box);
    if (malyRuch) v.animation.paused = true;

    return {
      v,
      skacz() {
        if (stan.skok < 0) stan.skok = 0;
        stan.macha = 0;
      },
    };
  }

  // ───────── HERO ─────────
  const hero = $('.hero-3d');
  if (hero) {
    hero.querySelector('.ladowanie')?.remove();
    const p = postac(hero, { poza: 'hero', obrot: -0.38, zoom: 0.78 });
    const dymek = $('.dymek', hero);
    const cien = $('.cien-postaci', hero);
    const teksty = ['Siema!', 'Wbijaj na serwer!', `IP: ${C.ip}`, 'Lifesteal czeka!', 'GG!', 'Jeszcze raz?', 'Hop!'];
    let i = 0;
    const klik = (e) => {
      if (!p) return;
      p.skacz();
      if (dymek) dymek.textContent = teksty[i++ % teksty.length];
      if (cien) {
        cien.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(.6)', opacity: 0.5 }, { transform: 'translateX(-50%) scale(1)' }], { duration: 700 });
      }
      const r = hero.getBoundingClientRect();
      iskry(e?.clientX || r.left + r.width / 2, e?.clientY || r.top + r.height / 3, 14);
    };
    // klik bez przeciągania = skok
    let start = null;
    hero.addEventListener('pointerdown', (e) => (start = { x: e.clientX, y: e.clientY }));
    hero.addEventListener('pointerup', (e) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) klik(e);
      start = null;
    });
    dymek?.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), klik()));
  }

  // ───────── pływające kostki ─────────
  const kostki = $('.kostki');
  if (kostki) {
    const tekstury = { kamien: 'blok-kamien', rubin: 'blok-rubin', liscie: 'blok-liscie', trawa: 'blok-trawa' };
    const lista = [
      // [lewo %, góra %, rozmiar px, tekstura, czas, obrót Y, głębia parallaksy]
      [45, 16, 62, 'rubin', 9, 30, 1.4],
      [46, 47, 40, 'kamien', 7, -20, 0.6],
      [45, 70, 92, 'trawa', 11, 50, 1.8],
      [88, 14, 58, 'rubin', 8, -35, 1.1],
      [95, 46, 84, 'kamien', 10, 15, 1.6],
      [86, 80, 70, 'liscie', 9.5, 40, 1.2],
      [60, 90, 52, 'rubin', 7.5, -10, 0.8],
      [37, 4, 38, 'liscie', 8.5, 25, 0.5],
    ];
    kostki.innerHTML = lista
      .map(
        ([l, g, s, t, czas, ry, gl], n) =>
          `<div class="kostka${g >= 40 ? ' dol' : ''}" data-gl="${gl}" style="left:${l}%;top:${g}%;--s:${s}px;--t:${czas}s;--d:${-n * 1.3}s;--ry:${ry}deg;--tk:${18 + n * 3}s"><div class="obrot">${'<div class="sciana"></div>'.repeat(6)}</div></div>`,
      )
      .join('');
    $$('.kostka', kostki).forEach((k, n) => $$('.sciana', k).forEach((s) => (s.style.backgroundImage = `url(assets/img/${tekstury[lista[n][3]]}.png)`)));
    if (!malyRuch) {
      let cel = { x: 0, y: 0 };
      let teraz = { x: 0, y: 0 };
      const ruch = () => {
        requestAnimationFrame(ruch);
        if (scrollY > innerHeight * 1.3) return;
        cel = { x: mysz.x, y: mysz.y };
        teraz.x += (cel.x - teraz.x) * 0.06;
        teraz.y += (cel.y - teraz.y) * 0.06;
        $$('.kostka', kostki).forEach((k) => {
          const gl = Number(k.dataset.gl);
          k.style.transform = `translate3d(${-teraz.x * 26 * gl}px, ${-teraz.y * 18 * gl - scrollY * 0.12 * gl}px, 0)`;
        });
      };
      requestAnimationFrame(ruch);
    }
  }

  // ───────── tryby ─────────
  const tryby = $('.tryby');
  if (tryby) {
    tryby.innerHTML = C.tryby
      .map(
        (t, n) => `
      <a class="tryb" href="sklep.html?tryb=${encodeURIComponent(t.id)}" data-reveal style="--opozn:${n * 0.1}s">
        <span class="tryb-tag">${esc(t.etykieta)}</span>
        <div class="tryb-obraz"><img class="pix" src="${esc(t.obrazek)}" alt="" width="150" height="150"></div>
        <h3>${esc(t.nazwa)}</h3>
        <span class="tryb-gracze"><b data-online>0</b> <span data-gracze-slowo>graczy</span> online</span>
        <span class="btn btn-jasny">Przejdź do sklepu <svg class="strz" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
      </a>`,
      )
      .join('');
    // pochylanie karty za kursorem
    if (!malyRuch)
      $$('.tryb', tryby).forEach((k) => {
        k.addEventListener('pointermove', (e) => {
          const r = k.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          k.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg) translateY(-6px)`;
        });
        k.addEventListener('pointerleave', () => (k.style.transform = ''));
      });
    obserwuj(tryby);
  }

  // ───────── czas względny ─────────
  const rtf = new Intl.RelativeTimeFormat('pl', { numeric: 'auto' });
  function kiedy(data) {
    const s = Math.round((new Date(data).getTime() - Date.now()) / 1000);
    const a = Math.abs(s);
    if (a < 45) return 'przed chwilą';
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    return rtf.format(Math.round(s / 86400), 'day');
  }

  async function pobierz(url) {
    if (!url) return null;
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) return null;
      const d = await r.json();
      return Array.isArray(d) ? d : null;
    } catch {
      return null;
    }
  }

  const pusto = (tytul, tekst) => `
    <div class="pusto" data-reveal>
      <img class="pix" src="assets/img/ikona-portfel.png" alt="" width="56" height="56">
      <b>${tytul}</b>
      <p>${tekst}</p>
      <a class="btn" href="sklep.html">Doładuj wPLN <svg class="strz"><use href="#i-strz"/></svg></a>
    </div>`;

  // ───────── zakupy z pliku / backendu (tylko prawdziwe) ─────────
  async function wszystkieZakupy() {
    const lista = (await pobierz(C.api.zakupy)) || [];
    return lista
      .filter((z) => z && /^[A-Za-z0-9_]{1,16}$/.test(z.nick || '') && !Number.isNaN(new Date(z.czas).getTime()))
      .map((z) => ({ ...z, kwota: Number(z.kwota) || 0 }))
      .sort((a, b) => new Date(b.czas) - new Date(a.czas));
  }

  // ───────── ostatnie zakupy ─────────
  const zakupyBox = $('.zakupy');
  let widziane = null;
  function pokazZakupy(wszystkie) {
    const lista = wszystkie.slice(0, 4);
    const klucze = lista.map((z) => `${z.nick}|${z.czas}`);
    if (widziane && widziane.join() === klucze.join()) return;
    if (!lista.length) {
      zakupyBox.innerHTML = pusto('Jeszcze nikt nic nie kupił', 'Bądź pierwszy – Twój zakup pojawi się tutaj od razu po realizacji!');
      widziane = [];
      obserwuj(zakupyBox);
      return;
    }
    const pierwszy = !widziane || !widziane.length;
    zakupyBox.innerHTML = lista
      .map((z, n) => {
        const nowy = Date.now() - new Date(z.czas).getTime() < 60 * 60000;
        const wjazd = !pierwszy && !widziane.includes(klucze[n]);
        return `
        <article class="zakup ${nowy ? 'nowy' : ''}" ${pierwszy ? `data-reveal style="--opozn:${n * 0.08}s"` : ''} ${wjazd ? 'data-wjazd' : ''}>
          ${nowy ? '<span class="zakup-nowe">NOWE</span>' : ''}
          <div class="zakup-kto"><img src="${esc(glowa(z.nick))}" alt="" width="40" height="40" loading="lazy" onerror="this.onerror=null;this.src='assets/img/favicon-64.png'">${esc(z.nick)}</div>
          <div class="zakup-co">${esc(z.produkt || 'Doładowanie wPLN')}</div>
          <div class="zakup-dol"><span class="zakup-kiedy" data-czas="${esc(z.czas)}">${kiedy(z.czas)}</span><span class="zakup-kwota">${zl(z.kwota)}</span></div>
        </article>`;
      })
      .join('');
    widziane = klucze;
    $$('[data-wjazd]', zakupyBox).forEach((el) =>
      el.animate([{ transform: 'translateY(-16px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,1.3,.4,1)' }),
    );
    obserwuj(zakupyBox);
  }

  // ───────── top wspierających (podium 2-1-3 z postaciami 3D) ─────────
  const podium = $('.podium');
  let ostatniTop = null;
  let postacie = [];
  function liczTop(wszystkie) {
    const suma = new Map();
    wszystkie.forEach((z) => {
      const k = z.nick.toLowerCase();
      const byl = suma.get(k);
      suma.set(k, { nick: byl ? byl.nick : z.nick, kwota: (byl ? byl.kwota : 0) + z.kwota });
    });
    return [...suma.values()];
  }
  function pokazTop(lista) {
    lista = lista
      .filter((x) => x && x.nick && Number(x.kwota) > 0)
      .sort((a, b) => b.kwota - a.kwota)
      .slice(0, 3);
    const klucz = JSON.stringify(lista);
    if (klucz === ostatniTop) return;
    ostatniTop = klucz;
    // stare podglądy 3D zwalniamy, żeby nie zapychać karty graficznej
    postacie.forEach((p) => p && p.v.dispose());
    postacie = [];
    if (!lista.length) {
      podium.innerHTML = pusto('Podium czeka na pierwszych', 'Topka liczy się sama z zakupów – zgarnij miejsce nr 1!');
      obserwuj(podium);
      return;
    }
    podium.innerHTML = [1, 0, 2]
      .filter((i) => lista[i])
      .map(
        (i) => `
      <div class="miejsce m${i + 1}" data-reveal style="--opozn:${[0.1, 0, 0.2][i]}s">
        <div class="postac">${i === 0 ? '<img class="korona" src="assets/img/ikona-ranga.png" alt="">' : ''}</div>
        <div class="plyta">
          <div class="nr">${i + 1}</div>
          <div class="nick">${esc(lista[i].nick)}</div>
          <div class="ile">${zl(lista[i].kwota)}</div>
          <small>Wydane łącznie</small>
        </div>
      </div>`,
      )
      .join('');
    obserwuj(podium);
    $$('.miejsce', podium).forEach((m) => {
      const i = Number(m.className.match(/m(\d)/)[1]) - 1;
      const box = $('.postac', m);
      const skin = C.api.skin.replace('{nick}', encodeURIComponent(lista[i].nick));
      const p = postac(box, { skin, poza: 'podium', obrot: [0, 0.35, -0.35][i], zoom: i === 0 ? 0.82 : 0.8 });
      postacie.push(p);
      if (p) {
        let start = null;
        box.addEventListener('pointerdown', (e) => (start = { x: e.clientX, y: e.clientY }));
        box.addEventListener('pointerup', (e) => {
          if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) p.skacz();
          start = null;
        });
      }
    });
  }

  async function odswiezSklep() {
    const wszystkie = await wszystkieZakupy();
    if (zakupyBox) pokazZakupy(wszystkie);
    if (podium) pokazTop(C.api.top ? (await pobierz(C.api.top)) || [] : liczTop(wszystkie));
  }
  if (zakupyBox || podium) {
    odswiezSklep();
    setInterval(odswiezSklep, 30000);
    setInterval(() => $$('[data-czas]').forEach((el) => (el.textContent = kiedy(el.dataset.czas))), 30000);
  }
})();
