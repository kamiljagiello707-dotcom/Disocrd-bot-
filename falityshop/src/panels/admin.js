// 💎 FalityShop︲PANEL ZARZĄDZANIA – cały sklep bez komend:
// sklep otwarty/zamknięty • KURSY SERWERÓW (ustaw kurs, dodaj / usuń serwer, domyślne) • BLACKLISTA (dodaj / zdejmij)
// • powiadomienia (karta, ping, PV, ogłoszenie lepszego kursu, dzienne LC) • weryfikacja • statystyki • odśwież panele.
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
const kursy = require('./kursy.js');
const blacklist = require('./blacklist.js');
const { log } = require('../logs.js');

const T = () => config.texts.admin;
const dzisKlucz = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone });
const EPH = MessageFlags.Ephemeral;

// ───────────── panel główny ─────────────
const OPCJE = () => [
  { label: S.otwarty() ? 'Zamknij Sklep' : 'Otwórz Sklep', value: 'sklep', emoji: ui.e(S.otwarty() ? 'lock' : 'unlock'), description: S.otwarty() ? 'Wstrzymaj nowe zamówienia' : 'Przyjmuj znowu zamówienia' },
  { label: 'Kursy Serwerów', value: 'kursy', emoji: ui.e('dolar'), description: 'Kursy, minima, dodaj albo usuń serwer' },
  { label: 'Blacklista', value: 'blacklist', emoji: ui.e('hammer'), description: 'Dodaj albo zdejmij osobę' },
  { label: 'Powiadomienia', value: 'notify', emoji: ui.e('bell'), description: 'Karta, pingi, PV, ogłoszenia, dzienne LC' },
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
        ui.row(ui.e('chart'), 'Dzisiaj', ui.code(`${ui.odm(dzis.transakcje, 'zamówienie', 'zamówienia', 'zamówień')} . ${ui.kwota(dzis.obrot)}`)),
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
  const suma = (lista) => `${ui.odm(lista.length, 'zamówienie', 'zamówienia', 'zamówień')} . ${ui.kwota(sales.suma(lista))}`;
  const dzis = l.filter((x) => sales.dzien(x.at) === dzisKlucz());
  const tydz = l.filter((x) => teraz - x.at < 7 * 86400);
  const miesiac = l.filter((x) => teraz - x.at < 30 * 86400);
  const sprzedawcy = {};
  for (const x of l) if (x.sellerId) sprzedawcy[x.sellerId] = sales.r2((sprzedawcy[x.sellerId] || 0) + x.kwota);
  const serwery = {};
  for (const x of l) if (x.serwer) serwery[x.serwer] = (serwery[x.serwer] || 0) + 1;
  const topSerwer = Object.entries(serwery).sort((a, b) => b[1] - a[1])[0];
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
        ui.row(ui.e('money'), 'Średnie Zamówienie', ui.code(ui.kwota(l.length ? sales.suma(l) / l.length : 0))),
        ui.row(ui.e('serwer'), 'Najpopularniejszy Serwer', ui.code(topSerwer ? `${kursy.nazwa(topSerwer[0])} . ${topSerwer[1]}x` : 'brak')),
        ui.row(ui.e('star'), 'Ocena Obsługi', ui.code(oceny.length ? `${sr.toFixed(2)} / 5 . ${oceny.length} ocen` : 'brak ocen')),
      ].join('\n'),
      top.length ? `${ui.quote(ui.e('crown'), '**Top Sprzedawców:**')}\n${top.map(([id, kw], i) => `> ${i + 1}. <@${id}> . ${ui.code(ui.kwota(kw))}`).join('\n')}` : null,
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
        ui.row(ui.e('dolar'), 'Ogłoszenie Lepszego Kursu', ui.code(wl(S.notify('restock')))),
        ui.row(ui.e('calendar'), 'Dzienne LC', ui.code(wl(S.daily()))),
      ].join('\n'),
    ],
    rows: [
      ui.buttons(przelacznik('ad:tog:card', 'Karta', S.notify('card')), przelacznik('ad:tog:ping', 'Ping', S.notify('ping')), przelacznik('ad:tog:dm', 'PV', S.notify('dm'))),
      ui.buttons(przelacznik('ad:tog:client', 'Klient', S.notify('client')), przelacznik('ad:tog:restock', 'Ogłoszenia', S.notify('restock')), przelacznik('ad:tog:daily', 'Dzienne LC', S.daily())),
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

// ───────────── kursy serwerów ─────────────
function buildKursy() {
  const lista = kursy.serwery();
  const linie = lista.slice(0, 12).map((x) => `> ${ui.e('serwer')}${ui.sep()}**${kursy.nazwa(x)}** ${ui.code(`1 PLN = ${kursy.dolary(x.kurs)}`)} . ${ui.code(`min. ${ui.kwota(kursy.minimum(x.id))}`)}`);
  return ui.panel({
    title: 'Kursy Serwerów',
    blocks: [
      [
        ui.row(ui.e('serwer'), 'Serwery', ui.code(`${lista.length} / 25`)),
        ui.row(ui.e('pencil'), 'Zmienione Ręcznie', ui.code(Array.isArray(db.load('kursy').lista) ? 'tak' : 'nie - kursy z configu')),
        ui.row(ui.e('bell'), 'Ogłoszenie Lepszego Kursu', ui.code(wl(S.notify('restock')))),
      ].join('\n'),
      linie.length ? `${linie.join('\n')}${lista.length > 12 ? `\n> -# …i jeszcze ${ui.code(lista.length - 12)}` : ''}` : ui.quote(ui.e('info'), '**Brak** serwerów - **dodaj** pierwszy __poniżej__.'),
      ui.cta('**Kurs** wpisujesz jako ilość $ za `1 PLN` (np. `150k`, `1.5M`) • lepszy kurs bot **ogłosi sam**.'),
    ],
    rows: [ui.buttons(ui.button('ad:kurs', 'Ustaw Kurs', ui.e('pencil'), 'gray', !lista.length), ui.button('ad:kadd', 'Dodaj Serwer', ui.e('plus')), ui.button('ad:kdel', 'Usuń Serwer', ui.e('minus'), 'gray', !lista.length), ui.button('ad:kreset', 'Domyślne', ui.e('refund'), 'red'))],
    ephemeral: true,
  });
}

const pole = (id, label, { wartosc, placeholder, max = 60, wymagane = true, styl = TextInputStyle.Short } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const modal = (id, tytul, ...pola) => new ModalBuilder().setCustomId(id).setTitle(ui.tnij(tytul, 45)).addLabelComponents(...pola);
const modalKursu = () =>
  modal('ad:kursm', 'Ustaw kurs', kursy.poleSerwera('serwer', 'Który serwer?'), pole('kurs', 'Ile $ za 1 PLN? (np. 150k, 1.5M)', { placeholder: 'np. 150k', max: 20 }), pole('min', `Minimum (${config.currency}) - puste = bez zmian`, { placeholder: 'np. 5', max: 8, wymagane: false }));
const modalDodaj = () =>
  modal(
    'ad:kaddm',
    'Dodaj serwer',
    pole('serwer', 'Nazwa serwera', { placeholder: 'np. Anarchia', max: 30 }),
    pole('tryb', 'Tryb', { placeholder: 'np. LifeSteal', max: 30 }),
    pole('kurs', 'Ile $ za 1 PLN? (np. 150k, 1.5M)', { placeholder: 'np. 150k', max: 20 }),
    pole('min', `Minimum (${config.currency}) - puste = ${config.serwery.minDefault}`, { placeholder: `np. ${config.serwery.minDefault}`, max: 8, wymagane: false }),
  );
const modalUsun = () => modal('ad:kdelm', 'Usuń serwer', kursy.poleSerwera('serwer', 'Który serwer usunąć?'));
const minZ = (txt) => {
  const t = String(txt ?? '').trim().replace(',', '.');
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : null;
};

async function poZmianieKursow(interaction, tytul, linie) {
  await registry.refresh(interaction.client, 'calc');
  registry.refreshSoon(interaction.client, 'admin');
  return log(interaction.guild, tytul, [...linie, ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
}

async function kursyAkcja(interaction, akcja) {
  if (akcja === 'kursy') return interaction.update(ui.forEdit(buildKursy()));
  if (akcja === 'kurs') return interaction.showModal(modalKursu());
  if (akcja === 'kadd') return interaction.showModal(modalDodaj());
  if (akcja === 'kdel') return interaction.showModal(modalUsun());
  if (akcja === 'kreset') return interaction.update(ui.forEdit(ui.mini(ui.linia(ui.e('warn'), '**Na pewno** wrócić do __kursów z configu__? Wszystkie ręczne zmiany **znikną**.'), [ui.buttons(ui.button('ad:kresetok', 'Tak, przywróć', ui.e('refund'), 'red'), ui.button('ad:kursy', 'Anuluj', ui.e('arrow')))])));
  if (akcja === 'kresetok') {
    kursy.przywroc();
    await interaction.update(ui.forEdit(ui.notice('**Przywrócone!** Kursy są __takie jak w configu__.', 'ok')));
    return poZmianieKursow(interaction, 'Kursy - Przywrócono', [ui.row(ui.e('refund'), 'Kursy', ui.code('domyślne z configu'))]);
  }
  const zlyKurs = () => interaction.reply(ui.notice('Ups, coś tu nie gra - kurs wpisz jako ilość $ za `1 PLN`, np. `150k` albo `1.5M`.', 'err'));
  const zleMin = () => interaction.reply(ui.notice('Ups, coś tu nie gra - minimum wpisz jako __liczbę__ (np. `5`).', 'err'));
  if (akcja === 'kursm') {
    const id = interaction.fields.getStringSelectValues('serwer')?.[0];
    if (!kursy.serwer(id)) return interaction.reply(ui.notice('Ups - **wybierz** serwer z listy.', 'err'));
    const kurs = kursy.dolaryZ(interaction.fields.getTextInputValue('kurs'));
    if (!kurs) return zlyKurs();
    const min = minZ(interaction.fields.getTextInputValue('min'));
    if (min === null) return zleMin();
    const stary = kursy.ustawKurs(id, kurs, min);
    const ogl = await kursy.ogloszZmiane(interaction.guild, id, stary, kurs);
    await interaction.reply(ui.notice(`**Zapisane!** ${ui.code(`${kursy.nazwa(id)} . 1 PLN = ${kursy.dolary(kurs)}`)}${ogl ? ' - lepszy kurs __ogłoszony__!' : ''}`, 'ok'));
    return poZmianieKursow(interaction, 'Kursy - Zmiana', [ui.row(ui.e('serwer'), 'Serwer', ui.code(kursy.nazwa(id))), ui.row(ui.e('pencil'), 'Było', ui.code(`1 PLN = ${kursy.dolary(stary)}`)), ui.row(ui.e('ok'), 'Jest', ui.code(`1 PLN = ${kursy.dolary(kurs)}`)), min !== undefined ? ui.row(ui.e('warn'), 'Minimum', ui.code(ui.kwota(min))) : null, ogl ? ui.row(ui.e('bell'), 'Ogłoszenie', ui.code('wysłane')) : null].filter(Boolean));
  }
  if (akcja === 'kaddm') {
    const nazwaS = interaction.fields.getTextInputValue('serwer').trim();
    const tryb = interaction.fields.getTextInputValue('tryb').trim();
    const kurs = kursy.dolaryZ(interaction.fields.getTextInputValue('kurs'));
    if (!nazwaS || !tryb) return interaction.reply(ui.notice('Ups - wpisz __nazwę serwera__ i __tryb__.', 'err'));
    if (!kurs) return zlyKurs();
    const min = minZ(interaction.fields.getTextInputValue('min'));
    if (min === null) return zleMin();
    const id = kursy.dodajSerwer(nazwaS, tryb, kurs, min);
    if (id === false) return interaction.reply(ui.notice('Masz już **25 serwerów** - to limit menu Discorda. **Usuń** któryś, żeby dodać nowy.', 'err'));
    if (!id) return interaction.reply(ui.notice(`${ui.code(`${nazwaS} ${tryb}`)} **już jest** na liście - zmień mu kurs przez __Ustaw Kurs__.`, 'err'));
    await interaction.reply(ui.notice(`**Dodane!** ${ui.code(`${nazwaS} ${tryb} . 1 PLN = ${kursy.dolary(kurs)}`)} - jest już w __kalkulatorze__ i w __tickecie__.`, 'ok'));
    return poZmianieKursow(interaction, 'Kursy - Nowy Serwer', [ui.row(ui.e('serwer'), 'Serwer', ui.code(`${nazwaS} ${tryb}`)), ui.row(ui.e('dolar'), 'Kurs', ui.code(`1 PLN = ${kursy.dolary(kurs)}`))]);
  }
  if (akcja === 'kdelm') {
    const id = interaction.fields.getStringSelectValues('serwer')?.[0];
    const nazwaS = kursy.nazwa(id);
    if (!kursy.usunSerwer(id)) return interaction.reply(ui.notice('Ups - **wybierz** serwer z listy.', 'err'));
    await interaction.reply(ui.notice(`**Usunięte!** ${ui.code(nazwaS)} - nie ma go już w __kalkulatorze__ ani w __tickecie__.`, 'ok'));
    return poZmianieKursow(interaction, 'Kursy - Usunięty Serwer', [ui.row(ui.e('serwer'), 'Serwer', ui.code(nazwaS))]);
  }
  return null;
}

// ───────────── blacklista ─────────────
function buildBlacklista() {
  const lista = Object.entries(db.load('blacklist').list || {});
  return ui.panel({
    title: 'Blacklista',
    blocks: [
      ui.row(ui.e('hammer'), 'Na Blackliście', ui.code(lista.length)),
      lista.length
        ? `${ui.linia(ui.e('scroll'), '**Ostatnio Dodani:**')}\n${lista
            .slice(-8)
            .reverse()
            .map(([uid, w], i) => `> ${i + 1}. <@${uid}> . ${ui.code(ui.tnij(w.reason, 40))} . ${ui.ts(w.at, 'd')}`)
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
  for (const k of ['tickets', 'calc', 'admin']) await registry.refresh(client, k);
};

async function handle(interaction) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const [, akcja, a1] = interaction.customId.split(':');
  const client = interaction.client;
  const guild = interaction.guild;
  const kto = ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`);

  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'sklep') {
      S.ustaw('open', !S.otwarty());
      await interaction.reply(ui.notice(S.otwarty() ? '**Sklep otwarty!** Zamówienia __lecą__ dalej.' : '**Sklep zamknięty.** Nowe zamówienia są __wstrzymane__, otwarte tickety działają dalej.', 'ok'));
      await odswiezWszystko(client);
      await log(guild, S.otwarty() ? 'Sklep Otwarty' : 'Sklep Zamknięty', [kto]);
    } else if (v === 'kursy') await interaction.reply(buildKursy());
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
  if (['kursy', 'kurs', 'kadd', 'kdel', 'kreset', 'kresetok', 'kursm', 'kaddm', 'kdelm'].includes(akcja)) return kursyAkcja(interaction, akcja);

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

module.exports = { buildAdmin, buildStaty, buildKursy, buildBlacklista, buildPowiadomienia, buildWeryfikacja, handle };
