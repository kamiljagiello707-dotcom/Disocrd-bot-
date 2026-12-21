// kxnto™ panel – kategorie, opinie i wiadomości z formularza
import { $, esc, ikona, plikUrl, toast, kopiuj, gwiazdki } from '../core.js';
import { A, ma, zap, kategorie, naglowek, ladowanie, pusto, okno, potwierdz, temu, data, odm, inicjalyZ, uchwyt, sortowanie, pola, podepnij, zrobSlug, trwaWgrywanie, przyciskLaduje } from './narzedzia.js';

// ───────── kategorie ─────────
export async function widokKategorie(w) {
  w.innerHTML =
    naglowek({
      okr: ['Portfolio'],
      tytul: 'Kategorie',
      opis: 'Kategorie to zakładki w portfolio i grupy na stronie głównej. Kolejność z tej listy = kolejność na stronie.',
      akcje: `<button class="btn btn-maly btn-akc" type="button" data-nowa>${ikona('plus')}Nowa kategoria</button>`,
    }) + ladowanie(4);
  let lista = await kategorie(true);
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}<div class="a-narzedzia"><span class="a-info-sort">${ikona('sliders')}Przeciągnij za kropki, żeby zmienić kolejność</span></div><div class="a-lista" data-lista></div>`;
  const el = $('[data-lista]', w);
  const rysuj = () => {
    el.innerHTML = lista.length
      ? lista
          .map(
            (k) => `<div class="a-wiersz kat${k.widoczna ? '' : ' ukryty'}" data-id="${k.id}">${uchwyt()}
      <span class="ikona-kat" style="${k.kolor ? `--k:${k.kolor}` : ''}">${ikona(k.ikona || 'layers')}</span>
      <div class="tytul-w"><a class="t" href="#" data-k="edytuj">${esc(k.nazwa)}</a><div class="meta-w"><span>${ikona('link')}/portfolio?kategoria=${esc(k.slug)}</span><span>${ikona('grid')}${k.ile} ${odm(k.ile, 'projekt', 'projekty', 'projektów')}</span>${k.widoczna ? '' : `<span class="znacznik szary">${ikona('eye-off')}Ukryta</span>`}${k.opis ? `<span>${esc(k.opis.slice(0, 70))}${k.opis.length > 70 ? '…' : ''}</span>` : ''}</div></div>
      <div class="akcje-w"><button type="button" class="ikbtn${k.widoczna ? ' on' : ''}" data-k="widoczna" title="${k.widoczna ? 'Widoczna – kliknij, żeby ukryć (razem z jej projektami)' : 'Ukryta – kliknij, żeby pokazać'}" aria-label="Widoczność">${ikona(k.widoczna ? 'eye' : 'eye-off')}</button>${ma('portfolio') ? `<a class="ikbtn" href="#/projekty" title="Projekty" aria-label="Projekty">${ikona('grid')}</a>` : ''}<button type="button" class="ikbtn" data-k="edytuj" title="Edytuj" aria-label="Edytuj">${ikona('edit')}</button><button type="button" class="ikbtn zle" data-k="usun" title="Usuń" aria-label="Usuń">${ikona('trash')}</button></div></div>`,
          )
          .join('')
      : pusto('folder', 'Brak kategorii', 'Dodaj pierwszą kategorię – bez niej nie dodasz projektu.', `<button class="btn btn-maly btn-akc" type="button" data-nowa>${ikona('plus')}Nowa kategoria</button>`);
  };
  rysuj();
  const odswiez = async () => {
    lista = await kategorie(true);
    rysuj();
  };
  sortowanie(el, {
    element: '.a-wiersz',
    naZmiane: async (ids) => {
      try {
        await zap('admin/kategorie/kolejnosc', { metoda: 'POST', dane: { ids } });
        lista = ids.map((id) => lista.find((k) => k.id === id));
        A.kategorie = lista;
        toast('Kolejność kategorii zapisana');
      } catch (e) {
        toast(e.message, 'zle');
        rysuj();
      }
    },
  });

  const edytuj = async (k) => {
    const st = k ? { ...k } : { nazwa: '', slug: '', opis: '', ikona: 'layers', kolor: '', widoczna: true };
    let slugRecznie = !!k;
    const tresc = `<div class="siatka-pol">
      ${pola([{ k: 'nazwa', l: 'Nazwa', max: 40, pol: 1, ph: 'np. Boty Discord' }], st)}
      <div class="pole pol"><label for="k-slug">Adres w portfolio</label><div class="pole-prefiks"><span>?kategoria=</span><input class="wejscie" id="k-slug" data-p="slug" data-t="tekst" maxlength="60" spellcheck="false" value="${esc(st.slug)}"></div></div>
      ${pola([{ k: 'opis', typ: 'dlugi', l: 'Krótki opis', max: 160, wiersze: 2, opc: 1, pom: 'Widać go nad listą projektów po wybraniu kategorii.' }], st)}
      <div class="pole"><span class="etyk">Ikona</span><div class="ikony-wybor" role="radiogroup" aria-label="Ikona">${(A.ja.ikony || []).map((i) => `<label title="${i}"><input type="radio" name="kat-ikona" value="${i}" data-p="ikona" data-t="tekst"${st.ikona === i ? ' checked' : ''}><span>${ikona(i)}</span></label>`).join('')}</div></div>
      ${pola([{ k: 'kolor', typ: 'kolor', l: 'Kolor', pol: 1, pusty: 1, pom: 'Puste = kolor akcentu strony.' }, { k: 'widoczna', typ: 'bool', l: 'Widoczna na stronie', pol: 1, pom: 'Ukryta kategoria chowa też swoje projekty.' }], st)}
    </div>`;
    const ok = await okno({
      tytul: k ? 'Edytuj kategorię' : 'Nowa kategoria',
      szeroki: true,
      tresc,
      naStart: (o) =>
        podepnij(o, st, {
          naZmiane: (p) => {
            if (p === 'nazwa' && !slugRecznie) $('#k-slug', o).value = st.slug = zrobSlug(st.nazwa);
            if (p === 'slug') slugRecznie = !!st.slug;
          },
        }),
      przyciski: [
        { tekst: 'Anuluj' },
        {
          tekst: k ? 'Zapisz' : `${ikona('plus')}Dodaj kategorię`,
          klasa: 'btn-akc',
          glowny: true,
          akcja: async () => {
            const dane = { nazwa: st.nazwa, slug: zrobSlug(st.slug || st.nazwa), opis: st.opis, ikona: st.ikona, kolor: st.kolor, widoczna: st.widoczna };
            if (k) await zap(`admin/kategorie/${k.id}`, { metoda: 'PATCH', dane });
            else await zap('admin/kategorie', { metoda: 'POST', dane });
          },
        },
      ],
    });
    if (ok) {
      toast(k ? 'Kategoria zapisana' : 'Kategoria dodana 📁');
      await odswiez();
    }
  };

  w.addEventListener('click', async (e) => {
    if (e.target.closest('[data-nowa]')) return edytuj(null);
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault();
    const k = lista.find((x) => x.id === b.closest('.a-wiersz').dataset.id);
    try {
      if (b.dataset.k === 'edytuj') return await edytuj(k);
      if (b.dataset.k === 'widoczna') {
        await zap(`admin/kategorie/${k.id}`, { metoda: 'PATCH', dane: { widoczna: !k.widoczna } });
        toast(k.widoczna ? `„${k.nazwa}” schowana ze strony` : `„${k.nazwa}” znowu widoczna`);
        return await odswiez();
      }
      if (b.dataset.k === 'usun') {
        if (lista.length === 1) return toast('To ostatnia kategoria – dodaj inną, zanim ją usuniesz.', 'zle');
        if (k.ile) {
          const inne = lista.filter((x) => x.id !== k.id);
          const ok = await okno({
            tytul: `Usuń „${esc(k.nazwa)}”`,
            tresc: `<p style="margin-bottom:14px">W tej kategorii ${odm(k.ile, 'jest', 'są', 'jest')} <b>${k.ile} ${odm(k.ile, 'projekt', 'projekty', 'projektów')}</b>. Gdzie je przenieść?</p><div class="pole"><label for="k-cel">Przenieś projekty do</label><select class="wejscie" id="k-cel">${inne.map((x) => `<option value="${esc(x.slug)}">${esc(x.nazwa)}</option>`).join('')}</select></div>`,
            przyciski: [{ tekst: 'Anuluj' }, { tekst: 'Przenieś i usuń', klasa: 'btn-zle', glowny: true, akcja: (o) => zap(`admin/kategorie/${k.id}?przenies=${encodeURIComponent($('#k-cel', o).value)}`, { metoda: 'DELETE' }) }],
          });
          if (!ok) return;
        } else {
          if (!(await potwierdz(`Usunąć pustą kategorię <b>${esc(k.nazwa)}</b>?`))) return;
          await zap(`admin/kategorie/${k.id}`, { metoda: 'DELETE' });
        }
        toast('Kategoria usunięta');
        await odswiez();
      }
    } catch (err) {
      toast(err.message, 'zle');
    }
  });
}

// ───────── opinie ─────────
export async function widokOpinie(w) {
  w.innerHTML =
    naglowek({
      okr: ['Portfolio'],
      tytul: 'Opinie',
      opis: 'Opinie klientów pokazują się w przewijanym pasie na stronie głównej. Ukryte zostają tylko w panelu.',
      akcje: `<button class="btn btn-maly btn-akc" type="button" data-nowa>${ikona('plus')}Dodaj opinię</button>`,
    }) + ladowanie(3);
  const [{ lista: l }, projekty] = await Promise.all([zap('admin/opinie'), ma('portfolio') ? zap('admin/projekty').then((x) => x.lista) : Promise.resolve(null)]);
  let lista = l;
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}<div class="a-narzedzia"><span class="a-info-sort" data-info></span></div><div class="opinie-ed" data-lista></div>`;
  const el = $('[data-lista]', w);
  const nazwaProjektu = (slug) => projekty?.find((p) => p.slug === slug)?.tytul || slug;
  const rysuj = () => {
    const widoczne = lista.filter((o) => o.widoczna);
    const sr = widoczne.length ? widoczne.reduce((a, o) => a + o.ocena, 0) / widoczne.length : 0;
    $('[data-info]', w).innerHTML = lista.length ? `${ikona('star')}${widoczne.length} ${odm(widoczne.length, 'widoczna', 'widoczne', 'widocznych')} · średnia ${sr.toFixed(1).replace('.', ',')} / 5 · przeciągaj karty, żeby zmienić kolejność` : '';
    el.innerHTML = lista.length
      ? lista
          .map(
            (o) => `<article class="op-karta${o.widoczna ? '' : ' ukryty'}" data-id="${o.id}">
      <div class="gora-op">${gwiazdki(o.ocena)}${o.widoczna ? '' : `<span class="znacznik szary">${ikona('eye-off')}Ukryta</span>`}${o.przyklad ? '<span class="znacznik">Przykład</span>' : ''}${uchwyt()}</div>
      ${o.tytul ? `<h3>${esc(o.tytul)}</h3>` : ''}<p>${esc(o.tresc)}</p>
      <div class="autor-op"><span class="av">${o.avatar ? `<img src="${plikUrl(o.avatar)}" alt="" loading="lazy">` : esc(inicjalyZ(o.autor))}</span><div><b>${esc(o.autor)}</b><small>${esc(o.rola || 'Klient')}${o.projekt ? ` · ${esc(nazwaProjektu(o.projekt))}` : ''}</small></div></div>
      <div class="dol-op"><small style="color:var(--ciemny)">${data(o.utworzono, false)}</small><div class="akcje-w" style="display:flex"><button type="button" class="ikbtn${o.widoczna ? ' on' : ''}" data-o="widoczna" title="${o.widoczna ? 'Ukryj' : 'Pokaż'}" aria-label="Widoczność">${ikona(o.widoczna ? 'eye' : 'eye-off')}</button><button type="button" class="ikbtn" data-o="edytuj" title="Edytuj" aria-label="Edytuj">${ikona('edit')}</button><button type="button" class="ikbtn zle" data-o="usun" title="Usuń" aria-label="Usuń">${ikona('trash')}</button></div></div>
    </article>`,
          )
          .join('')
      : pusto('quote', 'Brak opinii', 'Wklej opinie od klientów (np. z Discorda) – z oceną, avatarem i projektem, którego dotyczą.', `<button class="btn btn-maly btn-akc" type="button" data-nowa>${ikona('plus')}Dodaj opinię</button>`);
  };
  rysuj();
  sortowanie(el, {
    element: '.op-karta',
    siatka: true,
    naZmiane: async (ids) => {
      try {
        await zap('admin/opinie/kolejnosc', { metoda: 'POST', dane: { ids } });
        lista = ids.map((id) => lista.find((o) => o.id === id));
        toast('Kolejność opinii zapisana');
      } catch (e) {
        toast(e.message, 'zle');
        rysuj();
      }
    },
  });

  const edytuj = async (o) => {
    const st = o ? { ...o } : { autor: '', rola: 'Klient', tytul: '', tresc: '', ocena: 5, avatar: '', projekt: '', widoczna: true };
    const opcjeProjektow = projekty ? projekty.map((p) => [p.slug, p.tytul]) : null;
    const tresc = `<div class="siatka-pol">
      ${pola(
        [
          { k: 'autor', l: 'Autor', max: 40, pol: 1, ph: 'np. Kuba z OverPlay' },
          { k: 'rola', l: 'Kim jest', max: 40, pol: 1, ph: 'np. Właściciel serwera' },
        ],
        st,
      )}
      <div class="pole"><span class="etyk">Ocena</span><div class="gwiazdki-wybor" role="radiogroup" aria-label="Ocena">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" id="oc-${n}" name="ocena" value="${n}" data-p="ocena" data-t="liczba"${st.ocena === n ? ' checked' : ''}><label for="oc-${n}" title="${n} / 5">${ikona('star')}<span class="ukryte">${n} na 5</span></label>`).join('')}</div></div>
      ${pola(
        [
          { k: 'tytul', l: 'Tytuł opinii', max: 60, opc: 1, ph: 'np. Sklep, który sprzedaje sam' },
          { k: 'tresc', typ: 'dlugi', l: 'Treść', max: 600, wiersze: 5, ph: 'Wklej opinię klienta…' },
          opcjeProjektow ? { k: 'projekt', typ: 'select', l: 'Dotyczy projektu', opcje: opcjeProjektow, pusta: '— żaden —', pol: 1 } : { k: 'projekt', l: 'Adres projektu (slug)', max: 60, pol: 1, opc: 1, mono: 1 },
          { k: 'widoczna', typ: 'bool', l: 'Widoczna na stronie', pol: 1 },
          { k: 'avatar', typ: 'obraz', l: 'Avatar', kwadrat: 1, rozm: 256, opc: 1 },
        ],
        st,
      )}
    </div>`;
    const wynik = await okno({
      tytul: o ? 'Edytuj opinię' : 'Nowa opinia',
      szeroki: true,
      tresc,
      naStart: (okn) => podepnij(okn, st),
      przyciski: [
        { tekst: 'Anuluj' },
        {
          tekst: o ? 'Zapisz' : `${ikona('plus')}Dodaj opinię`,
          klasa: 'btn-akc',
          glowny: true,
          akcja: async (okn) => {
            if (trwaWgrywanie(okn)) throw new Error('Poczekaj, aż avatar się wgra.');
            const dane = { autor: st.autor, rola: st.rola, tytul: st.tytul, tresc: st.tresc, ocena: st.ocena, avatar: st.avatar, projekt: st.projekt ? zrobSlug(st.projekt) : '', widoczna: st.widoczna };
            const { opinia } = o ? await zap(`admin/opinie/${o.id}`, { metoda: 'PATCH', dane }) : await zap('admin/opinie', { metoda: 'POST', dane });
            return opinia;
          },
        },
      ],
    });
    if (wynik?.id) {
      lista = o ? lista.map((x) => (x.id === wynik.id ? wynik : x)) : [wynik, ...lista];
      rysuj();
      toast(o ? 'Opinia zapisana' : 'Opinia dodana – dzięki niej łatwiej o kolejnych klientów ⭐');
    }
  };

  w.addEventListener('click', async (e) => {
    if (e.target.closest('[data-nowa]')) return edytuj(null);
    const b = e.target.closest('[data-o]');
    if (!b) return;
    const o = lista.find((x) => x.id === b.closest('.op-karta').dataset.id);
    try {
      if (b.dataset.o === 'edytuj') return await edytuj(o);
      if (b.dataset.o === 'widoczna') {
        const { opinia } = await zap(`admin/opinie/${o.id}`, { metoda: 'PATCH', dane: { widoczna: !o.widoczna } });
        lista = lista.map((x) => (x.id === o.id ? opinia : x));
        rysuj();
        return toast(opinia.widoczna ? 'Opinia znowu na stronie' : 'Opinia schowana');
      }
      if (b.dataset.o === 'usun' && (await potwierdz(`Usunąć opinię od <b>${esc(o.autor)}</b>?`))) {
        await zap(`admin/opinie/${o.id}`, { metoda: 'DELETE' });
        lista = lista.filter((x) => x.id !== o.id);
        rysuj();
        toast('Opinia usunięta');
      }
    } catch (err) {
      toast(err.message, 'zle');
    }
  });
}

// ───────── wiadomości ─────────
const ZAKLADKI = [
  { id: '', nazwa: 'Skrzynka', ikona: 'inbox' },
  { id: 'nowa', nazwa: 'Nowe', ikona: 'mail' },
  { id: 'odpisana', nazwa: 'Odpisane', ikona: 'check' },
  { id: 'archiwum', nazwa: 'Archiwum', ikona: 'box' },
];
const STATUS = { nowa: ['akc', 'Nowa'], przeczytana: ['', 'Przeczytana'], odpisana: ['ok', 'Odpisana'], archiwum: ['szary', 'Archiwum'] };

export async function widokWiadomosci(w, [otworzId]) {
  w.innerHTML = naglowek({ okr: ['Klienci'], tytul: 'Wiadomości', opis: 'Zapytania z formularza kontaktowego. Nowe przychodzą też na Discorda, jeśli ustawisz webhook w .env.' }) + ladowanie(4);
  let zakladka = '';
  let lista = [];
  let ile = {};
  let wybrana = otworzId || '';

  const wczytaj = async () => {
    const d = await zap(`admin/wiadomosci${zakladka ? `?status=${zakladka}` : ''}`);
    lista = d.lista;
    ile = d.ile || {};
    A.odswiezPlakietke?.(ile.nowa || 0);
  };
  await wczytaj();
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}<div class="a-zakladki" role="tablist" data-zakladki></div><div class="skrzynka" data-skrzynka><div class="lista-w" data-lista-w></div><section class="a-karta w-szczegoly" data-szczegoly aria-live="polite"></section></div>`;
  const skrzynka = $('[data-skrzynka]', w);

  const rysujZakladki = () => {
    const razem = Object.entries(ile).reduce((a, [k, v]) => a + (k === 'archiwum' ? 0 : v), 0);
    $('[data-zakladki]', w).innerHTML = ZAKLADKI.map((z) => `<button type="button" role="tab" aria-selected="${z.id === zakladka}" class="${z.id === zakladka ? 'on' : ''}" data-zakl="${z.id}">${ikona(z.ikona)}${z.nazwa}<small>${z.id ? ile[z.id] || 0 : razem}</small></button>`).join('');
  };
  const rysujListe = () => {
    $('[data-lista-w]', w).innerHTML = lista.length
      ? lista.map((m) => `<button type="button" class="w-el${m.id === wybrana ? ' on' : ''}" data-w="${m.id}"><div class="g">${m.status === 'nowa' ? '<i class="kropka" title="Nowa"></i>' : ''}<b>${esc(m.imie)}</b><time datetime="${m.utworzono}">${temu(m.utworzono)}</time></div><div class="u">${esc(m.usluga || 'Inne')}${m.budzet ? ` · ${esc(m.budzet)}` : ''}</div><p>${esc(m.tresc)}</p></button>`).join('')
      : pusto('inbox', zakladka === 'archiwum' ? 'Archiwum puste' : 'Tu nic nie ma', zakladka ? 'Zmień zakładkę, żeby zobaczyć inne wiadomości.' : 'Kiedy ktoś napisze przez formularz, wiadomość pojawi się tutaj.');
  };
  const rysujSzczegoly = () => {
    const m = lista.find((x) => x.id === wybrana);
    const sz = $('[data-szczegoly]', w);
    skrzynka.classList.toggle('szczegoly', !!m);
    if (!m) {
      sz.innerHTML = pusto('message', 'Wybierz wiadomość', 'Kliknij wiadomość z listy, żeby zobaczyć szczegóły, notatkę i szybkie akcje.');
      return;
    }
    const [kl, st] = STATUS[m.status] || ['', m.status];
    const temat = encodeURIComponent(`Re: ${m.usluga || 'zapytanie'} – kxnto™`);
    sz.innerHTML = `<button type="button" class="btn btn-maly btn-ghost w-wstecz" data-wstecz>${ikona('arrow-l')}Wszystkie wiadomości</button>
      <div class="naglowek-w"><span class="av">${esc(inicjalyZ(m.imie))}</span><div style="flex:1;min-width:0"><h2>${esc(m.imie)}</h2><small>${data(m.utworzono)} · ${temu(m.utworzono)}</small></div><span class="znacznik ${kl}">${st}</span></div>
      <div class="w-dane">
        ${m.email ? `<div><small>E-mail</small><span><a href="mailto:${esc(m.email)}?subject=${temat}">${esc(m.email)}</a><button type="button" data-kopiuj="${esc(m.email)}" title="Kopiuj" aria-label="Kopiuj e-mail">${ikona('copy')}</button></span></div>` : ''}
        ${m.discord ? `<div><small>Discord</small><span>${esc(m.discord)}<button type="button" data-kopiuj="${esc(m.discord)}" title="Kopiuj" aria-label="Kopiuj nick">${ikona('copy')}</button></span></div>` : ''}
        <div><small>Usługa</small><span>${esc(m.usluga || 'Inne')}</span></div>
        ${m.budzet ? `<div><small>Budżet</small><span>${esc(m.budzet)}</span></div>` : ''}
        ${m.termin ? `<div><small>Termin</small><span>${esc(m.termin)}</span></div>` : ''}
      </div>
      <div class="w-tresc">${esc(m.tresc)}</div>
      <div class="w-akcje">
        ${m.email ? `<a class="btn btn-maly btn-akc" href="mailto:${esc(m.email)}?subject=${temat}">${ikona('mail')}Odpisz mailem</a>` : ''}
        ${m.status !== 'odpisana' ? `<button type="button" class="btn btn-maly btn-ghost" data-st="odpisana">${ikona('check')}Oznacz jako odpisaną</button>` : `<button type="button" class="btn btn-maly btn-ghost" data-st="przeczytana">${ikona('rotate')}Cofnij „odpisana”</button>`}
        ${m.status !== 'nowa' ? `<button type="button" class="btn btn-maly btn-ghost" data-st="nowa">${ikona('mail')}Oznacz jako nową</button>` : ''}
        ${m.status !== 'archiwum' ? `<button type="button" class="btn btn-maly btn-ghost" data-st="archiwum">${ikona('box')}Archiwizuj</button>` : `<button type="button" class="btn btn-maly btn-ghost" data-st="przeczytana">${ikona('inbox')}Przywróć</button>`}
        <button type="button" class="btn btn-maly btn-zle" data-usun-w>${ikona('trash')}Usuń</button>
      </div>
      <div class="pole"><label for="w-notatka">Notatka <small>(widzi ją tylko ekipa)</small></label><textarea class="wejscie" id="w-notatka" maxlength="1000" rows="3" placeholder="np. wycena wysłana 12.03, czekam na odpowiedź">${esc(m.notatka || '')}</textarea><div class="stopka-pola"><span class="pom" data-notatka-stan></span><button type="button" class="btn btn-maly btn-ghost" data-notatka>${ikona('save')}Zapisz notatkę</button></div></div>`;
  };
  const rysuj = () => {
    rysujZakladki();
    rysujListe();
    rysujSzczegoly();
  };
  const zmienStatus = async (m, status, cicho = false) => {
    const { wiadomosc } = await zap(`admin/wiadomosci/${m.id}`, { metoda: 'PATCH', dane: { status } });
    ile[m.status] = Math.max(0, (ile[m.status] || 1) - 1);
    ile[status] = (ile[status] || 0) + 1;
    const pasuje = !zakladka ? status !== 'archiwum' : zakladka === status;
    lista = pasuje ? lista.map((x) => (x.id === m.id ? wiadomosc : x)) : lista.filter((x) => x.id !== m.id);
    if (!pasuje && !cicho) wybrana = '';
    A.odswiezPlakietke?.(ile.nowa || 0);
    rysuj();
    if (!cicho) toast({ odpisana: 'Oznaczono jako odpisaną ✅', archiwum: 'Przeniesiono do archiwum', nowa: 'Oznaczono jako nową', przeczytana: 'Gotowe' }[status]);
  };
  const otworz = async (id) => {
    wybrana = id;
    const m = lista.find((x) => x.id === id);
    rysujListe();
    rysujSzczegoly();
    if (matchMedia('(max-width: 980px)').matches) scrollTo({ top: 0 });
    if (m?.status === 'nowa') {
      try {
        await zmienStatus(m, 'przeczytana', true);
      } catch {}
    }
  };
  rysuj();
  if (wybrana) {
    if (!lista.some((x) => x.id === wybrana)) {
      zakladka = 'archiwum';
      await wczytaj();
      if (!lista.some((x) => x.id === wybrana)) {
        zakladka = '';
        wybrana = '';
        await wczytaj();
      }
    }
    if (wybrana) await otworz(wybrana);
    else rysuj();
  }

  w.addEventListener('click', async (e) => {
    const z = e.target.closest('[data-zakl]');
    if (z) {
      zakladka = z.dataset.zakl;
      wybrana = '';
      $('[data-lista-w]', w).innerHTML = ladowanie(4);
      try {
        await wczytaj();
      } catch (err) {
        toast(err.message, 'zle');
      }
      return rysuj();
    }
    const el = e.target.closest('[data-w]');
    if (el) return otworz(el.dataset.w);
    if (e.target.closest('[data-wstecz]')) {
      wybrana = '';
      return rysuj();
    }
    const kop = e.target.closest('[data-kopiuj]');
    if (kop) return kopiuj(kop.dataset.kopiuj);
    const m = lista.find((x) => x.id === wybrana);
    if (!m) return;
    try {
      const st = e.target.closest('[data-st]');
      if (st) return await zmienStatus(m, st.dataset.st);
      if (e.target.closest('[data-usun-w]')) {
        if (!(await potwierdz(`Usunąć wiadomość od <b>${esc(m.imie)}</b> na zawsze? Jeśli chcesz ją tylko schować – użyj archiwum.`))) return;
        await zap(`admin/wiadomosci/${m.id}`, { metoda: 'DELETE' });
        ile[m.status] = Math.max(0, (ile[m.status] || 1) - 1);
        lista = lista.filter((x) => x.id !== m.id);
        wybrana = '';
        A.odswiezPlakietke?.(ile.nowa || 0);
        rysuj();
        return toast('Wiadomość usunięta');
      }
      const nb = e.target.closest('[data-notatka]');
      if (nb) {
        przyciskLaduje(nb, true);
        try {
          const { wiadomosc } = await zap(`admin/wiadomosci/${m.id}`, { metoda: 'PATCH', dane: { notatka: $('#w-notatka', w).value } });
          lista = lista.map((x) => (x.id === m.id ? wiadomosc : x));
          $('[data-notatka-stan]', w).textContent = 'Zapisano ✓';
        } finally {
          przyciskLaduje(nb, false);
        }
      }
    } catch (err) {
      toast(err.message, 'zle');
    }
  });

}
