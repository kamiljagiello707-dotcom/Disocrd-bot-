// 💠 MixCode︲CENNIK – ceny z configu (+ zmiany z /cennik bez restartu), karta bota z zestawem i przyciskiem Zamów → ticket z wybranym botem
const config = require('../config.js');
const db = require('../db.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.pricing;
const P = () => db.load('pricing');

// produkt z aktualną ceną (zmiana z /cennik ma pierwszeństwo przed configiem)
function produkt(id) {
  const p = config.products.find((x) => x.id === id);
  if (!p) return null;
  const nad = P().overrides?.[id];
  return { ...p, price: nad === undefined ? p.price : nad };
}
const produkty = () => config.products.map((p) => produkt(p.id));
const cenaTxt = (p) => (p.price === null || p.price === undefined ? T().customPrice : ui.kwota(p.price));

function buildPricingPanel() {
  const lista = produkty();
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.e('price'), T().p1), '', ...lista.map((p) => ui.dane(p.name, ui.code(cenaTxt(p)))), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.select('pr:show', null, lista.map((p) => ({ label: p.name, value: p.id, emoji: ui.e(p.emoji) })))],
    banner: 'cennik',
    footer: T().footer,
  });
}
registry.register('pricing', () => buildPricingPanel());

// karta bota (tylko dla klienta, który kliknął): opis, cena, czas, zestaw w pigułkach + Zamów
function buildKarta(id) {
  const p = produkt(id);
  if (!p) return ui.notice(config.texts.errors.generic, 'err');
  return ui.panel({
    title: p.name,
    blocks: [
      [
        ui.quote(ui.e(p.emoji), p.opis),
        '',
        ui.dane('Cena', ui.code(cenaTxt(p))),
        ui.dane('Czas Realizacji', ui.code(p.time || '—')),
        ui.dane('W Zestawie', ui.pigulki(p.zestaw || [])),
        '',
        ui.cta(p.custom ? T().cardCtaCustom : T().cardCta),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button(`pr:order:${p.id}`, p.custom ? T().orderButtonCustom : T().orderButton, ui.e('cart')))],
    footer: T().footer,
    ephemeral: true,
  });
}

// zmiana ceny (/cennik ustaw | reset) → panel i otwarte tickety odświeżają się same
async function ustawCene(client, id, cena) {
  const d = P();
  d.overrides ||= {};
  if (cena === undefined) delete d.overrides[id];
  else d.overrides[id] = cena;
  db.save('pricing');
  await registry.refresh(client, 'pricing');
}

async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  if (akcja === 'show') {
    await interaction.reply(buildKarta(interaction.values[0]));
    return registry.reset(interaction, 'pricing');
  }
  if (akcja === 'order') {
    const tickets = require('./tickets.js');
    const p = produkt(a1);
    if (!p) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    // Custom → formularz wyceny, gotowiec → formularz zakupu z już wybranym botem
    return p.custom ? tickets.openTicketModal(interaction, 'custom') : tickets.openTicketModal(interaction, 'zakup', { produkt: p.id });
  }
  return null;
}

module.exports = { produkt, produkty, cenaTxt, buildPricingPanel, buildKarta, ustawCene, handle };
