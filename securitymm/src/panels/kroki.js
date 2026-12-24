// 🛡️ SecurityMm™︲KARTY KROKÓW TRANSAKCJI: na tickecie zawsze wisi jedna aktualna karta (na samym dole, z pingiem osoby, która ma ruch),
// a po wykonanym kroku zostaje z niej jedna szara linijka. Tu są wszystkie teksty – logika jest w modules/deals.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const T = require('../services/transakcje.js');
const paydata = require('../services/paydata.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const D = config.deals;
const H = 60 * 60 * 1000;
const c = (gr) => ui.code(ui.zl(gr));
const at = (id) => `<@${id}>`;
const nazwa = (guild, id) => ui.tnij((guild.members.cache.get(id)?.displayName || guild.client.users.cache.get(id)?.username || 'Strona').replace(/\s*\[[^\]]*\]\s*$/, ''), 24);

// karty z tej samej grupy podmieniają się w miejscu (to dalej ruch tej samej osoby), reszta to nowa wiadomość
const GRUPA = { 'pay:method': 'pay', 'pay:data': 'pay' };
const grupa = (klucz) => GRUPA[klucz] || klucz;

// karta = nagłówek, zdania w cytatach, wiersze danych, szare wezwanie, przyciski, baner, ping nad ramką
// d = transakcja: po pierwszym przypomnieniu karta mówi też, do kiedy trzeba wykonać krok
function karta(title, { zdania = [], wiersze = [], cta, rows = [], banner, ping = [], role = [], miniatura, emoji, d }) {
  const doKiedy = d?.reminders ? T.termin(d) : null;
  const dol = [cta ? ui.cta(cta) : '', doKiedy ? ui.cta(`**Bez** tego kroku transakcja anuluje się __sama__ ${ui.ts(doKiedy)}.`, e('zegar')) : ''].filter(Boolean).join('\n');
  const gora = zdania.filter(Boolean).join('\n\n');
  const reszta = [wiersze.filter(Boolean).join('\n'), dol].filter(Boolean).join('\n\n');
  const users = [...new Set(ping.filter(Boolean))];
  const roles = role.filter(Boolean);
  return ui.panel({
    title,
    emoji,
    // obok awatara stoi samo zdanie – kwota, dane i tytuł przelewu mają całą szerokość, więc na telefonie się nie łamią
    blocks: miniatura ? [{ text: gora, thumbnail: miniatura }, reszta].filter(Boolean) : [[gora, reszta].filter(Boolean).join('\n\n')],
    rows,
    banner,
    top: [...roles.map((r) => `<@&${r}>`), ...users.map(at)].join(' ') || undefined,
    mentions: { users, roles },
  });
}
const problem = () => ui.button('mm:problem', 'Zgłoś Problem', e('uwaga'), 'red');
// ile zniknie za chwilę: ticket po zakończonej transakcji
const zamkniecie = (d) => ui.ts((d.doneAt.getTime() + D.closeAfterMin * 60 * 1000) / 1000);
// metody, którymi da się wpłacić temu middlemanowi: ma zapisane dane albo wystarczy kod (PSC). Kto nie ma jeszcze żadnych danych, tego najpierw
// o nie prosimy ([] = karta czeka na middlemana) – inaczej kupujący zobaczyłby samo PSC z dopłatą.
async function metodyWplaty(d) {
  const dane = await paydata.wplaty.pobierz(d.guildId, d.mmId);
  const metody = ustawienia.wlaczone(d.guildId);
  if (!dane && metody.some((m) => !m.code)) return [];
  return metody.filter((m) => m.code || dane?.[paydata.dlaMetody(m.id)?.id]);
}
const kwotaMetody = (d, m) => d.payInGr + ustawienia.doplata(d.payInGr, m);

const KARTY = {
  partner: (guild, d) =>
    karta('Druga Strona', {
      d,
      zdania: [ui.quote(d.inviteCode ? '**Druga strona** trafi tutaj sama - wystarczy, że wejdzie z __Twojego linku__.' : '**Wskaż** drugą stronę transakcji, a od razu ją tutaj __dodamy__.', e('link'))],
      wiersze: [d.inviteCode ? `\`\`\`https://discord.gg/${d.inviteCode}\`\`\`` : ''],
      cta: d.inviteCode ? '**Jest** już na serwerze? **Kliknij** przycisk __**poniżej**__ i ją wskaż!' : '**Kliknij** przycisk __**poniżej**__!',
      rows: [ui.buttons(ui.button('mm:partner', 'Wskaż Drugą Stronę', e('dodajOsobe')))],
      ping: [d.authorId],
    }),

  terms: (guild, d) =>
    karta('Warunki Transakcji', {
      d,
      zdania: [ui.quote('**Sprawdźcie** dane transakcji. Akceptacja __obu stron__ oznacza **zgodę** na te warunki.', e('warunki'))],
      wiersze: [
        ...(d.kind === 'mm'
          ? [ui.row('Kupujący Wpłaca', c(d.payInGr), e('karta')), ui.row('Sprzedający Otrzymuje', c(d.payOutGr), e('wyplata'))]
          : [ui.row(`${nazwa(guild, d.buyerId)} Oddaje`, ui.code(d.item), e('paczka')), ui.row(`${nazwa(guild, d.sellerId)} Oddaje`, ui.code(d.item2), e('paczka'))]),
        d.accepted.length ? ui.row('Zaakceptowane', d.accepted.map(at).join(' '), e('tak')) : '',
      ],
      cta: '**Wszystko** się zgadza? **Kliknijcie** przycisk __**poniżej**__!',
      rows: [ui.buttons(ui.button('mm:accept', `Akceptuję Warunki (${d.accepted.length}/2)`, e('tak'), 'green'), ui.button('mm:edit', 'Zmień Warunki', e('olowek')), ui.button('mm:reject', 'Odrzucam', e('nie'), 'red'))],
      banner: 'terms',
      ping: T.strony(d).filter((x) => !d.accepted.includes(x)),
    }),

  claim: (guild, d) =>
    karta('Szukamy Middlemana', {
      zdania: [ui.quote('**Warunki** są przyjęte. **Middleman** dołączy do Was __za chwilę__.', e('lupa'))],
      cta: '**Nie wysyłajcie** żadnych środków, dopóki middleman nie przejmie __tego ticketa__!',
      ping: T.strony(d),
    }),

  'pay:method': async (guild, d) => {
    const mm = await guild.client.users.fetch(d.mmId).catch(() => null);
    const metody = await metodyWplaty(d);
    if (!metody.length)
      return karta('Wpłata', {
        zdania: [ui.quote(`${at(d.mmId)} **uzupełnij** swoje dane do wpłat - pojawią się tutaj __od razu__.`, e('karta'))],
        cta: '**Kliknij** przycisk __**poniżej**__!',
        rows: [ui.buttons(ui.button('mm:mydata', 'Uzupełnij Dane', e('olowek')))],
        banner: 'pay',
        ping: [d.mmId],
      });
    return karta('Wpłata', {
      d,
      zdania: [ui.quote(`**Transakcję** prowadzi ${at(d.mmId)} - nasz __zweryfikowany__ **middleman**.`, e('middleman'))],
      cta: `**Wybierz**, jak chcesz wpłacić ${d.kind === 'swap' ? '__prowizję__' : '__środki__'}, z menu **poniżej**!`,
      rows: [ui.select('mm:method', 'Wybierz metodę płatności...', metody.map((m) => ({ label: kwotaMetody(d, m) === d.payInGr ? m.name : `${m.name} (${ui.zl(kwotaMetody(d, m))})`, value: m.id, emoji: e(m.emoji) })))],
      banner: 'pay',
      ping: [T.platnik(d)],
      miniatura: mm?.displayAvatarURL?.({ size: 256 }),
    });
  },

  'pay:data': async (guild, d) => {
    const mm = await guild.client.users.fetch(d.mmId).catch(() => null);
    const m = ustawienia.metoda(d.guildId, d.method);
    return karta(d.payMissed ? 'Wpłata Nie Dotarła' : 'Wpłata', {
      d,
      zdania: [ui.quote(d.payMissed ? '**Middleman** nie widzi jeszcze Twojej wpłaty. **Sprawdź** jej status i __zgłoś ją ponownie__.' : `**Transakcję** prowadzi ${at(d.mmId)} - nasz __zweryfikowany__ **middleman**.`, e(d.payMissed ? 'uwaga' : 'middleman'))],
      wiersze: [
        ui.row('Kwota Wpłaty', c(T.doWplaty(d)), e('pieniadze')),
        m?.code ? ui.row('Metoda', ui.code(m.name), e(m.emoji)) : ui.row(d.pay.name, ui.code(d.pay.value), e(m?.emoji || 'karta')),
        m?.code ? '' : ui.row('Tytuł Przelewu', ui.code(d.code), e('hashtag')),
      ],
      cta: m?.code ? '**Kliknij** przycisk __**poniżej**__ i wpisz kod - zobaczy go **tylko** middleman!' : '**Wpłacaj** tylko na dane z __tego ticketa__, a po wpłacie **kliknij** przycisk!',
      rows: [ui.buttons(ui.button('mm:paid', m?.code ? 'Wpisz Kod' : 'Wysłano Płatność', e(m?.code ? 'klucz' : 'tak'), 'green'), ui.button('mm:methodNo', 'Zmień Metodę', e('przelacz')))],
      banner: 'pay',
      ping: [T.platnik(d)],
      miniatura: mm?.displayAvatarURL?.({ size: 256 }),
    });
  },

  'pay:check': (guild, d) => {
    const m = ustawienia.metoda(d.guildId, d.method);
    return karta('Wpłata Do Potwierdzenia', {
      zdania: [ui.quote(`**Wpłata** ${c(T.doWplaty(d))} przez ${ui.code(m?.name || d.method)} czeka na __sprawdzenie__.`, e('klepsydra'))],
      cta: `${at(d.mmId)} **potwierdź** ją dopiero, gdy środki są na __Twoim koncie__!`,
      rows: [ui.buttons(ui.button('mm:got', d.kind === 'swap' ? 'Wpłata Jest' : 'Środki Zabezpieczone', e('depozyt'), 'green'), d.payCode ? ui.button('mm:show', 'Pokaż Kod', e('oko')) : null, ui.button('mm:notgot', 'Nie Widzę Wpłaty', e('nie'), 'red'))],
      ping: [d.mmId],
    });
  },

  deposit: (guild, d) =>
    karta('Środki Zabezpieczone', {
      zdania: [
        ui.quote(`**Middleman** ma już ${c(d.payInGr)}. Środki są __bezpieczne__.`, e('depozyt')),
        ui.quote(`${at(d.sellerId)} **przekaż** teraz przedmiot __kupującemu__.`, e('paczka')),
        ui.quote(`${at(d.buyerId)} **sprawdź** go dokładnie i dopiero wtedy potwierdź __odbiór__.`, e('lupa')),
      ],
      rows: [ui.buttons(ui.button('mm:received', 'Potwierdzam Odbiór', e('tak'), 'green'), problem())],
      banner: 'deposit',
      ping: T.strony(d),
    }),

  'payout:data': (guild, d) =>
    karta('Wypłata', {
      zdania: [ui.quote(`${d.decidedBy ? '**Administracja** przyznaje Ci środki.' : '**Kupujący** potwierdza odbiór.'} Na __Twoją wypłatę__ czeka ${c(d.payOutGr)}.`, e('wyplata'))],
      cta: '**Kliknij** przycisk __**poniżej**__ i podaj dane - zobaczy je **tylko** middleman!',
      rows: [ui.buttons(ui.button('mm:payout', 'Podaj Dane Do Wypłaty', e('karta')))],
      banner: 'payout',
      ping: [d.sellerId],
    }),
  'payout:send': (guild, d) =>
    karta('Wypłata', {
      zdania: [ui.quote(`${at(d.mmId)} **wyślij** ${c(d.payOutGr)} przez ${ui.code(d.payout.name)} dla ${at(d.sellerId)}.`, e('wyplata'))],
      cta: '**Kliknij** __Pokaż Dane__, a po przelewie potwierdź **wysłanie**!',
      rows: [ui.buttons(ui.button('mm:sent', 'Wypłata Wysłana', e('tak'), 'green'), ui.button('mm:show', 'Pokaż Dane', e('oko')), ui.button('mm:payout', 'Zmień Dane', e('olowek')))],
      banner: 'payout',
      ping: [d.mmId],
    }),
  sent: (guild, d) =>
    karta('Wypłata W Drodze', {
      zdania: [ui.quote(`**Wypłata** ${c(d.payOutGr)} została __wysłana__.`, e('wyplata'))],
      cta: `**Potwierdź**, gdy środki dotrą! Bez zgłoszenia transakcja zakończy się __sama__ ${ui.ts((d.stageAt.getTime() + D.confirmH * H) / 1000)}.`,
      rows: [ui.buttons(ui.button('mm:paidout', 'Otrzymano Wypłatę', e('tak'), 'green'), problem())],
      banner: 'payout',
      ping: [d.sellerId],
    }),

  collect: (guild, d) => {
    const mam = (id) => d.collected.includes(id);
    return karta('Przekazanie Przedmiotów', {
      zdania: [ui.quote(`**Przekażcie** swoje przedmioty middlemanowi ${at(d.mmId)}.`, e('paczka'))],
      wiersze: T.strony(d).filter(mam).map((id) => ui.wpis(ui.code(id === d.buyerId ? d.item : d.item2), `od ${at(id)} - zabezpieczone`, e('depozyt'))),
      cta: `${at(d.mmId)} **potwierdź** każdy odebrany przedmiot __przyciskiem__!`,
      rows: [ui.buttons(...T.strony(d).map((id) => ui.button(`mm:item:${id}`, `Mam Od ${nazwa(guild, id)}`, e('tak'), 'green', mam(id))), problem())],
      ping: [...T.strony(d).filter((x) => !mam(x)), d.mmId],
    });
  },
  deliver: (guild, d) =>
    karta('Przedmioty Zabezpieczone', {
      zdania: [ui.quote(`**Middleman** ma już oba przedmioty i przekazuje je __właściwym stronom__.`, e('depozyt'))],
      wiersze: [d.received.length ? ui.row('Odebrane', d.received.map(at).join(' '), e('tak')) : ''],
      cta: '**Potwierdźcie** odbiór, gdy przedmiot będzie już __u Was__!',
      rows: [ui.buttons(ui.button('mm:received', `Potwierdzam Odbiór (${d.received.length}/2)`, e('tak'), 'green'), problem())],
      ping: T.strony(d).filter((x) => !d.received.includes(x)),
    }),

  dispute: (guild, d) => {
    const przedWplata = d.stage === 'pay';
    return karta('Spór', {
      zdania: [ui.quote(`${at(d.dispute.by)} **zgłasza problem**. Transakcja jest __wstrzymana__ do decyzji **administracji**.`, e('waga'))],
      wiersze: [ui.row('Powód', ui.code(d.dispute.reason), e('info'))],
      cta: '**Dodajcie** dowody na tym tickecie - to przyspieszy __decyzję__!',
      rows: [
        ui.buttons(
          ui.button('mm:dec:resume', 'Wznów Transakcję', e('start'), 'green'),
          d.kind === 'swap' || przedWplata ? null : ui.button('mm:dec:seller', 'Wypłać Sprzedającemu', e('wyplata')),
          przedWplata ? ui.button('mm:dec:cancel', 'Anuluj Transakcję', e('nie'), 'red') : ui.button('mm:dec:buyer', d.kind === 'swap' ? 'Zwróć Przedmioty' : 'Zwróć Kupującemu', e('zwrot')),
        ),
      ],
      banner: 'dispute',
      ping: [...T.strony(d), d.mmId],
      role: [ids.roleId(guild.id, 'admin')],
    });
  },

  'refund:data': (guild, d) =>
    karta('Zwrot', {
      zdania: [ui.quote(`**Transakcja** kończy się zwrotem. Wraca do Ciebie ${c(T.doWplaty(d))}.`, e('zwrot'))],
      cta: '**Kliknij** przycisk __**poniżej**__ i podaj dane - zobaczy je **tylko** middleman!',
      rows: [ui.buttons(ui.button('mm:payout', 'Podaj Dane Do Zwrotu', e('karta')))],
      banner: 'refund',
      ping: [d.buyerId],
    }),
  'refund:send': (guild, d) =>
    karta('Zwrot', {
      zdania: [ui.quote(`${at(d.mmId)} **wyślij** ${c(T.doWplaty(d))} przez ${ui.code(d.payout.name)} dla ${at(d.buyerId)}.`, e('zwrot'))],
      cta: '**Kliknij** __Pokaż Dane__, a po przelewie potwierdź **wysłanie**!',
      rows: [ui.buttons(ui.button('mm:sent', 'Zwrot Wysłany', e('tak'), 'green'), ui.button('mm:show', 'Pokaż Dane', e('oko')), ui.button('mm:payout', 'Zmień Dane', e('olowek')))],
      banner: 'refund',
      ping: [d.mmId],
    }),
  'refund:items': (guild, d) =>
    karta('Zwrot', {
      zdania: [ui.quote(`${at(d.mmId)} **zwróć** przedmioty ich __właścicielom__.`, e('zwrot'))],
      wiersze: [
        ...T.strony(d).filter((x) => d.collected.includes(x)).map((id) => ui.row(nazwa(guild, id), ui.code(id === d.buyerId ? d.item : d.item2), e('paczka'))),
        d.payInGr && d.depositAt ? ui.row('Prowizja Dla', `${at(T.platnik(d))} ${c(T.doWplaty(d))}`, e('pieniadze')) : '',
      ],
      cta: '**Kliknij** przycisk __**poniżej**__, gdy wszystko **wróci** do stron!',
      rows: [ui.buttons(ui.button('mm:returned', 'Wszystko Zwrócone', e('tak'), 'green'))],
      banner: 'refund',
      ping: [d.mmId],
    }),
  refundSent: (guild, d) =>
    karta('Zwrot W Drodze', {
      zdania: [ui.quote(`**Zwrot** ${c(T.doWplaty(d))} został __wysłany__.`, e('zwrot'))],
      cta: `**Potwierdź**, gdy środki dotrą! Bez zgłoszenia zwrot zakończy się __sam__ ${ui.ts((d.stageAt.getTime() + D.confirmH * H) / 1000)}.`,
      rows: [ui.buttons(ui.button('mm:paidout', 'Otrzymano Zwrot', e('tak'), 'green'), problem())],
      banner: 'refund',
      ping: [d.buyerId],
    }),

  done: (guild, d) =>
    karta('Transakcja Zakończona', {
      zdania: [ui.quote('**Transakcja** zakończona __pomyślnie__. Dziękujemy za **zaufanie**!', e('konfetti'))],
      cta: d.decidedBy ? `**Ticket** zamknie się __sam__ ${zamkniecie(d)}.` : `**Oceńcie** middlemana przyciskiem __**poniżej**__ - ticket zamknie się ${zamkniecie(d)}.`,
      rows: d.decidedBy ? [] : [ui.buttons(ui.button(`lc:rate:${d.code}`, 'Wystaw Ocenę', e('gwiazda')))],
      banner: 'done',
      ping: T.strony(d),
    }),
  refunded: (guild, d) =>
    karta('Zwrot Zakończony', {
      zdania: [ui.quote(`**Zwrot** został __zakończony__. Ticket zamknie się ${zamkniecie(d)}.`, e('tak'))],
      ping: T.strony(d),
    }),
  cancelled: (guild, d) =>
    karta('Transakcja Anulowana', {
      zdania: [ui.quote(`**Transakcja** została __anulowana__. Ticket zamknie się ${zamkniecie(d)}.`, e('nie'))],
      wiersze: [d.endReason ? ui.row('Powód', ui.code(d.endReason), e('info')) : ''],
      ping: T.strony(d),
    }),
};

// co zostaje z karty po wykonanym kroku: jedna linijka albo nic (null = karta znika)
const teraz = () => ui.ts(ui.now(), 't');
const SLADY = {
  partner: (d) => (d.stage === 'cancelled' ? null : ['link', `${at(T.drugaStrona(d, d.authorId))} **dołącza** do transakcji`]),
  terms: (d) => (d.stage === 'cancelled' ? null : ['warunki', '**Warunki** zaakceptowane przez __obie strony__']),
  claim: (d) => (d.mmId ? ['middleman', `**Transakcję** prowadzi ${at(d.mmId)}`] : null),
  pay: (d) => (d.paidClaimAt || T.maSrodki(d) ? ['karta', '**Wpłata** została __wysłana__'] : null),
  'pay:check': (d) => (d.payMissed ? ['nie', '**Wpłata** jeszcze __nie dotarła__'] : d.depositAt ? ['depozyt', '**Wpłata** potwierdzona przez __middlemana__'] : null),
  deposit: (d) => (['payout', 'sent', 'done'].includes(d.stage) && !d.decidedBy ? ['paczka', '**Odbiór** potwierdzony przez __kupującego__'] : null),
  collect: (d) => (d.stage === 'deliver' || d.stage === 'done' ? ['depozyt', '**Przedmioty** są już u __middlemana__'] : null),
  deliver: (d) => (d.stage === 'done' ? ['paczka', '**Odbiór** potwierdzony przez __obie strony__'] : null),
  'payout:send': (d) => (d.stage === 'sent' || d.stage === 'done' ? ['wyplata', '**Wypłata** została __wysłana__'] : null),
  sent: (d) => (d.stage === 'done' ? ['tak', d.auto ? '**Czas** na zgłoszenie problemu __minął__' : '**Wypłata** odebrana przez __sprzedającego__'] : null),
  dispute: (d) => ['waga', d.stage === 'refund' ? '**Spór** zakończony __zwrotem__' : d.stage === 'cancelled' ? '**Spór** zakończony __anulowaniem__ transakcji' : d.decidedBy ? '**Spór** zakończony __wypłatą__ dla sprzedającego' : '**Spór** zakończony - transakcja __trwa dalej__'],
  'refund:send': (d) => (d.stage === 'refundSent' || d.stage === 'refunded' ? ['zwrot', '**Zwrot** został __wysłany__'] : null),
  'refund:items': (d) => (d.stage === 'refunded' ? ['zwrot', '**Przedmioty** wróciły do __właścicieli__'] : null),
  refundSent: (d) => (d.stage === 'refunded' ? ['tak', d.auto ? '**Czas** na zgłoszenie problemu __minął__' : '**Zwrot** odebrany przez __kupującego__'] : null),
};
function slad(klucz, d) {
  const w = SLADY[grupa(klucz)]?.(d);
  if (!w) return null;
  const powod = klucz === 'dispute' && d.decision ? ` (${ui.code(d.decision)})` : ''; // uzasadnienie decyzji administracji
  return ui.slad(`${w[1]}${powod} - ${teraz()}`, e(w[0]));
}
const pokaz = (guild, d) => KARTY[T.krok(d)](guild, d);

module.exports = { pokaz, slad, grupa, metodyWplaty, nazwa };
