// ❄️ WinterCode︲WYSYŁKA NA PV – panel ekipy: klient + paczka + pliki / link + wiadomość → klient dostaje wszystko na PV.
// Tylko własne emotki (wc_) – zwykłe emoji tu nie wchodzą. Jak klient ma otwarty ticket, dostaje tam info, że paczka poszła.
const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  FileUploadBuilder,
  AttachmentBuilder,
  FileBuilder,
  MessageFlags,
} = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const pricing = require('./pricing.js');
const { log } = require('../logs.js');

const T = () => config.texts.shipping;
const W = () => db.load('shipping');
const zapisz = () => db.save('shipping');
const MAX_MB = () => config.shipping?.maxMB || 10;

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const czyLink = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim());
const nazwaPaczki = (id) => pricing.produkt(id)?.name || T().other;

// ───────────── panel (kanał ekipy) ─────────────
function buildShippingPanel() {
  const w = W();
  const ost = w.list.at(-1);
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('package', T().p1),
        '',
        wiersz('Wysłane Paczki', ui.code(w.count), 'package'),
        ...(ost ? [wiersz('Ostatni Klient', `<@${ost.to}>`, 'user'), wiersz('Wysłano', ui.ts(ost.at, 'R'), 'time')] : []),
        '',
        szara('arrow', T().cta),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('wy:send', T().button, ce('package')))],
    footer: T().title,
  });
}
registry.register('shipping', () => buildShippingPanel());

// ───────────── okienko ─────────────
const etykieta = (l) => ui.tnij(l, 45);
function okienko() {
  const opcje = [...pricing.produkty().map((p) => ({ label: p.name, value: p.id, emoji: ce(p.emoji) })), { label: T().other, value: 'inne', emoji: ce('package') }]
    .slice(0, 25)
    .map((o) => {
      const x = { label: ui.tnij(`${ui.sep().trim()}${o.label}`, 100), value: o.value };
      const em = ui.parseEmoji(o.emoji);
      if (em) x.emoji = em;
      return x;
    });
  const tekst = (id, l, { styl = TextInputStyle.Short, max = 300, placeholder } = {}) =>
    new LabelBuilder()
      .setLabel(etykieta(l))
      .setTextInputComponent(new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(false).setMaxLength(max).setPlaceholder(placeholder));
  return new ModalBuilder()
    .setCustomId('wy:modal')
    .setTitle(T().modalTitle)
    .addLabelComponents(
      new LabelBuilder().setLabel('Klient').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('klient').setPlaceholder(`»${ui.sep()}Kliknij, aby wybrać klienta`).setMinValues(1).setMaxValues(1)),
      new LabelBuilder().setLabel('Co wysyłasz?').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('paczka').setPlaceholder(`»${ui.sep()}Kliknij, aby wybrać paczkę`).addOptions(opcje)),
      new LabelBuilder()
        .setLabel(etykieta(`Pliki (opcjonalnie, max ${MAX_MB()} MB)`))
        .setFileUploadComponent(new FileUploadBuilder().setCustomId('pliki').setRequired(false).setMinValues(0).setMaxValues(10)),
      tekst('link', 'Link do pobrania (opcjonalnie)', { placeholder: 'np. https://… - jak pliki są za duże' }),
      tekst('notka', 'Wiadomość (opcjonalnie)', { styl: TextInputStyle.Paragraph, placeholder: 'np. Token wpisz w .env, a potem /setup' }),
    );
}

// ───────────── karta na PV klienta ─────────────
// ostatnie zamówienie klienta (najpierw na tę paczkę) – jego ID ląduje na karcie
const zamowienie = (userId, paczka) => {
  const lista = [...(db.load('orders').list || [])].reverse().filter((o) => o.userId === userId);
  return lista.find((o) => o.produkt === paczka) || lista[0] || null;
};
function buildPaczka({ paczka, notka, link, pliki, order = null }) {
  const zdanie = ui.fill(pliki.length ? T().dmFiles : T().dmLink, { paczka: ui.code(nazwaPaczki(paczka)), marka: ui.marka() });
  const dane = [order ? wiersz('Zamówienie', ui.code(`#${order.id}`)) : null, notka ? wiersz('Wiadomość', ui.code(notka)) : null].filter(Boolean);
  return ui.panel({
    title: T().dmTitle,
    blocks: [[linia('gift', zdanie), ...(dane.length ? ['', ...dane] : []), '', szara('arrow', T().dmCta)].join('\n')],
    extra: pliki.map((n) => new FileBuilder().setURL(`attachment://${n}`)),
    rows: link ? [ui.buttons(ui.linkButton(link, 'Pobierz', ce('package')))] : [],
    footer: T().dmTitle,
  });
}

// ───────────── obsługa wy:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  if (akcja === 'send') return interaction.showModal(okienko());
  if (akcja !== 'modal') return null;

  const klient = interaction.fields.getSelectedUsers('klient')?.first();
  const paczka = interaction.fields.getStringSelectValues('paczka')?.[0] || 'inne';
  const zalaczniki = [...(interaction.fields.getUploadedFiles('pliki')?.values() || [])];
  const link = String(interaction.fields.getTextInputValue('link') || '').trim();
  const notka = String(interaction.fields.getTextInputValue('notka') || '').trim().slice(0, 300);
  if (!klient || klient.bot) return interaction.reply(ui.notice(T().noClient, 'err'));
  if (link && !czyLink(link)) return interaction.reply(ui.notice(T().badLink, 'err'));
  if (!zalaczniki.length && !link) return interaction.reply(ui.notice(T().empty, 'err'));
  const waga = zalaczniki.reduce((s, a) => s + (a.size || 0), 0);
  if (waga > MAX_MB() * 1024 * 1024) return interaction.reply(ui.notice(ui.fill(T().tooBig, { mb: ui.code(`${MAX_MB()} MB`) }), 'err'));

  await interaction.deferReply({ flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2 });
  // unikalne nazwy plików (dwa „bot.zip” nie mogą się nadpisać)
  const uzyte = new Set();
  const pliki = zalaczniki.map((a) => {
    let n = String(a.name || 'plik').replace(/[^\w.\-]/g, '_');
    for (let i = 2; uzyte.has(n); i += 1) n = n.replace(/(\.[^.]*)?$/, `-${i}$1`);
    uzyte.add(n);
    return { n, url: a.url };
  });
  const order = zamowienie(klient.id, paczka);
  const karta = buildPaczka({ paczka, notka, link, pliki: pliki.map((p) => p.n), order });
  const wyslane = await klient
    .send({ ...karta, files: [...(karta.files || []), ...pliki.map((p) => new AttachmentBuilder(p.url, { name: p.n }))] })
    .catch((e) => {
      console.error('⚠️ Wysyłka na PV:', e.message);
      return null;
    });
  if (!wyslane) return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().dmClosed, { klient: `<@${klient.id}>` }), 'err')));

  const w = W();
  w.count += 1;
  w.list = [...w.list, { to: klient.id, by: interaction.user.id, paczka, order: order?.id || null, pliki: pliki.map((p) => p.n), link: link || null, at: ui.now() }].slice(-500);
  zapisz();
  await registry.refresh(interaction.client, 'shipping');

  // klient ma otwarty ticket → krótka info na kanale ticketu
  const t = Object.values(db.load('tickets').open).find((x) => x.ownerId === klient.id && x.guildId === interaction.guildId);
  const ch = t && (await interaction.client.channels.fetch(t.channelId).catch(() => null));
  if (ch) await ch.send(ui.info(linia('package', ui.fill(T().inTicket, { staff: `<@${interaction.user.id}>`, paczka: ui.code(nazwaPaczki(paczka)) })))).catch(() => {});

  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().sent, { klient: `<@${klient.id}>`, ile: ui.code(pliki.length ? ui.odm(pliki.length, 'plik', 'pliki', 'plików') : 'link') }), 'ok')));
  return log(interaction.guild, 'Wysyłka Na PV', [
    ui.row(ui.e('user'), 'Klient', `<@${klient.id}> ${ui.code(klient.username)}`),
    ui.row(ui.e('package'), 'Paczka', ui.code(nazwaPaczki(paczka))),
    ui.row(ui.e('folder'), 'Pliki', ui.code(pliki.length ? pliki.map((p) => p.n).join(', ') : '—')),
    link ? ui.row(ui.e('rocket'), 'Link', link) : null,
    ui.row(ui.e('support'), 'Wysłał', `<@${interaction.user.id}>`),
  ].filter(Boolean));
}

module.exports = { buildShippingPanel, buildPaczka, zamowienie, handle };
