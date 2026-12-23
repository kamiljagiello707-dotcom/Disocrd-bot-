// 💧 Anatrade™︲PANEL OWNERA (właściciel i współwłaściciel): wybierasz cennik → wpisujesz nową cenę → gotowe.
// Cennik na kanale przemalowuje się sam, a nowe tickety liczą już po nowym kursie. Tu też dodajesz i usuwasz cenniki.
// „Metody Płatności” = które są włączone i z jaką prowizją. „Ustawienia” (procent sprzedawcy, najmniejsza opłata, adres LTC,
// czas na potwierdzenie zakupu, emotki w nagłówkach) zmienia tylko właściciel.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const cennik = require('./cennik.js');
const rozliczenia = require('./settlements.js');
const sellers = require('../services/sellers.js');
const ltc = require('../services/ltc.js');
const ustawienia = require('../services/ustawienia.js');
const { Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.cennik;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const BRAK = '**Tego cennika** już __nie ma__.';
const LUZEM = 25; // tyle pozycji mieści menu w formularzu zakupu
const MAX_GODZIN = 168; // najdłuższy czas na potwierdzenie zakupu
const MAX_PROWIZJA = 50; // %

registry.register('owner', async (guild) => {
  const tx = config.texts.owner;
  const cenniki = await cennik.lista(guild.id);
  return ui.staly({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'korona')],
    rows: [
      ui.select('ow:pick', tx.placeholder, cenniki.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) }))),
      ui.buttons(ui.button('ow:add', 'Dodaj Cennik', e('plus'), 'gray', cenniki.length >= C.max), ui.button('ow:del', 'Usuń Cennik', e('kosz'), 'gray', !cenniki.length)),
      ui.buttons(ui.button('ow:pay', 'Metody Płatności', e('portfel')), ui.button('pd:data', 'Dane Płatnicze', e('karta')), ui.button('ow:set', 'Ustawienia', e('ustawienia'))),
    ],
    banner: 'owner',
    footer: 'Panel Ownera',
  });
});

// ───────────── okienka ─────────────
const ikonki = (wybrana) => ({ id: 'icon', label: 'Ikonka', type: 'select', placeholder: 'Wybierz ikonkę...', options: C.icons.map((x) => ({ label: x.name, value: x.icon, emoji: e(x.icon), default: x.icon === wybrana })) });
const statusy = (p) => ({
  id: 'status', label: 'Status', type: 'select',
  options: [
    { label: p.kind === 'kurs' ? 'Kaska Dostępna' : 'Dostępne', value: 'jest', emoji: e('tak'), default: !p.soldOut },
    { label: p.kind === 'kurs' ? 'Brak Kaski' : 'Brak', value: 'brak', emoji: e('nie'), default: p.soldOut },
  ],
});
const plnTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : '');
const polePozycji = (items = []) => ({ id: 'items', label: 'Pozycje (Każda W Nowej Linii)', style: 'paragraph', placeholder: 'CFG Lifesteal: 10\nCFG BoxPvP: 15', max: 1500, value: items.map((x) => `${x.name}: ${plnTxt(x.priceGr)}`).join('\n') });

function okienkoZmiany(p) {
  if (p.kind === 'lista') return ui.modal(`ow:save:${p.key}`, p.name, [polePozycji(p.items), statusy(p)]);
  const [zwykly, wiekszy] = kasa.progi(p);
  return ui.modal(`ow:save:${p.key}`, p.name, [
    { id: 'rate', label: 'Ile $ Za 1 PLN', placeholder: 'np. 10500', value: zwykly?.kurs, max: 16 },
    { id: 'big', label: 'Ile $ Za 1 PLN Przy Większej Kwocie', placeholder: 'np. 11000 (puste = jeden kurs)', value: wiekszy?.kurs, required: false, max: 16 },
    { id: 'from', label: 'Od Ilu PLN Jest Większa Kwota', placeholder: 'np. 100', value: plnTxt(wiekszy?.odGr), required: false, max: 12 },
    { id: 'min', label: 'Minimalne Zamówienie (PLN)', placeholder: 'np. 10', value: plnTxt(p.minGr), required: false, max: 12 },
    statusy(p),
  ]);
}
const okienkoNowego = (kind) =>
  ui.modal(`ow:create:${kind}`, 'Dodaj Cennik', [
    { id: 'name', label: 'Nazwa', placeholder: kind === 'kurs' ? 'np. Anarchia Lifesteal' : 'np. Itemki', min: 2, max: 40 },
    ikonki(C.icons[0].icon),
    ...(kind === 'kurs'
      ? [{ id: 'rate', label: 'Ile $ Za 1 PLN', placeholder: 'np. 10500', max: 16 }, { id: 'big', label: 'Ile $ Za 1 PLN Od 100 PLN (Opcjonalnie)', placeholder: 'np. 11000', required: false, max: 16 }, { id: 'min', label: 'Minimalne Zamówienie (PLN)', placeholder: 'np. 10', required: false, max: 12 }]
      : [polePozycji()]),
  ]);

// ───────────── sprawdzanie tego, co wpisał właściciel → { dane } albo { blad } ─────────────
function czytajKurs(i, odDomyslnie = '') {
  const v = (id) => String(ui.wartosc(i, id) || '').trim();
  const kurs = kasa.liczba(v('rate'));
  if (!kurs) return { blad: '**Kurs** wpisz jako liczbę, np. __10500__.' };
  const duzy = v('big') ? kasa.liczba(v('big')) : null;
  if (v('big') && !duzy) return { blad: '**Większy kurs** wpisz jako liczbę, np. __11000__.' };
  if (duzy && duzy <= kurs) return { blad: '**Kurs** przy większej kwocie musi być __wyższy__ niż zwykły.' };
  const minGr = v('min') ? ui.grosze(v('min')) : 0;
  if (minGr === null) return { blad: '**Minimalne zamówienie** wpisz jako liczbę, np. __10__.' };
  const odGr = duzy ? ui.grosze(v('from') || odDomyslnie || '100') : 0;
  if (duzy && !odGr) return { blad: '**Większą kwotę** wpisz jako liczbę, np. __100__.' };
  if (duzy && odGr <= minGr) return { blad: '**Większa kwota** musi być wyższa niż __minimalne zamówienie__.' };
  return { dane: { tiers: cennik.progi(kurs, duzy, odGr), minGr } };
}
// nazwa bez znaków formatowania („CFG_Lifesteal” → „CFG Lifesteal”)
const nazwaZ = (s) => ui.clean(s).replace(/[*~|]/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const POZYCJA = /^(.+?)(?:\s*[:=–-]\s*|\s+)(\d{1,6}(?:[.,]\d{1,2})?\s*(?:zł|zl|pln)?)$/i;
function czytajPozycje(i) {
  const items = [];
  for (const l of String(ui.wartosc(i, 'items') || '').split('\n').map((x) => ui.clean(x)).filter(Boolean)) {
    const m = POZYCJA.exec(l);
    const priceGr = m && ui.grosze(m[2]);
    const name = m && nazwaZ(m[1]);
    if (!name || !priceGr) return { blad: `**Popraw** linię ${ui.code(ui.tnij(l, 60))} - wzór to __Nazwa: cena__.` };
    if (name.length > 40) return { blad: `**Za długa** nazwa: ${ui.code(ui.tnij(name, 60))}.` };
    if (items.some((x) => x.name.toLowerCase() === name.toLowerCase())) return { blad: `**Pozycja** ${ui.code(name)} jest wpisana __dwa razy__.` };
    items.push({ name, priceGr });
  }
  return items.length ? { dane: { items } } : { blad: '**Wpisz** chociaż __jedną__ pozycję.' };
}
// menu w formularzu zakupu mieści 25 pozycji ze wszystkich list razem
async function zaDuzoPozycji(guildId, kind, items, pomin) {
  if (kind !== 'lista') return null;
  const inne = (await cennik.lista(guildId, { kind: 'lista' })).filter((p) => p.key !== pomin).reduce((n, p) => n + p.items.length, 0);
  return inne + items.length > LUZEM ? `**Za dużo** pozycji - razem mieści się ${ui.code(LUZEM)}, a masz ${ui.code(inne + items.length)}.` : null;
}

const nazwaKanalu = (p) => (p.channelId ? `<#${p.channelId}>` : ui.code(p.name));
// ceny w jednej linii (logi)
const opisCen = (p) => (p.kind === 'kurs' ? kasa.progi(p).map((x) => `${x.odGr ? `od ${kasa.pln(x.odGr)}: ` : ''}${kasa.pelna(x.kurs)}`).join(' / ') : p.items.map((x) => `${x.name} ${ui.zl(x.priceGr)}`).join(', '));

// ───────────── metody płatności ─────────────
const PCT = (txt) => Math.round(Number(String(txt).replace(',', '.').replace('%', '').trim()) * 10) / 10;
const pct = (n) => ui.code(`${String(n).replace('.', ',')}%`);
function widokMetod(guildId) {
  const metody = ustawienia.metody(guildId);
  return ui.panel({
    title: 'Metody Płatności',
    blocks: [metody.map((m) => ui.li(`**${m.name}** - ${m.on ? `prowizja ${pct(m.fee)}` : 'wyłączona'}`, e(m.on ? 'tak' : 'nie'))).join('\n')],
    rows: [ui.select('ow:payPick', 'Wybierz metodę, którą chcesz zmienić...', metody.map((m) => ({ label: m.name, value: m.id, emoji: e(m.emoji) })))],
    ephemeral: true,
    footer: 'Panel Ownera',
  });
}
const okienkoMetody = (m) =>
  ui.modal(`ow:payM:${m.id}`, m.name, [
    { id: 'status', label: 'Status', type: 'select', options: [{ label: 'Włączona', value: 'on', emoji: e('tak'), default: m.on }, { label: 'Wyłączona', value: 'off', emoji: e('nie'), default: !m.on }] },
    { id: 'fee', label: 'Prowizja (%)', description: 'Dolicza się sama do kwoty, którą płaci klient', placeholder: 'np. 0 albo 5', value: String(m.fee), required: false, max: 5 },
  ]);
async function zapiszMetode(i, id) {
  const m = ustawienia.metoda(i.guildId, id);
  if (!m) return i.reply(ODP('**Tej metody** już __nie ma__.', 'err'));
  const on = ui.wartosc(i, 'status') !== 'off';
  const fee = PCT(ui.wartosc(i, 'fee') || 0);
  if (!(fee >= 0 && fee <= MAX_PROWIZJA)) return i.reply(ODP(`**Prowizję** wpisz jako liczbę od ${ui.code(0)} do ${ui.code(MAX_PROWIZJA)}.`, 'err'));
  if (!on && !ustawienia.wlaczone(i.guildId).some((x) => x.id !== id)) return i.reply(ODP('**Chociaż jedna** metoda musi zostać __włączona__.', 'err'));
  if (i.isFromMessage?.()) await i.deferUpdate();
  else await i.deferReply({ flags: ui.EPH });
  await ustawienia.ustaw(i.guildId, 'pay', { ...ustawienia.wez(i.guildId, 'pay'), [id]: { on, fee } });
  await i.editReply(ui.forEdit(widokMetod(i.guildId)));
  if (m.on === on && m.fee === fee) return null;
  registry.refreshSoon(i.guild, 'payments', 1000);
  return log(i.guild, 'finanse', 'Zmiana Metody Płatności', [
    ui.row('Metoda', ui.code(m.name), e(m.emoji)),
    m.on === on ? null : ui.row('Status', ui.code(on ? 'Włączona' : 'Wyłączona'), e(on ? 'tak' : 'nie')),
    m.fee === fee ? null : ui.row('Prowizja', `${pct(m.fee)} ➜ ${pct(fee)}`, e('procent')),
    ui.row('Zmienia', `<@${i.user.id}>`, e('korona')),
  ], { user: i.user });
}

// ───────────── ustawienia (tylko właściciel) ─────────────
const NAGLOWKI = [{ label: 'Pasujące Do Panelu', value: 'panel', emoji: '🎫' }, { label: `Wszędzie ${config.brandEmoji}`, value: 'sklep', emoji: config.brandEmoji }];
async function teraz(guildId) {
  const [share, adres] = await Promise.all([sellers.udzial(guildId), rozliczenia.adres(guildId)]);
  return { share, adres, minGr: ustawienia.wez(guildId, 'minFeeGr'), godziny: ustawienia.wez(guildId, 'lcHours'), naglowki: ustawienia.wez(guildId, 'headerEmoji') };
}
async function okienkoUstawien(i) {
  const t = await teraz(i.guildId);
  return i.showModal(
    ui.modal('ow:setM', 'Ustawienia', [
      { id: 'share', label: 'Ile % Zostaje U Sprzedawcy?', description: 'Reszta z każdego zamówienia jest do oddania', placeholder: 'np. 90', value: t.share, max: 5 },
      { id: 'fee', label: 'Najmniejsza Opłata Przy Rozliczeniu (PLN)', description: '0 = sprzedawca oddaje dokładnie tyle, ile wychodzi', placeholder: 'np. 5', value: plnTxt(t.minGr) || '0', required: false, max: 8 },
      { id: 'ltc', label: 'Adres LTC Do Rozliczeń', description: 'Puste = adres z pliku .env', placeholder: 'np. ltc1q...', value: t.adres, required: false, max: 100 },
      { id: 'hours', label: 'Ile Godzin Na Potwierdzenie Zakupu?', description: 'Potem zakup jest bez gwarancji', placeholder: 'np. 24', value: t.godziny, max: 3 },
      { id: 'header', label: 'Emotki W Nagłówkach', type: 'select', options: NAGLOWKI.map((x) => ({ ...x, default: x.value === t.naglowki })) },
    ]),
  );
}
async function zapiszUstawienia(i) {
  const share = PCT(ui.wartosc(i, 'share'));
  const adres = String(ui.wartosc(i, 'ltc') || '').replace(/\s+/g, '');
  const minGr = ui.grosze(ui.wartosc(i, 'fee') || '0');
  const godziny = Number(ui.wartosc(i, 'hours'));
  const naglowki = ui.wartosc(i, 'header') === 'sklep' ? 'sklep' : 'panel';
  const zle = !(share >= 0 && share <= 100) ? `**Procent** wpisz jako liczbę od ${ui.code(0)} do ${ui.code(100)}.`
    : minGr === null ? '**Najmniejszą opłatę** wpisz jako liczbę, np. __5__.'
    : adres && !ltc.czyAdres(adres) ? 'To **nie jest** adres __LTC__.'
    : !(Number.isInteger(godziny) && godziny >= 1 && godziny <= MAX_GODZIN) ? `**Czas** na potwierdzenie wpisz w godzinach, od ${ui.code(1)} do ${ui.code(MAX_GODZIN)}.`
    : null;
  if (zle) return i.reply(ODP(zle, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const przed = await teraz(i.guildId);
  await Guild.updateOne({ guildId: i.guildId }, { sharePct: share, ltcAddress: adres }, { upsert: true });
  for (const [klucz, nowa, stara] of [['minFeeGr', minGr, przed.minGr], ['lcHours', godziny, przed.godziny], ['headerEmoji', naglowki, przed.naglowki]]) if (nowa !== stara) await ustawienia.ustaw(i.guildId, klucz, nowa);
  const po = await teraz(i.guildId); // puste pole LTC = adres z .env (jak jest)
  const zmiany = [
    po.share !== przed.share ? ui.row('Procent Sprzedawcy', `${pct(przed.share)} ➜ ${pct(po.share)}`, e('procent')) : null,
    po.minGr !== przed.minGr ? ui.row('Najmniejsza Opłata', `${ui.code(ui.zl(przed.minGr))} ➜ ${ui.code(ui.zl(po.minGr))}`, e('paragon')) : null,
    po.adres !== przed.adres ? ui.row('Adres LTC', ui.code(po.adres || 'Wyłączony'), e('ltc')) : null,
    po.godziny !== przed.godziny ? ui.row('Czas Na Potwierdzenie', `${ui.code(`${przed.godziny} h`)} ➜ ${ui.code(`${po.godziny} h`)}`, e('zegar')) : null,
    po.naglowki !== przed.naglowki ? ui.row('Emotki W Nagłówkach', ui.code(po.naglowki === 'sklep' ? `Wszędzie ${config.brandEmoji}` : 'Pasujące Do Panelu'), e('obraz')) : null,
  ].filter(Boolean);
  if (!zmiany.length) return i.editReply(ui.forEdit(ODP('**Nic** się nie __zmieniło__.', 'info')));
  for (const k of ['percents', 'settlements', 'admin']) registry.refreshSoon(i.guild, k);
  if (po.naglowki !== przed.naglowki) ui.ustawNaglowki(po.naglowki);
  await i.editReply(ui.forEdit(ODP('**Ustawienia** są już __zapisane__!')));
  await log(i.guild, 'finanse', 'Zmiana Ustawień', [...zmiany, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  // nowe emotki w nagłówkach – bot przemalowuje po kolei wszystkie panele
  if (po.naglowki !== przed.naglowki) await registry.refreshAll(i.client);
  return null;
}

// ───────────── obsługa ─────────────
async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'set' || akcja === 'setM') {
    if (!ids.isOwner(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
    return akcja === 'set' ? okienkoUstawien(i) : zapiszUstawienia(i);
  }
  if (akcja === 'pay') return i.reply(widokMetod(i.guildId));
  if (akcja === 'payPick') {
    const m = ustawienia.metoda(i.guildId, i.values[0]);
    return m ? i.showModal(okienkoMetody(m)) : i.reply(ODP('**Tej metody** już __nie ma__.', 'err'));
  }
  if (akcja === 'payM') return zapiszMetode(i, arg);

  if (akcja === 'pick') {
    const p = await cennik.jeden(i.guildId, i.values[0]);
    await (p ? i.showModal(okienkoZmiany(p)) : i.reply(ODP(BRAK, 'err')));
    return registry.reset(i, 'owner');
  }
  if (akcja === 'save') {
    const p = await cennik.jeden(i.guildId, arg);
    if (!p) return i.reply(ODP(BRAK, 'err'));
    const { dane, blad } = p.kind === 'kurs' ? czytajKurs(i) : czytajPozycje(i);
    const zle = blad || (await zaDuzoPozycji(i.guildId, p.kind, dane.items, p.key));
    if (zle) return i.reply(ODP(zle, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const nowy = await cennik.zmien(i.guild, p, { ...dane, soldOut: ui.wartosc(i, 'status') === 'brak' }, i.user.id);
    if (!nowy) return i.editReply(ui.forEdit(ODP(BRAK, 'err')));
    await i.editReply(ui.forEdit(ODP(`**Cennik** ${nazwaKanalu(nowy)} jest już __zmieniony__!`)));
    return log(i.guild, 'ogolne', 'Zmiana Cennika', [
      ui.row('Cennik', ui.code(p.name), e(p.icon)),
      opisCen(p) === opisCen(nowy) ? null : ui.row('Było', ui.code(ui.tnij(opisCen(p), 500)), e('minus')),
      ui.row('Jest', ui.code(ui.tnij(opisCen(nowy), 500)), e('plus')),
      p.minGr === nowy.minGr ? null : ui.row('Minimalne Zamówienie', ui.code(ui.zl(nowy.minGr)), e('metki')),
      p.soldOut === nowy.soldOut ? null : ui.row('Status', ui.code(nowy.soldOut ? 'Brak' : 'Dostępne'), e('info')),
      ui.row('Zmienia', `<@${i.user.id}>`, e('korona')),
    ], { user: i.user });
  }

  // ── nowy cennik: najpierw rodzaj, potem okienko
  if (akcja === 'add')
    return i.reply(
      ui.panel({
        title: 'Dodaj Cennik',
        blocks: [ui.zaczepka({ body: '**Co** będziesz __sprzedawać__?', cta: '**Kliknij** jeden z przycisków __**poniżej**__!' }, 'plus')],
        rows: [ui.buttons(ui.button('ow:new:kurs', 'Kaska Na Serwerze', e('pieniadze')), ui.button('ow:new:lista', 'Rzeczy Z Ceną', e('koszyk')))],
        ephemeral: true,
        footer: 'Panel Ownera',
      }),
    );
  if (akcja === 'new') return i.showModal(okienkoNowego(arg === 'lista' ? 'lista' : 'kurs'));
  if (akcja === 'create') {
    const kind = arg === 'lista' ? 'lista' : 'kurs';
    const name = nazwaZ(ui.wartosc(i, 'name'));
    const cenniki = await cennik.lista(i.guildId);
    const { dane, blad } = kind === 'kurs' ? czytajKurs(i) : czytajPozycje(i);
    const zle = name.length < 2 ? '**Nazwa** jest za __krótka__.'
      : cenniki.length >= C.max ? `**Masz już** ${ui.code(C.max)} cenników - usuń któryś, żeby dodać __nowy__.`
      : cenniki.some((p) => p.name.toLowerCase() === name.toLowerCase()) ? `**Cennik** ${ui.code(name)} już __istnieje__.`
      : blad || (await zaDuzoPozycji(i.guildId, kind, dane.items));
    if (zle) return i.reply(ODP(zle, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const ikona = C.icons.find((x) => x.icon === ui.wartosc(i, 'icon')) || C.icons[0];
    const { p, ch } = await cennik.dodaj(i.guild, { name, kind, icon: ikona.icon, emoji: ikona.emoji, ...dane }, i.user.id);
    const nowy = { ...p.toObject(), channelId: ch.id };
    await i.editReply(ui.forEdit(ODP(`**Cennik** ${nazwaKanalu(nowy)} jest już __gotowy__!`)));
    return log(i.guild, 'ogolne', 'Nowy Cennik', [ui.row('Cennik', ui.code(name), e(ikona.icon)), ui.row('Ceny', ui.code(ui.tnij(opisCen(nowy), 500)), e('cena')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag')), ui.row('Dodaje', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  }

  // ── usuwanie: wybór → potwierdzenie (kanał znika na stałe)
  if (akcja === 'del') {
    const cenniki = await cennik.lista(i.guildId);
    if (!cenniki.length) return i.reply(ODP('**Nie ma** żadnego __cennika__.', 'err'));
    return i.reply(
      ui.panel({
        title: 'Usuń Cennik',
        blocks: [ui.zaczepka({ body: '**Który** cennik ma __zniknąć__?', cta: '**Wybierz** cennik z menu __**poniżej**__!' }, 'kosz')],
        rows: [ui.select('ow:rm', 'Wybierz cennik...', cenniki.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) })))],
        ephemeral: true,
        footer: 'Panel Ownera',
      }),
    );
  }
  if (akcja === 'rm' || akcja === 'rmOk') {
    const p = await cennik.jeden(i.guildId, akcja === 'rm' ? i.values[0] : arg);
    if (!p) return i.update(ui.forEdit(ODP(BRAK, 'err')));
    if (akcja === 'rm')
      return i.update(
        ui.forEdit(ui.panel({ title: 'Usuń Cennik', blocks: [ui.quote(`${ui.code(p.name)} zniknie **razem** z __kanałem__. Na pewno?`, e('uwaga'))], rows: [ui.buttons(ui.button(`ow:rmOk:${p.key}`, 'Usuń Cennik', e('kosz'), 'red'))], ephemeral: true, color: ui.KOLORY.err, footer: 'Panel Ownera' })),
      );
    await i.update(ui.forEdit(ODP(`**Cennik** ${ui.code(p.name)} został __usunięty__.`)));
    await cennik.usun(i.guild, p);
    return log(i.guild, 'ogolne', 'Cennik Usunięty', [ui.row('Cennik', ui.code(p.name), e(p.icon)), ui.row('Ceny', ui.code(ui.tnij(opisCen(p), 500)), e('cena')), ui.row('Usuwa', `<@${i.user.id}>`, e('korona'))], { user: i.user });
  }
  return null;
}

module.exports = { name: 'panel ownera', prefix: 'ow', handle };
