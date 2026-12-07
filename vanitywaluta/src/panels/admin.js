// 💎 VanityWaluta ˈ PANEL ADMINA – cały sklep bez komend: kurs i minimum, sklep otwarty/zamknięty, powiadomienia sprzedawców,
// weryfikacja, zaproszenia gracza, statystyki (obrót, zamówienia, top sprzedawcy, LC) i odświeżenie paneli.
// Wszystko zapisuje się w data/settings.json – cennik, tickety i ten panel odświeżają się same.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const counters = require('../counters.js');
const registry = require('./registry.js');
const invites = require('./invites.js');
const { log } = require('../logs.js');

const T = () => config.texts.admin;
const dzien = (unix) => new Date(unix * 1000).toLocaleDateString('sv-SE', { timeZone: config.timezone });

// ───────────── statystyki ─────────────
function suma(lista) {
  return { n: lista.length, pln: lista.reduce((a, x) => a + (x.pln || 0), 0), waluta: lista.reduce((a, x) => a + (x.waluta || 0), 0) };
}
function staty() {
  const zam = db.load('orders').done || [];
  const teraz = ui.now();
  const dzis = dzien(teraz);
  const tk = db.load('tickets');
  const oceny = tk.ratings || [];
  const sprzedawcy = {};
  for (const x of zam) sprzedawcy[x.by] = (sprzedawcy[x.by] || 0) + (x.pln || 0);
  return {
    dzis: suma(zam.filter((x) => dzien(x.at) === dzis)),
    tydzien: suma(zam.filter((x) => teraz - x.at < 7 * 86400)),
    razem: suma(zam),
    otwarte: Object.keys(tk.open || {}).length,
    lc: db.load('legit').count || 0,
    zaproszenia: Object.values(db.load('invites').users || {}).reduce((a, s) => a + invites.razem(s), 0),
    ocena: oceny.length ? oceny.reduce((a, x) => a + x.n, 0) / oceny.length : 0,
    oceny: oceny.length,
    top: Object.entries(sprzedawcy)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3),
  };
}
const zamTxt = (s) => `${ui.odm(s.n, 'zamówienie', 'zamówienia', 'zamówień')} . ${ui.kwota(s.pln)}`;

// ───────────── panel ─────────────
const OPCJE = () => [
  { label: 'Zmień Kurs', value: 'kurs', emoji: ui.e('money') },
  { label: S.otwarty() ? 'Zamknij Sklep' : 'Otwórz Sklep', value: 'sklep', emoji: ui.e(S.otwarty() ? 'lock' : 'unlock') },
  { label: 'Powiadomienia', value: 'notify', emoji: ui.e('bell') },
  { label: 'Weryfikacja', value: 'verify', emoji: ui.e('verify') },
  { label: 'Zaproszenia Gracza', value: 'invites', emoji: ui.e('invite') },
  { label: 'Statystyki', value: 'stats', emoji: ui.e('chart') },
  { label: 'Odśwież Panele', value: 'refresh', emoji: ui.e('calc') },
];
function buildAdmin() {
  const st = staty();
  return ui.panel({
    title: T().title,
    blocks: [
      [
        ui.row(ui.e(S.otwarty() ? 'unlock' : 'lock'), 'Sklep', ui.code(S.otwarty() ? 'Otwarty' : 'Zamknięty')),
        ...S.serwery().map((srv) => ui.row(ui.e(srv.emoji), srv.short || srv.name, ui.code(S.kursTxt(srv)))),
        ui.row(ui.e('cart'), 'Minimum', ui.code(ui.kwota(S.min()))),
        ui.row(ui.e('ticket'), 'Otwarte Tickety', ui.code(st.otwarte)),
        ui.row(ui.e('chart'), 'Dzisiaj', ui.code(zamTxt(st.dzis))),
      ].join('\n'),
      ui.cta(ui.fill(T().cta, { czas: ui.ts(ui.now(), 'R') })),
    ],
    rows: [ui.select('ad:menu', T().placeholder, OPCJE())],
    banner: 'admin',
    footer: T().footer,
  });
}
registry.register('admin', () => buildAdmin());

function buildStaty() {
  const st = staty();
  const medal = (i) => config.medals[i] || ui.e('medal');
  const srv = S.serwery()[0];
  return ui.panel({
    title: 'Statystyki',
    blocks: [
      [
        ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(zamTxt(st.dzis))),
        ui.row(ui.e('time'), '7 Dni', ui.code(zamTxt(st.tydzien))),
        ui.row(ui.e('chart'), 'Łącznie', ui.code(zamTxt(st.razem))),
        ui.row(ui.e('cart'), 'Sprzedana Waluta', ui.code(S.waluta(st.razem.waluta, srv))),
        ui.row(ui.e('money'), 'Średnie Zamówienie', ui.code(ui.kwota(st.razem.n ? st.razem.pln / st.razem.n : 0))),
        ui.row(ui.e('legit'), 'Legit Checki', ui.code(st.lc)),
        ui.row(ui.e('invite'), 'Zaproszenia', ui.code(st.zaproszenia)),
        ui.row(ui.e('star'), 'Ocena Obsługi', ui.code(st.oceny ? `${st.ocena.toFixed(2)} / 5 . ${st.oceny} ocen` : 'brak ocen')),
      ].join('\n'),
      st.top.length ? st.top.map(([id, pln], i) => ui.quote(medal(i), `<@${id}> . ${ui.code(ui.kwota(pln))}`)).join('\n') : null,
    ],
    footer: T().footer,
    ephemeral: true,
  });
}

// przełączniki (zielony = włączone)
const przelacznik = (id, label, wl) => ui.button(id, `${label}: ${wl ? 'Wł.' : 'Wył.'}`, ui.e(wl ? 'ok' : 'no'), wl ? 'green' : 'gray');
function buildPowiadomienia() {
  return ui.panel({
    title: 'Powiadomienia',
    blocks: [
      [
        ui.row(ui.e('bell'), 'Karta Zamówienia', ui.code(`${S.notify('card') ? 'wł.' : 'wył.'} . ${ids.channelId('orders') ? 'kanał #zamówienia' : 'brak kanału - odpal /setup'}`)),
        ui.row(ui.e('users'), 'Ping Sprzedawców', ui.code(S.notify('ping') ? 'wł.' : 'wył.')),
        ui.row(ui.e('user'), 'PV Do Sprzedawców', ui.code(S.notify('dm') ? 'wł.' : 'wył.')),
      ].join('\n'),
    ],
    rows: [ui.buttons(przelacznik('ad:tog:card', 'Karta', S.notify('card')), przelacznik('ad:tog:ping', 'Ping', S.notify('ping')), przelacznik('ad:tog:dm', 'PV', S.notify('dm')))],
    footer: T().footer,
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
    footer: T().footer,
    ephemeral: true,
  });
}

const pole = (id, label, { wartosc, placeholder, max = 20, wymagane = true } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const odswiezWszystko = async (client) => {
  for (const k of ['cennik', 'tickets', 'admin']) await registry.refresh(client, k);
};

async function handle(interaction) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const [, akcja, a1] = interaction.customId.split(':');
  const client = interaction.client;
  const guild = interaction.guild;
  const kto = ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`);

  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'kurs') {
      const m = new ModalBuilder().setCustomId('ad:kursm').setTitle('Zmień Kurs');
      for (const srv of S.serwery().slice(0, 4)) m.addLabelComponents(pole(`k_${srv.id}`, ui.tnij(`${srv.short || srv.name}: ile waluty za 1 ${config.currency}?`, 45), { wartosc: S.kurs(srv.id), placeholder: 'np. 13000 albo 13k' }));
      m.addLabelComponents(pole('min', `Minimalne zamówienie (${config.currency}, 0 = brak)`, { wartosc: S.min(), max: 10 }));
      await interaction.showModal(m);
    } else if (v === 'sklep') {
      S.ustaw('open', !S.otwarty());
      await interaction.reply(ui.notice(S.otwarty() ? '**Sklep otwarty!** Cennik i tickety __już__ przyjmują zamówienia 🔓' : '**Sklep zamknięty.** Nowe zamówienia są __wstrzymane__, otwarte tickety działają dalej 🔒', 'ok'));
      await odswiezWszystko(client);
      await log(guild, S.otwarty() ? 'Sklep Otwarty' : 'Sklep Zamknięty', [kto]);
    } else if (v === 'notify') await interaction.reply(buildPowiadomienia());
    else if (v === 'verify') await interaction.reply(buildWeryfikacja());
    else if (v === 'invites') {
      await interaction.showModal(
        new ModalBuilder()
          .setCustomId('ad:invm')
          .setTitle('Zaproszenia Gracza')
          .addLabelComponents(
            new LabelBuilder().setLabel('Gracz').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMinValues(1).setMaxValues(1)),
            pole('ile', 'Ile dodać? (minus odejmuje, „reset” zeruje)', { placeholder: 'np. 5, -2 albo reset', max: 10, wymagane: false }),
          ),
      );
    } else if (v === 'stats') await interaction.reply(buildStaty());
    else if (v === 'refresh') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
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

  if (akcja === 'kursm') {
    const zmiany = [];
    for (const srv of S.serwery().slice(0, 4)) {
      const txt = interaction.fields.getTextInputValue(`k_${srv.id}`);
      const r = S.walutaZ(txt);
      if (!r) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - kurs to __liczba__, np. `13000` albo `13k`.', 'err'));
      if (r !== S.kurs(srv.id)) zmiany.push(ui.row(ui.e(srv.emoji), srv.short || srv.name, `${ui.code(S.kursTxt(srv))} ➜ ${ui.code(`${S.waluta(r, srv)} - 1 ${config.currency}`)}`));
      if (r !== S.kurs(srv.id)) S.ustawKurs(srv.id, r);
    }
    const minTxt = (interaction.fields.getTextInputValue('min') || '').trim();
    const min = minTxt === '0' ? 0 : S.kwotaZ(minTxt);
    if (min === null) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - minimum to __kwota__, np. `10`.', 'err'));
    if (min !== S.min()) {
      zmiany.push(ui.row(ui.e('cart'), 'Minimum', `${ui.code(ui.kwota(S.min()))} ➜ ${ui.code(ui.kwota(min))}`));
      S.ustaw('min', min);
    }
    await interaction.reply(ui.notice(zmiany.length ? '**Zapisane!** Cennik i panel __już__ pokazują nowy kurs 💸' : 'Nic się **nie zmieniło** 😉', zmiany.length ? 'ok' : 'info'));
    if (!zmiany.length) return null;
    await odswiezWszystko(client);
    return log(guild, 'Zmiana Kursu', [...zmiany, kto]);
  }

  if (akcja === 'tog') {
    const mapa = { card: ['notify', 'card'], ping: ['notify', 'ping'], dm: ['notify', 'dm'], verify: ['verify', 'enabled'], captcha: ['verify', 'captcha'] };
    const [grupa, klucz] = mapa[a1] || [];
    if (!grupa) return null;
    const teraz = grupa === 'notify' ? S.notify(klucz) : S.verify(klucz);
    S.ustawGrupa(grupa, klucz, !teraz);
    await interaction.update(ui.forEdit(grupa === 'notify' ? buildPowiadomienia() : buildWeryfikacja()));
    return log(guild, 'Ustawienia', [ui.row(ui.e(grupa === 'notify' ? 'bell' : 'verify'), `${grupa === 'notify' ? 'Powiadomienia' : 'Weryfikacja'} . ${klucz}`, ui.code(!teraz ? 'wł.' : 'wył.')), kto]);
  }
  if (akcja === 'age') {
    return interaction.showModal(new ModalBuilder().setCustomId('ad:agem').setTitle('Minimalny wiek konta').addLabelComponents(pole('dni', 'Ile dni musi mieć konto? (0 = bez limitu)', { wartosc: S.verify('minAccountDays'), max: 3 })));
  }
  if (akcja === 'agem') {
    const dni = Number((interaction.fields.getTextInputValue('dni') || '').trim());
    if (!Number.isInteger(dni) || dni < 0 || dni > 365) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __liczbę dni__ od `0` do `365`.', 'err'));
    S.ustawGrupa('verify', 'minAccountDays', dni);
    await interaction.reply(ui.notice(`**Zapisane!** Minimalny wiek konta: ${ui.code(dni ? ui.odm(dni, 'dzień', 'dni', 'dni') : 'bez limitu')}`, 'ok'));
    return log(guild, 'Ustawienia', [ui.row(ui.e('calendar'), 'Min. Wiek Konta', ui.code(dni)), kto]);
  }
  if (akcja === 'invm') {
    const u = interaction.fields.getSelectedUsers('osoba')?.first();
    const txt = (interaction.fields.getTextInputValue('ile') || '').trim().toLowerCase();
    if (!u) return interaction.reply(ui.notice('Wybierz **gracza** 😉', 'err'));
    if (txt === 'reset') {
      invites.reset(u.id);
      await interaction.reply(ui.notice(`Zaproszenia <@${u.id}> **wyzerowane** ✅`, 'ok'));
      return log(guild, 'Reset Zaproszeń', [ui.row(ui.e('user'), 'Gracz', `<@${u.id}>`), kto]);
    }
    if (!txt) return interaction.reply(invites.buildMoje(u.id, u.displayAvatarURL({ extension: 'png', size: 256 }), true));
    const ile = Number(txt);
    if (!Number.isInteger(ile) || ile === 0) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __liczbę__ (np. `5`, `-2`) albo `reset`.', 'err'));
    const teraz = await invites.bonus(guild, u.id, ile);
    await interaction.reply(ui.notice(`${ile > 0 ? '**Dodano**' : '**Odjęto**'} ${ui.code(Math.abs(ile))} dla <@${u.id}> - ma teraz ${invites.ileZaproszen(teraz)} ✅`, 'ok'));
    return log(guild, 'Bonus Zaproszeń', [ui.row(ui.e('user'), 'Gracz', `<@${u.id}>`), ui.row(ui.e('plus'), 'Bonus', ui.code(ile)), kto]);
  }
  return null;
}

module.exports = { buildAdmin, buildStaty, staty, handle };
