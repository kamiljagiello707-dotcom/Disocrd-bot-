// 🔮 Aurabot︲Panel Bota (p:…): wybierz funkcję → opisz ją AI → podgląd → „Postaw”. Każda zmiana ma swój wpis do cofnięcia.
const { ChannelType, MessageFlags } = require('./lib.js');
const { Szkic } = require('./db/modele.js');
const serwery = require('./serwery.js');
const kanaly = require('./kanaly.js');
const silnik = require('./moduly.js');
const buduj = require('./design/buduj.js');
const emotki = require('./style/emotki.js');
const { wlaczone } = require('./ai/klient.js');
const { poKolei, zajete } = require('./kolejka.js');

// ───────────── pomocnicze: wszystko dzieje się w jednej prywatnej wiadomości ─────────────
const prywatna = (i) => Boolean(i.message?.flags?.has(MessageFlags.Ephemeral));
const pokaz = (c, i, p) => {
  if (i.deferred || i.replied) return i.editReply(c.ui.forReply(p));
  return prywatna(i) ? i.update(c.ui.forReply(p)) : i.reply({ ...p, flags: c.ui.EPH });
};
const czekaj = (c, i, t) => pokaz(c, i, c.ui.notice(t, 'info', { title: 'Chwilka' }));
// czego brakuje botowi, żeby stawiać kanały i role
function braki(c) {
  const l = kanaly.brakuje(c.guild);
  return l.length ? c.ui.panel({ title: 'Uwaga', color: c.ui.KOLORY.err, ephemeral: true, blocks: [c.ui.quote('**Brakuje mi** kilku __uprawnień__, żeby to postawić:', c.ui.e('nie')), l.map((x) => c.ui.li(x)).join('\n'), c.ui.cta('**Włącz** je mojej roli: Ustawienia serwera → __Role__ → Aurabot!')] }) : null;
}
const POWOD = {
  limit: '**AI** na dziś już __odpoczywa__, więc to **gotowy wzór**.', tlok: '**AI** ma teraz __tłok__, więc to **gotowy wzór**.', odmowa: '**AI** nie chce tego __napisać__. Opisz to **inaczej** - na razie masz **gotowy wzór**.',
  dlugie: '**Za dużo** naraz! Opisz to __krócej__ - na razie masz **gotowy wzór**.', siec: '**AI** się __nie odezwało__, więc to **gotowy wzór**.', blad: '**AI** się __pogubiło__, więc to **gotowy wzór**.',
};
const powodPoprawki = { ...Object.fromEntries(Object.entries(POWOD).map(([k, t]) => [k, t.replace(/,? więc to \*\*gotowy wzór\*\*\.| - na razie masz \*\*gotowy wzór\*\*\./, '. Podgląd zostaje **bez zmian**.').replace('..', '.')])), klucz: '**Poprawki** z AI są teraz __wyłączone__. Zmień to przyciskiem **Popraw Ręcznie**!' };

// ───────────── Panel Bota ─────────────
const DZIALY = [['pomoc', 'Pomoc I Zakupy', ['pomoc', 'zakupy']], ['ludzie', 'Społeczność', ['ludzie']], ['serwer', 'Serwer I Ochrona', ['serwer']]];
const PROJEKT = [
  ['server', 'Server Design', 'magia', 'Role, kategorie i kanały z opisu'], ['caly', 'Cały Design', 'rakieta', 'Serwer razem ze wszystkimi panelami'], ['dodaj', 'Dodaj Kanały', 'plus', 'Napisz, czego brakuje na serwerze'],
  ['wyglad', 'Wygląd Bota', 'olowek', 'Nazwa, kolor, emotka i banery'], ['nazwy', 'Odśwież Nazwy', 'odswiez', 'Jeden styl na wszystkich kanałach'], ['logo', 'Logo Serwera', 'obraz', 'Cztery wersje w Twoim kolorze'],
  ['ekipa', 'Ekipa I Role', 'osoby', 'Kto obsługuje tickety i panele'], ['panele', 'Odśwież Panele', 'magia', 'Zniknął panel? Wróci na miejsce'], ['kopia', 'Kopia Serwera', 'folder', 'Zapisz serwer albo go przywróć'], ['cofnij', 'Cofnij Zmianę', 'powrot', 'Usuń to, co przed chwilą stanęło'], ['usun', 'Usuń Dane', 'kosz', 'Bot zapomni o tym serwerze'],
];
async function panelBota(c, prywatny = false) {
  const { ui } = c;
  return ui.panel({
    title: 'Panel Bota', ephemeral: prywatny,
    blocks: [ui.zaczepka('**Masz pomysł** na __swój serwer__? **Opisz** go w kilku słowach, a **__reszta__** zrobi się sama!', 'magia', '**Wybierz** z list **__poniżej__**, co dziś __stawiamy__!')],
    rows: [
      ui.select('d:menu', 'Projekt I Wygląd Serwera!', PROJEKT.map(([value, label, ik, description]) => ({ value, label, description, emoji: ui.e(ik) })), { emoji: '🪄' }),
      ...DZIALY.map(([id, n, dz]) => ui.select(`p:menu:${id}`, `${n}!`, silnik.lista.filter((m) => dz.includes(m.dzial)).map((m) => ({ value: m.key, label: m.nazwa, description: m.opis, emoji: ui.e(m.ikona) })), { emoji: { pomoc: '🎫', ludzie: '💬', serwer: '🛡️' }[id] })),
    ],
    banner: prywatny ? null : await ui.baner('Panel Bota', 'magia'),
  });
}
// stały panel na prywatnym kanale; drugi /setup podmienia stary zamiast dokładać nowy
const postawPanel = (guild, zapisz) =>
  poKolei(`panelbota:${guild.id}`, async () => {
    const k = await kanaly.zapewnij(guild, 'panel', zapisz);
    const c = await serwery.ctx(guild);
    const stary = c.g.moduly?.panelbota?.wiadomosc;
    const msg = await k.send(await panelBota(c));
    await serwery.ustaw(guild, { 'moduly.panelbota': { wiadomosc: msg.id, wyglad: silnik.WYGLAD } });
    if (stary) await k.messages.delete(stary).catch(() => {});
    return k;
  });
async function odswiezPanel(guild) {
  const c = await serwery.ctx(guild);
  const k = kanaly.kanal(guild, c.g, 'panel');
  const msg = k && c.g.moduly?.panelbota?.wiadomosc && (await k.messages.fetch(c.g.moduly.panelbota.wiadomosc).catch(() => null));
  if (msg) await c.ui.edytuj(msg, await panelBota(c));
  else if (k) await postawPanel(guild);
}

// ───────────── ekran jednej funkcji ─────────────
const wrocMenu = (ui) => ui.button('p:start', 'Panel Bota', ui.e('powrot'));
function ekran(c, m, dopisek) {
  const { ui, guild, g } = c;
  const x = g.moduly?.[m.key] || {};
  const k = m.kanal && kanaly.kanal(guild, g, m.kanal);
  const b = (akcja, label, ik, kolor) => ui.button(`p:${akcja}:${m.key}`, label, ui.e(ik), kolor);
  const stan = m.wielokrotny ? null : ui.row('Stan', ui.code(x.wl ? 'Działa' : 'Wyłączone'));
  const ai = wlaczone();
  const cta = m.bezAI ? (x.wl ? '**Zmień** ustawienia albo __wyłącz__ tę funkcję!' : '**Włącz** jednym __kliknięciem__!')
    : m.wielokrotny ? `**Napisz** w dwóch słowach, o co chodzi${ai ? ', a AI **zrobi __resztę__**' : ' i __gotowe__'}!`
      : x.wl ? `**Napisz**${ai ? ' AI' : ''}, co ma się zmienić, albo popraw to __ręcznie__!` : `**Napisz**${ai ? ' AI' : ''}, co ma tu być, albo weź __gotowy wzór__!`;
  const pola = silnik.pola(m, x.dane || silnik.wzor(c, m)).length;
  const gora = m.bezAI
    ? [x.wl ? pola && b('edytuj', 'Ustawienia', 'ustawienia') : b('wlacz', 'Włącz', 'tak', 'green'), x.wl && b('wylacz', 'Wyłącz', 'nie', 'red')]
    : [b('ai', m.dodaj || (ai ? 'Napisz Do AI' : 'Opisz'), 'magia', 'blue'), b('wzor', 'Gotowy Wzór', 'pudelko'), x.dane && b('edytuj', 'Popraw Ręcznie', 'olowek')];
  const dol = m.bezAI || m.wielokrotny ? [wrocMenu(ui)] : [x.wl && b('odswiez', 'Postaw Jeszcze Raz', 'odswiez'), x.wl && b('wylacz', 'Wyłącz', 'nie', 'red'), !x.wl && x.dane && b('wlacz', 'Włącz Z Powrotem', 'tak', 'green'), wrocMenu(ui)];
  return ui.panel({ title: m.nazwa, ephemeral: true, footer: 'Panel Bota', color: dopisek ? ui.KOLORY.ok : undefined, blocks: dopisek ? [ui.quote(dopisek, ui.e('tak'))] : [ui.quote(`**${m.opis}.**`, ui.e(m.ikona)), [stan, k ? ui.row('Kanał', `<#${k.id}>`) : null].filter(Boolean).join('\n') || null, ui.cta(cta)].filter(Boolean), rows: [ui.buttons(...gora), ui.buttons(...dol)] });
}

// ───────────── podgląd przed postawieniem ─────────────
async function podglad(c, sz, uwaga) {
  const { ui, guild, g } = c;
  const m = silnik.wg[sz.modul];
  const p = await silnik.panel(c, m, sz.plan);
  const [comps, przyciski] = [ui.martwe(p.components), []];
  // menu w podglądzie działa: pokazuje, co zobaczy osoba po wybraniu
  if (m.podglad || m.proba) { const s = znajdzMenu(comps); if (s) Object.assign(s, { custom_id: `p:proba:${sz._id}`, disabled: false }); }
  const b = (akcja, label, ik, kolor) => ui.button(`p:${akcja}:${sz._id}`, label, ui.e(ik), kolor);
  przyciski.push(ui.buttons(b('postaw', m.wielokrotny ? 'Wyślij' : 'Postaw', 'tak', 'green'), wlaczone() && b('zmien', 'Popraw Z AI', 'magia', 'blue'), b('recznie', 'Popraw Ręcznie', 'olowek'), b('losuj', 'Losuj Inny', 'kostka'), ui.button(`p:modul:${m.key}`, 'Wróć', ui.e('powrot'))));
  const k = m.kanal && (guild.channels.cache.get(sz.kanal) || kanaly.kanal(guild, g, m.kanal));
  if (m.kanal) przyciski.unshift(ui.wyborKanalu(`p:kanal:${sz._id}`, 'Wybierz Inny Kanał!', { typy: [ChannelType.GuildText, ChannelType.GuildAnnouncement] }));
  const tekst = [uwaga ? ui.quote(uwaga, ui.e('info')) : null, ui.cta(`**Tak** to będzie wyglądać${m.kanal ? ` na ${k ? `<#${k.id}>` : `**nowym** kanale \`${ui.n.kanal(...kanaly.KANALY[m.kanal])}\``}` : ''}. __Pasuje__?`)].filter(Boolean);
  const sterowanie = ui.panel({ title: null, footer: false, blocks: [tekst.join('\n')], rows: przyciski }).components[0].toJSON();
  return { components: [...comps, sterowanie], files: p.files, flags: ui.EPH, allowedMentions: { parse: [] } };
}
function znajdzMenu(l) {
  for (const x of l) {
    if (x.type === 3) return x;
    const y = x.components && znajdzMenu(x.components);
    if (y) return y;
  }
  return null;
}
const nowySzkic = (c, i, m, r, o = {}) => Szkic.create({ _id: c.ui.losowyKod(10), guildId: c.guild.id, userId: i.user.id, rodzaj: 'modul', modul: m.key, plan: r.dane, zrodlo: r.zrodlo, ...o });
const oknoOpisu = (ui, m) => ui.modal(`p:opis:${m.key}`, m.nazwa, [{ id: 'opis', label: 'Co Ma Tu Być?', description: 'Zostaw puste, a AI dobierze to do serwera', placeholder: m.pytanie, dlugie: true, required: Boolean(m.wielokrotny), max: 1500 }]);
const uwagaZrodla = (r, zmiana) => (r.zrodlo === 'ai' || (!zmiana && r.powod === 'klucz') ? null : (zmiana ? powodPoprawki : POWOD)[r.powod] || null);

async function postawFunkcje(c, i, m, dane, kanal) {
  const { d, zapisz } = await buduj.nowaBudowa(c.guild, i.user.id, 'funkcja', m.nazwa);
  try {
    return await silnik.postaw(c.guild, m.key, dane, { kanal, zapisz });
  } catch (err) {
    await buduj.wycofaj(d._id, m.wielokrotny); // nic nie stanęło → nie ma czego cofać
    throw err;
  } finally {
    if (m.wielokrotny) await buduj.wycofaj(d._id, true); // wysłany konkurs albo ogłoszenie usuwa się jak zwykłą wiadomość
  }
}

async function handle(i, c, [akcja, arg]) {
  const { ui, guild } = c;
  if (akcja === 'start') return pokaz(c, i, await panelBota(c, true));
  if (akcja === 'menu') return i.reply(ekran(c, silnik.wg[i.values[0]]));
  const brak = ['postaw', 'wlacz', 'odswiez', 'zapisz'].includes(akcja) && braki(c);
  if (brak) return pokaz(c, i, brak);

  // ── na funkcji ──
  const m = silnik.wg[arg];
  if (m) {
    const x = c.g.moduly?.[m.key] || {};
    if (akcja === 'modul') return pokaz(c, i, ekran(c, m));
    if (akcja === 'ai') return i.showModal(oknoOpisu(ui, m));
    if (akcja === 'edytuj') return i.showModal(ui.modal(`p:zapisz:${m.key}`, m.nazwa, silnik.pola(m, x.dane)));
    if (akcja === 'opis' || akcja === 'wzor') {
      const opis = akcja === 'opis' ? ui.wartosc(i, 'opis') : '';
      await czekaj(c, i, akcja === 'opis' && wlaczone() ? '**AI** już __pisze__. To potrwa **kilka sekund**!' : '**Już** __układam__!');
      const r = akcja === 'opis' ? await silnik.napisz(c, m, { opis }) : { dane: silnik.oczysc(c, m, silnik.wzor(c, m)), zrodlo: 'wzor', powod: 'klucz' };
      const sz = await nowySzkic(c, i, m, r, { opis });
      return pokaz(c, i, await podglad(c, sz, uwagaZrodla(r)));
    }
    if (akcja === 'zapisz') {
      const dane = silnik.zPol(c, m, x.dane || silnik.wzor(c, m), (id) => ui.wartosc(i, id));
      await czekaj(c, i, '**Już** __układam__!');
      if (!m.bezAI) return pokaz(c, i, await podglad(c, await nowySzkic(c, i, m, { dane, zrodlo: 'recznie' })));
      await postawFunkcje(c, i, m, dane);
      return pokaz(await serwery.ctx(guild), i, ekran(await serwery.ctx(guild), m, '**Zapisane!** Działa już po __nowemu__.'));
    }
    if (akcja === 'wlacz' || akcja === 'odswiez') {
      await czekaj(c, i, '**Już** __stawiam__!');
      await postawFunkcje(c, i, m, x.dane || silnik.oczysc(c, m, silnik.wzor(c, m)));
      return pokaz(c, i, ekran(await serwery.ctx(guild), m, `**${m.nazwa}** już __działa__!`));
    }
    if (akcja === 'wylacz') {
      await czekaj(c, i, '**Już** __wyłączam__!');
      await silnik.wylacz(guild, m.key);
      return pokaz(c, i, ekran(await serwery.ctx(guild), m, `**${m.nazwa}** jest __wyłączone__. Ustawienia **zostają**, więc wróci jednym kliknięciem.`));
    }
    return null;
  }

  // ── na podglądzie ──
  const sz = await Szkic.findOne({ _id: arg, guildId: guild.id }).lean();
  if (!sz) return pokaz(c, i, ui.notice('Ten podgląd już **__wygasł__**. Zrób go **jeszcze raz**!', 'info', { rows: [ui.buttons(wrocMenu(ui))] }));
  const f = silnik.wg[sz.modul];
  const zmien = async (zmiany, uwaga) => pokaz(c, i, await podglad(c, await Szkic.findByIdAndUpdate(sz._id, zmiany, { returnDocument: 'after', lean: true }), uwaga));
  if (akcja === 'proba') {
    const suchy = Object.create(i); // odpowiedzi w podglądzie też są tylko do oglądania
    suchy.reply = (p) => i.reply({ ...p, components: ui.martwe(p.components) });
    return f.proba ? f.proba(suchy, c, sz.plan) : f.handle(suchy, c, { akcja: f.podglad, args: [], dane: sz.plan });
  }
  if (akcja === 'zmien') return i.showModal(ui.modal(`p:poprawka:${sz._id}`, 'Popraw Z AI', [{ id: 'co', label: 'Co Zmienić?', placeholder: 'np. krócej i dodaj kategorię na współpracę', dlugie: true, max: 800 }]));
  if (akcja === 'recznie') return i.showModal(ui.modal(`p:gotowe:${sz._id}`, f.nazwa, silnik.pola(f, sz.plan)));
  if (akcja === 'kanal') return zmien({ kanal: i.values[0] });
  if (akcja === 'gotowe') { const plan = silnik.zPol(c, f, sz.plan, (id) => ui.wartosc(i, id)); await czekaj(c, i, '**Już** __układam__!'); return zmien({ plan }); }
  if (akcja === 'poprawka' || akcja === 'losuj') {
    const zmiana = akcja === 'poprawka' ? ui.wartosc(i, 'co') : undefined;
    const ziarno = (sz.ziarno || 0) + 1;
    await czekaj(c, i, wlaczone() ? '**AI** już __pisze__. To potrwa **kilka sekund**!' : '**Już** __układam__!');
    const r = await silnik.napisz(c, f, { opis: sz.opis, zmiana, poprzednie: zmiana && sz.plan, ziarno });
    return zmien(r.dane ? { plan: r.dane, zrodlo: r.zrodlo, ziarno } : { ziarno }, uwagaZrodla(r, zmiana));
  }
  if (akcja === 'postaw') {
    if (zajete(`serwer:${guild.id}`)) return pokaz(c, i, ui.notice('**Chwilka**, właśnie __stawiam__ serwer!', 'info'));
    await czekaj(c, i, '**Już** __stawiam__!');
    const k = await postawFunkcje(c, i, f, sz.plan, sz.kanal);
    await Szkic.deleteOne({ _id: sz._id });
    const c2 = await serwery.ctx(guild);
    emotki.zapewnij(ui.pal).then((n) => n && silnik.odswiezWszystkie(guild)).catch(() => {});
    const p = ekran(c2, f, f.wielokrotny ? `**Poszło** na <#${k.id}>!` : `**${f.nazwa}** już __działa__${k ? ` na <#${k.id}>` : ''}!`);
    return pokaz(c, i, p);
  }
  return null;
}
module.exports = { handle, panelBota, postawPanel, odswiezPanel, oknoOpisu, pokaz, czekaj, braki, POWOD, wrocMenu };
