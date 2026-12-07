/* OVERHUB.PL – sklep trybu: wybór produktu, dane gracza, ilość, metoda płatności, podsumowanie i zamówienie. */
(() => {
  const { C, $, $$, zl, esc, glowa, toast, iskry, kopiuj } = window.OH;
  const url = new URL(location.href);
  const tryb = C.tryby.find((t) => t.id === url.searchParams.get('tryb')) || C.tryby[0];
  const ZAPIS = 'oh-dane';

  const stan = {
    produkt: tryb.produkty.find((p) => p.id === url.searchParams.get('produkt')) || tryb.produkty[0],
    ilosc: 1,
    metoda: C.platnosci[0]?.id,
  };

  // ───────── ikony metod płatności (pikselowe, własne) ─────────
  const ikonyMetod = {
    blik: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M2 1h12v14H2z"/><path fill="#1c1214" d="M3 2h10v12H3z"/><path fill="#fff" d="M5 3h2v8H5zM7 7h3v1H7zM10 8h1v3h-1zM7 11h3v1H7zM5 11h2v1H5z"/><path fill="#e3192b" d="M11 3h2v2h-2z"/></svg>',
    psc: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#e3192b" d="M5 1h6v1h1v5h-2V3H6v4H4V2h1z"/><path fill="#e3192b" d="M2 7h12v8H2z"/><path fill="#a10f1d" d="M2 13h12v2H2z"/><path fill="#fff" d="M7 9h2v3H7z"/></svg>',
  };
  const ikonaDomyslna = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M1 4h14v9H1z"/><path fill="#1c1214" d="M1 6h14v2H1z"/><path fill="#e3192b" d="M3 10h4v1H3z"/></svg>';

  // ───────── przyciski produktów ─────────
  const produkty = $('.produkty');
  if (tryb.produkty.length > 1) {
    produkty.innerHTML = tryb.produkty
      .map(
        (p) =>
          `<button type="button" class="produkt-wybor" data-id="${esc(p.id)}" aria-pressed="false"><img src="${esc(p.ikona)}" alt="" width="30" height="30"><span>${esc(p.nazwa)}<small>${p.ilosc ? 'od ' : ''}${zl(p.cena * (p.ilosc?.min || 1))}</small></span></button>`,
      )
      .join('');
    produkty.addEventListener('click', (e) => {
      const b = e.target.closest('.produkt-wybor');
      if (!b) return;
      wybierz(tryb.produkty.find((p) => p.id === b.dataset.id));
    });
  } else produkty.remove();

  // ───────── metody płatności ─────────
  const metody = $('#metody');
  metody.innerHTML = C.platnosci
    .map(
      (m) =>
        `<button type="button" class="metoda" role="radio" data-id="${esc(m.id)}" aria-pressed="false" aria-checked="false">${ikonyMetod[m.id] || ikonaDomyslna}<b>${esc(m.nazwa)}</b><small>${esc(m.operator)}${m.prowizja ? ` • +${m.prowizja}%` : ''}</small></button>`,
    )
    .join('');
  metody.addEventListener('click', (e) => {
    const b = e.target.closest('.metoda');
    if (!b) return;
    stan.metoda = b.dataset.id;
    odswiez();
  });

  // ───────── ilość ─────────
  const suwak = $('#ilosc');
  const ustawIlosc = (n) => {
    const q = stan.produkt.ilosc;
    if (!q) return;
    stan.ilosc = Math.min(q.max, Math.max(q.min, Math.round(n / (q.krok || 1)) * (q.krok || 1)));
    odswiez();
  };
  suwak.addEventListener('input', () => ustawIlosc(Number(suwak.value)));
  // przytrzymanie −/+ przyspiesza
  const trzymaj = (btn, zmiana) => {
    let t1;
    let t2;
    const stop = () => {
      clearTimeout(t1);
      clearInterval(t2);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ustawIlosc(stan.ilosc + zmiana * (stan.produkt.ilosc?.krok || 1));
      t1 = setTimeout(() => (t2 = setInterval(() => ustawIlosc(stan.ilosc + zmiana * (stan.produkt.ilosc?.krok || 1)), 60)), 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), ustawIlosc(stan.ilosc + zmiana)));
  };
  trzymaj($('#mniej'), -1);
  trzymaj($('#wiecej'), 1);
  $('#szybkie').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) ustawIlosc(Number(b.dataset.n));
  });

  // ───────── liczenie ─────────
  const metoda = () => C.platnosci.find((m) => m.id === stan.metoda) || C.platnosci[0];
  const suma = () => Math.round(stan.produkt.cena * stan.ilosc * (1 + (metoda()?.prowizja || 0) / 100) * 100) / 100;
  const dostajesz = () => {
    const o = stan.produkt.otrzymujesz;
    return typeof o === 'function' ? o(stan.ilosc, stan.produkt) : o || `${stan.ilosc} × ${stan.produkt.nazwa}`;
  };

  function pulsuj(el) {
    el.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }

  let ostatniaSuma = null;
  function odswiez() {
    const p = stan.produkt;
    const q = p.ilosc;
    $$('.produkt-wybor').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === p.id));
    $$('.metoda').forEach((b) => {
      const on = b.dataset.id === stan.metoda;
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-checked', on);
    });

    // karta produktu
    $('#p-ikona').src = p.ikona;
    $('#p-nazwa').textContent = p.nazwa;
    $('#p-opis').textContent = p.opis || '';
    const [zlote, grosze] = p.cena.toFixed(2).split('.');
    $('#p-cena').innerHTML = `${zlote},${grosze} <small>${esc(C.waluta)}${q ? ' / szt.' : ''}</small>`;

    // ilość
    $('#pole-ilosc').hidden = !q;
    if (q) {
      suwak.min = q.min;
      suwak.max = q.max;
      suwak.step = q.krok || 1;
      suwak.value = stan.ilosc;
      suwak.style.setProperty('--proc', `${((stan.ilosc - q.min) / Math.max(1, q.max - q.min)) * 100}%`);
      $('#ilosc-etyk').textContent = `Ilość (min. ${q.min} szt.)`;
      $('#ilosc-wart').textContent = `${stan.ilosc} szt.`;
      $('#mniej').disabled = stan.ilosc <= q.min;
      $('#wiecej').disabled = stan.ilosc >= q.max;
      const szybkie = [...new Set([q.min, 10, 25, 50, 100, 250, q.max])].filter((n) => n >= q.min && n <= q.max).slice(0, 6);
      const box = $('#szybkie');
      const html = szybkie.map((n) => `<button type="button" data-n="${n}" class="${n === stan.ilosc ? 'akt' : ''}">${n} szt.</button>`).join('');
      if (box.innerHTML !== html) box.innerHTML = html;
    }

    // podsumowanie
    const m = metoda();
    const kw = suma();
    $('#s-ikona').src = p.ikona;
    $('#s-nazwa').textContent = p.nazwa;
    $('#s-ilosc').textContent = `ilość: ${stan.ilosc}`;
    $('#s-kwota').textContent = zl(p.cena * stan.ilosc);
    $('#s-metoda').textContent = m ? m.nazwa.toUpperCase() : '—';
    $('#s-suma').textContent = zl(kw);
    $('#s-dostajesz').textContent = dostajesz();
    $('#s-x2').hidden = !(p.mnoznik > 1);
    $('#s-x2').textContent = `x${p.mnoznik || 1}`;
    if (ostatniaSuma !== null && ostatniaSuma !== kw) pulsuj($('#s-suma'));
    ostatniaSuma = kw;
    document.title = `${p.nazwa} – Sklep OVERHUB.PL`;
  }

  function wybierz(p) {
    if (!p) return;
    stan.produkt = p;
    stan.ilosc = p.ilosc ? Math.min(p.ilosc.max, Math.max(p.ilosc.min, p.ilosc.start || p.ilosc.min)) : 1;
    url.searchParams.set('tryb', tryb.id);
    url.searchParams.set('produkt', p.id);
    history.replaceState(null, '', url);
    odswiez();
  }

  // ───────── dane gracza (zapamiętane w przeglądarce) ─────────
  const nick = $('#nick');
  const email = $('#email');
  const reNick = /^[A-Za-z0-9_]{3,16}$/;
  const reMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  try {
    const z = JSON.parse(localStorage.getItem(ZAPIS) || '{}');
    if (z.nick) nick.value = z.nick;
    if (z.email) email.value = z.email;
  } catch {}
  const zapisz = () => {
    try {
      localStorage.setItem(ZAPIS, JSON.stringify({ nick: nick.value.trim(), email: email.value.trim() }));
    } catch {}
  };

  let glowaTimer;
  function sprawdzNick(pokazBlad = false) {
    const v = nick.value.trim();
    const ok = reNick.test(v);
    const pole = $('#pole-nick');
    pole.classList.toggle('dobrze', ok);
    pole.classList.toggle('zle', pokazBlad && !ok);
    $('.podp', pole).textContent =
      pokazBlad && !ok ? (v ? 'Nick może mieć 3–16 znaków: litery, cyfry i _' : 'Wpisz swój nick z gry.') : 'Sprawdź, czy nick jest poprawny – wszystko trafi na to konto.';
    clearTimeout(glowaTimer);
    glowaTimer = setTimeout(() => {
      $('#glowa').src = ok ? glowa(v) : 'assets/img/favicon-64.png';
    }, 350);
    return ok;
  }
  function sprawdzMail(pokazBlad = false) {
    const v = email.value.trim();
    const ok = reMail.test(v);
    const pole = $('#pole-email');
    pole.classList.toggle('dobrze', ok);
    pole.classList.toggle('zle', pokazBlad && !ok);
    $('.podp', pole).textContent = pokazBlad && !ok ? (v ? 'Ten adres wygląda na niepoprawny.' : 'Wpisz adres e-mail.') : 'Na ten adres wyślemy potwierdzenie zakupu.';
    return ok;
  }
  $('#glowa').addEventListener('error', (e) => (e.target.src = 'assets/img/favicon-64.png'));
  nick.addEventListener('input', () => {
    nick.value = nick.value.replace(/[^A-Za-z0-9_]/g, '');
    sprawdzNick($('#pole-nick').classList.contains('zle'));
    zapisz();
  });
  nick.addEventListener('blur', () => nick.value && sprawdzNick(true));
  email.addEventListener('input', () => {
    sprawdzMail($('#pole-email').classList.contains('zle'));
    zapisz();
  });
  email.addEventListener('blur', () => email.value && sprawdzMail(true));
  $('#dane').addEventListener('submit', (e) => e.preventDefault());
  $$('.zgoda input').forEach((i) => i.addEventListener('change', () => i.closest('.zgoda').classList.remove('zle')));

  // ───────── zamówienie ─────────
  const okno = $('#okno');
  const zamowienie = () => ({
    tryb: tryb.id,
    produkt: stan.produkt.id,
    ilosc: stan.ilosc,
    nick: nick.value.trim(),
    email: email.value.trim(),
    metoda: stan.metoda,
    kwota: suma(),
  });
  const tekstZamowienia = () =>
    [
      `Zamówienie OVERHUB.PL`,
      `Tryb: ${tryb.nazwa}`,
      `Produkt: ${stan.produkt.nazwa}${stan.produkt.ilosc ? ` × ${stan.ilosc}` : ''}`,
      `Nick: ${nick.value.trim()}`,
      `E-mail: ${email.value.trim()}`,
      `Płatność: ${metoda()?.nazwa}`,
      `Do zapłaty: ${zl(suma())}`,
    ].join('\n');

  let ostatniFokus = null;
  function otworzOkno() {
    $('#okno-wiersze').innerHTML = [
      ['Produkt', `${stan.produkt.nazwa}${stan.produkt.ilosc ? ` × ${stan.ilosc}` : ''}`],
      ['Nick', nick.value.trim()],
      ['Płatność', metoda()?.nazwa],
      ['Otrzymujesz', dostajesz()],
      ['Do zapłaty', zl(suma())],
    ]
      .map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`)
      .join('');
    ostatniFokus = document.activeElement;
    okno.removeAttribute('inert');
    okno.setAttribute('aria-hidden', 'false');
    okno.classList.add('pokaz');
    $('#okno-kopiuj').focus();
  }
  function zamknijOkno() {
    okno.classList.remove('pokaz');
    okno.setAttribute('aria-hidden', 'true');
    okno.setAttribute('inert', '');
    ostatniFokus?.focus();
  }
  okno.addEventListener('click', (e) => e.target === okno && zamknijOkno());
  addEventListener('keydown', (e) => e.key === 'Escape' && okno.classList.contains('pokaz') && zamknijOkno());
  $('#okno-kopiuj').addEventListener('click', async () => {
    const ok = await kopiuj(tekstZamowienia());
    toast(ok ? 'Skopiowane! Wklej to na tickecie na Discordzie.' : 'Nie udało się skopiować – przepisz dane ręcznie.', ok ? 'ok' : 'blad');
  });

  const kupuje = $('#kupuje');
  kupuje.addEventListener('click', async (e) => {
    const okNick = sprawdzNick(true);
    const okMail = sprawdzMail(true);
    const zgody = $$('.zgoda input');
    zgody.forEach((i) => i.closest('.zgoda').classList.toggle('zle', !i.checked));
    const okZgody = zgody.every((i) => i.checked);
    if (!okNick || !okMail) {
      toast('Uzupełnij poprawnie nick i e-mail.', 'blad');
      (okNick ? email : nick).focus();
      return;
    }
    if (!okZgody) {
      toast('Zaznacz wymagane zgody.', 'blad');
      $('#zgody').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    iskry(e.clientX, e.clientY, 22);
    if (!C.checkout.url) return otworzOkno();

    const tekst = kupuje.textContent;
    kupuje.disabled = true;
    kupuje.textContent = 'Łączę z płatnością…';
    try {
      const r = await fetch(C.checkout.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(zamowienie()) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) throw new Error(d.blad || d.error || 'brak adresu płatności');
      location.href = d.url;
    } catch (err) {
      toast(`Płatność nie wystartowała (${err.message}). Spróbuj za chwilę.`, 'blad');
      kupuje.disabled = false;
      kupuje.textContent = tekst;
    }
  });

  // start
  wybierz(stan.produkt);
  if (nick.value) sprawdzNick(true);
  if (email.value) sprawdzMail(true);
})();
