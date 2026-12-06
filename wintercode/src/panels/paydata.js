// ❄️ WinterCode︲DANE PŁATNOŚCI – panel ekipy: Dodaj / Edytuj / Usuń dane do wpłat (BLIK, przelew, PayPal, PSC, LTC…)
// Formularz zależy od metody (config.payments[].fields). Dane lądują w karcie „Płatność” na tickecie,
// a po każdej zmianie otwarte tickety same się aktualizują. Tylko własne emotki (wc_).
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.paydata;
const D = () => db.load('paydata');
const zapisz = () => db.save('paydata');

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`; // placeholder bez emoji (własne <:x:id> tam nie działają)

// ───────────── dane metody: z panelu (data/paydata.json), a jak puste – domyślne z configu ─────────────
const metoda = (id) => config.payments.find((m) => m.id === id) || null;
const pola = (m) => (m?.fields?.length ? m.fields : [{ id: 'numer', label: m?.field || 'Dane Do Wpłaty' }]).slice(0, 5);
const zapisane = (id) => D().methods[id]?.values || null;
function wartosci(id) {
  const m = metoda(id);
  if (!m) return {};
  const z = zapisane(id);
  if (z) return z;
  return m.details ? { [pola(m)[0].id]: m.details } : {};
}
// główna wartość (numer / konto / adres) – to kopiuje „Skopiuj Dane”
const glowna = (id) => {
  const m = metoda(id);
  return m ? String(wartosci(id)[pola(m)[0].id] || '').trim() : '';
};
const nazwa = (id) => metoda(id)?.name || id;

// wiersze do karty „Płatność” na tickecie: główne pole + reszta (odbiorca, sieć…); tytuł i opis osobno
function doTicketu(id, ticketId) {
  const m = metoda(id);
  if (!m) return { wiersze: [], tytul: null, opis: '' };
  const w = wartosci(id);
  const wiersze = [];
  for (const [i, p] of pola(m).entries()) {
    if (p.id === 'tytul' || p.id === 'opis') continue;
    const v = String(w[p.id] || '').trim();
    if (i === 0) wiersze.push([p.label, v || T().fallback]);
    else if (v) wiersze.push([p.label, v]);
  }
  const maTytul = pola(m).some((p) => p.id === 'tytul');
  const tytul = maTytul ? ui.fill(String(w.tytul || '').trim() || `${config.name} {id}`, { id: ticketId }) : null;
  return { wiersze, tytul, opis: String(w.opis || '').trim() };
}

// ───────────── sprawdzanie i ładne formatowanie (BLIK, numer konta, e-mail, adres LTC) ─────────────
const CHECK = {
  blik: (v) => {
    const c = v.replace(/^\+?48/, '').replace(/\D/g, '');
    return c.length === 9 && !/[a-z]/i.test(v) ? c.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : null;
  },
  nrb: (v) => {
    const c = v.replace(/^PL/i, '').replace(/\s|-/g, '');
    if (/^\d{26}$/.test(c)) return c.replace(/^(\d{2})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})(\d{4})$/, '$1 $2 $3 $4 $5 $6 $7');
    return v.length >= 8 ? v : null; // konto zagraniczne / IBAN – zostaje jak jest
  },
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null),
  ltc: (v) => (/^(?:[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}|ltc1[a-z0-9]{20,80})$/.test(v) ? v : null),
};

// ───────────── panel (kanał ekipy) ─────────────
function buildPaydataPanel() {
  const d = D();
  const wszystkie = config.payments;
  const gotowe = wszystkie.filter((m) => glowna(m.id));
  const ost = d.last && metoda(d.last.method) ? d.last : null;
  const wiersze = wszystkie.slice(0, 8).map((m) => {
    const v = glowna(m.id);
    const ikona = ce(m.emoji);
    return `> ${ikona ? `${ikona}${ui.sep()}` : ''}**${m.name}:** ${ui.code(v || T().none)}`;
  });
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('money', ui.fill(T().p1, { ile: ui.code(`${gotowe.length}/${wszystkie.length}`) })),
        '',
        ...wiersze,
        ...(ost ? ['', wiersz('Ostatnia Zmiana', ui.code(nazwa(ost.method)), 'refresh'), wiersz('Zmienił', `<@${ost.by}>`, 'user'), wiersz('Kiedy', ui.ts(ost.at, 'R'), 'time')] : []),
        '',
        szara('arrow', T().cta),
      ].join('\n'),
    ],
    rows: [
      ui.select('pd:menu', ph(T().placeholder), [
        { label: T().add, value: 'add', emoji: ce('plus') },
        { label: T().edit, value: 'edit', emoji: ce('pencil') },
        { label: T().del, value: 'del', emoji: ce('minus') },
        { label: T().preview, value: 'preview', emoji: ce('search') },
      ]),
    ],
    footer: T().title,
  });
}
registry.register('paydata', () => buildPaydataPanel());

// mała prywatna wiadomość: 1 zdanie + menu metod
const wybor = (akcja, zdanie, ikona, lista) => ({
  ...ui.maly(linia(ikona, zdanie), { rows: [ui.select(`pd:pick:${akcja}`, ph(T().pickPlaceholder), lista.map((m) => ({ label: m.name, value: m.id, emoji: ce(m.emoji) })))] }),
  flags: ui.EPH,
});

// formularz pod daną metodę (BLIK: numer, odbiorca, tytuł, opis • LTC: adres, sieć, opis…)
function okienko(id) {
  const m = metoda(id);
  const w = zapisane(id) || wartosci(id);
  const md = new ModalBuilder().setCustomId(`pd:save:${id}`).setTitle(ui.tnij(`${T().modalTitle} - ${m.name}`, 45));
  for (const [i, p] of pola(m).entries()) {
    const input = new TextInputBuilder()
      .setCustomId(p.id)
      .setStyle(p.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(i === 0 || Boolean(p.required))
      .setMaxLength(p.max || (p.style === 'paragraph' ? 300 : 120));
    if (p.placeholder) input.setPlaceholder(ui.tnij(p.placeholder, 100));
    if (w[p.id]) input.setValue(String(w[p.id]).slice(0, p.max || 300));
    md.addLabelComponents(new LabelBuilder().setLabel(ui.tnij(p.label, 45)).setTextInputComponent(input));
  }
  return md;
}

// podgląd karty „Płatność” tak, jak zobaczy ją klient (przykładowa kwota)
function buildPodglad(id) {
  const { buildPlatnosc } = require('./tickets.js');
  const p = buildPlatnosc({ id: 'PODGLAD1', order: { platnosc: id, cena: config.paydata?.previewAmount || 30, paid: false } }, { podglad: true });
  return { components: p.components, flags: ui.EPH, allowedMentions: { parse: [] } };
}

// po zmianie: panel + otwarte tickety z tą metodą odświeżają się same
async function poZmianie(interaction, id, akcja) {
  const d = D();
  d.last = { method: id, by: interaction.user.id, at: ui.now(), akcja };
  zapisz();
  await registry.refresh(interaction.client, 'paydata');
  const { odswiezPlatnosci } = require('./tickets.js');
  const ile = await odswiezPlatnosci(interaction.client, id).catch(() => 0);
  log(interaction.guild, 'Dane Płatności', [
    ui.row(ui.e(metoda(id)?.emoji || 'card'), 'Metoda', ui.code(nazwa(id))),
    ui.row(ui.e(akcja === 'del' ? 'minus' : 'pencil'), 'Akcja', ui.code(akcja === 'del' ? 'Usunięte' : akcja === 'edit' ? 'Zmienione' : 'Dodane')),
    ui.row(ui.e('ticket'), 'Odświeżone Tickety', ui.code(ile)),
    ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`),
  ]).catch(() => {});
  return ile;
}

// ───────────── obsługa pd:* ─────────────
async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  // menu na panelu: Dodaj / Edytuj / Usuń / Podgląd
  if (akcja === 'menu') {
    const v = interaction.values[0];
    await registry.reset(interaction, 'paydata'); // placeholder wraca – można wybrać to samo jeszcze raz
    const z = config.payments.filter((m) => zapisane(m.id));
    const bez = config.payments.filter((m) => !zapisane(m.id));
    if (v === 'add') return interaction.reply(bez.length ? wybor('add', T().pickAdd, 'plus', bez) : ui.notice(T().allSet, 'info'));
    if (v === 'edit') return interaction.reply(z.length ? wybor('edit', T().pickEdit, 'pencil', z) : ui.notice(T().noneSet, 'info'));
    if (v === 'del') return interaction.reply(z.length ? wybor('del', T().pickDel, 'minus', z) : ui.notice(T().noneSet, 'info'));
    if (v === 'preview') return interaction.reply(wybor('preview', T().pickPreview, 'search', config.payments));
    return null;
  }

  // wybrana metoda z prywatnego menu
  if (akcja === 'pick') {
    const id = interaction.values[0];
    if (!metoda(id)) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (arg === 'add' || arg === 'edit') return interaction.showModal(okienko(id));
    if (arg === 'preview') return interaction.update(ui.forEdit(buildPodglad(id)));
    if (arg === 'del') {
      if (!zapisane(id)) return interaction.update(ui.forEdit(ui.notice(T().noneSet, 'info')));
      delete D().methods[id];
      zapisz();
      await interaction.update(ui.forEdit(ui.notice(ui.fill(T().deleted, { metoda: ui.code(nazwa(id)) }), 'ok')));
      await poZmianie(interaction, id, 'del');
      return null;
    }
    return null;
  }

  // zapis z formularza
  if (akcja === 'save') {
    const m = metoda(arg);
    if (!m) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    const byly = Boolean(zapisane(arg));
    const values = {};
    for (const p of pola(m)) {
      let v = String(interaction.fields.getTextInputValue(p.id) || '').trim();
      if (v && p.check && CHECK[p.check]) {
        const ok = CHECK[p.check](v);
        if (!ok) return interaction.reply(ui.notice(T().bad[p.check] || T().badGeneric, 'err'));
        v = ok;
      }
      if (v) values[p.id] = v;
    }
    D().methods[arg] = { values, by: interaction.user.id, at: ui.now() };
    zapisz();
    await interaction.deferReply({ flags: ui.EPH });
    const ile = await poZmianie(interaction, arg, byly ? 'edit' : 'add');
    const p = buildPodglad(arg);
    return interaction.editReply({
      components: [...ui.notice(ui.fill(ile ? T().savedLive : T().saved, { metoda: ui.code(m.name), ile: ui.code(ui.odm(ile, 'ticket', 'tickety', 'ticketów')) }), 'ok').components, ...p.components],
      flags: ui.V2,
      allowedMentions: { parse: [] },
    });
  }
  return null;
}

module.exports = { buildPaydataPanel, buildPodglad, wartosci, glowna, doTicketu, pola, CHECK, handle };
