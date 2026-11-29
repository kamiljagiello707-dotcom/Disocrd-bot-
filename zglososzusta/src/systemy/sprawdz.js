// 🔍 SPRAWDŹ OSOBĘ – panel, formularz, prawy klik → Aplikacje, /sprawdz
// Wynik: werdykt, wiek konta, ocena ryzyka z powodami, zgłoszenia z bazy + szczegóły z dowodami.
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, err, li, k, bar, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { linkiZWiadomosci } = require('../core/pliki');
const baza = require('./baza');

const staty = store('statystyki', { sprawdzen: 0, dni: {} });
const dzis = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });

// „3 lata”, „5 miesięcy”, „12 dni”, „4 godziny”
function wiek(ms) {
  const d = ms / 86400000;
  if (d >= 365) {
    const n = Math.floor(d / 365);
    return `${n} ${u.plural(n, 'rok', 'lata', 'lat')}`;
  }
  if (d >= 30) {
    const n = Math.floor(d / 30);
    return `${n} ${u.plural(n, 'miesiąc', 'miesiące', 'miesięcy')}`;
  }
  if (d >= 1) {
    const n = Math.floor(d);
    return `${n} ${u.plural(n, 'dzień', 'dni', 'dni')}`;
  }
  const h = Math.max(1, Math.floor(ms / 3600000));
  return `${h} ${u.plural(h, 'godzina', 'godziny', 'godzin')}`;
}

// ── panel ──
function panelSprawdz() {
  const s = staty.data;
  return panel(C.main)
    .banner('sprawdz')
    .title('🔍', 'Sprawdź osobę')
    .sep()
    .q(
      li('🛡️', '**Zanim** komuś __zapłacisz__ – **sprawdź**, czy nie był __zgłaszany__ jako oszust!'),
      li('🔎', '**Szukaj** po __Discordzie__, **ID**, __nicku__, **linku** do Vinted / OLX, __numerze telefonu__ (BLIK) albo **numerze konta**.'),
    )
    .q(li('»', '**Kliknij** przycisk __poniżej__ albo kliknij **prawym** na osobę → __Aplikacje__ → **Sprawdź osobę**!'))
    .sep()
    .q(
      li('🗂️', `**Oszustów w bazie:** ${k(baza.aktywne().length)}`),
      li('📊', `**Sprawdzeń łącznie:** ${k(s.sprawdzen)} • __dzisiaj__ ${k(s.dni[dzis()] || 0)}`),
    )
    .sep()
    .row(btn('sp:open', 'Sprawdź osobę', '🔍'))
    .foot('Sprawdź Osobę');
}

// statystyki pod panelem – odświeżane najwyżej raz na minutę
let ostatnie = 0;
let timer = null;
function odswiezPanel() {
  if (timer) return;
  const run = () => {
    timer = null;
    ostatnie = Date.now();
    m.refreshPanel('sprawdz', panelSprawdz().edit()).catch(() => {});
  };
  timer = setTimeout(run, Math.max(1500, ostatnie + 60000 - Date.now()));
}
function policz() {
  staty.data.sprawdzen += 1;
  const d = dzis();
  staty.data.dni = { [d]: (staty.data.dni[d] || 0) + 1 }; // trzymamy tylko dzisiejszy dzień
  staty.save();
  odswiezPanel();
}

// ── ocena ryzyka konta ──
function ryzyko(user, member, trafienia) {
  const R = config.ryzyko;
  const powody = [];
  let s = 0;
  const pewne = trafienia.filter((t) => t.pewne).length;
  const mozliwe = trafienia.length - pewne;
  const wiekMs = Date.now() - user.createdTimestamp;
  const dni = wiekMs / 86400000;
  if (pewne) {
    s = 100;
    powody.push(`**Potwierdzone** zgłoszenia w __bazie__: ${k(pewne)}`);
  }
  if (dni < R.noweKontoDni) {
    s += 45;
    powody.push(`**Bardzo nowe** konto – założone __${wiek(wiekMs)} temu__`);
  } else if (dni < R.mlodeKontoDni) {
    s += 25;
    powody.push(`**Młode** konto – założone __${wiek(wiekMs)} temu__`);
  } else if (dni < 180) s += 8;
  if (!user.avatar) {
    s += 12;
    powody.push('**Brak** zdjęcia __profilowego__');
  }
  if (mozliwe) {
    s += 20;
    powody.push(`**Nick** pasuje do __zgłoszenia__ w bazie (${k(mozliwe)})`);
  }
  if (member?.joinedTimestamp && Date.now() - member.joinedTimestamp < 86400000) {
    s += 5;
    powody.push('**Dołączył(a)** na serwer w __ostatniej dobie__');
  }
  if (user.bot) powody.push('To jest **bot** – nie __osoba__');
  if (!powody.length) powody.push('**Nic** podejrzanego – konto wygląda __normalnie__');
  s = Math.min(100, s);
  return { s, powody, poziom: s >= 60 ? '🔴 Wysokie' : s >= 25 ? '🟡 Średnie' : '🟢 Niskie' };
}

function werdykt(trafienia, ry) {
  if (trafienia.some((t) => t.pewne)) return { emoji: '🚨', tekst: 'OSZUST', opis: '**nie** handluj z tą __osobą__!', kolor: C.danger };
  if (trafienia.length || (ry && ry.s >= 25)) return { emoji: '⚠️', tekst: 'Uważaj', opis: 'coś tu __nie gra__ – **zachowaj ostrożność**', kolor: C.warn };
  return { emoji: '✅', tekst: 'Brak zgłoszeń', opis: '**nie ma** tej osoby w naszej __bazie__', kolor: C.ok };
}

// ── karta wyniku ──
function kartaWyniku({ user, member, q, trafienia }) {
  const ry = user ? ryzyko(user, member, trafienia) : null;
  const w = werdykt(trafienia, ry);
  const P = panel(w.kolor).title('🔍', 'Wynik sprawdzenia').sep();
  if (user) {
    const zal = Math.floor(user.createdTimestamp / 1000);
    P.section(
      [
        li('👤', `**Osoba:** <@${user.id}> (${k(user.username)})`),
        li('🆔', `**ID:** ${k(user.id)}`),
        li('📅', `**Konto założone:** <t:${zal}:D> (${k(`${wiek(Date.now() - user.createdTimestamp)} temu`)})`),
        li('📥', member?.joinedTimestamp ? `**Na serwerze od:** <t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : `**Na serwerze:** ${k('nie ma')}`),
      ],
      user.displayAvatarURL({ size: 256, extension: 'png' }),
    );
  } else {
    const r = baza.rozpoznaj(q);
    P.q(li('🔎', `**Szukano:** ${k(q)}`), li(baza.TYPY[r.typ].emoji, `**Rozpoznano jako:** ${k(baza.TYPY[r.typ].nazwa)}`));
  }
  P.sep().q(
    li(w.emoji, `**Werdykt:** __${w.tekst}__ – ${w.opis}`),
    ry ? li('📊', `**Ryzyko:** ${k(`${bar(ry.s / 100)} ${ry.s}%`)} – **${ry.poziom}**`) : null,
    ry ? ry.powody.map((p) => li('»', p)) : null,
  );
  if (trafienia.length) {
    P.sep().q(
      li('🗂️', `**Zgłoszenia w bazie:** ${k(trafienia.length)}`),
      trafienia.slice(0, 4).flatMap((t) => [
        li('📋', `${k(`#${u.pad(t.wpis.num)}`)} • **Strata:** ${k(t.wpis.kwota || 'brak danych')} • <t:${t.wpis.at}:d>${t.pewne ? '' : ' • 🟡 __możliwe__ (po nicku)'}`),
        li('»', `_${u.clean(t.wpis.opis, 110).replace(/\n+/g, ' ')}${t.wpis.opis.length > 110 ? '…' : ''}_`),
      ]),
    );
  }
  P.sep().row(
    trafienia.length
      ? btn(
          `sp:det:${trafienia
            .slice(0, 3)
            .map((t) => t.wpis.num)
            .join(',')}`,
          'Szczegóły i dowody',
          '📋',
        )
      : null,
    btn('sp:open', 'Sprawdź kogoś innego', '🔁'),
  );
  return P.foot('Sprawdź Osobę');
}

// sprawdzenie osoby z Discorda
async function sprawdzUzytkownika(i, user) {
  await i.deferReply({ flags: EPH });
  const full = (await client.users.fetch(user.id, { force: true }).catch(() => null)) || user;
  const member = await i.guild?.members.fetch(user.id).catch(() => null);
  const trafienia = baza.szukaj({ userId: full.id, nicki: [full.username, full.globalName, member?.nickname] });
  policz();
  return i.editReply(kartaWyniku({ user: full, member, trafienia }).eph());
}

// sprawdzenie po tekście (ID, nick, link, telefon, konto, e-mail)
async function sprawdzTekst(i, q) {
  const r = baza.rozpoznaj(q);
  if (r.typ === 'id') {
    const user = await client.users.fetch(r.wartosc).catch(() => null);
    if (user) return sprawdzUzytkownika(i, user);
  }
  if (r.typ === 'nick' && r.wartosc.length < 3) return i.reply(err('Wpisz przynajmniej 3 znaki.'));
  policz();
  return i.reply(kartaWyniku({ q: q.trim().slice(0, 100), trafienia: baza.szukaj({ q }) }).eph());
}

const formularz = () =>
  f.modal(
    'sp:m',
    '🔍 Sprawdź osobę',
    f.osoba('Osoba z Discorda', 'osoba', { opis: 'Wybierz z listy – albo wpisz dane poniżej' }),
    f.pole('…albo ID / nick / link / telefon / nr konta', 'dane', { max: 200, wymagane: false, placeholder: 'np. vinted.pl/member/12345 albo 600 123 456' }),
  );

// szczegóły wpisów (każdy w osobnej ramce, z dowodami)
async function szczegoly(i, nums) {
  await i.deferReply({ flags: EPH });
  const wpisy = String(nums)
    .split(',')
    .map((n) => baza.db.data.wpisy[n])
    .filter((w) => w && !w.removed)
    .slice(0, 3);
  if (!wpisy.length) return i.editReply(err('Tych zgłoszeń już nie ma w bazie.'));
  const kontenery = [];
  for (const w of wpisy) {
    const urls = w.dowody ? await linkiZWiadomosci(client, w.dowody.channelId, w.dowody.messageId) : [];
    const P = panel(C.danger)
      .title('📋', `Zgłoszenie #${u.pad(w.num)}`)
      .sep()
      .q(baza.daneWpisu(w))
      .sep()
      .q(li('📝', '**Co zrobił(a):**'), u.clean(w.opis, 1000), w.kwota ? li('💸', `**Strata:** ${k(w.kwota)}`) : null, li('📅', `**Dodano:** <t:${w.at}:D>`));
    if (urls.length) P.sep().gallery(urls);
    P.foot(`Zgłoszenie #${u.pad(w.num)}`);
    kontenery.push(P.c);
  }
  return i.editReply({ components: kontenery, flags: EPH, allowedMentions: { parse: [] } });
}

module.exports = {
  id: 'sp',
  panelSprawdz,
  odswiezPanel,
  kartaWyniku,
  ryzyko,

  buttons: {
    open: (i) => i.showModal(formularz()),
    det: (i, nums) => szczegoly(i, nums),
  },
  modals: {
    m: (i) => {
      const user = f.wybranaOsoba(i, 'osoba');
      const q = f.tekst(i, 'dane');
      if (user) return sprawdzUzytkownika(i, user);
      if (!q) return i.reply(err('Wybierz osobę albo wpisz jej dane (ID, nick, link, telefon…).'));
      return sprawdzTekst(i, q);
    },
  },
  commands: {
    sprawdz: (i) => {
      const user = i.options.getUser('osoba');
      const q = i.options.getString('dane');
      if (user) return sprawdzUzytkownika(i, user);
      if (q) return sprawdzTekst(i, q);
      return i.showModal(formularz());
    },
    // prawy klik na osobę → Aplikacje → Sprawdź osobę
    'Sprawdź osobę': (i) => sprawdzUzytkownika(i, i.targetUser),
    panel: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('Panele wysyła administrator.'));
      await i.deferReply({ flags: EPH });
      const msg = await i.channel.send(panelSprawdz().msg()).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać panelu (${k(msg.message)}).`));
      m.savePanel('sprawdz', i.channel.id, msg.id);
      return i.editReply(
        panel(C.main)
          .title('✅', 'Panel wysłany')
          .sep()
          .q(li('✅', '**Panel** „Sprawdź osobę” jest już na __kanale__ – statystyki **odświeżają się same**.'))
          .foot('Panel')
          .eph(),
      );
    },
  },
};
