// 🎄 ChristasShop ˈ PANEL ZARZĄDZANIA – cały sklep bez komend:
// sklep otwarty/zamknięty • PRODUKTY (dodaj kategorię / podkategorię / produkt, edytuj cenę i stan, usuń) • BLACKLISTA (dodaj / zdejmij)
// • powiadomienia (karta, ping, PV, restock, dzienne LC) • weryfikacja • statystyki • odśwież panele.
// Wszystko zapisuje się w data/ – panele odświeżają się same.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const sales = require('../sales.js');
const counters = require('../counters.js');
const registry = require('./registry.js');
const products = require('./products.js');
const blacklist = require('./blacklist.js');
const { log } = require('../logs.js');

const T = () => config.texts.admin;
const dzisKlucz = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone });
const EPH = MessageFlags.Ephemeral;

// ───────────── panel główny ─────────────
const OPCJE = () => [
  { label: S.otwarty() ? 'Zamknij Sklep' : 'Otwórz Sklep', value: 'sklep', emoji: ui.e(S.otwarty() ? 'lock' : 'unlock'), description: S.otwarty() ? 'Wstrzymaj nowe zamówienia' : 'Przyjmuj znowu zamówienia' },
  { label: 'Produkty', value: 'products', emoji: ui.e('package'), description: 'Dodaj, edytuj i usuń produkty' },
  { label: 'Blacklista', value: 'blacklist', emoji: ui.e('hammer'), description: 'Dodaj albo zdejmij osobę' },
  { label: 'Powiadomienia', value: 'notify', emoji: ui.e('bell'), description: 'Karta, pingi, PV, restock, dzienne LC' },
  { label: 'Weryfikacja', value: 'verify', emoji: ui.e('verify'), description: 'Działanie i minimalny wiek konta' },
  { label: 'Statystyki', value: 'stats', emoji: ui.e('chart'), description: 'Obrót, zamówienia, sprzedawcy' },
  { label: 'Odśwież Panele', value: 'refresh', emoji: ui.e('refund'), description: 'Przemaluj wszystkie panele i liczniki' },
];

function buildAdmin() {
  const dzis = sales.dzienStat(dzisKlucz());
  const tk = db.load('tickets');
  return ui.panel({
    title: T().title,
    blocks: [
      [
        ui.row(ui.e(S.otwarty() ? 'unlock' : 'lock'), 'Sklep', ui.code(S.otwarty() ? 'Otwarty' : 'Zamknięty')),
        ui.row(ui.e('ticket'), 'Otwarte Tickety', ui.code(Object.keys(tk.open || {}).length)),
        ui.row(ui.e('chart'), 'Dzisiaj', ui.code(`${ui.odm(dzis.transakcje, 'transakcja', 'transakcje', 'transakcji')} . ${ui.kwota(dzis.obrot)}`)),
        ui.row(ui.e('legit'), 'Legit Checki', ui.code(`${db.load('legit').count || 0} . dziś ${dzis.lc}`)),
        ui.row(ui.e('hammer'), 'Blacklista', ui.code(Object.keys(db.load('blacklist').list || {}).length)),
      ].join('\n'),
      ui.cta(ui.fill(T().cta, { czas: ui.ts(ui.now(), 'R') })),
    ],
    rows: [ui.select('ad:menu', T().placeholder, OPCJE())],
    banner: 'admin',
  });
}
registry.register('admin', () => buildAdmin());

// ───────────── statystyki ─────────────
function buildStaty() {
  const l = sales.lista();
  const teraz = ui.now();
  const suma = (lista) => `${ui.odm(lista.length, 'transakcja', 'transakcje', 'transakcji')} . ${ui.kwota(sales.suma(lista))}`;
  const dzis = l.filter((x) => sales.dzien(x.at) === dzisKlucz());
  const tydz = l.filter((x) => teraz - x.at < 7 * 86400);
  const miesiac = l.filter((x) => teraz - x.at < 30 * 86400);
  const sprzedawcy = {};
  for (const x of l) if (x.sellerId) sprzedawcy[x.sellerId] = sales.r2((sprzedawcy[x.sellerId] || 0) + x.kwota);
  const top = Object.entries(sprzedawcy)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const oceny = db.load('tickets').ratings || [];
  const sr = oceny.length ? oceny.reduce((a, x) => a + x.n, 0) / oceny.length : 0;
  return ui.panel({
    title: 'Statystyki',
    blocks: [
      [
        ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(suma(dzis))),
        ui.row(ui.e('time'), '7 Dni', ui.code(suma(tydz))),
        ui.row(ui.e('calendar'), '30 Dni', ui.code(suma(miesiac))),
        ui.row(ui.e('chart'), 'Łącznie', ui.code(suma(l))),
        ui.row(ui.e('money'), 'Średnia Transakcja', ui.code(ui.kwota(l.length ? sales.suma(l) / l.length : 0))),
        ui.row(ui.e('star'), 'Ocena Obsługi', ui.code(oceny.length ? `${sr.toFixed(2)} / 5 . ${oceny.length} ocen` : 'brak ocen')),
      ].join('\n'),
      top.length ? `${ui.quote(ui.e('crown'), '**Top Sprzedawców:**')}\n${top.map(([id, kw], i) => `${i + 1}. <@${id}> · ${ui.code(ui.kwota(kw))}`).join('\n')}` : null,
    ],
    rows: [ui.buttons(ui.button('ad:dailynow', 'Wyślij Raport Za Wczoraj', ui.e('calendar')))],
    ephemeral: true,
  });
}

// ───────────── przełączniki (zielony = włączone) ─────────────
const przelacznik = (id, label, wl) => ui.button(id, `${label}: ${wl ? 'Wł.' : 'Wył.'}`, ui.e(wl ? 'ok' : 'no'), wl ? 'green' : 'gray');
const wl = (b) => (b ? 'wł.' : 'wył.');
function buildPowiadomienia() {
  return ui.panel({
    title: 'Powiadomienia',
    blocks: [
      [
        ui.row(ui.e('bell'), 'Karta Zamówienia', ui.code(`${wl(S.notify('card'))} . ${ids.channelId('orders') ? 'kanał #zamówienia' : 'brak kanału - odpal /setup'}`)),
        ui.row(ui.e('users'), 'Ping Sprzedawców', ui.code(wl(S.notify('ping')))),
        ui.row(ui.e('user'), 'PV Do Sprzedawców', ui.code(wl(S.notify('dm')))),
        ui.row(ui.e('bell'), 'PV Do Klienta (Status)', ui.code(wl(S.notify('client')))),
        ui.row(ui.e('package'), 'Ogłoszenie Restocku', ui.code(wl(S.notify('restock')))),
        ui.row(ui.e('calendar'), 'Dzienne LC', ui.code(wl(S.daily()))),
      ].join('\n'),
    ],
    rows: [
      ui.buttons(przelacznik('ad:tog:card', 'Karta', S.notify('card')), przelacznik('ad:tog:ping', 'Ping', S.notify('ping')), przelacznik('ad:tog:dm', 'PV', S.notify('dm'))),
      ui.buttons(przelacznik('ad:tog:client', 'Klient', S.notify('client')), przelacznik('ad:tog:restock', 'Restock', S.notify('restock')), przelacznik('ad:tog:daily', 'Dzienne LC', S.daily())),
    ],
    ephemeral: true,
  });
}
function buildWeryfikacja() {
  const dni = S.verify('minAccountDays');
  return ui.panel({
    title: 'Weryfikacja',
    blocks: [
      [
        ui.row(ui.e('verify'), 'Weryfikacja', ui.code(S.verify('enabled') ? 'wł.' : 'wył. - rola od razu po wejściu')),
        ui.row(ui.e('idea'), 'Działanie', ui.code(S.verify('captcha') ? 'wł.' : 'wył. - sam przycisk')),
        ui.row(ui.e('calendar'), 'Min. Wiek Konta', ui.code(dni ? ui.odm(dni, 'dzień', 'dni', 'dni') : 'bez limitu')),
      ].join('\n'),
    ],
    rows: [ui.buttons(przelacznik('ad:tog:verify', 'Weryfikacja', S.verify('enabled')), przelacznik('ad:tog:captcha', 'Działanie', S.verify('captcha')), ui.button('ad:age', 'Wiek Konta', ui.e('calendar')))],
    ephemeral: true,
  });
}

// ───────────── produkty ─────────────
function buildProdukty() {
  const w = products.wszystkie();
  const brak = w.filter((f) => !products.dostepny(f.item));
  return ui.panel({
    title: 'Produkty',
    blocks: [
      [
        ui.row(ui.e('folder'), 'Kategorie', ui.code(products.P().cats.length)),
        ui.row(ui.e('tag'), 'Podkategorie', ui.code(products.wszystkiePodkat().length)),
        ui.row(ui.e('package'), 'Produkty', ui.code(w.length)),
        ui.row(ui.e('warn'), 'Brak Na Stanie', brak.length ? brak.slice(0, 5).map((f) => ui.code(f.item.name)).join(' . ') : ui.code('0')),
      ].join('\n'),
      ui.cta('**Stan** spada __sam__ po realizacji • wpisz stan > 0, a bot **ogłosi restock**.'),
    ],
    rows: [
      ui.buttons(ui.button('ad:pa:cat', 'Kategoria', ui.e('plus')), ui.button('ad:pa:sub', 'Podkategoria', ui.e('plus')), ui.button('ad:pa:item', 'Produkt', ui.e('plus'))),
      ui.buttons(ui.button('ad:pe', 'Edytuj Produkt', ui.e('pencil')), ui.button('ad:pd', 'Usuń', ui.e('no'), 'red')),
    ],
    ephemeral: true,
  });
}
const wybor = (customId, tekst, opcje, wstecz = 'ad:prod') =>
  ui.mini(ui.quote(ui.e('arrow'), tekst), [ui.select(customId, '💡 ˈ Wybierz z listy!', opcje), ui.buttons(ui.button(wstecz, 'Powrót', ui.e('arrow')))]);
const opcjeKat = () => products.P().cats.map((c) => ({ label: c.name, value: c.id, emoji: products.ikona(c.emoji), description: `${c.subs.length} podkat.` }));
const opcjePodkat = () => products.wszystkiePodkat().map(({ cat, sub }) => ({ label: sub.name, value: sub.id, emoji: products.ikona(sub.emoji), description: `${cat.name} . ${sub.items.length} prod.` }));
const opcjeProd = (subId) => (products.podkat(subId)?.sub.items || []).map((x) => ({ label: x.name, value: x.id, description: `${ui.kwota(x.cena)} . ${products.stanTxt(x)}` }));

const pole = (id, label, { wartosc, placeholder, max = 60, wymagane = true, styl = TextInputStyle.Short } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const modal = (id, tytul, ...pola) => new ModalBuilder().setCustomId(id).setTitle(ui.tnij(tytul, 45)).addLabelComponents(...pola);
const poleEmotki = () => pole('emoji', 'Emotka (opcjonalnie)', { placeholder: 'np. <:nitro:123456789012345678>', wymagane: false, max: 80 });
const modalProduktu = (id, tytul, x = {}) =>
  modal(
    id,
    tytul,
    pole('name', 'Nazwa produktu', { wartosc: x.name, placeholder: 'np. Nitro Boost 1M', max: 80 }),
    pole('czas', 'Czas trwania', { wartosc: x.czas, placeholder: 'np. 1 miesiąc', max: 40 }),
    pole('cena', `Cena (${config.currency})`, { wartosc: x.cena, placeholder: 'np. 19.99', max: 10 }),
    pole('stan', 'Stan (puste = bez limitu)', { wartosc: x.stan ?? '', placeholder: 'np. 5', max: 6, wymagane: false }),
  );
const poprawnaEmotka = (s) => {
  const t = String(s || '').trim();
  if (!t) return null;
  return config.emojis[t] ? t : /^<a?:\w+:\d+>$/.test(t) ? t : null;
};

async function poZmianie(interaction, tytul, linie) {
  await registry.refresh(interaction.client, 'products');
  registry.refreshSoon(interaction.client, 'admin');
  return log(interaction.guild, tytul, [...linie, ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
}

async function produktyAkcja(interaction, akcja, a1, a2) {
  // dodawanie
  if (akcja === 'pa') {
    if (a1 === 'cat') return interaction.showModal(modal('ad:pm:cat', 'Nowa kategoria', pole('name', 'Nazwa kategorii', { placeholder: 'np. Nitro', max: 60 }), pole('opis', 'Opis w menu', { placeholder: 'np. Nitro, boosty i dekoracje', max: 90, wymagane: false }), poleEmotki()));
    if (!products.P().cats.length) return interaction.reply(ui.notice('Najpierw **dodaj** kategorię.', 'err'));
    if (a1 === 'sub') return interaction.update(ui.forEdit(wybor('ad:ps:sub', '**Wybierz** kategorię, do której dodać __podkategorię__:', opcjeKat())));
    if (!products.wszystkiePodkat().length) return interaction.reply(ui.notice('Najpierw **dodaj** podkategorię.', 'err'));
    return interaction.update(ui.forEdit(wybor('ad:ps:item', '**Wybierz** podkategorię, do której dodać __produkt__:', opcjePodkat())));
  }
  if (akcja === 'pe') return interaction.update(ui.forEdit(wybor('ad:ps:edit', '**Wybierz** podkategorię produktu do __edycji__:', opcjePodkat())));
  if (akcja === 'pd') {
    const puste = products.P().cats.filter((c) => !c.subs.length).map((c) => ({ label: `${c.name} (pusta kategoria)`, value: `c_${c.id}`, emoji: products.ikona(c.emoji) }));
    return interaction.update(ui.forEdit(wybor('ad:ps:del', '**Wybierz** podkategorię - w następnym kroku usuniesz ją, __jej kategorię__ albo pojedynczy produkt:', [...opcjePodkat(), ...puste])));
  }
  // wybory z menu
  if (akcja === 'ps') {
    const v = interaction.values[0];
    if (a1 === 'sub') return interaction.showModal(modal(`ad:pm:sub:${v}`, 'Nowa podkategoria', pole('name', 'Nazwa podkategorii', { placeholder: 'np. Nitro Boost', max: 60 }), pole('opis', 'Opis w menu', { placeholder: 'np. Pełne Nitro na Twoje konto', max: 90, wymagane: false }), poleEmotki()));
    if (a1 === 'item') return interaction.showModal(modalProduktu(`ad:pm:item:${v}`, `Nowy produkt . ${products.podkat(v)?.sub.name || ''}`));
    if (a1 === 'edit') {
      const op = opcjeProd(v);
      if (!op.length) return interaction.reply(ui.notice('W tej podkategorii **nie ma** produktów.', 'info'));
      return interaction.update(ui.forEdit(wybor('ad:pp:edit', '**Wybierz** produkt do __edycji__:', op, 'ad:pe')));
    }
    if (a1 === 'del') {
      if (v.startsWith('c_')) return interaction.update(ui.forEdit(potwierdz('cat', v.slice(2))));
      const ps = products.podkat(v);
      if (!ps) return interaction.reply(ui.notice('Tej podkategorii **już nie ma**.', 'err'));
      const op = [
        { label: `Cała podkategoria: ${ps.sub.name}`, value: `sub_${ps.sub.id}`, emoji: ui.e('no') },
        { label: `Cała kategoria: ${ps.cat.name}`, value: `cat_${ps.cat.id}`, emoji: ui.e('no') },
        ...opcjeProd(v).map((o) => ({ ...o, value: `item_${o.value}` })),
      ];
      return interaction.update(ui.forEdit(wybor('ad:pp:del', '**Co** usuwamy?', op, 'ad:pd')));
    }
  }
  if (akcja === 'pp') {
    const v = interaction.values[0];
    if (a1 === 'edit') {
      const f = products.produkt(v);
      if (!f) return interaction.reply(ui.notice('Tego produktu **już nie ma**.', 'err'));
      return interaction.showModal(modalProduktu(`ad:pm:edit:${v}`, `Edycja . ${f.item.name}`, f.item));
    }
    if (a1 === 'del') {
      const [typ, id] = v.split('_');
      return interaction.update(ui.forEdit(potwierdz(typ, id)));
    }
  }
  if (akcja === 'pdo') {
    const nazwa = nazwaElementu(a1, a2);
    if (!nazwa) return interaction.update(ui.forEdit(ui.notice('Tego **już nie ma**.', 'info')));
    products.usun(a1, a2);
    await interaction.update(ui.forEdit(ui.notice(`**Usunięte:** ${ui.code(nazwa)}`, 'ok')));
    return poZmianie(interaction, 'Produkty - Usunięto', [ui.row(ui.e('no'), TYPY[a1], ui.code(nazwa))]);
  }
  // okienka
  if (akcja === 'pm') {
    const v = (k) => (interaction.fields.getTextInputValue(k) || '').trim();
    if (a1 === 'cat' || a1 === 'sub') {
      const dane = { name: v('name').slice(0, 60), opis: v('opis').slice(0, 90), emoji: poprawnaEmotka(v('emoji')) };
      if (!dane.name) return interaction.reply(ui.notice('Ups, coś tu nie gra - wpisz __nazwę__.', 'err'));
      const x = a1 === 'cat' ? products.dodajKategorie(dane) : products.dodajPodkategorie(a2, dane);
      if (!x) return interaction.reply(ui.notice('Tej kategorii **już nie ma**.', 'err'));
      await interaction.reply(ui.notice(`**Dodane!** ${TYPY[a1]}: ${ui.code(x.name)}${v('emoji') && !dane.emoji ? ' - emotka miała zły format, wzięliśmy __domyślną__.' : ''}`, 'ok'));
      return poZmianie(interaction, 'Produkty - Dodano', [ui.row(ui.e('plus'), TYPY[a1], ui.code(x.name))]);
    }
    const cena = S.kwotaZ(v('cena'));
    const stan = S.stanZ(v('stan'));
    if (!cena) return interaction.reply(ui.notice(config.texts.errors.badNumber, 'err'));
    if (stan === undefined) return interaction.reply(ui.notice('Ups, coś tu nie gra - stan wpisz __liczbą__ albo zostaw __puste__ (bez limitu).', 'err'));
    const dane = { name: v('name').slice(0, 80), czas: v('czas').slice(0, 40) || '—', cena, stan };
    if (a1 === 'item') {
      const x = products.dodajProdukt(a2, dane);
      if (!x) return interaction.reply(ui.notice('Tej podkategorii **już nie ma**.', 'err'));
      await interaction.reply(ui.notice(`**Dodany!** ${ui.code(`${x.name} . ${ui.kwota(x.cena)} . ${products.stanTxt(x)}`)}`, 'ok'));
      return poZmianie(interaction, 'Produkty - Dodano', [ui.row(ui.e('plus'), 'Produkt', ui.code(`${x.name} . ${ui.kwota(x.cena)} . ${products.stanTxt(x)}`))]);
    }
    if (a1 === 'edit') {
      const przed = products.produkt(a2);
      if (!przed) return interaction.reply(ui.notice('Tego produktu **już nie ma**.', 'err'));
      const stare = `${przed.item.name} . ${ui.kwota(przed.item.cena)} . ${products.stanTxt(przed.item)}`;
      const r = products.edytujProdukt(a2, dane);
      const restock = r.restock && (await products.ogloszRestock(interaction.guild, r));
      await interaction.reply(ui.notice(`**Zapisane!** ${ui.code(`${r.item.name} . ${ui.kwota(r.item.cena)} . ${products.stanTxt(r.item)}`)}${restock ? ' - __restock__ ogłoszony!' : ''}`, 'ok'));
      return poZmianie(interaction, 'Produkty - Edycja', [ui.row(ui.e('pencil'), 'Było', ui.code(stare)), ui.row(ui.e('ok'), 'Jest', ui.code(`${r.item.name} . ${ui.kwota(r.item.cena)} . ${products.stanTxt(r.item)}`)), restock ? ui.row(ui.e('package'), 'Restock', ui.code('ogłoszony')) : null].filter(Boolean));
    }
  }
  return null;
}
const TYPY = { cat: 'Kategoria', sub: 'Podkategoria', item: 'Produkt' };
function nazwaElementu(typ, id) {
  if (typ === 'cat') return products.kat(id)?.name || null;
  if (typ === 'sub') return products.podkat(id)?.sub.name || null;
  if (typ === 'item') return products.produkt(id)?.item.name || null;
  return null;
}
function potwierdz(typ, id) {
  const nazwa = nazwaElementu(typ, id) || '?';
  const dopisek = typ === 'cat' ? ' - razem ze __wszystkimi__ podkategoriami i produktami' : typ === 'sub' ? ' - razem z __jej produktami__' : '';
  return ui.mini(ui.quote(ui.e('warn'), `**Na pewno** usunąć ${TYPY[typ].toLowerCase()} ${ui.code(nazwa)}${dopisek}?`), [ui.buttons(ui.button(`ad:pdo:${typ}:${id}`, 'Tak, usuń', ui.e('no'), 'red'), ui.button('ad:prod', 'Anuluj', ui.e('arrow')))]);
}

// ───────────── blacklista ─────────────
function buildBlacklista() {
  const lista = Object.entries(db.load('blacklist').list || {});
  return ui.panel({
    title: 'Blacklista',
    blocks: [
      ui.row(ui.e('hammer'), 'Na Blackliście', ui.code(lista.length)),
      lista.length
        ? `${ui.quote(ui.e('scroll'), '**Ostatnio Dodani:**')}\n${lista
            .slice(-8)
            .reverse()
            .map(([uid, w], i) => `${i + 1}. <@${uid}> · ${ui.code(ui.tnij(w.reason, 40))} · ${ui.ts(w.at, 'd')}`)
            .join('\n')}`
        : null,
      ui.cta('**Karta** idzie na __#blacklista__ - tam też ją **zdejmiesz** jednym kliknięciem.'),
    ],
    rows: [ui.buttons(ui.button('ad:bla', 'Dodaj Osobę', ui.e('plus')), ui.button('ad:blr', 'Zdejmij Osobę', ui.e('minus')))],
    ephemeral: true,
  });
}
const modalBlacklisty = (dodaj) => {
  const m = new ModalBuilder()
    .setCustomId(dodaj ? 'ad:blam' : 'ad:blrm')
    .setTitle(dodaj ? 'Dodaj na blacklistę' : 'Zdejmij z blacklisty')
    .addLabelComponents(new LabelBuilder().setLabel('Kogo?').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMinValues(1).setMaxValues(1)));
  if (dodaj) m.addLabelComponents(pole('powod', 'Powód', { placeholder: 'np. próba scamu', max: 200, styl: TextInputStyle.Paragraph }));
  return m;
};

// ───────────── obsługa ─────────────
const odswiezWszystko = async (client) => {
  for (const k of ['tickets', 'products', 'admin']) await registry.refresh(client, k);
};

async function handle(interaction) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const [, akcja, a1, a2] = interaction.customId.split(':');
  const client = interaction.client;
  const guild = interaction.guild;
  const kto = ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`);

  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'sklep') {
      S.ustaw('open', !S.otwarty());
      await interaction.reply(ui.notice(S.otwarty() ? '**Sklep otwarty!** Zakupy __już__ przyjmują zamówienia.' : '**Sklep zamknięty.** Nowe zamówienia są __wstrzymane__, otwarte tickety działają dalej.', 'ok'));
      await odswiezWszystko(client);
      await log(guild, S.otwarty() ? 'Sklep Otwarty' : 'Sklep Zamknięty', [kto]);
    } else if (v === 'products') await interaction.reply(buildProdukty());
    else if (v === 'blacklist') await interaction.reply(buildBlacklista());
    else if (v === 'notify') await interaction.reply(buildPowiadomienia());
    else if (v === 'verify') await interaction.reply(buildWeryfikacja());
    else if (v === 'stats') await interaction.reply(buildStaty());
    else if (v === 'refresh') {
      await interaction.deferReply({ flags: EPH });
      let ile = 0;
      for (const k of Object.keys(db.load('panels'))) {
        if (!registry.builders[k]) continue;
        await registry.refresh(client, k);
        ile += 1;
      }
      counters.wszystkie(client);
      await interaction.editReply(ui.forEdit(ui.notice(`**Odświeżone!** Panele: ${ui.code(ile)} - liczniki w nazwach kanałów zmienią się __same__.`, 'ok')));
    }
    return registry.reset(interaction, 'admin');
  }
  if (akcja === 'prod') return interaction.update(ui.forEdit(buildProdukty()));
  if (['pa', 'pe', 'pd', 'ps', 'pp', 'pdo', 'pm'].includes(akcja)) return produktyAkcja(interaction, akcja, a1, a2);

  if (akcja === 'bla') return interaction.showModal(modalBlacklisty(true));
  if (akcja === 'blr') return interaction.showModal(modalBlacklisty(false));
  if (akcja === 'blam' || akcja === 'blrm') {
    const user = interaction.fields.getSelectedUsers('osoba')?.first();
    if (!user) return interaction.reply(ui.notice('Ups - **wybierz** osobę z listy.', 'err'));
    await interaction.deferReply({ flags: EPH });
    if (akcja === 'blam') {
      if (user.bot || user.id === interaction.user.id) return interaction.editReply(ui.forEdit(ui.notice('Tej osoby **nie da się** dodać na blacklistę.', 'err')));
      await blacklist.dodaj(guild, user, interaction.fields.getTextInputValue('powod'), interaction.user);
      await interaction.editReply(ui.forEdit(ui.notice(`<@${user.id}> **trafił** na blacklistę - karta jest na ${ids.channelMention('blacklist')}.`, 'ok')));
    } else {
      const ok = await blacklist.usun(guild, user.id, interaction.user);
      await interaction.editReply(ui.forEdit(ui.notice(ok ? ui.fill(config.texts.blacklist.removed, { user: `<@${user.id}>` }) : 'Tej osoby **nie ma** na blackliście.', ok ? 'ok' : 'info')));
    }
    return registry.refreshSoon(client, 'admin');
  }

  if (akcja === 'tog') {
    const mapa = { card: ['notify', 'card'], ping: ['notify', 'ping'], dm: ['notify', 'dm'], client: ['notify', 'client'], restock: ['notify', 'restock'], daily: ['daily'], verify: ['verify', 'enabled'], captcha: ['verify', 'captcha'] };
    const [grupa, klucz] = mapa[a1] || [];
    if (!grupa) return null;
    let teraz;
    if (grupa === 'daily') {
      teraz = S.daily();
      S.ustaw('daily', !teraz);
    } else {
      teraz = grupa === 'notify' ? S.notify(klucz) : S.verify(klucz);
      S.ustawGrupa(grupa, klucz, !teraz);
    }
    await interaction.update(ui.forEdit(grupa === 'verify' ? buildWeryfikacja() : buildPowiadomienia()));
    return log(guild, 'Ustawienia', [ui.row(ui.e(grupa === 'verify' ? 'verify' : 'bell'), `${grupa === 'verify' ? 'Weryfikacja' : 'Powiadomienia'} . ${klucz || 'dzienne LC'}`, ui.code(!teraz ? 'wł.' : 'wył.')), kto]);
  }
  if (akcja === 'age') return interaction.showModal(new ModalBuilder().setCustomId('ad:agem').setTitle('Minimalny wiek konta').addLabelComponents(pole('dni', 'Ile dni musi mieć konto? (0 = bez limitu)', { wartosc: S.verify('minAccountDays'), max: 3 })));
  if (akcja === 'agem') {
    const dni = Number((interaction.fields.getTextInputValue('dni') || '').trim());
    if (!Number.isInteger(dni) || dni < 0 || dni > 365) return interaction.reply(ui.notice('Ups, coś tu nie gra - wpisz __liczbę dni__ od `0` do `365`.', 'err'));
    S.ustawGrupa('verify', 'minAccountDays', dni);
    await interaction.reply(ui.notice(`**Zapisane!** Minimalny wiek konta: ${ui.code(dni ? ui.odm(dni, 'dzień', 'dni', 'dni') : 'bez limitu')}`, 'ok'));
    return log(guild, 'Ustawienia', [ui.row(ui.e('calendar'), 'Min. Wiek Konta', ui.code(dni)), kto]);
  }
  if (akcja === 'dailynow') {
    await interaction.deferReply({ flags: EPH });
    const daily = require('./daily.js');
    const ok = await daily.wyslijRaport(client, daily.dzienKlucz(-1));
    return interaction.editReply(ui.forEdit(ui.notice(ok ? `**Wysłane!** Raport za wczoraj jest na ${ids.channelMention('daily')}.` : config.texts.errors.noSetup, ok ? 'ok' : 'err')));
  }
  return null;
}

module.exports = { buildAdmin, buildStaty, buildProdukty, buildBlacklista, buildPowiadomienia, buildWeryfikacja, handle };
