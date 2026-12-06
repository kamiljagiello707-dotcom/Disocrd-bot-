// ❄️ WinterCode︲PORTFOLIO – ekipa dodaje realizacje na kanale „dodaj portfolio” (Dodaj / Edytuj / Usuń, ze zdjęciem),
// a bot wrzuca kartę każdej realizacji na publiczny kanał portfolio i do karty paczki w cenniku.
// Zdjęcie bot zapisuje u siebie (data/portfolio/), więc nie znika po wygaśnięciu linku z Discorda.
const fs = require('fs');
const path = require('path');
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, FileUploadBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const pricing = require('./pricing.js');
const { log } = require('../logs.js');

const T = () => config.texts.portfolio;
const D = () => db.load('portfolio');
const zapisz = () => db.save('portfolio');
const DIR = path.join(db.DIR, 'portfolio');
const MAX_MB = () => config.portfolio?.maxImageMB || 8;

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const czyLink = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim());
const paczka = (id) => pricing.produkt(id);
const nazwaPaczki = (id) => paczka(id)?.name || T().other;
const ileTxt = (n) => ui.code(ui.odm(n, 'realizacja', 'realizacje', 'realizacji'));

// zdjęcie realizacji: plik z data/portfolio/ albo link
function obrazek(x) {
  if (x.plik && fs.existsSync(path.join(DIR, x.plik))) return { name: x.plik, buffer: fs.readFileSync(path.join(DIR, x.plik)) };
  return x.obraz ? { url: x.obraz } : null;
}

// ───────────── karta realizacji (publiczny kanał portfolio) ─────────────
function buildRealizacja(x) {
  const p = paczka(x.paczka);
  const guziki = [x.link && czyLink(x.link) ? ui.linkButton(x.link, T().view, ce('www')) : null, p ? ui.button(`pr:buy:${p.id}`, T().order, ce('cart')) : null].filter(Boolean);
  return ui.panel({
    title: x.nazwa,
    blocks: [[linia(p?.emoji || 'folder', x.opis), '', wiersz('Paczka', ui.code(nazwaPaczki(x.paczka))), wiersz('Realizacja', ui.ts(x.at, 'D'))].join('\n')],
    media: obrazek(x),
    rows: guziki.length ? [ui.buttons(...guziki)] : [],
    footer: T().title,
  });
}

// ───────────── panel na górze kanału portfolio (publiczny) ─────────────
function buildPortfolioPanel() {
  const n = D().list.length;
  return ui.panel({
    title: T().title,
    blocks: [[linia('folder', n ? ui.fill(T().p1, { liczba: ileTxt(n) }) : T().empty), '', szara('arrow', T().cta)].join('\n')],
    banner: 'portfolio',
    footer: T().title,
  });
}
registry.register('portfolio', () => buildPortfolioPanel());

// ───────────── panel ekipy (kanał „dodaj portfolio”) ─────────────
function buildAdminPanel() {
  const d = D();
  const ost = d.last && d.list.find((x) => x.id === d.last.id) ? d.last : null;
  return ui.panel({
    title: T().adminTitle,
    blocks: [
      [
        linia('folder', ui.fill(T().adminP1, { kanal: ids.channelMention('portfolio') })),
        '',
        wiersz('Realizacje', ui.code(d.list.length), 'list'),
        ...(ost
          ? [wiersz('Ostatnio Dodane', ui.code(d.list.find((x) => x.id === ost.id).nazwa), 'folder'), wiersz('Dodał', `<@${ost.by}>`, 'user'), wiersz('Kiedy', ui.ts(ost.at, 'R'), 'time')]
          : []),
        '',
        szara('arrow', T().adminCta),
      ].join('\n'),
    ],
    rows: [
      ui.select('pf:menu', ph(T().placeholder), [
        { label: T().add, value: 'add', emoji: ce('plus') },
        { label: T().edit, value: 'edit', emoji: ce('pencil') },
        { label: T().del, value: 'del', emoji: ce('minus') },
      ]),
    ],
    footer: T().adminTitle,
  });
}
registry.register('portfolioAdmin', () => buildAdminPanel());

// realizacje dla karty paczki w cenniku: z configu (products[].portfolio) + dodane na kanale
function dlaPaczki(id) {
  const zConfigu = (paczka(id)?.portfolio || []).map((x) => ({ nazwa: x.nazwa, opis: x.opis, link: x.link, media: x.obraz ? { url: x.obraz } : null }));
  const dodane = D()
    .list.filter((x) => x.paczka === id)
    .map((x) => ({ nazwa: x.nazwa, opis: x.opis, link: x.link, media: obrazek(x) }));
  return [...zConfigu, ...dodane];
}

// ───────────── okienka ─────────────
const wybor = (akcja, zdanie, ikona) => ({
  ...ui.maly(linia(ikona, zdanie), {
    rows: [ui.select(`pf:pick:${akcja}`, ph(T().pickPlaceholder), [...D().list].reverse().slice(0, 25).map((x) => ({ label: x.nazwa, value: x.id })))],
  }),
  flags: ui.EPH,
});
function okienko(x = null) {
  const opcje = [...pricing.produkty().map((p) => ({ label: p.name, value: p.id, emoji: ce(p.emoji) })), { label: T().other, value: 'inne', emoji: ce('folder') }].slice(0, 25).map((o) => {
    const v = { label: ui.tnij(`${ui.sep().trim()}${o.label}`, 100), value: o.value };
    const em = ui.parseEmoji(o.emoji);
    if (em) v.emoji = em;
    if (x?.paczka === o.value) v.default = true;
    return v;
  });
  const tekst = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
    const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
    if (placeholder) i.setPlaceholder(placeholder);
    if (wartosc) i.setValue(String(wartosc).slice(0, max));
    return new LabelBuilder().setLabel(label).setTextInputComponent(i);
  };
  return new ModalBuilder()
    .setCustomId(`pf:save:${x?.id || 'new'}`)
    .setTitle(x ? T().modalEdit : T().modalAdd)
    .addLabelComponents(
      tekst('nazwa', 'Nazwa projektu', { max: 60, placeholder: 'np. NitroLand', wartosc: x?.nazwa }),
      new LabelBuilder().setLabel('Jaka paczka?').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('paczka').setPlaceholder(ph('Kliknij, aby wybrać paczkę')).addOptions(opcje)),
      tekst('opis', 'Opis (1-2 zdania)', { styl: TextInputStyle.Paragraph, max: 300, placeholder: 'np. Bot Shop pod sklep z Nitro - tickety, cennik i auto-LC', wartosc: x?.opis }),
      tekst('link', 'Link (opcjonalnie)', { wymagane: false, max: 300, placeholder: 'np. https://discord.gg/… albo strona', wartosc: x?.link }),
      new LabelBuilder()
        .setLabel(x ? 'Nowe zdjęcie (opcjonalnie)' : 'Zdjęcie / screen (opcjonalnie)')
        .setFileUploadComponent(new FileUploadBuilder().setCustomId('zdjecie').setRequired(false).setMinValues(0).setMaxValues(1)),
    );
}

// pobranie zdjęcia z formularza na dysk bota (link z Discorda po czasie wygasa)
async function zapiszZdjecie(id, att) {
  const res = await fetch(att.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const roz = (/\.(png|jpe?g|gif|webp)$/i.exec(att.name || '')?.[1] || 'png').toLowerCase().replace('jpeg', 'jpg');
  fs.mkdirSync(DIR, { recursive: true });
  const plik = `${id}-${Date.now().toString(36)}.${roz}`;
  fs.writeFileSync(path.join(DIR, plik), buf);
  return plik;
}
const usunPlik = (plik) => plik && fs.rmSync(path.join(DIR, plik), { force: true });

// karta na kanale portfolio: edytuj, a jak zniknęła – wyślij od nowa
async function wyslijKarte(client, x) {
  const ch = ids.channelId('portfolio') && (await client.channels.fetch(ids.channelId('portfolio')).catch(() => null));
  if (!ch) return null;
  const p = buildRealizacja(x);
  const stara = x.messageId && x.channelId === ch.id && (await ch.messages.fetch(x.messageId).catch(() => null));
  if (stara) return stara.edit({ ...p, attachments: [] }).catch(() => null);
  const msg = await ch.send(p).catch((e) => console.error('⚠️ Portfolio:', e.message));
  if (msg) Object.assign(x, { messageId: msg.id, channelId: ch.id });
  return msg;
}
async function poZmianie(interaction, x, akcja) {
  const d = D();
  d.last = akcja === 'del' ? null : { id: x.id, by: interaction.user.id, at: ui.now() };
  zapisz();
  await registry.refresh(interaction.client, 'portfolioAdmin');
  await registry.refresh(interaction.client, 'portfolio');
  log(interaction.guild, 'Portfolio', [
    ui.row(ui.e('folder'), 'Realizacja', ui.code(x.nazwa)),
    ui.row(ui.e(akcja === 'del' ? 'minus' : 'pencil'), 'Akcja', ui.code(akcja === 'del' ? 'Usunięta' : akcja === 'edit' ? 'Zmieniona' : 'Dodana')),
    ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`),
  ]).catch(() => {});
}

// ───────────── obsługa pf:* ─────────────
async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const d = D();

  if (akcja === 'menu') {
    const v = interaction.values[0];
    if (v === 'add') await interaction.showModal(okienko());
    else if (!d.list.length) await interaction.reply(ui.notice(T().none, 'info'));
    else if (v === 'edit' || v === 'del') await interaction.reply(wybor(v, v === 'edit' ? T().pickEdit : T().pickDel, v === 'edit' ? 'pencil' : 'minus'));
    return registry.reset(interaction, 'portfolioAdmin'); // placeholder wraca – można wybrać to samo jeszcze raz
  }

  if (akcja === 'pick') {
    const x = d.list.find((y) => y.id === interaction.values[0]);
    if (!x) return interaction.update(ui.forEdit(ui.notice(T().none, 'info')));
    if (arg === 'edit') return interaction.showModal(okienko(x));
    if (arg === 'del') {
      d.list = d.list.filter((y) => y.id !== x.id);
      usunPlik(x.plik);
      zapisz();
      const ch = x.channelId && (await interaction.client.channels.fetch(x.channelId).catch(() => null));
      const msg = ch && (await ch.messages.fetch(x.messageId).catch(() => null));
      if (msg) await msg.delete().catch(() => {});
      await interaction.update(ui.forEdit(ui.notice(ui.fill(T().deleted, { nazwa: ui.code(x.nazwa) }), 'ok')));
      return poZmianie(interaction, x, 'del');
    }
    return null;
  }

  if (akcja === 'save') {
    const stary = arg === 'new' ? null : d.list.find((y) => y.id === arg);
    if (arg !== 'new' && !stary) return interaction.reply(ui.notice(T().none, 'info'));
    const nazwa = String(interaction.fields.getTextInputValue('nazwa') || '').trim().slice(0, 60);
    const opis = String(interaction.fields.getTextInputValue('opis') || '').trim().replace(/\n+/g, ' ').slice(0, 300);
    const link = String(interaction.fields.getTextInputValue('link') || '').trim();
    const pacz = interaction.fields.getStringSelectValues('paczka')?.[0] || stary?.paczka || 'inne';
    const zdj = interaction.fields.getUploadedFiles('zdjecie')?.first() || null;
    if (link && !czyLink(link)) return interaction.reply(ui.notice(T().badLink, 'err'));
    if (zdj && (!/^image\/(png|jpe?g|gif|webp)/i.test(zdj.contentType || '') || (zdj.size || 0) > MAX_MB() * 1024 * 1024)) return interaction.reply(ui.notice(ui.fill(T().badImage, { mb: ui.code(`${MAX_MB()} MB`) }), 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const x = stary || { id: `P${(d.counter || 0) + 1}`, by: interaction.user.id, at: ui.now(), plik: null, obraz: null, messageId: null, channelId: null };
    if (!stary) d.counter = (d.counter || 0) + 1;
    if (zdj) {
      const plik = await zapiszZdjecie(x.id, zdj).catch((e) => {
        console.error('⚠️ Zdjęcie portfolio:', e.message);
        return null;
      });
      if (plik) {
        usunPlik(x.plik);
        Object.assign(x, { plik, obraz: null });
      }
    }
    Object.assign(x, { nazwa, opis, link: link || null, paczka: pacz });
    if (!stary) d.list = [...d.list, x].slice(-200);
    zapisz();
    await wyslijKarte(interaction.client, x);
    zapisz();
    await interaction.editReply(ui.forEdit(ui.notice(ui.fill(stary ? T().edited : T().added, { nazwa: ui.code(nazwa), kanal: ids.channelMention('portfolio') }), 'ok')));
    return poZmianie(interaction, x, stary ? 'edit' : 'add');
  }
  return null;
}

module.exports = { buildRealizacja, buildPortfolioPanel, buildAdminPanel, dlaPaczki, handle };
