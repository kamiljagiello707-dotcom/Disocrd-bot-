// 🔮 Aurabot︲projektant (d:…): opis → projekt serwera → podgląd → „Postaw”. Do tego wygląd, nazwy, logo, ekipa, kopie i cofanie.
const { ChannelType, PermissionFlagsBits: P } = require('../lib.js');
const { Szkic, Kopia, Budowa, Ticket, usunDane } = require('../db/modele.js');
const config = require('../config.js');
const serwery = require('../serwery.js');
const kanaly = require('../kanaly.js');
const silnik = require('../moduly.js');
const grafika = require('../grafika');
const { paleta, poprawnyHex, kolorZTekstu } = require('../grafika/kolory.js');
const emotki = require('../style/emotki.js');
const { styl } = require('../style/ui.js');
const { STYLE_NAZW, nazwy: styleNazw, jednaEmotka } = require('../style/symbole.js');
const S = require('../ai/schemat.js');
const M = require('../ai/motywy.js');
const { SYSTEM } = require('../ai/prompty.js');
const { zapytaj, wlaczone } = require('../ai/klient.js');
const limity = require('../ai/limity.js');
const { wlasciciel } = require('../dostep.js');
const { poKolei, zajete, sen, rownolegle } = require('../kolejka.js');
const { log } = require('../log.js');
const planista = require('./plan.js');
const buduj = require('./buduj.js');
const kopia = require('./kopia.js');
const { zaplanuj } = require('./nazwy.js');
const panel = require('../panel.js');

const { pokaz, czekaj, wrocMenu } = panel;
const tylkoWlasciciel = (c) => c.ui.notice('To może zrobić **tylko __właściciel serwera__**.', 'err');
const buduje = (c) => zajete(`serwer:${c.guild.id}`) && c.ui.notice('**Chwilka**, właśnie __stawiam__ serwer!', 'info');
// postęp na żywo, ale najwyżej co 2,5 s (Discord ma limit na zmiany wiadomości)
function postepNa(c, i) {
  let ost = 0;
  return async (t) => {
    if (Date.now() - ost < 2500) return;
    ost = Date.now();
    await i.editReply(c.ui.forReply(c.ui.notice(`${t}.`, 'info', { title: 'Stawiam Serwer' }))).catch(() => {}); // kanał z tą wiadomością mógł właśnie zniknąć
  };
}

// ───────────── projekt z opisu ─────────────
const RODZAJE = { server: 'Server Design', caly: 'Cały Design', dodaj: 'Dodaj Kanały' };
const DO_WYBORU = () => silnik.lista.filter((m) => !m.wielokrotny && !['logi', 'pokoje', 'statystyki'].includes(m.key));
function okno(ui, rodzaj) {
  const opis = { id: 'opis', label: rodzaj === 'dodaj' ? 'Co Dodać?' : 'Jaki Ma Być Serwer?', dlugie: true, max: 1500, min: 3, placeholder: rodzaj === 'dodaj' ? 'np. Strefa VIP: czat vip, propozycje vip, głosowy vip' : 'np. sklep z nitro i kontami, fioletowy, tickety, opinie, luźny klimat' };
  if (rodzaj === 'dodaj') return ui.modal('d:opis:dodaj', RODZAJE.dodaj, [opis]);
  return ui.modal(`d:opis:${rodzaj}`, RODZAJE[rodzaj], [opis, { id: 'nazwa', label: 'Nazwa Serwera (Opcjonalnie)', placeholder: 'Puste = dobiorę do opisu', required: false, max: 28 }, { id: 'kolor', label: 'Kolor (Opcjonalnie)', placeholder: 'np. fioletowy albo #8B5CF6', required: false, max: 20 }, rodzaj === 'caly' && { id: 'funkcje', label: 'Funkcje (Opcjonalnie)', description: 'Puste = dobiorę do opisu', required: false, ile: 25, placeholder: 'Wybierz funkcje...', opcje: DO_WYBORU().slice(0, 25).map((m) => ({ label: m.nazwa, value: m.key, description: m.opis })) }]);
}
// → { plan, zrodlo, powod }
async function zaprojektuj(c, { rodzaj, opis, nazwa, kolor, funkcje = [], poprzedni, zmiana, ziarno = 0 }) {
  const dodatek = rodzaj === 'dodaj';
  const o = { nazwa: nazwa || (dodatek ? serwery.nazwaSerwera(c.guild) : undefined), kolor: poprawnyHex(kolor) || kolorZTekstu(kolor || '') || undefined, opis, dodatek };
  let powod = 'klucz';
  if (wlaczone()) {
    if (await limity.zajmij(c.guild, 'serwery')) {
      const pytanie = [
        dodatek ? planista.dodatekWskazowki(c) : planista.wskazowki(),
        `CZEGO CHCE WŁAŚCICIEL: <prosba>${opis}</prosba>`,
        o.nazwa && !dodatek && `NAZWA (użyj dokładnie tej): ${o.nazwa}`, o.kolor && `KOLOR: ${o.kolor}`, funkcje.length && `MUSZĄ BYĆ KANAŁY Z FUNKCJAMI: ${funkcje.filter((f) => kanaly.KANALY[f]).join(', ')}`,
        poprzedni && `OBECNY PROJEKT: ${JSON.stringify(poprzedni)}`, zmiana && `CO ZMIENIĆ (resztę zostaw bez zmian): <prosba>${zmiana}</prosba>`, ziarno > 0 && !zmiana && 'Zrób inną wersję: inny układ, styl i nazwy.',
      ].filter(Boolean).join('\n\n');
      const r = await zapytaj({ system: SYSTEM, pytanie, schemat: planista.SCHEMAT, effort: 'medium', max: 24000 });
      if (r.ok) {
        const plan = planista.oczysc(r.dane, o);
        if (plan.kategorie.length) return { plan, zrodlo: 'ai' };
      }
      powod = r.powod || 'blad';
      await limity.oddaj(c.guild, 'serwery');
    } else powod = 'limit';
  }
  if (zmiana) return { plan: null, powod };
  const raw = dodatek ? planista.zListy(opis) : planista.wbudowany(opis, { nazwa: o.nazwa || M.nazwaZOpisu(opis) || serwery.nazwaSerwera(c.guild), ziarno });
  return { plan: planista.oczysc(raw, o), zrodlo: 'wzor', powod };
}
const markaPlanu = (c, sz) => (sz.rodzaj === 'dodaj' ? serwery.marka(c.guild, c.g) : { ...c.g.marka, nazwa: sz.plan.nazwa, emoji: sz.plan.emoji, kolor: sz.plan.kolor, styl: sz.plan.styl, tlo: sz.plan.tlo });
const funkcjeSzkicu = (sz) => [...new Set([...(sz.plan.funkcje || []), ...planista.funkcjePlanu(sz.plan)])].map((f) => silnik.wg[f]).filter((m) => m && !m.wielokrotny);

async function podglad(c, sz, uwaga) {
  const { plan } = sz;
  const dodatek = sz.rodzaj === 'dodaj';
  const ui = styl(markaPlanu(c, sz)); // podgląd jest już w nowych kolorach
  const { n } = ui;
  const drzewo = plan.kategorie.map((k) => [n.kategoria(k.emoji, k.nazwa), ...k.kanaly.map((x) => `   ${x.typ === 'glos' ? `🔊 ${n.glos(x.emoji, x.nazwa)}` : `# ${n.kanal(x.emoji, x.nazwa)}`}`)].join('\n')).join('\n');
  const il = planista.ile(plan);
  const f = sz.rodzaj === 'caly' ? funkcjeSzkicu(sz) : [];
  const b = (a, label, ik, kolor) => ui.button(`d:${a}:${sz._id}`, label, ui.e(ik), kolor);
  return ui.panel({
    title: dodatek ? 'Nowe Kanały' : 'Projekt Serwera', ephemeral: true, footer: RODZAJE[sz.rodzaj], banner: dodatek ? null : await ui.baner('Projekt Serwera', 'magia'),
    blocks: [
      uwaga ? ui.quote(uwaga, ui.e('info')) : null,
      [plan.role.length ? ui.row('Role', plan.role.map((r) => ui.code(r.nazwa)).join(' . ')) : null, ui.row('Kanały', ui.code(il.kanaly)), f.length ? ui.row('Panele', ui.code(f.length)) : null].filter(Boolean).join('\n'),
      'sep', `\`\`\`\n${ui.tnij(drzewo.replace(/`/g, ''), 2300)}\n\`\`\``,
      ui.cta(dodatek ? '**Pasuje?** Kliknij **Postaw** - reszta serwera __zostaje bez zmian__!' : '**Postaw** dokłada to do serwera. **Od Nowa** najpierw __usuwa__ stare kanały!'),
    ],
    rows: [
      ui.buttons(b('postaw', 'Postaw', 'tak', 'green'), !dodatek && b('odnowa', 'Od Nowa', 'kosz', 'red'), wlaczone() && b('zmien', 'Popraw Z AI', 'magia', 'blue'), b('losuj', 'Losuj Inny', 'kostka'), wrocMenu(ui)),
      dodatek ? null : ui.select(`d:styl:${sz._id}`, 'Zmień Styl Nazw!', Object.entries(STYLE_NAZW).map(([value, s]) => ({ value, label: styleNazw({ ...ui.marka, styl: value }).kanal('🎫', 'stwórz ticketa'), description: s.nazwa, default: value === plan.styl }))),
    ],
  });
}

// ───────────── Cały Design: treści i panele na gotowych kanałach ─────────────
const BOGATE = ['tickety', 'produkty', 'rekrutacja', 'powitania', 'regulamin', 'faq', 'role', 'poziomy', 'wlasny', 'asystent'];
async function postawPanele(guild, moduly, zapisz, postep, odNowa = false) {
  let c = await serwery.ctx(guild);
  // własne ustawienia właściciela zostają; świeżą treść dostają nowe funkcje (a po „Od Nowa” wszystkie)
  const zostaje = (m) => !odNowa && c.g.moduly?.[m.key]?.wl && c.g.moduly[m.key].dane && !(m.key === 'weryfikacja' && !c.g.moduly.weryfikacja.dane.gora);
  const bogate = moduly.filter((m) => BOGATE.includes(m.key) && !zostaje(m));
  const proste = moduly.filter((m) => !bogate.includes(m) && m.gora && !zostaje(m));
  await postep('Piszę **teksty** pod Twój __serwer__');
  const [tresci, zaczepki] = await Promise.all([
    rownolegle(bogate, 4, async (m) => {
      const r = await silnik.napisz(c, m, {});
      return r.zrodlo === 'ai' ? r.dane : silnik.oczysc(c, m, silnik.wzor(c, m, 0, m.key === 'produkty' ? c.g.opis : ''));
    }),
    silnik.napiszProste(c, proste),
  ]);
  const dane = new Map(bogate.map((m, n) => [m.key, tresci[n]]));
  const zle = [];
  for (const [n, m] of moduly.entries()) {
    await postep(`Stawiam **panele**: \`${n + 1} z ${moduly.length}\``);
    c = await serwery.ctx(guild);
    const jest = c.g.moduly?.[m.key];
    const tresc = zostaje(m) ? jest.dane : dane.get(m.key) || silnik.oczysc(c, m, { ...silnik.wzor(c, m, 0, m.key === 'platnosci' ? c.g.opis : ''), ...(m.key === 'weryfikacja' ? jest?.dane : {}), ...(zaczepki[m.key] || {}) });
    await silnik.postaw(guild, m.key, tresc, { zapisz }).catch((err) => { console.error(`⚠️ Panel ${m.key}:`, err.message); zle.push(m.nazwa); });
  }
  return zle;
}
const gotowe = (c, { il, panele, zle = [], odNowa, dodatek, ping }) => {
  const { ui, guild } = c;
  const p = kanaly.kanal(guild, c.g, 'panel');
  return ui.panel({
    title: 'Gotowe', color: ui.KOLORY.ok, ephemeral: !ping, top: ping ? `<@${ping}>` : undefined, mentions: ping ? { users: [ping] } : undefined, footer: 'Server Design',
    blocks: [ui.quote(dodatek ? '**Nowe kanały** już na Ciebie __czekają__!' : '**Serwer** stoi! Zostało już tylko __dopieszczenie__ **szczegółów**.', ui.e('konfetti')), [ui.row('Kanały', ui.code(il.kanaly)), il.role ? ui.row('Role', ui.code(il.role)) : null, panele ? ui.row('Panele', ui.code(panele)) : null, zle.length ? ui.row('Nie Udało Się', zle.map(ui.code).join(' . ')) : null, p ? ui.row('Panel Bota', `<#${p.id}>`) : null].filter(Boolean).join('\n'), dodatek ? null : ui.cta('**Przeciągnij** rolę Aurabota __na samą górę__ listy ról i **nadaj** sobie rolę __właściciela__!')].filter(Boolean),
    rows: [ui.buttons(!dodatek && !panele && ui.button('d:panele-nowe', 'Dodaj Panele', ui.e('rakieta'), 'green'), !dodatek && ui.button('d:logo', 'Ustaw Logo', ui.e('obraz')), !dodatek && ui.button('d:nazwa', 'Nazwa Serwera', ui.e('olowek')), !dodatek && ui.button('d:ekipa', 'Ekipa I Role', ui.e('osoby')), ui.button('d:cofnij', odNowa ? 'Przywróć Stary Serwer' : 'Cofnij', ui.e('powrot'), 'red'))],
  });
};
async function postaw(i, c, sz, odNowa) {
  const { guild, ui } = c;
  await czekaj(c, i, '**Zaczynam!** To potrwa __chwilę__, a ja będę pisać, **co się dzieje**.');
  const postep = postepNa(c, i);
  return poKolei(`serwer:${guild.id}`, async () => {
    const dodatek = sz.rodzaj === 'dodaj';
    const { zapisz } = await buduj.postaw(guild, i.user.id, sz.plan, { odNowa, dodatek, postep, opis: sz.opis, typ: M.rozpoznaj(sz.opis) }).catch((err) => {
      console.error(`⚠️ Stawianie serwera (${guild.id}):`, err.message);
      return {};
    });
    if (!zapisz) {
      const p = ui.notice('**Discord** przerwał w __połowie__. Przeciągnij rolę Aurabota **na samą górę** i spróbuj __jeszcze raz__!', 'err', { rows: [ui.buttons(ui.button('d:cofnij', 'Cofnij To, Co Stanęło', ui.e('powrot'), 'red'), wrocMenu(ui))] });
      return i.editReply(ui.forReply(p)).catch(() => i.user.send(p).catch(() => {}));
    }
    await Szkic.deleteOne({ _id: sz._id });
    let [panele, zle] = [0, []];
    if (sz.rodzaj === 'caly') {
      const l = funkcjeSzkicu(sz);
      if (!l.includes(silnik.wg.logi)) l.push(silnik.wg.logi);
      if (!l.includes(silnik.wg.ochrona) && guild.members.me.permissions.has(P.ManageGuild)) l.push(silnik.wg.ochrona);
      zle = await postawPanele(guild, l, zapisz, postep, odNowa);
      panele = l.length - zle.length;
    } else if (!dodatek) {
      // same kanały też muszą działać: logi, a przy ukrytym serwerze także panel weryfikacji
      const { g } = await serwery.ctx(guild);
      zle = await postawPanele(guild, ['logi', serwery.dziala(g, 'weryfikacja') && 'weryfikacja'].filter((k) => k && kanaly.kanal(guild, g, k)).map((k) => silnik.wg[k]), zapisz, postep, odNowa);
    }
    if (!dodatek) await panel.postawPanel(guild, zapisz).catch((err) => console.error('⚠️ Panel bota:', err.message));
    const c2 = await serwery.ctx(guild);
    await log(guild, odNowa ? 'Serwer Od Nowa' : dodatek ? 'Nowe Kanały' : 'Nowy Projekt Serwera', [ui.row('Projekt', ui.code(sz.plan.nazwa)), ui.row('Stawia', `<@${i.user.id}>`)], { ikona: 'magia' });
    const wynik = { il: planista.ile(sz.plan), panele, zle, odNowa, dodatek };
    const ok = await i.editReply(ui.forReply(gotowe(c2, wynik))).then(() => true, () => false);
    // po „Od Nowa” kanału z tą rozmową już nie ma, więc podsumowanie czeka na nowym panelu bota
    if (!ok || odNowa) await kanaly.kanal(guild, c2.g, 'panel')?.send(gotowe(c2, { ...wynik, ping: i.user.id })).catch(() => {});
    return null;
  });
}
async function zacznij(i, c, rodzaj, { opis, nazwa, kolor, funkcje = [] }) {
  const z = panel.braki(c) || buduje(c);
  if (z) return pokaz(c, i, z);
  await czekaj(c, i, wlaczone() ? '**AI** już __projektuje__. To potrwa **do minuty**!' : '**Już** __układam__ projekt!');
  const tekst = S.tekst(opis, 1500);
  const r = await zaprojektuj(c, { rodzaj, opis: tekst, nazwa: S.linia(nazwa, 28), kolor, funkcje });
  if (!r.plan.kategorie.length) return pokaz(c, i, c.ui.notice('**Napisz** kanały po przecinku, np. __Strefa VIP: czat, media, głosowy__.', 'err'));
  const sz = await Szkic.create({ _id: c.ui.losowyKod(10), guildId: c.guild.id, userId: i.user.id, rodzaj, opis: tekst, plan: { ...r.plan, funkcje }, zrodlo: r.zrodlo });
  return pokaz(c, i, await podglad(c, sz, r.zrodlo === 'ai' || r.powod === 'klucz' ? null : panel.POWOD[r.powod]));
}

// ───────────── wygląd, nazwy, logo ─────────────
const oknoWygladu = (ui, g) => ui.modal('d:wygladzapisz', 'Wygląd Bota', [
  { id: 'nazwa', label: 'Nazwa Na Panelach', max: 28, value: ui.marka.nazwa }, { id: 'emoji', label: 'Emotka Marki', max: 16, value: ui.marka.emoji }, { id: 'kolor', label: 'Kolor', placeholder: 'np. fioletowy albo #8B5CF6', max: 20, value: ui.marka.kolor },
  { id: 'tlo', label: 'Tło Banerów', opcje: Object.entries(grafika.TLA).map(([value, x]) => ({ value, label: x.nazwa, default: value === ui.marka.tlo })) },
  { id: 'dodatki', label: 'Dodatki', required: false, ile: 2, opcje: [{ value: 'banery', label: 'Banery na panelach', default: g.marka?.banery !== false }, { value: 'litery', label: 'Ozdobne literki (ɑ ε ι)', default: g.marka?.litery !== false }] },
]);
const ekranNazw = (c, st) => {
  const { ui, guild, g } = c;
  const zmiany = zaplanuj(guild, g, { ...ui.marka, styl: st });
  return ui.panel({
    title: 'Odśwież Nazwy', ephemeral: true, footer: 'Panel Bota',
    blocks: zmiany.length ? [ui.quote('**Same nazwy** w nowym stylu, a kanały i wiadomości __zostają__!', ui.e('odswiez')), `\`\`\`\n${ui.tnij(zmiany.slice(0, 25).map((z) => `${z.bylo}  →  ${z.bedzie}`).join('\n').replace(/`/g, ''), 2500)}${zmiany.length > 25 ? `\n… i jeszcze ${zmiany.length - 25}` : ''}\n\`\`\``] : [ui.quote('**Wszystkie** nazwy mają już __ten styl__!', ui.e('tak'))],
    rows: [ui.select('d:nazwystyl', 'Wybierz Styl Nazw!', Object.entries(STYLE_NAZW).map(([value, s]) => ({ value, label: styleNazw({ ...ui.marka, styl: value }).kanal('🎫', 'stwórz ticketa'), description: s.nazwa, default: value === st }))), ui.buttons(zmiany.length > 0 && ui.button(`d:nazwyzmien:${st}`, `Zmień ${ui.odm(zmiany.length, 'Nazwę', 'Nazwy', 'Nazw')}`, ui.e('tak'), 'green'), wrocMenu(ui))],
  });
};
async function plikLogo(ui, st, bok = 512) { const png = await grafika.logo({ marka: ui.marka.nazwa, ikona: IKONA_LOGO[ui.marka.emoji] || 'magia', kolor: ui.marka.kolor, styl: st, bok }); return png && { attachment: png, name: `logo-${st}.png` }; }
const IKONA_LOGO = { '🛒': 'koszyk', '⛏️': 'miecz', '🎮': 'pad', '💻': 'kod', '🎨': 'paleta', '🎬': 'film', '🎧': 'nuta', '💱': 'krypto', '🌸': 'serce', '🚔': 'auto', '📚': 'ksiazka', '🔮': 'magia', '✨': 'iskry', '🍊': 'lisc', '💎': 'diament', '🔥': 'ogien', '👑': 'korona', '🚀': 'rakieta', '⚡': 'blyskawica', '🌙': 'planeta', '⚽': 'pilka', '🍕': 'jedzenie' };

// ───────────── ekipa ─────────────
const LICZBY = [['zarzad', 'Zarząd'], ['admin', 'Administracja'], ['mod', 'Moderacja'], ['pomoc', 'Obsługa Ticketów']];
function ekranEkipy(c, dopisek) {
  const { ui, guild, g } = c;
  const z = (p) => Object.entries(g.ekipa || {}).filter(([id, x]) => x === p && guild.roles.cache.has(id)).map(([id]) => id);
  const r = (k) => [kanaly.rola(guild, g, k)].filter(Boolean);
  return ui.panel({
    title: 'Ekipa I Role', ephemeral: true, footer: 'Panel Bota', color: dopisek ? ui.KOLORY.ok : undefined,
    blocks: [dopisek ? ui.quote(dopisek, ui.e('tak')) : ui.quote('**Kto** ma widzieć __tickety__ i kanały **ekipy**?', ui.e('osoby')), ui.cta('**Wybierz** role na listach **__poniżej__**!')],
    rows: [...LICZBY.map(([k, n]) => ui.wyborRoli(`d:rolaekipy:${k}`, `${n}!`, { min: 0, max: 10, mam: z(k) })), ui.wyborRoli('d:rolazwykla:klient', 'Rola Po Zakupie!', { min: 0, max: 1, mam: r('klient') }), ui.wyborRoli('d:rolazwykla:czlonek', 'Rola Po Weryfikacji!', { min: 0, max: 1, mam: r('czlonek') }), ui.buttons(wrocMenu(ui))],
  });
}
// nowe role ekipy od razu widzą kanały ekipy i otwarte tickety, a odebrane przestają
async function dostepEkipy(guild, stare, nowe) {
  const g = await serwery.daj(guild);
  const ruszone = [...new Set([...Object.keys(stare), ...Object.keys(nowe)])].filter((id) => stare[id] !== nowe[id] && guild.roles.cache.has(id));
  if (!ruszone.length) return;
  const cele = [...Object.entries(g.kanaly || {}).filter(([f]) => ['ekipa', 'admin', 'zarzad'].includes(kanaly.KANALY[f]?.[3])).map(([f, id]) => [id, kanaly.KANALY[f][3]]), ...['ekipa', 'tickety'].map((x) => [g.kategorie?.[x], 'ekipa']), ...(await Ticket.find({ guildId: guild.id, status: 'otwarty' }).select('channelId').lean()).map((t) => [t.channelId, 'ekipa'])];
  for (const [id, d] of cele) {
    const k = kanaly.zyje(guild, id);
    if (!k) continue;
    const widza = kanaly.roleEkipy(guild, g, d === 'ekipa' ? 'pomoc' : d);
    for (const r of ruszone) await (widza.includes(r) ? k.permissionOverwrites.edit(r, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }) : k.permissionOverwrites.delete(r)).catch(() => {});
    await sen(100);
  }
}

// ───────────── kopie ─────────────
async function ekranKopii(c, dopisek) {
  const { ui, guild } = c;
  const l = await Kopia.find({ guildId: guild.id }).sort({ data: -1 }).limit(20).lean();
  return ui.panel({
    title: 'Kopia Serwera', ephemeral: true, footer: 'Panel Bota', color: dopisek ? ui.KOLORY.ok : undefined,
    blocks: [dopisek ? ui.quote(dopisek, ui.e('tak')) : ui.quote('**Zapisz** role, kanały i ustawienia bota. **Wiadomości** __nie wchodzą__ do kopii.', ui.e('folder')), ui.cta(l.length ? '**Wybierz** kopię z listy **__poniżej__** albo zrób __nową__!' : '**Zrób** pierwszą kopię przyciskiem **__poniżej__**!')],
    rows: [l.length ? ui.select('d:kopiawybor', 'Wybierz Kopię Z Listy!', l.map((k) => ({ value: k.kod, label: k.nazwa, description: `${ui.dzien(k.data)}, ${ui.odm(k.dane.kanaly.length, 'kanał', 'kanały', 'kanałów')}`, emoji: ui.e('folder') }))) : null, ui.buttons(ui.button('d:kopiazrob', 'Zrób Kopię', ui.e('plus'), 'green'), ui.button('d:kopiakod', 'Wczytaj Z Kodu', ui.e('klucz')), wrocMenu(ui))],
  });
}
const ekranJednej = (c, k) => {
  const { ui, guild } = c;
  const swoja = k.guildId === guild.id;
  return ui.panel({ title: 'Kopia Serwera', ephemeral: true, footer: 'Panel Bota', blocks: [[ui.row('Nazwa', ui.code(k.nazwa)), swoja ? ui.row('Zrobiona', ui.ts(k.data)) : null, ui.row('Role', ui.code(k.dane.role.length)), ui.row('Kanały', ui.code(k.dane.kanaly.length)), swoja ? ui.row('Kod', ui.code(k.kod)) : null].filter(Boolean).join('\n'), ui.cta(swoja ? '**Kod** wpisany na innym serwerze postawi tam __to samo__!' : '**Dołożę** z tej kopii wszystko, czego tu __brakuje__!')], rows: [ui.buttons(ui.button(`d:kopiaprzywroc:${k.kod}`, swoja ? 'Przywróć' : 'Postaw Tutaj', ui.e('odswiez'), 'green'), swoja && ui.button(`d:kopiausun:${k.kod}`, 'Usuń', ui.e('kosz'), 'red'), ui.button('d:kopia', 'Wróć', ui.e('powrot')))] });
};

const RODZAJ_ZMIANY = { serwer: 'Projekt serwera', 'od nowa': 'Serwer od nowa', dodatek: 'Nowe kanały', funkcja: 'Funkcja', nazwy: 'Nazwy kanałów', kopia: 'Wczytana kopia', panele: 'Panele' };
async function ekran(i, c, co) {
  const { ui, guild, g } = c;
  if (['server', 'caly', 'dodaj'].includes(co)) return i.showModal(okno(ui, co));
  if (co === 'wyglad') return i.showModal(oknoWygladu(ui, g));
  if (co === 'nazwy') return pokaz(c, i, ekranNazw(c, ui.marka.styl));
  if (co === 'ekipa') return pokaz(c, i, ekranEkipy(c));
  if (co === 'kopia') return pokaz(c, i, await ekranKopii(c));
  if (co === 'nazwa') return i.showModal(ui.modal('d:nazwazapisz', 'Nazwa Serwera', [{ id: 'nazwa', label: 'Nowa Nazwa', max: 100, min: 2, value: `${jednaEmotka(ui.marka.emoji)}︲${ui.n.lit(ui.marka.nazwa)}${config.mark}` }]));
  if (co === 'panele') {
    await czekaj(c, i, '**Sprawdzam** wszystkie __panele__!');
    const [n, o] = [await silnik.napraw(guild), await silnik.odswiezWszystkie(guild)];
    await panel.odswiezPanel(guild);
    return pokaz(c, i, ui.notice(n ? `**Wróciło** na miejsce: **${n}**. Reszta jest __odświeżona__!` : o ? '**Wszystkie** panele są na miejscu i __odświeżone__!' : '**Nie masz** jeszcze żadnych __paneli__.', 'ok', { rows: [ui.buttons(wrocMenu(ui))] }));
  }
  if (co === 'logo') {
    await czekaj(c, i, '**Rysuję** Twoje __logo__!');
    const pliki = (await Promise.all(grafika.STYLE_LOGO.map((_, n) => plikLogo(ui, n)))).filter(Boolean);
    if (!pliki.length) return pokaz(c, i, ui.notice('**Rysowanie** ma teraz __przerwę__. Spróbuj **za chwilę**!', 'err'));
    const p = ui.panel({ title: 'Logo Serwera', ephemeral: true, footer: 'Panel Bota', blocks: [ui.cta('**Wybierz** wersję **__poniżej__**, a ustawię ją jako __ikonę serwera__!'), { gallery: pliki.map((x) => `attachment://${x.name}`) }], rows: [ui.buttons(...pliki.map((x, n) => ui.button(`d:logoustaw:${n}`, grafika.STYLE_LOGO[n], ui.e('obraz'))), wrocMenu(ui))] });
    return pokaz(c, i, { ...p, files: pliki });
  }
  if (co === 'cofnij') {
    const d = await buduj.ostatnia(guild);
    if (!d) return pokaz(c, i, ui.notice('**Nie ma** czego __cofać__.', 'info', { rows: [ui.buttons(wrocMenu(ui))] }));
    const [k, r] = ['kanal', 'rola'].map((t) => d.zrobione.filter((x) => x.typ === t).length);
    return pokaz(c, i, ui.panel({ title: 'Cofnij Zmianę', ephemeral: true, footer: 'Panel Bota', blocks: [[ui.row('Ostatnia Zmiana', ui.code([RODZAJ_ZMIANY[d.rodzaj], ['nazwy', 'panele'].includes(d.rodzaj) ? '' : d.nazwa].filter(Boolean).join(': '))), ui.row('Kiedy', ui.ts(d.data)), k ? ui.row('Znikną Kanały', ui.code(k)) : null, r ? ui.row('Znikną Role', ui.code(r)) : null, d.zmienione.length ? ui.row('Wrócą Nazwy', ui.code(d.zmienione.length)) : null].filter(Boolean).join('\n'), ui.cta(k ? '**Razem** z kanałami znikną też ich __wiadomości__!' : '**Kliknij** przycisk **__poniżej__**, a wszystko __wróci__!')], rows: [ui.buttons(ui.button(`d:cofnijtak:${d._id}`, 'Cofnij', ui.e('powrot'), 'red'), wrocMenu(ui))] }));
  }
  if (co === 'usun') return wlasciciel(i.member) ? i.showModal(ui.modal('d:usuntak', 'Usuń Dane', [{ id: 'slowo', label: 'Wpisz: USUŃ', description: 'Znikną ustawienia, opinie, poziomy i kopie. Kanały zostają.', placeholder: 'USUŃ', max: 10 }])) : pokaz(c, i, tylkoWlasciciel(c));
  return null;
}

async function handle(i, c, [akcja, arg]) {
  const { ui, guild } = c;
  if (akcja === 'menu') return ekran(i, c, i.values[0]);
  if (['kopia', 'logo', 'nazwa', 'ekipa', 'cofnij', 'caly', 'server'].includes(akcja) && !arg) return ekran(i, c, akcja);
  if (akcja === 'opis') return zacznij(i, c, arg, { opis: ui.wartosc(i, 'opis'), nazwa: ui.wartosc(i, 'nazwa'), kolor: ui.wartosc(i, 'kolor'), funkcje: [].concat(ui.wartosc(i, 'funkcje') || []) });
  const zajety = ['postaw', 'odnowajuz', 'nazwyzmien', 'cofnijtak', 'kopiaprzywroc', 'panele-nowe', 'usuntak'].includes(akcja) && (buduje(c) || (akcja !== 'usuntak' && panel.braki(c)));
  if (zajety) return pokaz(c, i, zajety);

  // ── projekt ──
  if (['postaw', 'odnowa', 'odnowajuz', 'zmien', 'poprawka', 'losuj', 'styl'].includes(akcja)) {
    const sz = await Szkic.findOne({ _id: arg, guildId: guild.id }).lean();
    if (!sz) return pokaz(c, i, ui.notice('Ten projekt już **__wygasł__**. Zrób go **jeszcze raz**!', 'info', { rows: [ui.buttons(wrocMenu(ui))] }));
    const zmien = async (zmiany, uwaga) => pokaz(c, i, await podglad(c, await Szkic.findByIdAndUpdate(sz._id, zmiany, { returnDocument: 'after', lean: true }), uwaga));
    if (akcja === 'styl') return zmien({ 'plan.styl': i.values[0] });
    if (akcja === 'zmien') return i.showModal(ui.modal(`d:poprawka:${sz._id}`, 'Popraw Z AI', [{ id: 'co', label: 'Co Zmienić?', placeholder: 'np. mniej kanałów głosowych i dodaj strefę VIP', dlugie: true, max: 800 }]));
    if (akcja === 'poprawka' || akcja === 'losuj') {
      const zmiana = akcja === 'poprawka' ? ui.wartosc(i, 'co') : undefined;
      const ziarno = (sz.ziarno || 0) + 1;
      await czekaj(c, i, wlaczone() ? '**AI** już __projektuje__. To potrwa **do minuty**!' : '**Już** __układam__ projekt!');
      const { funkcje, ...poprzedni } = sz.plan;
      const r = await zaprojektuj(c, { rodzaj: sz.rodzaj, opis: sz.opis, nazwa: zmiana ? undefined : sz.plan.nazwa, kolor: zmiana ? undefined : sz.plan.kolor, funkcje, poprzedni: zmiana && poprzedni, zmiana, ziarno });
      const uwaga = r.zrodlo === 'ai' || (r.powod === 'klucz' && !zmiana) ? null : r.plan ? panel.POWOD[r.powod] : '**AI** się teraz __nie odzywa__, więc projekt zostaje **bez zmian**.';
      return zmien(r.plan ? { plan: { ...r.plan, funkcje }, ziarno, zrodlo: r.zrodlo } : { ziarno }, uwaga);
    }
    if (akcja === 'postaw') return postaw(i, c, sz, false);
    if (!wlasciciel(i.member)) return pokaz(c, i, tylkoWlasciciel(c));
    if (akcja === 'odnowa') return i.showModal(ui.modal(`d:odnowajuz:${sz._id}`, 'Serwer Od Nowa', [{ id: 'slowo', label: 'Wpisz: OD NOWA', description: 'Stare kanały i wiadomości znikną. Kopia kanałów i ról zrobi się sama.', placeholder: 'OD NOWA', max: 12 }]));
    if (!/^od\s*nowa$/i.test(ui.wartosc(i, 'slowo'))) return pokaz(c, i, ui.notice('**Nic** się nie zmieniło. Żeby ruszyć, wpisz __OD NOWA__.', 'info', { rows: [ui.buttons(wrocMenu(ui))] }));
    return postaw(i, c, sz, true);
  }
  // panele po samym Server Design
  if (akcja === 'panele-nowe') {
    await czekaj(c, i, '**Zaczynam!** To potrwa __chwilę__.');
    return poKolei(`serwer:${guild.id}`, async () => {
      const { zapisz } = await buduj.nowaBudowa(guild, i.user.id, 'panele', 'Panele');
      const l = silnik.lista.filter((m) => !m.wielokrotny && (m.key === 'logi' || (m.kanal && m.kanal !== 'czat' && kanaly.kanal(guild, c.g, m.kanal))));
      const zle = await postawPanele(guild, l, zapisz, postepNa(c, i));
      const c2 = await serwery.ctx(guild);
      return i.editReply(ui.forReply(gotowe(c2, { il: { kanaly: guild.channels.cache.filter((k) => k.type !== ChannelType.GuildCategory && !k.isThread?.()).size }, panele: l.length - zle.length, zle })));
    });
  }

  // ── wygląd ──
  if (akcja === 'wygladzapisz') {
    const kolor = poprawnyHex(ui.wartosc(i, 'kolor')) || kolorZTekstu(ui.wartosc(i, 'kolor'));
    if (!kolor) return pokaz(c, i, ui.notice('**Kolor** wpisz słowem albo kodem, np. __fioletowy__ lub __#8B5CF6__.', 'err', { rows: [ui.buttons(wrocMenu(ui))] }));
    const dodatki = [].concat(ui.wartosc(i, 'dodatki') || []);
    await czekaj(c, i, '**Przemalowuję** wszystkie __panele__!');
    await serwery.ustaw(guild, { marka: { ...c.g.marka, nazwa: S.linia(ui.wartosc(i, 'nazwa'), 28) || ui.marka.nazwa, emoji: jednaEmotka(ui.wartosc(i, 'emoji'), ui.marka.emoji), kolor, tlo: ui.wartosc(i, 'tlo') || ui.marka.tlo, banery: dodatki.includes('banery'), litery: dodatki.includes('litery') } });
    await emotki.zapewnij(paleta(kolor));
    await silnik.odswiezWszystkie(guild);
    await panel.odswiezPanel(guild);
    const c2 = await serwery.ctx(guild);
    return pokaz(c, i, c2.ui.panel({ title: 'Nowy Wygląd', ephemeral: true, footer: 'Panel Bota', blocks: [c2.ui.quote('**Tak** od teraz wygląda __Twój serwer__!', c2.ui.e('magia'))], rows: [c2.ui.buttons(wrocMenu(c2.ui))], banner: await c2.ui.baner('Nowy Wygląd', 'magia') }));
  }
  if (akcja === 'nazwystyl') return pokaz(c, i, ekranNazw(c, i.values[0]));
  if (akcja === 'nazwyzmien') {
    if (!STYLE_NAZW[arg]) return null;
    await czekaj(c, i, '**Zmieniam** nazwy, to potrwa __chwilę__!');
    return poKolei(`serwer:${guild.id}`, async () => {
      const zmiany = zaplanuj(guild, c.g, { ...ui.marka, styl: arg });
      const { d } = await buduj.nowaBudowa(guild, i.user.id, 'nazwy', 'Nazwy');
      await serwery.ustaw(guild, { 'marka.styl': arg });
      const postep = postepNa(c, i);
      let ok = 0;
      for (const [n, z] of zmiany.entries()) {
        await postep(`Zmieniam **nazwy**: \`${n + 1} z ${zmiany.length}\``);
        const poszlo = await guild.channels.cache.get(z.id)?.setName(z.bedzie, 'Aurabot – nazwy').then(() => true, () => false);
        if (!poszlo) continue;
        ok += 1;
        await Budowa.updateOne({ _id: d._id }, { $push: { zmienione: { id: z.id, bylo: z.bylo } } });
      }
      return i.editReply(ui.forReply(ui.notice(`**Gotowe!** Nowe nazwy: **${ok}**.${ok < zmiany.length ? ` Tych bez dostępu __nie ruszam__: **${zmiany.length - ok}**.` : ''}`, 'ok', { rows: [ui.buttons(ui.button('d:cofnij', 'Cofnij', ui.e('powrot')), wrocMenu(ui))] })));
    });
  }
  if (akcja === 'logoustaw') {
    if (!guild.members.me.permissions.has(P.ManageGuild)) return pokaz(c, i, ui.notice('**Daj** mi uprawnienie __Zarządzanie serwerem__, a od razu **ustawię** ikonę.', 'err'));
    await czekaj(c, i, '**Ustawiam** Twoje __logo__!');
    const plik = await plikLogo(ui, Number(arg) || 0, 1024);
    if (!plik) return pokaz(c, i, ui.notice('**Rysowanie** ma teraz __przerwę__. Spróbuj **za chwilę**!', 'err'));
    await guild.setIcon(plik.attachment, `Aurabot – logo (${i.user.username})`);
    return pokaz(c, i, ui.panel({ title: 'Logo Serwera', ephemeral: true, footer: 'Panel Bota', color: ui.KOLORY.ok, blocks: [ui.quote('**Nowe logo** już jest __ikoną serwera__!', ui.e('tak')), { file: plik }], rows: [ui.buttons(wrocMenu(ui))] }));
  }
  if (akcja === 'nazwazapisz') {
    if (!guild.members.me.permissions.has(P.ManageGuild)) return pokaz(c, i, ui.notice('**Daj** mi uprawnienie __Zarządzanie serwerem__, a od razu **zmienię** nazwę.', 'err'));
    await czekaj(c, i, '**Zmieniam** __nazwę__!');
    await guild.setName(ui.wartosc(i, 'nazwa'), `Aurabot (${i.user.username})`);
    return pokaz(c, i, ui.notice('**Nowa nazwa** serwera już __działa__!', 'ok', { rows: [ui.buttons(wrocMenu(ui))] }));
  }

  // ── ekipa ──
  if (akcja === 'rolaekipy' || akcja === 'rolazwykla') {
    const zle = [...i.values].some((id) => id === guild.id || guild.roles.cache.get(id)?.managed);
    if (zle) return i.reply(ui.notice('Tej roli **nie da się** tu __ustawić__. Wybierz inną!', 'err'));
    await i.deferUpdate();
    if (akcja === 'rolazwykla') {
      await serwery.ustaw(guild, { [`role.${arg}`]: i.values[0] });
      return pokaz(c, i, ekranEkipy(await serwery.ctx(guild), '**Zapisane!** Nowe osoby dostaną już __tę rolę__.'));
    }
    const stara = c.g.ekipa || {};
    const nowa = { ...Object.fromEntries(Object.entries(stara).filter(([id, p]) => p !== arg && guild.roles.cache.has(id))), ...Object.fromEntries(i.values.map((id) => [id, arg])) };
    await serwery.ustaw(guild, { ekipa: nowa });
    await dostepEkipy(guild, stara, nowa);
    return pokaz(c, i, ekranEkipy(await serwery.ctx(guild), '**Zapisane!** Kanały ekipy i tickety mają już __nowy dostęp__.'));
  }

  // ── kopie ──
  if (akcja === 'kopiazrob') { await czekaj(c, i, '**Zapisuję** cały __serwer__!'); await kopia.zrob(guild, `Kopia ${ui.dzien()}`, i.user.id); return pokaz(c, i, await ekranKopii(c, '**Kopia** jest już __zapisana__!')); }
  if (akcja === 'kopiakod') return i.showModal(ui.modal('d:kopiaszukaj', 'Wczytaj Z Kodu', [{ id: 'kod', label: 'Kod Kopii', placeholder: 'np. ABCD2345EF', max: 12, min: 8 }]));
  if (['kopiaszukaj', 'kopiawybor', 'kopiaprzywroc', 'kopiausun'].includes(akcja)) {
    const kod = akcja === 'kopiaszukaj' ? ui.wartosc(i, 'kod').toUpperCase() : akcja === 'kopiawybor' ? i.values[0] : arg;
    const k = await Kopia.findOne({ kod }).lean();
    if (!k) return pokaz(c, i, ui.notice('**Nie ma** kopii z takim __kodem__.', 'err', { rows: [ui.buttons(ui.button('d:kopia', 'Wróć', ui.e('powrot')))] }));
    if (akcja === 'kopiausun') { if (k.guildId === guild.id) await Kopia.deleteOne({ _id: k._id }); return pokaz(c, i, await ekranKopii(c, '**Kopia** jest __usunięta__.')); }
    if (akcja !== 'kopiaprzywroc') return pokaz(c, i, ekranJednej(c, k));
    await czekaj(c, i, '**Zaczynam!** To potrwa __chwilę__.');
    return poKolei(`serwer:${guild.id}`, async () => {
      const { zapisz } = await buduj.nowaBudowa(guild, i.user.id, 'kopia', k.nazwa);
      const postep = postepNa(c, i);
      const r = await kopia.wczytaj(guild, k, { zapisz, postep: (n, z) => postep(`Wracają **kanały**: \`${n} z ${z}\``) });
      await silnik.napraw(guild);
      await panel.odswiezPanel(guild);
      return i.editReply(ui.forReply(ui.notice(r.role || r.kanaly ? `**Gotowe!** Wróciło: ${ui.odm(r.kanaly, 'kanał', 'kanały', 'kanałów')} i ${ui.odm(r.role, 'rola', 'role', 'ról')}.` : '**Niczego** tu nie __brakowało__.', 'ok', { rows: [ui.buttons(ui.button('d:cofnij', 'Cofnij', ui.e('powrot')), wrocMenu(ui))] })));
    });
  }

  if (akcja === 'cofnijtak') {
    const d = await buduj.ostatnia(guild);
    if (!d || String(d._id) !== arg) return ekran(i, c, 'cofnij');
    if (d.rodzaj === 'od nowa' && !wlasciciel(i.member)) return pokaz(c, i, tylkoWlasciciel(c));
    await czekaj(c, i, '**Cofam** ostatnią __zmianę__!');
    return poKolei(`serwer:${guild.id}`, async () => {
      await buduj.cofnij(guild, d, { postep: postepNa(c, i) });
      const c2 = await serwery.ctx(guild);
      await panel.odswiezPanel(guild).catch(() => {});
      const p = c2.ui.notice('**Cofnięte!** Wszystko jest tak, jak __wcześniej__.', 'ok', { rows: [c2.ui.buttons(wrocMenu(c2.ui))] });
      return i.editReply(ui.forReply(p)).catch(() => {});
    });
  }
  if (akcja === 'usuntak') {
    if (!wlasciciel(i.member)) return pokaz(c, i, tylkoWlasciciel(c));
    if (!/^usu[nń]$/i.test(ui.wartosc(i, 'slowo'))) return pokaz(c, i, ui.notice('**Nic** się nie zmieniło. Żeby usunąć dane, wpisz __USUŃ__.', 'info'));
    await czekaj(c, i, '**Usuwam** dane __tego serwera__!');
    await usunDane(guild.id);
    serwery.zapomnij(guild.id);
    return pokaz(c, i, ui.notice('**Gotowe!** Bot nic już __nie pamięta__ o tym serwerze.', 'ok'));
  }
  return null;
}
module.exports = { handle, ekran, okno, zacznij, zaprojektuj, podglad, postawPanele, RODZAJE };
