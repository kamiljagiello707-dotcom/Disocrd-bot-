// 🪙 ZamieńGrosza︲PROWIZJE I KALKULATOR – tabela „Z czego ➜ Na co”, karta metody z przykładem, kalkulator
// (ile dostanę / ile muszę wysłać) i przycisk „Stwórz ticket z tą wymianą” (ticket z wpisaną kwotą i kierunkiem).
// Prowizje zmieniasz w #panel-zarządzania → Prowizje (zapis w data/exchange.json ma pierwszeństwo przed configiem).
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');

const T = () => config.texts.exchange;
const X = () => db.load('exchange');
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// ───────────── dane ─────────────
const metody = () => config.exchange.methods;
const metoda = (id) => metody().find((m) => m.id === id) || null;
const nazwa = (id) => metoda(id)?.name || id || '—';
const klucz = (z, na) => `${z}>${na}`;
// „15%” / „2.5%”
const pct = (n) => `${Number(r2(n))}%`;
const para = (z, na) => `${nazwa(z)} ➜ ${nazwa(na)}`;

// prowizja dla pary: nadpisanie z panelu (data/exchange.json) albo config.exchange.fees • null = tej wymiany nie robimy
function prowizja(z, na) {
  if (!z || !na || z === na || !metoda(z) || !metoda(na)) return null;
  const o = X().fees?.[klucz(z, na)];
  if (o !== undefined) return o === null ? null : Number(o);
  const v = config.exchange.fees?.[z]?.[na];
  return v === undefined || v === null ? null : Number(v);
}
const minimum = (z) => {
  const o = X().mins?.[z];
  return Number(o ?? config.exchange.min?.[z] ?? config.exchange.minDefault ?? 0) || 0;
};
const cele = (z) => metody().filter((m) => prowizja(z, m.id) !== null);
const zrodla = () => metody().filter((m) => cele(m.id).length);
const odFee = (z) => (cele(z).length ? Math.min(...cele(z).map((m) => prowizja(z, m.id))) : null);

// zapis z panelu zarządzania: fee = liczba (0–90) albo null (wyłącz parę)
function ustawProwizje(z, na, fee) {
  const x = X();
  x.fees = { ...(x.fees || {}), [klucz(z, na)]: fee };
  db.save('exchange');
}
function ustawMinimum(z, kwota) {
  const x = X();
  x.mins = { ...(x.mins || {}), [z]: kwota };
  db.save('exchange');
}
function przywroc() {
  const x = X();
  x.fees = {};
  x.mins = {};
  db.save('exchange');
}

// policz wymianę • tryb 'wysylam' (kwota = ile klient wysyła) albo 'dostaje' (kwota = ile chce dostać na rękę)
// zwraca { fee, kwota (wysyła), prowizja (PLN), wyplata (dostaje), min, blad: null | 'para' | 'min' | 'kwota' }
function licz(kwota, z, na, tryb = 'wysylam', feeRecznie = null) {
  const fee = feeRecznie ?? prowizja(z, na);
  if (fee === null || fee === undefined) return { blad: z && z === na ? 'ta_sama' : 'para' };
  const k = Number(kwota);
  if (!Number.isFinite(k) || k <= 0) return { blad: 'kwota' };
  const wysyla = tryb === 'dostaje' ? Math.ceil((k / (1 - fee / 100)) * 100) / 100 : r2(k);
  const kasa = r2((wysyla * fee) / 100);
  const min = minimum(z);
  return { fee, kwota: wysyla, prowizja: kasa, wyplata: r2(wysyla - kasa), min, blad: wysyla < min ? 'min' : null };
}

// ───────────── panel #prowizje ─────────────
const wierszZrodla = (m) => {
  const min = minimum(m.id);
  return `- ${ui.e(m.emoji)}${ui.sep()}**${m.name}** - ${ui.code(`od ${pct(odFee(m.id))}`)}${min ? ` . ${ui.code(`min. ${ui.kwota(min)}`)}` : ''}`;
};
const opcjeZrodel = () =>
  zrodla().map((m) => ({ label: m.name, value: m.id, emoji: ui.e(m.emoji), description: `od ${pct(odFee(m.id))} prowizji${minimum(m.id) ? ` . min. ${ui.kwota(minimum(m.id))}` : ''}` }));
function buildPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('money'), T().p1), zrodla().map(wierszZrodla).join('\n'), ui.cta(T().cta)],
    rows: [ui.select('pv:from', T().placeholder, opcjeZrodel()), ui.buttons(ui.button('pv:calc', T().calc, ui.e('calc')), ui.button('pv:ticket', T().ticket, ui.e('ticket')))],
    banner: 'prowizje',
  });
}
registry.register('exchange', () => buildPanel());

// karta jednej metody: na co wymienisz + przykład „ze 100.00 PLN dostajesz 85.00 PLN”
function buildMetoda(z) {
  const m = metoda(z);
  const przyklad = config.exchange.example || 100;
  const lista = cele(z)
    .map((x) => {
      const w = licz(przyklad, z, x.id);
      return `- ${ui.e(x.emoji)}${ui.sep()}**${x.name}** - ${ui.code(`${pct(w.fee)} prowizji`)} . ${ui.code(`dostajesz ${ui.kwota(w.wyplata)}`)}`;
    })
    .join('\n');
  return ui.panel({
    title: `Wymiana Z ${m.name}`,
    blocks: [ui.quote(ui.e(m.emoji), ui.fill(T().fromP1, { metoda: `**${m.name}**`, przyklad: ui.kwota(przyklad) })), lista, minimum(z) ? ui.row(ui.e('warn'), 'Minimalna Kwota', ui.code(ui.kwota(minimum(z)))) : null, ui.cta(T().fromCta)],
    rows: [ui.buttons(ui.button(`pv:calc:${z}`, T().calc, ui.e('calc')), ui.button(`pv:ticket:${z}`, T().ticket, ui.e('ticket')))],
    footer: T().title,
    ephemeral: true,
  });
}

// ───────────── kalkulator ─────────────
const opcja = (label, value, emoji, domyslna, opis) => {
  const o = { label: ui.tnij(ui.tight(`${ui.sep()} ${label}`), 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (opis) o.description = ui.tnij(opis, 100);
  if (domyslna) o.default = true;
  return o;
};
// wybór metody w okienku (Z czego / Na co) – używa go też ticket wymiany
function poleMetody(id, label, { pre, tylkoZrodla = false } = {}) {
  const lista = tylkoZrodla ? zrodla() : metody();
  const menu = new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(ui.tight(`💸 ${ui.sep()} ${label}`))
    .addOptions(lista.slice(0, 25).map((m) => opcja(m.name, m.id, ui.e(m.emoji), pre === m.id, tylkoZrodla && odFee(m.id) !== null ? `od ${pct(odFee(m.id))} prowizji` : undefined)));
  return new LabelBuilder().setLabel(ui.tnij(label, 45)).setStringSelectMenuComponent(menu);
}
function modalKalkulatora(z) {
  const tryb = new StringSelectMenuBuilder()
    .setCustomId('tryb')
    .setPlaceholder(ui.tight(`🧮 ${ui.sep()} Jak liczymy?`))
    .addOptions(opcja('Ile wysyłam', 'wysylam', ui.e('money'), true, 'Wpisana kwota = tyle wysyłasz'), opcja('Ile chcę dostać', 'dostaje', ui.e('wallet'), false, 'Wpisana kwota = tyle chcesz dostać'));
  return new ModalBuilder()
    .setCustomId('pv:calcm')
    .setTitle('Kalkulator Wymiany')
    .addLabelComponents(
      new LabelBuilder().setLabel(`Kwota (${config.currency})`).setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10).setPlaceholder('np. 100')),
      poleMetody('z', 'Z czego wymieniasz?', { pre: z, tylkoZrodla: true }),
      poleMetody('na', 'Na co wymieniasz?'),
      new LabelBuilder().setLabel('Jak liczymy?').setStringSelectMenuComponent(tryb),
    );
}
// komunikat błędu wymiany (wspólny z ticketem)
function bladTxt(w, z) {
  const TT = config.texts.tickets;
  if (w.blad === 'ta_sama') return TT.samePair;
  if (w.blad === 'para') return ui.fill(TT.noPair, { prowizje: ids.channelMention('exchange') });
  if (w.blad === 'kwota') return TT.badKwota;
  if (w.blad === 'min') return ui.fill(TT.minKwota, { metoda: ui.code(nazwa(z)), min: ui.code(ui.kwota(w.min)) });
  return null;
}
const wierszeWymiany = (w, z, na) =>
  [
    ui.row(ui.e('exchange'), 'Wymiana', ui.code(para(z, na))),
    ui.row(ui.e('money'), 'Wysyłasz', ui.code(ui.kwota(w.kwota))),
    ui.row(ui.e('chart'), 'Prowizja', `${ui.code(pct(w.fee))} . ${ui.code(ui.kwota(w.prowizja))}`),
    ui.row(ui.e('wallet'), 'Otrzymasz', ui.code(ui.kwota(w.wyplata))),
  ].join('\n');
function buildWynik(w, z, na) {
  return ui.panel({
    title: 'Kalkulator',
    blocks: [ui.quote(ui.e('calc'), T().calcP1), wierszeWymiany(w, z, na), ui.cta(T().calcCta)],
    rows: [ui.buttons(ui.button(`tk:ex:${z}:${na}:${w.kwota}`, T().calcTicket, ui.e('ticket')))],
    footer: T().title,
    ephemeral: true,
  });
}

// ogłoszenie na #ogłoszenia, gdy prowizja spadła (ping roli Kursy) – wyłączysz w panelu zarządzania
async function ogloszZmiane(guild, z, na, fee) {
  if (!S.notify('restock')) return false;
  const ch = ids.channelId('news') && (await guild.channels.fetch(ids.channelId('news')).catch(() => null));
  if (!ch) return false;
  const rola = ids.roleId('rr_kursy');
  const p = ui.panel({
    title: 'Nowe Prowizje',
    blocks: [ui.quote(ui.e('exchange'), ui.fill(T().changed, { para: ui.code(para(z, na)), fee: ui.code(pct(fee)) })), ui.cta(`**Policz** swoją wymianę na ${ids.channelMention('exchange')}!`), rola ? `-# <@&${rola}>` : null],
    banner: 'prowizje',
    mentions: { roles: rola ? [rola] : [] },
  });
  return Boolean(await ch.send(p).catch(() => null));
}

// ───────────── obsługa pv:* ─────────────
async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  if (akcja === 'from') {
    const z = interaction.values[0];
    if (!metoda(z)) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    await interaction.reply(buildMetoda(z));
    return registry.reset(interaction, 'exchange');
  }
  if (akcja === 'calc') return interaction.showModal(modalKalkulatora(a1));
  if (akcja === 'ticket') {
    const tickets = require('./tickets.js');
    return tickets.openTicketModal(interaction, 'wymiana', a1 ? { z: a1 } : {});
  }
  if (akcja === 'calcm') {
    const kwota = S.kwotaZ(interaction.fields.getTextInputValue('kwota'));
    const z = interaction.fields.getStringSelectValues('z')?.[0];
    const na = interaction.fields.getStringSelectValues('na')?.[0];
    const tryb = interaction.fields.getStringSelectValues('tryb')?.[0] || 'wysylam';
    if (!kwota) return interaction.reply(ui.notice(config.texts.tickets.badKwota, 'err'));
    const w = licz(kwota, z, na, tryb);
    if (w.blad) return interaction.reply(ui.notice(bladTxt(w, z), 'err'));
    return interaction.reply(buildWynik(w, z, na));
  }
  return null;
}

module.exports = { metody, metoda, nazwa, para, pct, prowizja, minimum, cele, zrodla, odFee, licz, bladTxt, wierszeWymiany, poleMetody, ustawProwizje, ustawMinimum, przywroc, ogloszZmiane, buildPanel, buildMetoda, buildWynik, handle };
