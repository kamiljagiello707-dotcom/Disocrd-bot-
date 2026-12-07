/* OVERHUB.PL – regulamin: dane sprzedawcy z configu, spis §, podświetlanie aktywnego § i wyszukiwarka. */
(() => {
  const { C, $, $$ } = window.OH;
  const R = C.regulamin || {};

  // dane z configu
  $$('[data-reg]').forEach((el) => {
    const v = R[el.dataset.reg];
    if (v) el.textContent = v;
  });
  $$('[data-reg-mail]').forEach((a) => (a.href = `mailto:${R.email || ''}`));

  const sekcje = $$('.par');
  const spis = $('#paragrafy');
  spis.innerHTML = sekcje.map((s) => `<a href="#${s.id}" title="${$('h2', s).textContent}">${$('.par-gora span', s).textContent}</a>`).join('');
  const linki = $$('a', spis);

  // który § jest teraz na ekranie (ostatni, którego góra minęła 1/3 ekranu)
  let ramka = 0;
  function aktywny() {
    ramka = 0;
    const granica = innerHeight * 0.35;
    let akt = null;
    sekcje.forEach((s) => {
      if (!s.hidden && s.getBoundingClientRect().top <= granica) akt = s;
    });
    akt = akt || sekcje.find((s) => !s.hidden);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) akt = [...sekcje].reverse().find((s) => !s.hidden) || akt;
    linki.forEach((a) => a.classList.toggle('akt', Boolean(akt) && a.getAttribute('href') === `#${akt.id}`));
  }
  addEventListener('scroll', () => ramka || (ramka = requestAnimationFrame(aktywny)), { passive: true });
  aktywny();

  // wyszukiwarka z podświetleniem
  const oryginal = new Map(sekcje.map((s) => [s, $('ol', s).innerHTML]));
  const pole = $('#szukaj');
  const info = $('#szukaj-info');
  const bezOgonkow = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

  function podswietl(root, fraza) {
    const szukane = bezOgonkow(fraza);
    const chodzik = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const wezly = [];
    while (chodzik.nextNode()) wezly.push(chodzik.currentNode);
    let ile = 0;
    wezly.forEach((w) => {
      const tekst = w.nodeValue;
      const proste = bezOgonkow(tekst);
      let i = proste.indexOf(szukane);
      if (i < 0) return;
      const frag = document.createDocumentFragment();
      let od = 0;
      while (i >= 0) {
        frag.append(tekst.slice(od, i));
        const m = document.createElement('mark');
        m.textContent = tekst.slice(i, i + szukane.length);
        frag.append(m);
        ile++;
        od = i + szukane.length;
        i = proste.indexOf(szukane, od);
      }
      frag.append(tekst.slice(od));
      w.replaceWith(frag);
    });
    return ile;
  }

  let timer;
  function szukaj() {
    const fraza = pole.value.trim();
    let wszystkie = 0;
    let widoczne = 0;
    sekcje.forEach((s, n) => {
      $('ol', s).innerHTML = oryginal.get(s);
      if (fraza.length < 2) {
        s.hidden = false;
        linki[n].classList.remove('ukryty');
        return;
      }
      const ile = podswietl($('ol', s), fraza) + (bezOgonkow($('h2', s).textContent).includes(bezOgonkow(fraza)) ? 1 : 0);
      s.hidden = ile === 0;
      linki[n].classList.toggle('ukryty', ile === 0);
      wszystkie += ile;
      if (ile) widoczne++;
    });
    $('#brak').hidden = !(fraza.length >= 2 && wszystkie === 0);
    aktywny();
    info.textContent = fraza.length >= 2 ? (wszystkie ? `Znaleziono: ${wszystkie} • w ${widoczne} z ${sekcje.length} paragrafów` : '') : '';
    const u = new URL(location.href);
    fraza.length >= 2 ? u.searchParams.set('q', fraza) : u.searchParams.delete('q');
    history.replaceState(null, '', u);
  }
  pole.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(szukaj, 150);
  });
  pole.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('mark')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (e.key === 'Escape') {
      pole.value = '';
      szukaj();
    }
  });
  const q = new URL(location.href).searchParams.get('q');
  if (q) {
    pole.value = q;
    szukaj();
  }
})();
