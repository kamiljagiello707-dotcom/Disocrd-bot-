// 🪙 ZamieńGrosza︲PANEL ZARZĄDZANIA – cały exchange bez komend:
// exchange otwarty/zamknięty • PROWIZJE (ustaw % dla pary, minimum, lista, domyślne) • BLACKLISTA (dodaj / zdejmij)
// • powiadomienia (karta, ping, PV, ogłoszenie prowizji, dzienne LC) • weryfikacja • statystyki • odśwież panele.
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
const exchange = require('./exchange.js');
const blacklist = require('./blacklist.js');
const { log } = require('../logs.js');

const T = () => config.texts.admin;
const dzisKlucz = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone });
const EPH = MessageFlags.Ephemeral;

// ───────────── panel główny ─────────────
const OPCJE = () => [
  { label: S.otwarty() ? 'Zamknij Exchange' : 'Otwórz Exchange', value: 'sklep', emoji: ui.e(S.otwarty() ? 'lock' : 'unlock'), description: S.otwarty() ? 'Wstrzymaj nowe wymiany' : 'Przyjmuj znowu wymiany' },
  { label: 'Prowizje', value: 'fees', emoji: ui.e('exchange'), description: 'Prowizje, minima i lista par' },
  { label: 'Blacklista', value: 'blacklist', emoji: ui.e('hammer'), description: 'Dodaj albo zdejmij osobę' },
  { label: 'Powiadomienia', value: 'notify', emoji: ui.e('bell'), description: 'Karta, pingi, PV, ogłoszenia, dzienne LC' },
  { label: 'Weryfikacja', value: 'verify', emoji: ui.e('verify'), description: 'Działanie i minimalny wiek konta' },
  { label: 'Statystyki', value: 'stats', emoji: ui.e('chart'), description: 'Obrót, wymiany, exchangerzy' },
  { label: 'Odśwież Panele', value: 'refresh', emoji: ui.e('refund'), description: 'Przemaluj wszystkie panele i liczniki' },
];

function buildAdmin() {
  const dzis = sales.dzienStat(dzisKlucz());
  const tk = db.load('tickets');
  return ui.panel({
    title: T().title,
    blocks: [
      [
        ui.row(ui.e(S.otwarty() ? 'unlock' : 'lock'), 'Exchange', ui.code(S.otwarty() ? 'Otwarty' : 'Zamknięty')),
        ui.row(ui.e('ticket'), 'Otwarte Tickety', ui.code(Object.keys(tk.open || {}).length)),
        ui.row(ui.e('chart'), 'Dzisiaj', ui.code(`${ui.odm(dzis.transakcje, 'wymiana', 'wymiany', 'wymian')} . ${ui.kwota(dzis.obrot)}`)),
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
  const suma = (lista) => `${ui.odm(lista.length, 'wymiana', 'wymiany', 'wymian')} . ${ui.kwota(sales.suma(lista))}`;
  const dzis = l.filter((x) => sales.dzien(x.at) === dzisKlucz());
  const tydz = l.filter((x) => teraz - x.at < 7 * 86400);
  const miesiac = l.filter((x) => teraz - x.at < 30 * 86400);
  const exchangerzy = {};
  for (const x of l) if (x.sellerId) exchangerzy[x.sellerId] = sales.r2((exchangerzy[x.sellerId] || 0) + x.kwota);
  const prow = sales.r2(l.reduce((a, x) => a + (Number(x.prowizja) || 0), 0));
  const top = Object.entries(exchangerzy)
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
        ui.row(ui.e('money'), 'Średnia Wymiana', ui.code(ui.kwota(l.length ? sales.suma(l) / l.length : 0))),
        ui.row(ui.e('wallet'), 'Zebrane Prowizje', ui.code(ui.kwota(prow))),
        ui.row(ui.e('star'), 'Ocena Obsługi', ui.code(oceny.length ? `${sr.toFixed(2)} / 5 . ${oceny.length} ocen` : 'brak ocen')),
      ].join('\n'),
      top.length ? `${ui.quote(ui.e('crown'), '**Top Exchangerów:**')}\n${top.map(([id, kw], i) => `${i + 1}. <@${id}> · ${ui.code(ui.kwota(kw))}`).join('\n')}` : null,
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
        ui.row(ui.e('bell'), 'Karta Wymiany', ui.code(`${wl(S.notify('card'))} . ${ids.channelId('orders') ? 'kanał #nowe-wymiany' : 'brak kanału - odpal /setup'}`)),
        ui.row(ui.e('users'), 'Ping Exchangerów', ui.code(wl(S.notify('ping')))),
        ui.row(ui.e('user'), 'PV Do Exchangerów', ui.code(wl(S.notify('dm')))),
        ui.row(ui.e('bell'), 'PV Do Klienta (Status)', ui.code(wl(S.notify('client')))),
        ui.row(ui.e('exchange'), 'Ogłoszenie Prowizji', ui.code(wl(S.notify('restock')))),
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

// ───────────── prowizje ─────────────
function buildProwizje() {
  const m = exchange.metody();
  const par = m.reduce((n, z) => n + exchange.cele(z.id).length, 0);
  const x = db.load('exchange');
  const zmienione = Object.keys(x.fees || {}).length + Object.keys(x.mins || {}).length;
  return ui.panel({
    title: 'Prowizje',
    blocks: [
      [
        ui.row(ui.e('wallet'), 'Metody', ui.code(m.length)),
        ui.row(ui.e('exchange'), 'Aktywne Pary', ui.code(par)),
        ui.row(ui.e('pencil'), 'Zmienione Ręcznie', ui.code(zmienione)),
        ui.row(ui.e('bell'), 'Ogłoszenie Obniżki', ui.code(wl(S.notify('restock')))),
      ].join('\n'),
      ui.cta('**Puste** pole prowizji albo `-` = __wyłączasz__ parę • obniżkę bot **ogłosi sam**.'),
    ],
    rows: [ui.buttons(ui.button('ad:fee', 'Ustaw Prowizję', ui.e('pencil')), ui.button('ad:min', 'Ustaw Minimum', ui.e('warn')), ui.button('ad:feelist', 'Lista Prowizji', ui.e('scroll')), ui.button('ad:feereset', 'Domyślne', ui.e('refund'), 'red'))],
    ephemeral: true,
  });
}
// pełna tabela: każda metoda w osobnym wierszu z parami (limit 4000 znaków pilnuje ui.panel)
function buildListaProwizji() {
  const linie = exchange
    .metody()
    .map((z) => {
      const c = exchange.cele(z.id);
      if (!c.length) return `${ui.e(z.emoji)}${ui.sep()}**${z.name}** - ${ui.code('wyłączone')}`;
      return `${ui.e(z.emoji)}${ui.sep()}**${z.name}** ${ui.code(`min. ${ui.kwota(exchange.minimum(z.id))}`)}\n${c.map((n) => ui.code(`${n.name} ${exchange.pct(exchange.prowizja(z.id, n.id))}`)).join(' . ')}`;
    });
  return ui.panel({ title: 'Lista Prowizji', blocks: [linie.join('\n\n')], rows: [ui.buttons(ui.button('ad:fees', 'Powrót', ui.e('arrow')))], ephemeral: true });
}

const pole = (id, label, { wartosc, placeholder, max = 60, wymagane = true, styl = TextInputStyle.Short } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const modal = (id, tytul, ...pola) => new ModalBuilder().setCustomId(id).setTitle(ui.tnij(tytul, 45)).addLabelComponents(...pola);
const modalProwizji = () =>
  modal('ad:feem', 'Ustaw prowizję', exchange.poleMetody('z', 'Z czego?'), exchange.poleMetody('na', 'Na co?'), pole('fee', 'Prowizja w % (puste albo - = wyłącz parę)', { placeholder: 'np. 12.5', max: 6, wymagane: false }));
const modalMinimum = () => modal('ad:minm', 'Minimalna kwota', exchange.poleMetody('z', 'Dla jakiej metody?'), pole('min', `Minimum (${config.currency}, 0 = bez limitu)`, { placeholder: 'np. 20', max: 8 }));

async function poZmianieProwizji(interaction, tytul, linie) {
  await registry.refresh(interaction.client, 'exchange');
  registry.refreshSoon(interaction.client, 'admin');
  return log(interaction.guild, tytul, [...linie, ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
}

async function prowizjeAkcja(interaction, akcja) {
  if (akcja === 'fees') return interaction.update(ui.forEdit(buildProwizje()));
  if (akcja === 'feelist') return interaction.update(ui.forEdit(buildListaProwizji()));
  if (akcja === 'fee') return interaction.showModal(modalProwizji());
  if (akcja === 'min') return interaction.showModal(modalMinimum());
  if (akcja === 'feereset') return interaction.update(ui.forEdit(ui.mini(ui.quote(ui.e('warn'), '**Na pewno** wrócić do __prowizji z configu__? Wszystkie ręczne zmiany **znikną**.'), [ui.buttons(ui.button('ad:feeresetok', 'Tak, przywróć', ui.e('refund'), 'red'), ui.button('ad:fees', 'Anuluj', ui.e('arrow')))])));
  if (akcja === 'feeresetok') {
    exchange.przywroc();
    await interaction.update(ui.forEdit(ui.notice('**Przywrócone!** Prowizje są __takie jak w configu__.', 'ok')));
    return poZmianieProwizji(interaction, 'Prowizje - Przywrócono', [ui.row(ui.e('refund'), 'Prowizje', ui.code('domyślne z configu'))]);
  }
  const z = interaction.fields.getStringSelectValues('z')?.[0];
  if (!exchange.metoda(z)) return interaction.reply(ui.notice('Ups - **wybierz** metodę z listy.', 'err'));
  if (akcja === 'feem') {
    const na = interaction.fields.getStringSelectValues('na')?.[0];
    if (!exchange.metoda(na)) return interaction.reply(ui.notice('Ups - **wybierz** metodę z listy.', 'err'));
    if (z === na) return interaction.reply(ui.notice(config.texts.tickets.samePair, 'err'));
    const t = (interaction.fields.getTextInputValue('fee') || '').trim().replace(',', '.').replace('%', '');
    const wylacz = !t || t === '-';
    const fee = wylacz ? null : Number(t);
    if (!wylacz && (!Number.isFinite(fee) || fee < 0 || fee > 90)) return interaction.reply(ui.notice('Ups, coś tu nie gra - prowizję wpisz jako __liczbę od 0 do 90__.', 'err'));
    const bylo = exchange.prowizja(z, na);
    exchange.ustawProwizje(z, na, fee === null ? null : Math.round(fee * 100) / 100);
    const tekst = exchange.para(z, na);
    const obnizka = fee !== null && (bylo === null || fee < bylo);
    const ogl = obnizka && (await exchange.ogloszZmiane(interaction.guild, z, na, fee));
    await interaction.reply(ui.notice(fee === null ? `**Wyłączone:** ${ui.code(tekst)} - tej wymiany __nie ma__ już w menu.` : `**Zapisane!** ${ui.code(`${tekst} . ${exchange.pct(fee)}`)}${ogl ? ' - obniżka __ogłoszona__!' : ''}`, 'ok'));
    return poZmianieProwizji(interaction, 'Prowizje - Zmiana', [ui.row(ui.e('exchange'), 'Para', ui.code(tekst)), ui.row(ui.e('pencil'), 'Było', ui.code(bylo === null ? 'wyłączona' : exchange.pct(bylo))), ui.row(ui.e('ok'), 'Jest', ui.code(fee === null ? 'wyłączona' : exchange.pct(fee))), ogl ? ui.row(ui.e('bell'), 'Ogłoszenie', ui.code('wysłane')) : null].filter(Boolean));
  }
  if (akcja === 'minm') {
    const t = (interaction.fields.getTextInputValue('min') || '').trim().replace(',', '.');
    const min = Number(t);
    if (!Number.isFinite(min) || min < 0 || min > 100000) return interaction.reply(ui.notice('Ups, coś tu nie gra - minimum wpisz jako __liczbę__ (np. `20`).', 'err'));
    const bylo = exchange.minimum(z);
    exchange.ustawMinimum(z, Math.round(min * 100) / 100);
    await interaction.reply(ui.notice(`**Zapisane!** Minimum dla ${ui.code(exchange.nazwa(z))}: ${ui.code(min ? ui.kwota(min) : 'bez limitu')}`, 'ok'));
    return poZmianieProwizji(interaction, 'Prowizje - Minimum', [ui.row(ui.e('wallet'), 'Metoda', ui.code(exchange.nazwa(z))), ui.row(ui.e('pencil'), 'Było', ui.code(ui.kwota(bylo))), ui.row(ui.e('ok'), 'Jest', ui.code(ui.kwota(min)))]);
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
  for (const k of ['tickets', 'exchange', 'admin']) await registry.refresh(client, k);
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
      await interaction.reply(ui.notice(S.otwarty() ? '**Exchange otwarty!** Wymiany __lecą__ dalej.' : '**Exchange zamknięty.** Nowe wymiany są __wstrzymane__, otwarte tickety działają dalej.', 'ok'));
      await odswiezWszystko(client);
      await log(guild, S.otwarty() ? 'Exchange Otwarty' : 'Exchange Zamknięty', [kto]);
    } else if (v === 'fees') await interaction.reply(buildProwizje());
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
  if (['fees', 'feelist', 'fee', 'min', 'feereset', 'feeresetok', 'feem', 'minm'].includes(akcja)) return prowizjeAkcja(interaction, akcja);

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

module.exports = { buildAdmin, buildStaty, buildProwizje, buildListaProwizji, buildBlacklista, buildPowiadomienia, buildWeryfikacja, handle };
