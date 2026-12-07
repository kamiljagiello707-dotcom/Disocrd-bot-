// 💎 VanityWaluta ˈ CENNIK – serwery z kursem (Anarchia LF: 13 000$ - 1 PLN), minimum zamówienia,
// przelicznik PLN ⇄ waluta i „Kup Walutę” (formularz ticketu z wpisaną kwotą). Kurs zmienia się w #panel-admina – cennik odświeża się sam.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const tickets = require('./tickets.js');

const T = () => config.texts.cennik;
const zakupId = () => config.tickets.categories.find((c) => c.purchase)?.id;

// ───────────── panel ─────────────
function buildCennik() {
  const otwarty = S.otwarty();
  const serwery = S.serwery().map((srv) => [ui.quote(ui.e(srv.emoji), `**${srv.name}**`), ui.row(ui.e('money'), 'Kurs', ui.code(S.kursTxt(srv)))].join('\n'));
  const dopisek = [S.min() ? ui.fill(T().min, { min: ui.kwota(S.min()) }) : null, S.kursOd() ? `Kurs zaktualizowany ${ui.ts(S.kursOd(), 'R')}.` : null].filter(Boolean).join(' ');
  return ui.panel({
    title: T().title,
    blocks: [
      [...serwery, otwarty ? null : ui.row(ui.e('lock'), 'Status', ui.code('Zamknięte'))].filter(Boolean).join('\n\n'),
      otwarty ? (dopisek ? ui.cta(dopisek) : null) : ui.cta(T().closed),
    ],
    rows: [ui.buttons(ui.button('cn:buy', 'Kup Walutę', ui.e('cart'), 'gray', !otwarty), ui.button('cn:calc', 'Przelicz', ui.e('calc')))],
    banner: 'cennik',
    footer: T().footer,
  });
}
registry.register('cennik', () => buildCennik());

// ───────────── przelicznik ─────────────
function buildPrzelicznik(srv, pln, waluta) {
  const zaMalo = S.min() && pln < S.min();
  return ui.panel({
    title: T().calcTitle,
    blocks: [
      [ui.row(ui.e(srv.emoji), 'Serwer', ui.code(srv.short || srv.name)), ui.row(ui.e('money'), T().calcPln, ui.code(ui.kwota(pln))), ui.row(ui.e('cart'), T().calcGet, ui.code(S.waluta(waluta, srv)))].join('\n'),
      zaMalo ? ui.cta(ui.fill(T().min, { min: ui.kwota(S.min()) })) : null,
    ],
    rows: [ui.buttons(ui.button(`cn:buy:${srv.id}:${pln}`, 'Kup Teraz', ui.e('cart'), 'gray', Boolean(zaMalo) || !S.otwarty()))],
    footer: T().calcTitle,
    ephemeral: true,
  });
}
function modalPrzelicznika() {
  const m = new ModalBuilder().setCustomId('cn:calcm').setTitle('Przelicznik');
  if (S.serwery().length > 1)
    m.addLabelComponents(
      new LabelBuilder()
        .setLabel('Serwer')
        .setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('serwer').addOptions(S.serwery().map((s, i) => ({ label: `${ui.sep()} ${s.name}`, value: s.id, default: i === 0 })))),
    );
  m.addLabelComponents(
    new LabelBuilder()
      .setLabel('Co wpisujesz?')
      .setStringSelectMenuComponent(
        new StringSelectMenuBuilder().setCustomId('tryb').addOptions({ label: `${ui.sep()} Kwotę w ${config.currency}`, value: 'pln', default: true }, { label: `${ui.sep()} Ilość waluty`, value: 'waluta' }),
      ),
    new LabelBuilder().setLabel('Ile?').setTextInputComponent(new TextInputBuilder().setCustomId('ile').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(20).setPlaceholder('np. 20 albo 500k')),
  );
  return m;
}

async function handle(interaction) {
  const [, akcja, a1, a2] = interaction.customId.split(':');
  if (akcja === 'buy') {
    const pre = a1 ? { serwer: a1, kwota: a2 } : {};
    return tickets.openTicketModal(interaction, zakupId(), pre);
  }
  if (akcja === 'calc') return interaction.showModal(modalPrzelicznika());
  if (akcja === 'calcm') {
    const sel = (id) => {
      try {
        return interaction.fields.getStringSelectValues(id)?.[0];
      } catch {
        return null;
      }
    };
    const srv = S.serwer(sel('serwer')) || S.serwery()[0];
    const ile = interaction.fields.getTextInputValue('ile');
    if (sel('tryb') === 'waluta') {
      const w = S.walutaZ(ile);
      if (!w) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - wpisz __ilość waluty__, np. `500k` albo `260 000`.', 'err'));
      const pln = S.ileZaplaci(srv.id, w);
      return interaction.reply(buildPrzelicznik(srv, pln, Math.floor(pln * S.kurs(srv.id))));
    }
    const pln = S.kwotaZ(ile);
    if (!pln) return interaction.reply(ui.notice(config.texts.tickets.badAmount, 'err'));
    return interaction.reply(buildPrzelicznik(srv, pln, Math.floor(pln * S.kurs(srv.id))));
  }
  return null;
}

module.exports = { buildCennik, buildPrzelicznik, handle };
