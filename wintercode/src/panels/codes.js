// ❄️ WinterCode︲KODY RABATOWE – Właściciel / Zarząd dodaje kody na kanale „kody rabatowe” (rabat % albo kwota,
// limit użyć, ważność, na co). Klient wpisuje kod w tickecie (przycisk „Kod Rabatowy” przy płatności) i cena
// przelicza się sama. Kod powitalny (PV po weryfikacji) i kody za boosty bot robi sam – jednorazowe, na jedną osobę.
// Użycie jest „zarezerwowane” od wpisania kodu, liczy się po opłaceniu, a zamknięty nieopłacony ticket je oddaje.
const crypto = require('crypto');
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.codes;
const C = () => config.codes || {};
const D = () => db.load('codes');
const zapisz = () => db.save('codes');

const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;

// ───────────── kod: sprawdzanie i rabat ─────────────
const norm = (k) => String(k || '').toUpperCase().replace(/\s+/g, '').slice(0, 24);
const POPRAWNY = /^[A-Z0-9_-]{3,20}$/;
const znajdz = (kod) => D().list.find((k) => k.kod === norm(kod));
const wygasl = (k, t = ui.now()) => Boolean(k.do && k.do <= t);
const pelny = (k) => Boolean(k.limit && k.uzycia.length >= k.limit);
const aktywne = () => D().list.filter((k) => !wygasl(k) && !pelny(k));
const rabatTxt = (k) => (k.typ === 'kwota' ? `-${ui.kwota(k.wartosc)}` : `-${k.wartosc}%`);
// cena po kodzie (k może być też zapisem z ticketu: { typ, wartosc })
function rabat(k, cena) {
  if (cena === null || cena === undefined) return null;
  const n = k.typ === 'kwota' ? cena - k.wartosc : (cena * (100 - k.wartosc)) / 100;
  return Math.max(0, Math.round(n * 100) / 100);
}
const pasuje = (k, p) => k.cel === 'all' || Boolean(p && (k.cel === `kat:${p.kat}` || k.cel === `prod:${p.id}`));
const celTxt = (cel) => require('./promo.js').celTxt(cel);

// czy kod można wbić w ten ticket → { k } albo { err }
function sprawdz(kodTxt, { userId, produkt, ticketId }) {
  const k = znajdz(kodTxt);
  if (!k) return { err: T().bad };
  if (wygasl(k)) return { err: T().expired };
  if (k.owner && k.owner !== userId) return { err: T().notYours };
  const inne = k.uzycia.filter((u) => u.ticketId !== ticketId);
  if (k.limit && inne.length >= k.limit) return { err: T().used };
  if (inne.some((u) => u.userId === userId)) return { err: T().usedByYou };
  if (!pasuje(k, produkt)) return { err: ui.fill(T().wrongProduct, { cel: celTxt(k.cel) }) };
  return { k };
}
// rezerwacja użycia (ticket) – stary kod z tego ticketu się zwalnia
function zwolnij(ticketId) {
  let zmiana = false;
  for (const k of D().list) {
    const przed = k.uzycia.length;
    k.uzycia = k.uzycia.filter((u) => u.ticketId !== ticketId || u.paid);
    if (k.uzycia.length !== przed) zmiana = true;
  }
  if (zmiana) zapisz();
}
function zarezerwuj(k, userId, ticketId) {
  zwolnij(ticketId);
  k.uzycia.push({ userId, ticketId, at: ui.now(), paid: false });
  zapisz();
}
function oplacone(ticketId, paid = true) {
  let zmiana = false;
  for (const k of D().list) {
    for (const u of k.uzycia) {
      if (u.ticketId === ticketId && u.paid !== paid) {
        u.paid = paid;
        zmiana = true;
      }
    }
  }
  if (zmiana) zapisz();
}
// czy jest kod, który ta osoba może wbić (przycisk w tickecie pokazuje się tylko wtedy)
const saKody = (userId) => aktywne().some((k) => !k.owner || k.owner === userId);

// kod osobisty (powitalny, za boosta): jednorazowy, tylko dla tej osoby
function generuj({ prefix, proc, godz, owner, auto }) {
  let kod;
  do kod = `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  while (znajdz(kod));
  const k = { kod, typ: 'proc', wartosc: proc, limit: 1, do: ui.now() + Math.round(godz * 3600), cel: 'all', owner, auto, by: null, createdAt: ui.now(), uzycia: [] };
  D().list.push(k);
  zapisz();
  return k;
}
// PV z kodem: kod, rabat i ważność w osobnych wierszach + przycisk do ticketów
function buildKodPv(k, { title, zdanie, guildId }) {
  const url = ids.channelUrl(guildId, 'tickets');
  return ui.panel({
    title,
    blocks: [[linia('gift', zdanie), '', wiersz('Kod', ui.code(k.kod), 'ticket'), wiersz('Rabat', ui.code(rabatTxt(k)), 'price'), wiersz('Ważny Do', ui.ts(k.do, 'f'), 'time'), '', szara('arrow', T().dmCta)].join('\n')],
    rows: url ? [ui.buttons(ui.linkButton(url, T().openTicket, ce('ticket')))] : [],
    footer: T().title,
  });
}

// kod powitalny: po weryfikacji (albo wejściu, jak weryfikacja wyłączona) – raz na osobę, tylko bez zamówień
async function powitalny(member) {
  const s = settings.get('welcomeCode');
  if (!s.enabled || !member || member.user?.bot) return null;
  const d = D();
  d.welcome ||= {};
  if (d.welcome[member.id]) return null;
  if (require('./tickets.js').wydal(member.id).ile) return null;
  const k = generuj({ prefix: 'WITAJ', proc: s.proc, godz: s.godz, owner: member.id, auto: 'welcome' });
  d.welcome[member.id] = k.kod;
  zapisz();
  const dm = await member
    .send(buildKodPv(k, { title: T().welcomeTitle, zdanie: ui.fill(T().welcomeP1, { rabat: rabatTxt(k), marka: ui.marka() }), guildId: member.guild?.id }))
    .then(() => true)
    .catch(() => false);
  await log(member.guild, 'Kod Powitalny', [
    ui.row(ui.e('user'), 'Kto', `<@${member.id}>`),
    ui.row(ui.e('ticket'), 'Kod', ui.code(k.kod)),
    ui.row(ui.e('price'), 'Rabat', ui.code(rabatTxt(k))),
    ui.row(ui.e('chat'), 'PV', ui.code(dm ? 'wysłane' : 'zablokowane')),
  ]).catch(() => {});
  return k;
}

// sprzątanie: osobiste kody tydzień po wygaśnięciu znikają z bazy
function sprzatnij() {
  const d = D();
  const przed = d.list.length;
  d.list = d.list.filter((k) => !(k.auto && k.do && k.do + 7 * 86400 < ui.now()));
  if (d.list.length !== przed) zapisz();
}

// ───────────── panel ekipy (kanał „kody rabatowe”) ─────────────
function buildAdminPanel() {
  const reczne = D().list.filter((k) => !k.auto);
  const s = settings.get('welcomeCode');
  const zKodem = D().list.reduce((n, k) => n + k.uzycia.filter((u) => u.paid).length, 0);
  return ui.panel({
    title: T().adminTitle,
    blocks: [
      [
        linia('price', T().adminP1),
        '',
        wiersz('Aktywne Kody', ui.code(reczne.filter((k) => !wygasl(k) && !pelny(k)).length), 'ticket'),
        wiersz('Zamówienia Z Kodem', ui.code(zKodem), 'chart'),
        wiersz('Kod Powitalny', ui.code(s.enabled ? `-${s.proc}% na ${s.godz} h` : 'wyłączony'), 'gift'),
        '',
        szara('arrow', T().adminCta),
      ].join('\n'),
    ],
    rows: [
      ui.select('kr:menu', ph(T().placeholder), [
        { label: T().opt.add, value: 'add', emoji: ce('plus') },
        { label: T().opt.list, value: 'list', emoji: ce('list') },
        { label: T().opt.welcome, value: 'welcome', emoji: ce('gift') },
        { label: T().opt.del, value: 'del', emoji: ce('minus') },
      ]),
    ],
    footer: T().adminTitle,
  });
}
registry.register('codesAdmin', () => buildAdminPanel());

function buildLista() {
  const lista = [...D().list.filter((k) => !k.auto)].reverse().slice(0, 15);
  const linie = lista.map((k) => {
    const stan = wygasl(k) ? 'wygasł' : pelny(k) ? 'wykorzystany' : null;
    const pig = [ui.code(rabatTxt(k)), ui.code(`${k.uzycia.length}/${k.limit || '∞'} użyć`), ui.code(celTxt(k.cel)), stan ? ui.code(stan) : null].filter(Boolean).join(' . ');
    return `> ${ce('ticket') ? `${ce('ticket')}${ui.sep()}` : ''}**${k.kod}** ${pig}${k.do && !wygasl(k) ? ` - do ${ui.ts(k.do, 'R')}` : ''}`;
  });
  return ui.panel({ title: T().listTitle, blocks: [[linia('list', T().listP1), '', ...linie].join('\n')], footer: T().adminTitle, ephemeral: true });
}

// ───────────── okienka ─────────────
const tekst = (id, label, { wymagane = true, max = 40, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const opcja = (label, value, emoji, domyslna) => {
  const o = { label: ui.tnij(`${ui.sep().trim()}${label}`, 100), value };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  if (domyslna) o.default = true;
  return o;
};
function okienko() {
  const cele = [
    opcja(require('./promo.js').celTxt('all'), 'all', ce('cart'), true),
    ...config.pricing.categories.map((k) => opcja(k.label, `kat:${k.id}`, ce(k.emoji))),
    ...config.products.map((p) => opcja(p.name, `prod:${p.id}`, ce(p.emoji))),
  ].slice(0, 25);
  return new ModalBuilder()
    .setCustomId('kr:save')
    .setTitle(T().modalTitle)
    .addLabelComponents(
      tekst('kod', 'Kod', { max: 20, placeholder: 'np. ZIMA10' }),
      tekst('rabat', 'Rabat', { max: 12, placeholder: 'np. 10% albo 15 zł' }),
      new LabelBuilder().setLabel('Na co?').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('cel').addOptions(cele)),
      tekst('limit', 'Ile razy można go użyć? (puste = bez limitu)', { wymagane: false, max: 5, placeholder: 'np. 10' }),
      tekst('czas', 'Ważny przez (puste = bez końca)', { wymagane: false, max: 20, placeholder: 'np. 7d albo 12h' }),
    );
}
function okienkoPowitalny() {
  const s = settings.get('welcomeCode');
  return new ModalBuilder()
    .setCustomId('kr:welcomem')
    .setTitle(T().welcomeModal)
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Wysyłać kod po weryfikacji?')
        .setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('wl').addOptions(opcja('Tak', 'tak', ce('ok'), s.enabled), opcja('Nie', 'nie', ce('no'), !s.enabled))),
      tekst('proc', 'Rabat w %', { max: 2, wartosc: s.proc }),
      tekst('godz', 'Ważny ile godzin?', { max: 3, wartosc: s.godz }),
    );
}

// „10%”, „10”, „15 zł”, „15,50 pln” → { typ, wartosc } albo null
function rabatZ(txt) {
  const m = String(txt || '').toLowerCase().replace(',', '.').trim().match(/^(\d+(?:\.\d{1,2})?)\s*(%|zł|zl|pln)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (m[2] && m[2] !== '%') return n > 0 ? { typ: 'kwota', wartosc: n } : null;
  return Number.isInteger(n) && n >= 1 && n <= (C().maxPercent || 90) ? { typ: 'proc', wartosc: n } : null;
}

// ───────────── obsługa kr:* ─────────────
const mozeUstawiac = (m) => ids.isAdmin(m) || (C().roles || ['owner', 'admin']).some((k) => ids.roleId(k) && m?.roles?.cache?.has(ids.roleId(k)));
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (!mozeUstawiac(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));
  const d = D();

  if (akcja === 'menu') {
    const v = interaction.values[0];
    const reczne = d.list.filter((k) => !k.auto);
    if (v === 'add') await interaction.showModal(okienko());
    else if (v === 'welcome') await interaction.showModal(okienkoPowitalny());
    else if (v === 'list') await interaction.reply(reczne.length ? buildLista() : ui.notice(T().none, 'info'));
    else if (v === 'del')
      await interaction.reply(
        reczne.length
          ? { ...ui.maly(linia('minus', T().pickDel), { rows: [ui.select('kr:pick', ph(T().pickPlaceholder), [...reczne].reverse().slice(0, 25).map((k) => ({ label: `${k.kod} (${rabatTxt(k)})`, value: k.kod })))] }), flags: ui.EPH }
          : ui.notice(T().none, 'info'),
      );
    return registry.reset(interaction, 'codesAdmin');
  }

  if (akcja === 'pick') {
    const k = znajdz(interaction.values[0]);
    if (!k) return interaction.update(ui.forEdit(ui.notice(T().none, 'info')));
    d.list = d.list.filter((x) => x !== k);
    zapisz();
    await interaction.update(ui.forEdit(ui.notice(ui.fill(T().deleted, { kod: ui.code(k.kod) }), 'ok')));
    await registry.refresh(interaction.client, 'codesAdmin');
    return log(interaction.guild, 'Kod Usunięty', [ui.row(ui.e('ticket'), 'Kod', ui.code(k.kod)), ui.row(ui.e('support'), 'Usunął', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'welcomem') {
    const wl = (interaction.fields.getStringSelectValues('wl')?.[0] || 'tak') === 'tak';
    const proc = Number(String(interaction.fields.getTextInputValue('proc') || '').replace('%', '').trim());
    const godz = Number(String(interaction.fields.getTextInputValue('godz') || '').trim());
    if (!Number.isInteger(proc) || proc < 1 || proc > (C().maxPercent || 90)) return interaction.reply(ui.notice(ui.fill(T().badDiscount, { max: C().maxPercent || 90 }), 'err'));
    if (!Number.isInteger(godz) || godz < 1 || godz > 720) return interaction.reply(ui.notice(T().badHours, 'err'));
    settings.set('welcomeCode', { enabled: wl, proc, godz });
    await interaction.reply(ui.notice(ui.fill(T().welcomeSaved, { stan: wl ? `włączony - ${ui.code(`-${proc}%`)} na ${ui.code(`${godz} h`)}` : 'wyłączony' }), 'ok'));
    await registry.refresh(interaction.client, 'codesAdmin');
    return log(interaction.guild, 'Kod Powitalny', [ui.row(ui.e('gift'), 'Stan', ui.code(wl ? `-${proc}% na ${godz} h` : 'wyłączony')), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'save') {
    const kod = norm(interaction.fields.getTextInputValue('kod'));
    const r = rabatZ(interaction.fields.getTextInputValue('rabat'));
    const cel = interaction.fields.getStringSelectValues('cel')?.[0] || 'all';
    const limitTxt = String(interaction.fields.getTextInputValue('limit') || '').trim();
    const czasTxt = String(interaction.fields.getTextInputValue('czas') || '').trim();
    const limit = limitTxt ? Number(limitTxt) : null;
    const sek = czasTxt ? ui.czasZ(czasTxt) : null;
    if (!POPRAWNY.test(kod)) return interaction.reply(ui.notice(T().badCode, 'err'));
    if (znajdz(kod)) return interaction.reply(ui.notice(ui.fill(T().exists, { kod: ui.code(kod) }), 'err'));
    if (!r) return interaction.reply(ui.notice(ui.fill(T().badDiscount, { max: C().maxPercent || 90 }), 'err'));
    if (limitTxt && (!Number.isInteger(limit) || limit < 1)) return interaction.reply(ui.notice(T().badLimit, 'err'));
    if (czasTxt && (!sek || sek < 60)) return interaction.reply(ui.notice(T().badTime, 'err'));
    const k = { kod, typ: r.typ, wartosc: r.wartosc, limit, do: sek ? ui.now() + sek : null, cel, owner: null, auto: null, by: interaction.user.id, createdAt: ui.now(), uzycia: [] };
    d.list.push(k);
    zapisz();
    await interaction.reply(ui.notice(ui.fill(T().created, { kod: ui.code(kod), rabat: ui.code(rabatTxt(k)) }), 'ok'));
    await registry.refresh(interaction.client, 'codesAdmin');
    return log(interaction.guild, 'Nowy Kod Rabatowy', [
      ui.row(ui.e('ticket'), 'Kod', ui.code(kod)),
      ui.row(ui.e('price'), 'Rabat', ui.code(rabatTxt(k))),
      ui.row(ui.e('cart'), 'Dotyczy', ui.code(celTxt(cel))),
      ui.row(ui.e('users'), 'Limit', ui.code(limit || 'bez limitu')),
      ui.row(ui.e('time'), 'Ważny Do', k.do ? ui.ts(k.do, 'f') : ui.code('bez końca')),
      ui.row(ui.e('support'), 'Dodał', `<@${interaction.user.id}>`),
    ]).catch(() => {});
  }
  return null;
}

module.exports = { znajdz, sprawdz, rabat, rabatTxt, zarezerwuj, zwolnij, oplacone, saKody, generuj, buildKodPv, powitalny, sprzatnij, buildAdminPanel, buildLista, rabatZ, handle };
