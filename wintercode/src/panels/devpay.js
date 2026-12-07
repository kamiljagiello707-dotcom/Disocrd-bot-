// ❄️ WinterCode︲ROZLICZENIA DEVELOPERÓW – „Oznacz Jako Zrealizowane” → osoba, która przejęła ticket, dostaje swoją
// działkę (% kwoty) na saldo + PV. Developer w panelu widzi zarobki, historię i prosi o wypłatę (metoda + dane).
// Właściciel / Zarząd w „Panelu Zarządu” wypłaca, odrzuca, poprawia saldo i ustawia działki. Wszystko w data/devpay.json.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder, ActionRowBuilder, ContainerBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.devPay;
const S = () => settings.get('devPay');
const D = () => db.load('devpay');
const zapisz = () => db.save('devpay');

const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const MEDALE = ['crown', 'medal', 'star'];
const zaokr = (n) => Math.round(Number(n || 0) * 100) / 100;
const kw = (n) => ui.code(ui.kwota(n));

// kto wypłaca (Właściciel, Zarząd, administrator) i kto ma zarobki (ekipa + devPay.workers, np. Grafik)
const szef = (m) => ids.isAdmin(m) || (config.devPay?.roles || ['owner', 'admin']).some((k) => ids.roleId(k) && m?.roles?.cache?.has(ids.roleId(k)));
const ekipa = (m) => ids.isStaff(m, config.devPay?.workers || []);
const dzialka = (devId) => D().devs[devId]?.proc ?? S().proc;
const poczatekMiesiaca = () => {
  const d = new Date();
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), 1).getTime() / 1000);
};
const czeka = (devId) => D().prosby.find((p) => p.status === 'czeka' && (!devId || p.devId === devId));
const oczekujace = () => D().prosby.filter((p) => p.status === 'czeka');

function staty(devId) {
  const od = poczatekMiesiaca();
  const st = { saldo: 0, zarobione: 0, wyplacone: 0, zlecenia: 0, miesiac: 0 };
  for (const w of D().wpisy) {
    if (w.devId !== devId) continue;
    if (w.typ === 'zlecenie') {
      st.zarobione += w.kwota;
      st.zlecenia += 1;
      if (w.at >= od) st.miesiac += w.kwota;
    } else if (w.typ === 'korekta') st.zarobione += w.kwota;
    else if (w.typ === 'wyplata') st.wyplacone += w.kwota;
  }
  st.saldo = zaokr(st.zarobione - st.wyplacone);
  st.zarobione = zaokr(st.zarobione);
  st.wyplacone = zaokr(st.wyplacone);
  st.miesiac = zaokr(st.miesiac);
  return st;
}
const zleceniaMiesiac = () => D().wpisy.filter((w) => w.typ === 'zlecenie' && w.at >= poczatekMiesiaca()).length;
function wpis(dane) {
  const d = D();
  d.counter = (d.counter || 0) + 1;
  const w = { n: d.counter, at: ui.now(), ...dane, kwota: zaokr(dane.kwota) };
  d.wpisy.push(w);
  d.wpisy = d.wpisy.slice(-20000);
  zapisz();
  return w;
}
const odswiez = (client) => registry.refresh(client, 'devPay').catch(() => {});
async function pv(client, userId, tytul, tekst, k = 'money') {
  if (config.devPay?.dm === false) return null;
  const u = await client.users.fetch(userId).catch(() => null);
  return u ? u.send(ui.panel({ title: tytul, blocks: [linia(k, tekst)], footer: T().title })).catch(() => null) : null;
}

// ───────────── zlecenie zrealizowane → działka na saldo (raz na ticket) ─────────────
async function nalicz(client, { devId, ticketId, kwota, klientId }) {
  if (S().enabled === false || !devId || !(kwota > 0)) return null;
  if (D().wpisy.some((w) => w.typ === 'zlecenie' && w.ticketId === ticketId)) return null;
  const proc = dzialka(devId);
  if (!(proc > 0)) return null;
  const w = wpis({ typ: 'zlecenie', devId, kwota: (kwota * proc) / 100, zamowienie: kwota, proc, ticketId, klientId });
  await odswiez(client);
  await pv(client, devId, T().dmNewTitle, ui.fill(T().dmNew, { kwota: ui.kwota(w.kwota), id: ui.code(ticketId), saldo: kw(staty(devId).saldo) }));
  return w;
}

// ───────────── panel ─────────────
const OPCJE = () => [
  { label: T().opt.me, value: 'me', emoji: ce('money') },
  { label: T().opt.ask, value: 'ask', emoji: ce('card') },
  { label: T().opt.hist, value: 'hist', emoji: ce('list') },
  { label: T().opt.top, value: 'top', emoji: ce('medal') },
  { label: T().opt.admin, value: 'admin', emoji: ce('settings') },
];
function buildPanel() {
  const s = S();
  const dane = [
    wiersz('Domyślna Działka', ui.code(`${s.proc}%`), 'chart'),
    wiersz('Minimalna Wypłata', kw(s.min), 'money'),
    wiersz('Zlecenia W Tym Miesiącu', ui.code(zleceniaMiesiac()), 'package'),
    wiersz('Czeka Na Wypłatę', ui.code(ui.odm(oczekujace().length, 'prośba', 'prośby', 'próśb')), 'time'),
  ];
  return ui.panel({
    title: T().title,
    blocks: [[linia('money', T().p1), '', ...dane, '', ui.cta(s.enabled === false ? T().off : T().cta)].join('\n')],
    rows: [ui.select('rz:menu', ph(T().placeholder), OPCJE())],
    banner: 'rozliczenia',
    footer: T().title,
  });
}
registry.register('devPay', () => buildPanel());

function buildMe(userId) {
  const st = staty(userId);
  const p = czeka(userId);
  const dane = [
    wiersz('Do Wypłaty', kw(st.saldo), 'money'),
    wiersz('Ten Miesiąc', kw(st.miesiac), 'calendar'),
    wiersz('Zarobione Łącznie', kw(st.zarobione), 'chart'),
    wiersz('Wypłacone', kw(st.wyplacone), 'ok'),
    wiersz('Zlecenia', ui.code(st.zlecenia), 'package'),
    wiersz('Twoja Działka', ui.code(`${dzialka(userId)}%`), 'crown'),
    p ? wiersz('Czeka Na Wypłatę', kw(p.kwota), 'time') : null,
  ].filter(Boolean);
  const mozna = !p && st.saldo >= S().min && st.saldo > 0;
  return ui.panel({
    title: T().meTitle,
    blocks: [[linia('user', ui.fill(T().meP1, { user: `<@${userId}>` })), '', ...dane, '', szara('arrow', ui.fill(T().meCta, { min: kw(S().min) }))].join('\n')],
    rows: [ui.buttons(ui.button('rz:ask', T().opt.ask, ce('card'), 'gray', !mozna))],
    footer: T().title,
    ephemeral: true,
  });
}
const NAZWY = { zlecenie: 'Zlecenie', wyplata: 'Wypłata', korekta: 'Korekta' };
const IKONY = { zlecenie: 'plus', wyplata: 'card', korekta: 'pencil' };
function buildHist(userId) {
  const lista = D().wpisy.filter((w) => w.devId === userId).slice(-10).reverse();
  if (!lista.length) return ui.panel({ title: T().histTitle, blocks: [linia('list', T().histEmpty)], footer: T().title, ephemeral: true });
  const linie = lista.map((w) => {
    const znak = w.typ === 'wyplata' ? '-' : w.kwota > 0 ? '+' : '';
    const co = w.typ === 'zlecenie' ? `${NAZWY[w.typ]} ${ui.code(w.ticketId)}` : NAZWY[w.typ];
    return `> ${ce(IKONY[w.typ]) ? `${ce(IKONY[w.typ])}${ui.sep()}` : ''}**${co}:** ${ui.code(`${znak}${ui.kwota(w.kwota)}`)} ${ui.ts(w.at)}`;
  });
  return ui.panel({ title: T().histTitle, blocks: [[linia('list', ui.fill(T().histP1, { user: `<@${userId}>` })), '', ...linie].join('\n')], footer: T().title, ephemeral: true });
}
function buildTop(userId) {
  const devy = [...new Set(D().wpisy.map((w) => w.devId))].map((id) => ({ id, ...staty(id) })).filter((x) => x.miesiac > 0).sort((a, b) => b.miesiac - a.miesiac);
  if (!devy.length) return ui.panel({ title: T().topTitle, blocks: [linia('medal', T().topEmpty)], footer: T().title, ephemeral: true });
  const lista = devy.slice(0, config.devPay?.top || 10).map((x, i) => `> ${ce(MEDALE[i] || 'arrow') ? `${ce(MEDALE[i] || 'arrow')}${ui.sep()}` : ''}**#${i + 1}** <@${x.id}> - ${kw(x.miesiac)}`);
  const ja = devy.findIndex((x) => x.id === userId);
  const moje = ja >= 0 ? ['', wiersz('Twoje Miejsce', ui.code(`#${ja + 1}`), 'user')] : [];
  return ui.panel({ title: T().topTitle, blocks: [[linia('medal', T().topP1), '', ...lista, ...moje].join('\n')], footer: T().title, ephemeral: true });
}

// ───────────── Panel Zarządu (prywatnie) ─────────────
function buildAdmin() {
  const wszyscy = [...new Set(D().wpisy.map((w) => w.devId))].map(staty);
  const dane = [
    wiersz('Czeka Na Wypłatę', ui.code(ui.odm(oczekujace().length, 'prośba', 'prośby', 'próśb')), 'time'),
    wiersz('Do Wypłaty Razem', kw(wszyscy.reduce((a, x) => a + Math.max(0, x.saldo), 0)), 'money'),
    wiersz('Wypłacone Razem', kw(wszyscy.reduce((a, x) => a + x.wyplacone, 0)), 'ok'),
  ];
  return ui.panel({
    title: T().adminTitle,
    blocks: [[linia('settings', T().adminP1), '', ...dane].join('\n')],
    rows: [
      ui.select('rz:adm', ph(T().placeholder), [
        { label: T().adminOpt.req, value: 'req', emoji: ce('time') },
        { label: T().adminOpt.dev, value: 'dev', emoji: ce('user') },
        { label: T().adminOpt.set, value: 'set', emoji: ce('settings') },
      ]),
    ],
    footer: T().adminTitle,
    ephemeral: true,
  });
}
function buildProsby(guild) {
  const lista = oczekujace();
  if (!lista.length) return ui.notice(T().noReq, 'info');
  const opcje = lista.slice(0, 25).map((p) => {
    const m = guild?.members?.cache?.get(p.devId);
    return { label: `${ui.tnij(m?.displayName || m?.user?.username || p.devId, 40)} - ${ui.kwota(p.kwota)}`, value: String(p.n), emoji: ce('card') };
  });
  return ui.panel({ title: T().adminOpt.req, blocks: [linia('time', T().adminOpt.req)], rows: [ui.select('rz:req', ph(T().pickReq), opcje)], footer: T().adminTitle, ephemeral: true });
}
function buildProsba(p) {
  const dane = [
    wiersz('Kwota', kw(p.kwota), 'money'),
    wiersz('Metoda', ui.code(p.metoda), 'card'),
    wiersz('Dane Do Wypłaty', ui.code(p.dane), 'info'),
    wiersz('Saldo Teraz', kw(staty(p.devId).saldo), 'chart'),
    wiersz('Zgłoszono', ui.ts(p.at), 'calendar'),
  ];
  return ui.panel({
    title: T().askModal,
    blocks: [[linia('card', ui.fill(T().reqP1, { dev: `<@${p.devId}>` })), '', ...dane].join('\n')],
    rows: [ui.buttons(ui.button(`rz:rqpaid:${p.n}`, 'Wypłacono', ce('ok'), 'green'), ui.button(`rz:rqno:${p.n}`, 'Odrzuć', ce('no'), 'red'))],
    footer: T().adminTitle,
    ephemeral: true,
  });
}
function buildWyborDeva() {
  const c = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(linia('user', T().pickDev)));
  c.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId('rz:dev').setPlaceholder(ph(T().pickDev)).setMinValues(1).setMaxValues(1)));
  return { components: [c], flags: ui.EPH, allowedMentions: { parse: [] } };
}
function buildDev(devId) {
  const st = staty(devId);
  const p = czeka(devId);
  const dane = [
    wiersz('Do Wypłaty', kw(st.saldo), 'money'),
    wiersz('Ten Miesiąc', kw(st.miesiac), 'calendar'),
    wiersz('Zarobione Łącznie', kw(st.zarobione), 'chart'),
    wiersz('Wypłacone', kw(st.wyplacone), 'ok'),
    wiersz('Zlecenia', ui.code(st.zlecenia), 'package'),
    wiersz('Działka', ui.code(`${dzialka(devId)}%`), 'crown'),
    p ? wiersz('Czeka Na Wypłatę', kw(p.kwota), 'time') : null,
  ].filter(Boolean);
  return ui.panel({
    title: T().adminOpt.dev,
    blocks: [[linia('user', ui.fill(T().devP1, { dev: `<@${devId}>` })), '', ...dane].join('\n')],
    rows: [
      ui.buttons(
        ui.button(`rz:payall:${devId}`, 'Wypłać Całość', ce('ok'), 'green', !(st.saldo > 0)),
        ui.button(`rz:fix:${devId}`, 'Korekta Salda', ce('pencil')),
        ui.button(`rz:share:${devId}`, 'Ustaw Działkę', ce('crown')),
      ),
    ],
    footer: T().adminTitle,
    ephemeral: true,
  });
}

// ───────────── okienka ─────────────
const pole = (id, label, { wymagane = true, max = 100, placeholder, wartosc, styl = TextInputStyle.Short } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const okienkoWyplaty = (saldo) =>
  new ModalBuilder()
    .setCustomId('rz:askm')
    .setTitle(T().askModal)
    .addLabelComponents(
      pole('metoda', 'Metoda wypłaty', { max: 40, placeholder: 'np. BLIK, przelew, PayPal' }),
      pole('dane', 'Dane do wypłaty', { max: 120, placeholder: 'np. numer telefonu, numer konta, e-mail' }),
      pole('kwota', `Kwota (${config.currency}) - puste = całość`, { wymagane: false, max: 12, placeholder: String(saldo) }),
    );
const liczba = (txt) => {
  const t = String(txt || '').replace(/\s/g, '').replace(',', '.').replace(/(zł|pln|%)$/i, '');
  return /^[+-]?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : null;
};

// ───────────── akcje ─────────────
async function prosba(interaction) {
  if (czeka(interaction.user.id)) return interaction.reply(ui.notice(ui.fill(T().already, { kwota: kw(czeka(interaction.user.id).kwota) }), 'info'));
  const st = staty(interaction.user.id);
  if (st.saldo < S().min || st.saldo <= 0) return interaction.reply(ui.notice(ui.fill(T().tooLow, { kwota: kw(st.saldo), min: kw(S().min) }), 'info'));
  return interaction.showModal(okienkoWyplaty(st.saldo));
}
async function wyplac(interaction, devId, kwota, prosbaN = null) {
  const w = wpis({ typ: 'wyplata', devId, kwota, by: interaction.user.id, prosba: prosbaN });
  for (const p of D().prosby) if (p.status === 'czeka' && p.devId === devId) Object.assign(p, { status: 'wyplacone', by: interaction.user.id, done: ui.now() });
  zapisz();
  await odswiez(interaction.client);
  await pv(interaction.client, devId, T().dmPaidTitle, ui.fill(T().dmPaid, { kwota: ui.kwota(w.kwota) }), 'ok');
  await log(interaction.guild, 'Wypłata Developera', [
    ui.row(ui.e('user'), 'Developer', `<@${devId}>`),
    ui.row(ui.e('money'), 'Kwota', kw(w.kwota)),
    ui.row(ui.e('chart'), 'Saldo Po', kw(staty(devId).saldo)),
    ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`),
  ]);
  return w;
}

async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  const m = interaction.member;
  if (S().enabled === false && akcja !== 'setm' && akcja !== 'adm') return interaction.reply(ui.notice(T().off, 'info'));
  if (!ekipa(m)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const tylkoSzef = ['adm', 'req', 'rqpaid', 'rqno', 'dev', 'payall', 'fix', 'share', 'fixm', 'sharem', 'setm'];
  if (tylkoSzef.includes(akcja) && !szef(m)) return interaction.reply(ui.notice(T().noAdmin, 'err'));

  if (akcja === 'menu') {
    const v = interaction.values?.[0];
    if (v === 'ask') {
      await prosba(interaction);
      return registry.reset(interaction, 'devPay');
    }
    await registry.reset(interaction, 'devPay'); // placeholder wraca – tę samą opcję można kliknąć znowu
    if (v === 'hist') return interaction.reply(buildHist(interaction.user.id));
    if (v === 'top') return interaction.reply(buildTop(interaction.user.id));
    if (v === 'admin') return interaction.reply(szef(m) ? buildAdmin() : ui.notice(T().noAdmin, 'err'));
    return interaction.reply(buildMe(interaction.user.id));
  }
  if (akcja === 'ask') return prosba(interaction);
  if (akcja === 'askm') {
    if (czeka(interaction.user.id)) return interaction.reply(ui.notice(ui.fill(T().already, { kwota: kw(czeka(interaction.user.id).kwota) }), 'info'));
    const st = staty(interaction.user.id);
    const wpisana = String(interaction.fields.getTextInputValue('kwota') || '').trim();
    const kwota = wpisana ? liczba(wpisana) : st.saldo;
    if (!(kwota > 0)) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    if (kwota > st.saldo) return interaction.reply(ui.notice(ui.fill(T().tooMuch, { kwota: kw(st.saldo) }), 'err'));
    if (kwota < S().min) return interaction.reply(ui.notice(ui.fill(T().tooLow, { kwota: kw(kwota), min: kw(S().min) }), 'err'));
    const metoda = interaction.fields.getTextInputValue('metoda').trim().slice(0, 40);
    const dane = interaction.fields.getTextInputValue('dane').trim().slice(0, 120);
    const d = D();
    d.counter = (d.counter || 0) + 1;
    d.prosby.push({ n: d.counter, devId: interaction.user.id, kwota: zaokr(kwota), metoda, dane, at: ui.now(), status: 'czeka' });
    d.prosby = d.prosby.slice(-500);
    zapisz();
    await interaction.reply(ui.notice(ui.fill(T().asked, { kwota: kw(kwota) }), 'ok'));
    await odswiez(interaction.client);
    return log(interaction.guild, 'Prośba O Wypłatę', [
      ui.row(ui.e('user'), 'Developer', `<@${interaction.user.id}>`),
      ui.row(ui.e('money'), 'Kwota', kw(kwota)),
      ui.row(ui.e('card'), 'Metoda', ui.code(metoda)),
      ui.row(ui.e('chart'), 'Saldo', kw(st.saldo)),
    ]);
  }

  // ── Panel Zarządu ──
  if (akcja === 'adm') {
    const v = interaction.values?.[0];
    if (v === 'req') return interaction.update(ui.forEdit(buildProsby(interaction.guild)));
    if (v === 'dev') return interaction.update(ui.forEdit(buildWyborDeva()));
    if (v === 'set') {
      const s = S();
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('rz:setm')
          .setTitle(T().adminOpt.set)
          .addLabelComponents(pole('proc', 'Domyślna działka developera (%)', { max: 3, wartosc: s.proc }), pole('min', `Minimalna wypłata (${config.currency})`, { max: 8, wartosc: s.min })),
      );
    }
    return interaction.update(ui.forEdit(buildAdmin()));
  }
  if (akcja === 'req') {
    const p = D().prosby.find((x) => String(x.n) === interaction.values?.[0] && x.status === 'czeka');
    return interaction.update(ui.forEdit(p ? buildProsba(p) : ui.notice(T().noReq, 'info')));
  }
  if (akcja === 'rqpaid' || akcja === 'rqno') {
    const p = D().prosby.find((x) => String(x.n) === arg);
    if (!p || p.status !== 'czeka') return interaction.update(ui.forEdit(ui.notice(T().noReq, 'info')));
    if (akcja === 'rqpaid') {
      await wyplac(interaction, p.devId, p.kwota, p.n);
      return interaction.update(ui.forEdit(ui.notice(ui.fill(T().paidOk, { dev: `<@${p.devId}>`, kwota: kw(p.kwota) }), 'ok')));
    }
    Object.assign(p, { status: 'odrzucone', by: interaction.user.id, done: ui.now() });
    zapisz();
    await odswiez(interaction.client);
    await pv(interaction.client, p.devId, T().dmPaidTitle, ui.fill(T().dmRejected, { kwota: ui.kwota(p.kwota) }), 'no');
    await interaction.update(ui.forEdit(ui.notice(ui.fill(T().rejectOk, { dev: `<@${p.devId}>` }), 'ok')));
    return log(interaction.guild, 'Wypłata Odrzucona', [ui.row(ui.e('user'), 'Developer', `<@${p.devId}>`), ui.row(ui.e('money'), 'Kwota', kw(p.kwota)), ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`)]);
  }
  if (akcja === 'dev') return interaction.update(ui.forEdit(buildDev(interaction.values?.[0])));
  if (akcja === 'payall') {
    const st = staty(arg);
    if (!(st.saldo > 0)) return interaction.update(ui.forEdit(ui.notice(ui.fill(T().nothing, { dev: `<@${arg}>` }), 'info')));
    await wyplac(interaction, arg, st.saldo);
    return interaction.update(ui.forEdit(ui.notice(ui.fill(T().paidOk, { dev: `<@${arg}>`, kwota: kw(st.saldo) }), 'ok')));
  }
  if (akcja === 'fix') {
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId(`rz:fixm:${arg}`)
        .setTitle('Korekta Salda')
        .addLabelComponents(pole('kwota', `Ile dodać? (${config.currency}, np. 20 albo -15)`, { max: 12, placeholder: 'np. 20' }), pole('powod', 'Powód (opcjonalnie)', { wymagane: false, max: 120, placeholder: 'np. bonus za szybką realizację' })),
    );
  }
  if (akcja === 'fixm') {
    const n = liczba(interaction.fields.getTextInputValue('kwota'));
    if (!n) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim().slice(0, 120);
    wpis({ typ: 'korekta', devId: arg, kwota: n, by: interaction.user.id, powod });
    await odswiez(interaction.client);
    await interaction.reply(ui.notice(ui.fill(T().fixOk, { dev: `<@${arg}>`, kwota: ui.code(`${n > 0 ? '+' : ''}${ui.kwota(n)}`), saldo: kw(staty(arg).saldo) }), 'ok'));
    return log(interaction.guild, 'Korekta Salda', [
      ui.row(ui.e('user'), 'Developer', `<@${arg}>`),
      ui.row(ui.e('money'), 'Kwota', ui.code(`${n > 0 ? '+' : ''}${ui.kwota(n)}`)),
      ui.row(ui.e('info'), 'Powód', ui.code(powod || '—')),
      ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`),
    ]);
  }
  if (akcja === 'share') {
    return interaction.showModal(new ModalBuilder().setCustomId(`rz:sharem:${arg}`).setTitle('Działka Developera').addLabelComponents(pole('proc', 'Ile % kwoty zlecenia dostaje? (0-100)', { max: 3, wartosc: dzialka(arg) })));
  }
  if (akcja === 'sharem') {
    const p = liczba(interaction.fields.getTextInputValue('proc'));
    if (p === null || p < 0 || p > 100) return interaction.reply(ui.notice(ui.fill(config.texts.settings.badNumber, { pole: 'działka (0-100)' }), 'err'));
    D().devs[arg] = { ...(D().devs[arg] || {}), proc: p };
    zapisz();
    await interaction.reply(ui.notice(ui.fill(T().shareOk, { dev: `<@${arg}>`, proc: ui.code(`${p}%`) }), 'ok'));
    return log(interaction.guild, 'Działka Developera', [ui.row(ui.e('user'), 'Developer', `<@${arg}>`), ui.row(ui.e('chart'), 'Działka', ui.code(`${p}%`)), ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`)]);
  }
  if (akcja === 'setm') {
    const proc = liczba(interaction.fields.getTextInputValue('proc'));
    const min = liczba(interaction.fields.getTextInputValue('min'));
    if (proc === null || proc < 0 || proc > 100) return interaction.reply(ui.notice(ui.fill(config.texts.settings.badNumber, { pole: 'działka (0-100)' }), 'err'));
    if (min === null || min < 0) return interaction.reply(ui.notice(ui.fill(config.texts.settings.badNumber, { pole: 'minimalna wypłata' }), 'err'));
    settings.set('devPay', { proc, min });
    await odswiez(interaction.client);
    await interaction.reply(ui.notice(config.texts.settings.saved, 'ok'));
    return log(interaction.guild, 'Ustawienia: Rozliczenia', [ui.row(ui.e('chart'), 'Domyślna Działka', ui.code(`${proc}%`)), ui.row(ui.e('money'), 'Minimalna Wypłata', kw(min)), ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`)]);
  }
  return null;
}

module.exports = { staty, dzialka, nalicz, buildPanel, buildMe, buildHist, buildTop, buildAdmin, buildProsby, buildProsba, buildDev, szef, handle };
