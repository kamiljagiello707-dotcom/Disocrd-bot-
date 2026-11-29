// 🗂️ BAZA OSZUSTÓW – wpisy (Discord, nicki, linki, telefony, konta, e-maile) + wyszukiwanie
// Na razie wpisy dodaje zespół (/baza dodaj). Później będą tu trafiać zatwierdzone zgłoszenia.
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, ok, err, info, li, k, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');

const db = store('baza', { counter: 0, wpisy: {} });
const aktywne = () => Object.values(db.data.wpisy).filter((w) => !w.removed);

const TYPY = {
  id: { emoji: '🆔', nazwa: 'ID Discord', pole: 'ids' },
  nick: { emoji: '👤', nazwa: 'nick', pole: 'nicks' },
  link: { emoji: '🔗', nazwa: 'link do profilu', pole: 'links' },
  telefon: { emoji: '📱', nazwa: 'numer telefonu', pole: 'phones' },
  konto: { emoji: '🏦', nazwa: 'numer konta', pole: 'accounts' },
  email: { emoji: '📧', nazwa: 'e-mail', pole: 'emails' },
};

const normLink = (s) =>
  String(s)
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');

// co ktoś wpisał: ID, link, telefon, konto, e-mail czy nick
function rozpoznaj(q) {
  const s = String(q || '').trim();
  const cyfry = s.replace(/\D/g, '');
  if (/^<@!?\d{17,20}>$/.test(s) || /^\d{17,20}$/.test(s)) return { typ: 'id', wartosc: cyfry };
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) return { typ: 'email', wartosc: s.toLowerCase() };
  if (/^(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)+\/\S*/i.test(s) || /(vinted|olx|allegro|facebook|instagram|tiktok|discord)\.[a-z]/i.test(s)) return { typ: 'link', wartosc: normLink(s) };
  if (/^(pl)?[\d\s-]+$/i.test(s) && cyfry.length === 26) return { typ: 'konto', wartosc: cyfry };
  if (/^[\d\s+()-]+$/.test(s) && cyfry.length >= 9 && cyfry.length <= 12) return { typ: 'telefon', wartosc: cyfry.slice(-9) };
  return { typ: 'nick', wartosc: s.toLowerCase().replace(/^@/, '') };
}

// „nick, link, telefon” → { ids: [], nicks: [], … }
function rozbierz(tekst) {
  const out = { ids: [], nicks: [], links: [], phones: [], accounts: [], emails: [] };
  for (const kawalek of String(tekst || '').split(/[,;\n]+/)) {
    if (!kawalek.trim()) continue;
    const r = rozpoznaj(kawalek);
    const pole = TYPY[r.typ].pole;
    if (r.wartosc && !out[pole].includes(r.wartosc)) out[pole].push(r.wartosc);
  }
  return out;
}

// szukanie: { userId, nicki: [], q } → [{ wpis, pewne, przez }]
function szukaj({ userId, nicki = [], q }) {
  const wyniki = new Map();
  const dodaj = (w, pewne, przez) => {
    const byl = wyniki.get(w.num);
    if (!byl || (pewne && !byl.pewne)) wyniki.set(w.num, { wpis: w, pewne, przez });
  };
  for (const w of aktywne()) {
    if (userId && w.ids.includes(userId)) dodaj(w, true, 'ID Discord');
    for (const n of nicki.filter(Boolean).map((x) => x.toLowerCase())) if (w.nicks.includes(n)) dodaj(w, false, 'nick');
    if (q) {
      const r = rozpoznaj(q);
      const v = r.wartosc;
      const lista = w[TYPY[r.typ].pole] || [];
      const traf =
        r.typ === 'nick'
          ? lista.some((n) => n === v || (v.length >= 4 && n.includes(v)))
          : r.typ === 'link'
            ? lista.some((l) => l === v || (v.length >= 8 && (l.includes(v) || v.includes(l))))
            : lista.includes(v);
      if (traf) dodaj(w, r.typ !== 'nick' || lista.includes(v), TYPY[r.typ].nazwa);
    }
  }
  return [...wyniki.values()].sort((a, b) => Number(b.pewne) - Number(a.pewne) || b.wpis.at - a.wpis.at);
}

// linie z danymi wpisu
const daneWpisu = (w) => [
  ...w.ids.map((x) => li('🆔', `**Discord:** <@${x}> (${k(x)})`)),
  w.nicks.length ? li('👤', `**Nick:** ${w.nicks.map(k).join(' ')}`) : null,
  ...w.links.map((x) => li('🔗', `**Profil:** ${k(x)}`)),
  ...w.phones.map((x) => li('📱', `**Telefon:** ${k(x.replace(/(\d{3})(?=\d)/g, '$1 '))}`)),
  ...w.accounts.map((x) => li('🏦', `**Konto:** ${k(`${x.slice(0, 2)} ${x.slice(2).replace(/(\d{4})(?=\d)/g, '$1 ')}`)}`)),
  ...w.emails.map((x) => li('📧', `**E-mail:** ${k(x)}`)),
];

const formularz = () =>
  f.modal(
    'bz:m',
    '🗂️ Dodaj oszusta do bazy',
    f.osoba('Osoba z Discorda (jeśli jest)', 'osoba'),
    f.pole('Dane oszusta', 'dane', {
      dlugie: true,
      max: 600,
      wymagane: false,
      placeholder: 'Nick, link do profilu Vinted/OLX, telefon, nr konta, e-mail – oddziel przecinkiem',
    }),
    f.pole('Co zrobił(a)?', 'opis', { dlugie: true, max: 1000, min: 10, placeholder: 'np. Sprzedawał AirPodsy na Vinted, wziął 150 zł BLIKiem i zablokował' }),
    f.pole('Kwota straty (opcjonalnie)', 'kwota', { max: 30, wymagane: false, placeholder: 'np. 150 zł' }),
    f.zdjecia('Dowody (opcjonalnie)', 'dowody', { max: 6, opis: 'Screeny rozmowy, przelewu, profilu' }),
  );

module.exports = {
  id: 'bz',
  db,
  aktywne,
  rozpoznaj,
  szukaj,
  daneWpisu,
  TYPY,

  modals: {
    m: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Do bazy dodaje tylko zespół.'));
      await i.deferReply({ flags: EPH });
      const osoba = f.wybranaOsoba(i, 'osoba');
      const d = rozbierz(f.tekst(i, 'dane'));
      if (osoba) {
        if (!d.ids.includes(osoba.id)) d.ids.unshift(osoba.id);
        for (const n of [osoba.username, osoba.globalName].filter(Boolean).map((x) => x.toLowerCase())) if (!d.nicks.includes(n)) d.nicks.push(n);
      }
      if (!Object.values(d).some((x) => x.length)) return i.editReply(err('Wybierz osobę albo wpisz jej dane (nick, link, telefon…).'));
      const num = db.data.counter + 1;
      const w = { num, ...d, opis: f.tekst(i, 'opis'), kwota: f.tekst(i, 'kwota'), by: i.user.id, at: u.now() };
      const { files } = await pobierzZdjecia(przeslane(i, 'dowody'), `dowod-${num}`, i.guild);
      if (files.length) {
        const ch = await m.prywatnyKanal(i.guild, 'dowody', '📁︲dowody').catch(() => null);
        const msg = ch && (await ch.send({ content: `🗂️ Dowody do wpisu #${u.pad(num)}`, files, allowedMentions: { parse: [] } }).catch(() => null));
        if (msg) w.dowody = { channelId: ch.id, messageId: msg.id, ile: files.length };
      }
      db.data.counter = num;
      db.data.wpisy[num] = w;
      db.save();
      require('./sprawdz').odswiezPanel();
      console.log(`🗂️ Baza: wpis #${u.pad(num)} (${i.user.username})`);
      return i.editReply(
        panel(C.main)
          .title('🗂️', `Wpis #${u.pad(num)} dodany`)
          .sep()
          .q(li('✅', '**Oszust** jest już w __bazie__ – wyskoczy przy **sprawdzaniu**.'), daneWpisu(w), w.dowody ? li('📎', `**Dowody:** ${k(`${w.dowody.ile} zdj.`)}`) : null)
          .foot('Baza')
          .eph(),
      );
    },
  },

  commands: {
    baza: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Bazę obsługuje tylko zespół.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') return i.showModal(formularz());
      if (sub === 'usun') {
        const w = db.data.wpisy[i.options.getInteger('numer')];
        if (!w || w.removed) return i.reply(err('Nie ma wpisu o takim numerze.'));
        w.removed = true;
        w.removedBy = i.user.id;
        db.save();
        require('./sprawdz').odswiezPanel();
        return i.reply(ok(`Usunięto wpis ${k(`#${u.pad(w.num)}`)} z bazy.`));
      }
      if (sub === 'lista') {
        const lista = aktywne().sort((a, b) => b.at - a.at);
        if (!lista.length) return i.reply(info('Baza jest pusta – dodaj pierwszy wpis komendą `/baza dodaj`.', 'Baza'));
        return i.reply(
          panel(C.main)
            .title('🗂️', 'Baza oszustów')
            .sep()
            .q(
              li('📊', `**Wpisów w bazie:** ${k(lista.length)}`),
              lista.slice(0, 15).map((w) => li('📋', `${k(`#${u.pad(w.num)}`)} ${w.ids[0] ? `<@${w.ids[0]}>` : k(w.nicks[0] || w.links[0] || w.phones[0] || '—')} • <t:${w.at}:d>${w.kwota ? ` • ${k(w.kwota)}` : ''}`)),
              lista.length > 15 ? `-# …i jeszcze ${lista.length - 15}` : null,
            )
            .foot('Baza')
            .eph(),
        );
      }
      return null;
    },
  },
};
