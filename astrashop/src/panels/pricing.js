// 🍃 AstraShop ˈ CENNIK – panel z kategoriami, lista produktów z cenami po promocji, zakup jednym kliknięciem (→ ticket)
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const promos = require('./promos.js');

const T = () => config.texts.pricing;
const kategoria = (id) => config.pricing.categories.find((k) => k.id === id);
const odCeny = (k) => Math.min(...k.items.map((p) => p.price));
const najlepszyRabat = (k) => Math.max(0, ...k.items.map((p) => promos.promoFor(p.id)?.percent || 0));

// cena w linii: ~~24.99~~ `19.99 PLN` (−20%) albo `24.99 PLN` (od … przy cenach „od”)
function cenaTekst(p) {
  const c = promos.priceOf(p.id);
  const od = p.from ? 'od ' : '';
  if (c?.percent) return `${od}~~${p.price.toFixed(2)}~~ ${ui.code(ui.kwota(c.final))} ${ui.code(`−${c.percent}%`)}`;
  return `${od}${ui.code(ui.kwota(p.price))}`;
}

// ───────────── panel na kanale cennika ─────────────
function buildPricingPanel() {
  const promo = promos.aktywne();
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('cart'), T().p1),
      ui.quote(ui.e('fire'), T().p2) + (promo.length ? `\n${ui.quote(ui.e('tag'), `**Teraz trwa:** ${promo.map((p) => `${ui.code(`−${p.percent}%`)} ${p.title}`).join(' • ')} – do ${ui.ts(Math.min(...promo.map((p) => p.end)), 'R')}`)}` : ''),
      ui.cta(T().cta),
    ],
    rows: [
      ui.select('pr:cat', T().placeholder, [
        ...config.pricing.categories.map((k) => {
          const rabat = najlepszyRabat(k);
          return { label: k.label, value: k.id, emoji: ui.e(k.emoji), description: `od ${ui.kwota(odCeny(k))}${rabat ? ` • promocja −${rabat}%` : ''} • ${k.description}` };
        }),
        { label: T().paymentsLabel, value: 'platnosci', emoji: ui.e('card'), description: T().paymentsDesc },
      ]),
    ],
    banner: 'cennik',
    footer: T().footer,
  });
}
registry.register('pricing', () => buildPricingPanel());

// ───────────── produkty z kategorii (prywatnie) ─────────────
function buildKategoria(id) {
  const k = kategoria(id);
  const promo = k.items.map((p) => promos.promoFor(p.id)).find(Boolean);
  return ui.panel({
    title: k.label,
    blocks: [
      ui.quote(ui.e(k.emoji), `**${k.label}** — ${k.description}`),
      k.items.map((p) => ui.quote(ui.e(k.emoji), `**${p.name}** — ${cenaTekst(p)}`)).join('\n') +
        (promo ? `\n${ui.quote(ui.e('fire'), `**Promocja:** ${promo.title} – kończy się ${ui.ts(promo.end, 'R')}`)}` : ''),
      ui.cta('**Wybierz** produkt __poniżej__ – otworzymy Ci **ticket** z gotową __ceną__!'),
    ],
    rows: [
      ui.select(
        `pr:buy:${k.id}`,
        T().buyPlaceholder,
        k.items.map((p) => {
          const c = promos.priceOf(p.id);
          return { label: p.name, value: p.id, emoji: ui.e(k.emoji), description: `${p.from ? 'od ' : ''}${ui.kwota(c.final)}${c.percent ? ` (−${c.percent}%, było ${p.price.toFixed(2)})` : ''}` };
        }),
      ),
    ],
    footer: T().footer,
    ephemeral: true,
  });
}

function buildPlatnosci() {
  return ui.panel({
    title: T().paymentsLabel,
    blocks: [
      ui.quote(ui.e('card'), T().paymentsText),
      config.pricing.payments.map((p) => ui.quote(ui.e(p.emoji), `**${p.name}** — prowizja ${ui.code(p.fee)}`)).join('\n'),
      ui.cta('**Metodę** podajesz w __tickecie__ – obsługa wyśle Ci **dane do płatności**.'),
    ],
    footer: T().footer,
    ephemeral: true,
  });
}

// ───────────── interakcje ─────────────
async function handle(interaction, { openTicketModal }) {
  const [, akcja, arg] = interaction.customId.split(':');
  if (akcja === 'cat') {
    const v = interaction.values[0];
    await interaction.reply(v === 'platnosci' ? buildPlatnosci() : buildKategoria(v));
    return registry.reset(interaction, 'pricing');
  }
  if (akcja === 'buy') {
    const k = kategoria(arg);
    const p = promos.produkt(interaction.values[0]);
    if (!k || !p) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    return openTicketModal(interaction, k.ticket, { productId: p.id });
  }
  return null;
}

module.exports = { buildPricingPanel, buildKategoria, buildPlatnosci, cenaTekst, handle };
