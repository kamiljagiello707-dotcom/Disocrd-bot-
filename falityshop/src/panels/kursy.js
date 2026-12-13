// 💎 FalityShop︲KALKULATOR I KURSY SERWERÓW – lista „1 PLN = X $” dla każdego serwera i trybu, kalkulator
// („W dolarach serwerowych dostaniesz: …”) i przycisk „Kup Teraz” (ticket zakupu z wpisanymi danymi).
// Kursy zmieniasz w #panel-zarządzania → Kursy (zapis w data/kursy.json ma pierwszeństwo przed configiem).
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');

const T = () => config.texts.calc;
const K = () => db.load('kursy');
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// ───────────── dane ─────────────
// lista serwerów: z panelu zarządzania (data/kursy.json) albo z configu
const serwery = () => (Array.isArray(K().lista) ? K().lista : config.serwery.lista);
const serwer = (id) => serwery().find((s) => s.id === id) || null;
const nazwa = (id) => {
  const s = typeof id === 'object' ? id : serwer(id);
  return s ? `${s.serwer} ${s.tryb}`.trim() : id || '—';
};
const minimum = (id) => Number(serwer(id)?.min ?? config.serwery.minDefault ?? 0) || 0;
const metody = () => config.metody;
const metoda = (id) => metody().find((m) => m.id === id) || null;
const nazwaMetody = (id) => metoda(id)?.name || id || '—';
const pct = (n) => `${Number(r2(n))}%`;

// $ serwerowe w skrócie: 1500000 → „1.5M$”, 150000 → „150K$”, 2500000000 → „2.5B$”
function dolary(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  const skrot = (x, s) => `${Number((Math.floor(x * 100 + 1e-6) / 100).toFixed(2))}${s}$`; // 1e-6: 2.3 * 100 = 229.999…
  if (v >= 1e9) return skrot(v / 1e9, 'B');
  if (v >= 1e6) return skrot(v / 1e6, 'M');
  if (v >= 1e3) return skrot(v / 1e3, 'K');
  return `${v}$`;
}
// pełna liczba: 1500000 → „1 500 000$”
const dolaryPelne = (n) => `${Math.floor(Number(n) || 0).toLocaleString('pl-PL').replace(/\s/g, ' ')}$`;
// „1.5M”, „150k”, „1,5 m”, „1 500 000”, „2b” → liczba (null = zły zapis)
function dolaryZ(txt) {
  const m = /^\s*([\d\s.,]+)\s*([kmb])?\s*\$?\s*$/i.exec(String(txt ?? ''));
  if (!m) return null;
  const liczba = Number(m[1].replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(liczba) || liczba <= 0) return null;
  const mn = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1;
  return Math.floor(liczba * mn);
}

// policz zakup: kwota PLN × kurs serwera, minus prowizja metody płatności
// zwraca { kurs, fee, kwota, dolary, min, blad: null | 'serwer' | 'kwota' | 'min' }
function licz(kwota, serwerId, metodaId = null, kursRecznie = null) {
  const s = serwer(serwerId);
  if (!s && !kursRecznie) return { blad: 'serwer' };
  const k = Number(kwota);
  if (!Number.isFinite(k) || k <= 0) return { blad: 'kwota' };
  const kurs = Number(kursRecznie ?? s.kurs) || 0;
  const fee = Number(metoda(metodaId)?.fee || 0);
  const min = minimum(serwerId);
  return { kurs, fee, kwota: r2(k), dolary: Math.floor(r2(k) * (1 - fee / 100) * kurs), min, blad: r2(k) < min ? 'min' : null };
}
// komunikat błędu (wspólny z ticketem)
function bladTxt(w, serwerId) {
  const TT = config.texts.tickets;
  if (w.blad === 'serwer') return ui.fill(TT.noServer, { kalkulator: ids.channelMention('calc') });
  if (w.blad === 'kwota') return TT.badKwota;
  if (w.blad === 'min') return ui.fill(TT.minKwota, { serwer: ui.code(nazwa(serwerId)), min: ui.code(ui.kwota(w.min)) });
  return null;
}

// ───────────── zmiany z panelu zarządzania ─────────────
function edytowalna() {
  const k = K();
  if (!Array.isArray(k.lista)) k.lista = config.serwery.lista.map((s) => ({ ...s }));
  return k.lista;
}
function ustawKurs(id, kurs, min) {
  const s = edytowalna().find((x) => x.id === id);
  if (!s) return null;
  const stary = s.kurs;
  s.kurs = kurs;
  if (min !== undefined && min !== null) s.min = min;
  db.save('kursy');
  return stary;
}
const idZ = (serwerNazwa, tryb) =>
  `${serwerNazwa}_${tryb}`
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40) || `s${Date.now()}`;
function dodajSerwer(serwerNazwa, tryb, kurs, min) {
  const lista = edytowalna();
  let id = idZ(serwerNazwa, tryb);
  if (lista.some((x) => x.id === id)) return null;
  if (lista.length >= 25) return false; // limit menu Discorda
  lista.push({ id, serwer: serwerNazwa, tryb, kurs, min: min ?? config.serwery.minDefault });
  db.save('kursy');
  return id;
}
function usunSerwer(id) {
  const lista = edytowalna();
  const i = lista.findIndex((x) => x.id === id);
  if (i < 0) return false;
  lista.splice(i, 1);
  db.save('kursy');
  return true;
}
function przywroc() {
  K().lista = null;
  db.save('kursy');
}

// ───────────── panel #kalkulator ─────────────
const wierszSerwera = (s) => ui.row(ui.e('serwer'), nazwa(s), `${ui.code(`1 PLN = ${dolary(s.kurs)}`)}${s.min ? ` . ${ui.code(`min. ${ui.kwota(s.min)}`)}` : ''}`);
function buildPanel() {
  const lista = serwery();
  const pokaz = lista.slice(0, 15);
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('calc'), `${T().p1}\n${T().p2}`),
      pokaz.length ? `${pokaz.map(wierszSerwera).join('\n')}${lista.length > pokaz.length ? `\n> -# …i jeszcze ${ui.code(lista.length - pokaz.length)} w kalkulatorze` : ''}` : ui.quote(ui.e('info'), T().empty),
      ui.cta(T().cta),
    ],
    rows: [ui.buttons(ui.button('kc:calc', T().calc, ui.e('calc'), 'gray', !lista.length), ui.button('kc:buy', T().buy, ui.e('cart'), 'gray', !lista.length))],
    banner: 'kalkulator',
  });
}
registry.register('calc', () => buildPanel());

// ───────────── kalkulator ─────────────
const opcja = (label, value, emoji, domyslna, opis) => {
  const o = { label: ui.tnij(ui.tight(`${ui.sep()} ${label}`), 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (opis) o.description = ui.tnij(opis, 100);
  if (domyslna) o.default = true;
  return o;
};
// wybór serweru i trybu w okienku – używa go też ticket zakupu
function poleSerwera(id, label, { pre } = {}) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(ui.tight(`🧱 ${ui.sep()} Wybierz serwer i tryb`))
    .addOptions(serwery().slice(0, 25).map((s) => opcja(nazwa(s), s.id, ui.e('serwer'), pre === s.id, `1 PLN = ${dolary(s.kurs)}`)));
  return new LabelBuilder().setLabel(ui.tnij(label, 45)).setStringSelectMenuComponent(menu);
}
// wybór metody płatności – wymagane = false → można pominąć (kalkulator liczy bez prowizji)
function poleMetody(id, label, { pre, wymagane = true } = {}) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(ui.tight(`💳 ${ui.sep()} Wybierz metodę płatności`))
    .setRequired(wymagane)
    .addOptions(metody().slice(0, 25).map((m) => opcja(m.name, m.id, ui.e(m.emoji), pre === m.id, m.fee ? `prowizja ${pct(m.fee)}` : 'bez prowizji')));
  if (!wymagane) menu.setMinValues(0);
  return new LabelBuilder().setLabel(ui.tnij(label, 45)).setStringSelectMenuComponent(menu);
}
function modalKalkulatora() {
  return new ModalBuilder()
    .setCustomId('kc:calcm')
    .setTitle('Kalkulator')
    .addLabelComponents(
      poleSerwera('serwer', 'Na jakim serwerze?'),
      new LabelBuilder().setLabel(`Ile chcesz wydać? (${config.currency})`).setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10).setPlaceholder('np. 20')),
      poleMetody('metoda', 'Metoda płatności (opcjonalnie)', { wymagane: false }),
    );
}
// wiersze zakupu: Serwer i Tryb / Kwota / Metoda / Dostaniesz
const wierszeZakupu = (w, serwerId, metodaId) =>
  [
    ui.row(ui.e('serwer'), 'Serwer I Tryb', ui.code(nazwa(serwerId))),
    ui.row(ui.e('money'), 'Płacisz', ui.code(ui.kwota(w.kwota))),
    metodaId ? ui.row(ui.e(metoda(metodaId)?.emoji || 'card'), 'Metoda Płatności', `${ui.code(nazwaMetody(metodaId))}${w.fee ? ` . ${ui.code(`prowizja ${pct(w.fee)}`)}` : ''}`) : null,
    ui.row(ui.e('dolar'), 'Kurs', ui.code(`1 PLN = ${dolary(w.kurs)}`)),
  ]
    .filter(Boolean)
    .join('\n');
function buildWynik(w, serwerId, metodaId) {
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('calc'), T().wynikP1),
      wierszeZakupu(w, serwerId, metodaId),
      ui.row(ui.e('diament'), T().dostaniesz, `${ui.code(dolary(w.dolary))} . ${ui.code(dolaryPelne(w.dolary))}`),
      ui.cta(T().wynikCta),
    ],
    rows: [ui.buttons(ui.button(`kc:buy:${serwerId}:${metodaId || '-'}:${w.kwota}`, T().buy, ui.e('cart')))],
    footer: T().title,
    ephemeral: true,
  });
}

// ogłoszenie na #ogłoszenia, gdy kurs poszedł w górę (więcej $ za 1 PLN, ping roli Kursy) – wyłączysz w panelu zarządzania
async function ogloszZmiane(guild, serwerId, stary, nowy) {
  if (!S.notify('restock') || !(nowy > stary)) return false;
  const ch = ids.channelId('news') && (await guild.channels.fetch(ids.channelId('news')).catch(() => null));
  if (!ch) return false;
  const rola = ids.roleId('rr_kursy');
  const p = ui.panel({
    title: 'Kursy Serwerów',
    blocks: [
      ui.quote(ui.e('dolar'), ui.fill(T().changed, { serwer: ui.code(nazwa(serwerId)), kurs: ui.code(`1 PLN = ${dolary(nowy)}`), stary: ui.code(dolary(stary)) })),
      ui.cta(ui.fill(T().changedCta, { kalkulator: ids.channelMention('calc') })),
      rola ? `-# <@&${rola}>` : null,
    ],
    banner: 'kalkulator',
    mentions: { roles: rola ? [rola] : [] },
  });
  return Boolean(await ch.send(p).catch(() => null));
}

// ───────────── obsługa kc:* ─────────────
async function handle(interaction) {
  const [, akcja, a1, a2, a3] = interaction.customId.split(':');
  if (akcja === 'calc') {
    if (!serwery().length) return interaction.reply(ui.notice(T().empty, 'err'));
    return interaction.showModal(modalKalkulatora());
  }
  if (akcja === 'buy') {
    const tickets = require('./tickets.js');
    const pre = a1 ? { serwer: a1, metoda: a2 && a2 !== '-' ? a2 : undefined, kwota: a3 } : {};
    return tickets.openTicketModal(interaction, 'zakup', pre);
  }
  if (akcja === 'calcm') {
    const kwota = S.kwotaZ(interaction.fields.getTextInputValue('kwota'));
    const serwerId = interaction.fields.getStringSelectValues('serwer')?.[0];
    let metodaId = null;
    try {
      metodaId = interaction.fields.getStringSelectValues('metoda')?.[0] || null;
    } catch {
      metodaId = null;
    }
    if (!kwota) return interaction.reply(ui.notice(config.texts.tickets.badKwota, 'err'));
    const w = licz(kwota, serwerId, metodaId);
    if (w.blad) return interaction.reply(ui.notice(bladTxt(w, serwerId), 'err'));
    return interaction.reply(buildWynik(w, serwerId, metodaId));
  }
  return null;
}

module.exports = {
  serwery, serwer, nazwa, minimum, metody, metoda, nazwaMetody, pct, dolary, dolaryPelne, dolaryZ, licz, bladTxt,
  ustawKurs, dodajSerwer, usunSerwer, przywroc, poleSerwera, poleMetody, wierszeZakupu, buildPanel, buildWynik, ogloszZmiane, handle,
};
