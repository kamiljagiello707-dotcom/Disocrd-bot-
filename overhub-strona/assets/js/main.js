/* OVERHUB.PL – wspólne rzeczy dla każdej podstrony: menu, kopiowanie IP, status serwera na żywo,
   liczby z Discorda, powiadomienia, animacje przy przewijaniu, przycisk „na górę”. */
(() => {
  const C = window.OVERHUB;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const zl = (n) => `${Number(n || 0).toFixed(2).replace('.', ',')} ${C.waluta}`;
  const liczba = (n) => Number(n || 0).toLocaleString('pl-PL');
  const odmiana = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z]);
  const glowa = (nick) => C.api.glowa.replace('{nick}', encodeURIComponent(nick || 'MHF_Steve'));
  const malyRuch = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────── dane z configu w HTML ─────────
  $$('[data-ip]').forEach((el) => (el.textContent = C.ip));
  $$('[data-dc]').forEach((el) => (el.href = C.discord.url));
  $$('[data-dc-etykieta]').forEach((el) => (el.textContent = C.discord.etykieta));
  $$('[data-lata]').forEach((el) => (el.textContent = `${C.stopka.od}–${Math.max(C.stopka.od, new Date().getFullYear())}`));
  $$('[data-design]').forEach((el) => (C.stopka.design ? (el.textContent = C.stopka.design) : el.remove()));

  // ───────── menu ─────────
  const nav = $('.nav');
  const onScroll = () => {
    nav?.classList.toggle('cien', scrollY > 8);
    $('.na-gore')?.classList.toggle('pokaz', scrollY > 700);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  $('.burger')?.addEventListener('click', () => {
    const o = nav.classList.toggle('otwarte');
    $('.burger').setAttribute('aria-expanded', o);
  });
  $$('.menu a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('otwarte')));
  $('.na-gore')?.addEventListener('click', () => scrollTo({ top: 0 }));

  // ───────── powiadomienie + pikselowe iskry ─────────
  let toastTimer;
  function toast(tekst, typ = 'ok') {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.append(t);
    }
    t.className = `toast ${typ === 'blad' ? 'blad' : ''}`;
    t.innerHTML = `<i></i><span>${esc(tekst)}</span>`;
    requestAnimationFrame(() => t.classList.add('pokaz'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('pokaz'), 2600);
  }
  function iskry(x, y, ile = 18) {
    if (malyRuch) return;
    const kolory = ['#e3192b', '#ff4a59', '#ffcc33', '#1c1214', '#ffffff'];
    for (let i = 0; i < ile; i++) {
      const s = document.createElement('i');
      s.className = 'iskra';
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.background = kolory[i % kolory.length];
      document.body.append(s);
      const kat = Math.random() * Math.PI * 2;
      const sila = 60 + Math.random() * 90;
      s.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(kat) * sila}px, ${Math.sin(kat) * sila + 80}px) scale(.4)`, opacity: 0 },
        ],
        { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' },
      ).onfinish = () => s.remove();
    }
  }

  // ───────── kopiowanie IP ─────────
  async function kopiuj(tekst) {
    try {
      await navigator.clipboard.writeText(tekst);
      return true;
    } catch {
      const t = document.createElement('textarea');
      t.value = tekst;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.append(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    }
  }
  $$('[data-kopiuj-ip]').forEach((b) =>
    b.addEventListener('click', async (e) => {
      const ok = await kopiuj(C.ip);
      toast(ok ? `Skopiowano IP: ${C.ip} – do zobaczenia w grze!` : `Nie udało się skopiować – wpisz ręcznie: ${C.ip}`, ok ? 'ok' : 'blad');
      if (ok) {
        const r = b.getBoundingClientRect();
        iskry(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
        const lab = $('[data-lab]', b);
        if (lab) {
          const stary = lab.textContent;
          lab.textContent = 'Skopiowano!';
          setTimeout(() => (lab.textContent = stary), 1600);
        }
      }
    }),
  );

  // ───────── licznik, który „dobija” do wartości ─────────
  function doliczDo(el, cel, ms = 900) {
    const start = Number(el.dataset.teraz || 0);
    el.dataset.teraz = cel;
    if (malyRuch || start === cel) return void (el.textContent = liczba(cel));
    const t0 = performance.now();
    const krok = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      el.textContent = liczba(Math.round(start + (cel - start) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(krok);
    };
    requestAnimationFrame(krok);
  }

  // ───────── status serwera na żywo ─────────
  async function status() {
    const el = $('.status');
    const KLUCZ = 'oh-status';
    let d = null;
    try {
      const z = JSON.parse(sessionStorage.getItem(KLUCZ) || 'null');
      if (z && Date.now() - z.t < 55000) d = z.d;
    } catch {}
    if (!d) {
      try {
        const r = await fetch(C.api.status + encodeURIComponent(C.ip), { cache: 'no-store' });
        d = await r.json();
        try {
          sessionStorage.setItem(KLUCZ, JSON.stringify({ t: Date.now(), d }));
        } catch {}
      } catch {
        d = null;
      }
    }
    const online = Boolean(d?.online);
    const gracze = online ? d.players?.online || 0 : 0;
    $$('[data-online]').forEach((x) => doliczDo(x, gracze));
    $$('[data-gracze-slowo]').forEach((x) => (x.textContent = odmiana(gracze, 'gracz', 'graczy', 'graczy')));
    $$('[data-wersja]').forEach((x) => (x.textContent = d?.version ? d.version.replace(/^.*?(\d+\.\d+(\.\d+)?).*$/, '$1') : '1.21+'));
    if (el) {
      el.classList.toggle('online', online);
      el.classList.toggle('offline', d !== null && !online);
      const dymek = $('.status-dymek', el);
      if (dymek)
        dymek.innerHTML = online
          ? `Serwer <span>działa</span> • ${liczba(gracze)}/${liczba(d.players?.max || 0)} graczy<br>Wersja: ${esc(d.version || '—')}<br>${esc((d.motd?.clean || []).join(' ').slice(0, 80))}`
          : d
            ? 'Serwer jest teraz <span>offline</span> – wracamy za chwilę!'
            : 'Nie udało się sprawdzić statusu – spróbuj odświeżyć.';
    }
  }
  if ($('[data-online]') || $('.status')) {
    status();
    setInterval(status, 60000);
  }

  // ───────── Discord: liczba osób i online (gdy jest kod zaproszenia) ─────────
  async function discord() {
    const box = $('.dc-liczby');
    if (!box || !C.discord.kod) return;
    try {
      const r = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(C.discord.kod)}?with_counts=true`);
      if (!r.ok) throw new Error();
      const d = await r.json();
      box.innerHTML = `<span><i></i>${liczba(d.approximate_member_count)} osób</span><span><i></i>${liczba(d.approximate_presence_count)} online</span>`;
      box.hidden = false;
    } catch {
      box.hidden = true;
    }
  }
  discord();

  // ───────── pojawianie się przy przewijaniu ─────────
  const io = new IntersectionObserver(
    (wpisy) =>
      wpisy.forEach((w) => {
        if (w.isIntersecting) {
          w.target.classList.add('widoczny');
          io.unobserve(w.target);
        }
      }),
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  const obserwuj = (root = document) => $$('[data-reveal]:not(.widoczny)', root).forEach((el) => io.observe(el));
  obserwuj();

  window.OH = { C, $, $$, zl, liczba, odmiana, esc, glowa, toast, iskry, kopiuj, doliczDo, obserwuj, malyRuch };
})();
