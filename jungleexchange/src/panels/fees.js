// 🌿 JungleExchange ˈ PROWIZJE – liczenie wymian (jedno miejsce dla kalkulatora i ticketów), panel „Lista Prowizji”,
// panel „Oblicz Prowizję” z okienkiem (z czego / na co / tryb / kwota), wynik z przyciskiem „Wymień Teraz” (ticket z wpisaną wymianą)
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const invites = require('./invites.js');

const X = () => config.exchange;
const T = () => config.texts.fees;
const C = () => config.texts.calc;
const F = () => db.load('fees');

// ───────────── metody i prowizje ─────────────
const metody = () => X().methods;
const metoda = (id) => metody().find((m) => m.id === id);
const krotka = (m) => m?.short || m?.name || '?';
const klucz = (z, na) => `${z}>${na}`;
// prowizja w % dla pary (zmiana z /prowizje ma pierwszeństwo przed configiem); null = tej wymiany nie robimy
function procent(z, na) {
  if (!z || !na || z === na) return null;
  const o = F().overrides || {};
  if (Object.prototype.hasOwnProperty.call(o, klucz(z, na))) return o[klucz(z, na)];
  const v = X().fees?.[z]?.[na];
  return v === undefined || v === null ? null : Number(v);
}
const fmtProc = (p) => `${Math.round(Number(p) * 100) / 100}%`;
const r2 = (n) => Math.round(n * 100) / 100;
const r2gora = (n) => Math.ceil(n * 100 - 1e-6) / 100;
const kwotaZ = (s) => {
  const n = Number(String(s ?? '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? r2(n) : null;
};

// rabat od kwoty (punkty procentowe)
const rabatOdKwoty = (wyslane) => Math.max(0, ...(X().discounts || []).filter((d) => wyslane >= d.from).map((d) => d.minus));

// ───────────── LICZENIE – jedno miejsce dla kalkulatora, ticketu i podsumowania ─────────────
// tryb 'wysylam' = kwota to ile wysyłasz • 'dostaje' = kwota to ile chcesz dostać
function policz({ z, na, kwota, tryb = 'wysylam', userId = null, wlasnyProcent = null }) {
  if (!metoda(z) || !metoda(na)) return { blad: 'unavailable' };
  if (z === na) return { blad: 'same' };
  const bazowy = wlasnyProcent ?? procent(z, na);
  if (bazowy === null || bazowy >= 100) return { blad: 'unavailable' };
  const n = kwotaZ(kwota);
  if (!n) return { blad: 'badAmount' };
  const zaZaproszenia = wlasnyProcent !== null ? 0 : userId ? invites.rabatZaproszen(userId) : 0;
  const licz = (wyslane) => {
    const rabat = wlasnyProcent !== null ? 0 : rabatOdKwoty(wyslane) + zaZaproszenia;
    const proc = Math.max(0, r2(bazowy - rabat));
    const fee = proc > 0 ? Math.min(wyslane, Math.max(X().minFee || 0, r2((wyslane * proc) / 100))) : 0;
    return { rabat: Math.min(rabat, bazowy), proc, fee };
  };
  let wysylasz = n;
  if (tryb === 'dostaje') {
    // szukamy najmniejszej kwoty do wysłania, po której zostaje dokładnie tyle, ile chcesz dostać
    for (let i = 0; i < 6; i++) wysylasz = r2gora(n / (1 - licz(wysylasz).proc / 100));
    for (let i = 0; i < 4; i++) {
      const r = licz(wysylasz);
      if (wysylasz - r.fee >= n - 1e-9) break;
      wysylasz = r2(wysylasz + (n - (wysylasz - r.fee)));
    }
    // zaokrąglenia potrafią dorzucić grosz – zjeżdżamy w dół, dopóki klient nadal dostaje pełną kwotę
    for (let i = 0; i < 5; i++) {
      const nizej = r2(wysylasz - 0.01);
      if (nizej <= 0 || nizej - licz(nizej).fee < n - 1e-9) break;
      wysylasz = nizej;
    }
  }
  const r = licz(wysylasz);
  const wynik = { z, na, tryb, bazowy, procent: r.proc, rabat: r.rabat, zaZaproszenia, wysylasz: r2(wysylasz), prowizja: r.fee, otrzymasz: r2(wysylasz - r.fee) };
  if (wynik.wysylasz < (X().min || 0)) return { ...wynik, blad: 'tooLow' };
  if (X().max && wynik.wysylasz > X().max) return { ...wynik, blad: 'tooHigh' };
  return wynik;
}
// komunikat błędu z liczenia – luźno, po ludzku
function bladTekst(blad) {
  return ui.fill(C()[blad] || config.texts.errors.generic, { min: ui.code(ui.kwota(X().min)), max: ui.code(ui.kwota(X().max)), lista: ids.channelMention('fees') });
}
// „100.00 PLN BLIK ➜ 95.00 PLN PayPal” – do legit checka i logów
const opisWymiany = (w) => `${ui.kwota(w.wysylasz)} ${krotka(metoda(w.z))} ➜ ${ui.kwota(w.otrzymasz)} ${krotka(metoda(w.na))}`;

// ───────────── PANEL „LISTA PROWIZJI” ─────────────
function linieProwizji() {
  return metody()
    .map((m) => {
      const pary = metody()
        .filter((n) => procent(m.id, n.id) !== null)
        .map((n) => ui.code(`${krotka(n)} ${fmtProc(procent(m.id, n.id))}`));
      return pary.length ? ui.quote(ui.e(m.emoji), `**${krotka(m)} ➜** ${pary.join(' . ')}`) : null;
    })
    .filter(Boolean)
    .join('\n');
}
function linieZasad() {
  const nagrody = invites.nagrody().filter((r) => r.feeMinus);
  return [
    ui.row(ui.e('money'), 'Minimalna Wymiana', ui.code(ui.kwota(X().min))),
    X().max ? ui.row(ui.e('warn'), 'Maksymalna Wymiana', ui.code(ui.kwota(X().max))) : null,
    X().discounts?.length ? ui.row(ui.e('chart'), 'Rabat Od Kwoty', X().discounts.map((d) => ui.code(`od ${d.from} ${config.currency} −${fmtProc(d.minus)}`)).join(' . ')) : null,
    nagrody.length ? ui.row(ui.e('invite'), 'Rabat Za Zaproszenia', nagrody.map((r) => ui.code(`${r.count} zaproszeń −${fmtProc(r.feeMinus)}`)).join(' . ')) : null,
  ]
    .filter(Boolean)
    .join('\n');
}
function buildFeesPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('list'), T().p1)}\n${ui.quote(ui.e('exchange'), T().legend)}`, linieProwizji() || ui.quote(ui.e('info'), '**Prowizje** wkrótce - __zajrzyj__ za chwilę!'), linieZasad(), ui.cta(T().cta)],
    rows: [ui.buttons(ui.button('fx:calc', 'Oblicz Prowizję', ui.e('calc')))],
    banner: 'prowizje',
    footer: T().footer,
  });
}
registry.register('fees', () => buildFeesPanel());

// ───────────── PANEL „OBLICZ PROWIZJĘ” ─────────────
function przyklad() {
  for (const m of metody())
    for (const n of metody()) {
      if (procent(m.id, n.id) === null) continue;
      const w = policz({ z: m.id, na: n.id, kwota: 100 });
      if (!w.blad) return ui.row(ui.e('idea'), 'Na Przykład', `${ui.code(ui.kwota(w.wysylasz))} ${krotka(m)} ➜ ${ui.code(ui.kwota(w.otrzymasz))} ${krotka(n)}`);
    }
  return null;
}
function buildCalcPanel() {
  return ui.panel({
    title: C().title,
    blocks: [ui.quote(ui.e('calc'), C().p1), przyklad(), ui.cta(C().cta)].filter(Boolean),
    rows: [ui.buttons(ui.button('fx:calc', 'Oblicz Prowizję', ui.e('calc')))],
    banner: 'kalkulator',
    footer: C().footer,
  });
}
registry.register('calculator', () => buildCalcPanel());

// ───────────── okienko kalkulatora ─────────────
const opcja = (label, value, emoji, domyslna) => {
  const o = { label: ui.tnij(`${ui.sep()} ${label}`, 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (domyslna) o.default = true;
  return o;
};
// menu metod do okienek (kalkulator i ticket wymiany)
function menuMetod(customId, placeholder, domyslna) {
  return new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(ui.tnij(placeholder, 150))
    .addOptions(metody().slice(0, 25).map((m) => opcja(m.name, m.id, ui.e(m.emoji), m.id === domyslna)));
}
function calcModal({ z, na, kwota, tryb } = {}) {
  const pole = (label) => new LabelBuilder().setLabel(label);
  const kw = new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(12).setPlaceholder('np. 100');
  if (kwota) kw.setValue(String(kwota));
  return new ModalBuilder()
    .setCustomId('fx:calcm')
    .setTitle(C().title)
    .addLabelComponents(
      pole('Co wysyłasz?').setStringSelectMenuComponent(menuMetod('z', `💸 ${ui.sep()} Wybierz, co wysyłasz`, z)),
      pole('Co chcesz dostać?').setStringSelectMenuComponent(menuMetod('na', `💰 ${ui.sep()} Wybierz, co chcesz dostać`, na)),
      pole('Jak liczymy?').setStringSelectMenuComponent(
        new StringSelectMenuBuilder()
          .setCustomId('tryb')
          .setPlaceholder(`🧮 ${ui.sep()} Wybierz, jak liczymy`)
          .addOptions(opcja('Wysyłam tyle', 'wysylam', ui.e('send'), tryb !== 'dostaje'), opcja('Chcę dostać tyle', 'dostaje', ui.e('money'), tryb === 'dostaje')),
      ),
      pole(`Kwota (${config.currency})`).setTextInputComponent(kw),
    );
}

// wynik (prywatnie)
function buildWynik(w) {
  const mz = metoda(w.z);
  const mn = metoda(w.na);
  const wiersze = [
    ui.row(ui.e(mz.emoji), 'Wysyłasz', `${ui.code(ui.kwota(w.wysylasz))} . ${ui.code(mz.name)}`),
    ui.row(ui.e(mn.emoji), 'Dostajesz', `${ui.code(ui.kwota(w.otrzymasz))} . ${ui.code(mn.name)}`),
    ui.row(ui.e('chart'), 'Prowizja', `${ui.code(fmtProc(w.procent))} . ${ui.code(ui.kwota(w.prowizja))}`),
    w.rabat > 0 ? ui.row(ui.e('gift'), 'Twój Rabat', `${ui.code(`−${fmtProc(w.rabat)}`)}${w.zaZaproszenia ? ` . ${ui.code(`−${fmtProc(w.zaZaproszenia)} za zaproszenia`)}` : ''}`) : null,
  ].filter(Boolean);
  return ui.panel({
    title: C().resultTitle,
    blocks: [ui.quote(ui.e('calc'), C().result), wiersze.join('\n'), ui.cta('**Kliknij** __**poniżej**__ - ticket z tą wymianą **otworzy się od razu**.')],
    rows: [ui.buttons(ui.button(`fx:go:${w.z}:${w.na}:${w.wysylasz}`, 'Wymień Teraz', ui.e('exchange')), ui.button(`fx:again:${w.z}:${w.na}:${w.tryb}`, 'Policz Jeszcze Raz', ui.e('calc')))],
    footer: C().footer,
    ephemeral: true,
  });
}

// ───────────── /prowizje ustaw | usun | reset – zmiana bez restartu, panele odświeżają się same ─────────────
async function ustaw(client, z, na, proc) {
  F().overrides[klucz(z, na)] = proc;
  db.save('fees');
  await odswiezPanele(client);
}
async function reset(client) {
  F().overrides = {};
  db.save('fees');
  await odswiezPanele(client);
}
async function odswiezPanele(client) {
  await registry.refresh(client, 'fees');
  await registry.refresh(client, 'calculator');
}

// ───────────── interakcje fx:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2, a3] = interaction.customId.split(':');
  if (akcja === 'calc') return interaction.showModal(calcModal());
  if (akcja === 'again') return interaction.showModal(calcModal({ z: a1, na: a2, tryb: a3 }));
  if (akcja === 'calcm') {
    const w = policz({
      z: interaction.fields.getStringSelectValues('z')?.[0],
      na: interaction.fields.getStringSelectValues('na')?.[0],
      tryb: interaction.fields.getStringSelectValues('tryb')?.[0] || 'wysylam',
      kwota: interaction.fields.getTextInputValue('kwota'),
      userId: interaction.user.id,
    });
    if (w.blad) return interaction.reply(ui.notice(bladTekst(w.blad), 'err'));
    return interaction.reply(buildWynik(w));
  }
  // „Wymień Teraz” – ticket wymiany z wpisanymi metodami i kwotą
  if (akcja === 'go') return require('./tickets.js').openTicketModal(interaction, 'wymiana', { z: a1, na: a2, kwota: a3 });
  return null;
}

module.exports = { metody, metoda, krotka, procent, fmtProc, kwotaZ, policz, bladTekst, opisWymiany, menuMetod, buildFeesPanel, buildCalcPanel, buildWynik, ustaw, reset, handle };
