// ❄️ WinterCode︲CENNIK – publiczny panel z 2 kategoriami w menu (Strony Internetowe / Boty Discord) →
// widok kategorii (paczki z cenami, menu paczek, „Wyceń swojego”) → karta paczki jak w AquaCode (cena, moduły
// w pigułkach, przyciski jeden pod drugim) → Wszystkie funkcje (strony), Portfolio, Co przygotować, Zakup → ticket.
// Cała nawigacja dzieje się w JEDNEJ prywatnej wiadomości (podmiana treści), więc nic nie śmieci na kanale.
const config = require('../config.js');
const db = require('../db.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.pricing;
const P = () => db.load('pricing');
const kategoria = (id) => config.pricing.categories.find((k) => k.id === id);

// produkt z aktualną ceną (zmiana z /cennik ma pierwszeństwo przed configiem)
function produkt(id) {
  const p = config.products.find((x) => x.id === id);
  if (!p) return null;
  const nad = P().overrides?.[id];
  return { ...p, price: nad === undefined ? p.price : nad };
}
const produkty = (kat) => config.products.filter((p) => !kat || p.kat === kat).map((p) => produkt(p.id));
const cenaTxt = (p) => (p?.price === null || p?.price === undefined ? T().customPrice : ui.kwota(p.price));
const najnizsza = (kat) => {
  const ceny = produkty(kat)
    .map((p) => p.price)
    .filter((x) => x !== null && x !== undefined);
  return ceny.length ? Math.min(...ceny) : null;
};
const odTxt = (kat) => (najnizsza(kat) === null ? T().customPrice : `od ${ui.kwota(najnizsza(kat))}`);
const ileFunkcji = (p) => (p.moduly || []).reduce((s, m) => s + m.funkcje.length, 0);
const naStrone = () => config.modulesPerPage || 3;
const ileStron = (p) => Math.max(1, Math.ceil((p.moduly || []).length / naStrone()));
// do jakiej kategorii ticketu idzie zakup tej paczki
const ticketDla = (p) => (p.kat === 'boty' && p.custom ? 'custom' : kategoria(p.kat)?.ticket || 'bot');
const kupNapis = (p) => (p.custom ? T().buyCustom : p.kat === 'strony' ? T().buySite : T().buyBot);

// ───────────── panel publiczny ─────────────
function buildPricingPanel() {
  const kat = config.pricing.categories;
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.e('price'), T().p1), '', ...kat.map((k) => ui.dane(k.label, ui.code(odTxt(k.id)))), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.select('pr:kat', null, kat.map((k) => ({ label: k.label, value: k.id, emoji: ui.e(k.emoji) })))],
    banner: 'cennik',
    footer: T().footer,
  });
}
registry.register('pricing', () => buildPricingPanel());

// ───────────── widok kategorii (np. Boty Discord) ─────────────
function buildKategoria(katId) {
  const k = kategoria(katId);
  if (!k) return ui.notice(config.texts.errors.generic, 'err');
  const lista = produkty(katId);
  const min = najnizsza(katId);
  const paczki = lista.map((p) => `> ${ui.e(p.emoji)}${ui.sep()}**${p.name}** - ${ui.code(cenaTxt(p))}${p.dopisek ? ` . ${p.dopisek}` : ''}`);
  const info = [k.hosting ? ui.quote(ui.e('rocket'), `**Hosting u nas:** ${ui.code(k.hosting)}`) : null, ui.quote(ui.e('info'), k.info)].filter(Boolean);
  return ui.panel({
    title: k.title,
    blocks: [
      `${ui.quote(ui.e(k.emoji), ui.fill(k.p1, { od: ui.code(min === null ? T().customPrice : ui.kwota(min)) }))}\n\n${ui.cta(k.cta)}`,
      'sep',
      `${ui.sekcja(ui.e('package'), 'Paczki')}\n${paczki.join('\n')}`,
      'sep',
      info.join('\n'),
    ],
    rows: [
      ui.select(`pr:pick:${katId}`, k.placeholder, lista.map((p) => ({ label: `${p.name} - ${cenaTxt(p)}`, value: p.id, emoji: ui.e(p.emoji) }))),
      k.wycena ? ui.buttons(ui.button(`pr:buy:${k.wycena.product}`, k.wycena.label, ui.e('money'))) : null,
    ],
    banner: k.banner,
    footer: k.label,
    ephemeral: true,
  });
}

// ───────────── karta paczki (jak w AquaCode) ─────────────
function buildKarta(id, client) {
  const p = produkt(id);
  if (!p) return ui.notice(config.texts.errors.generic, 'err');
  const k = kategoria(p.kat) || {};
  const nM = (p.moduly || []).length;
  const gora = [
    ui.sekcja(ui.e(p.emoji), p.name),
    ui.listRow('Cena', p.price === null || p.price === undefined ? ui.code(T().customPrice) : `${ui.code(ui.kwota(p.price))} ${T().once}`),
    k.hosting ? ui.listRow('Hosting', `${ui.code(k.hosting)} (płatny osobno)`) : null,
    nM ? ui.listRow('W Paczce', `${ui.code(`${ileFunkcji(p)}+`)} funkcji w ${ui.code(nM)} ${nM === 1 ? 'module' : 'modułach'}`) : null,
    ui.listRow('Czas Realizacji', ui.code(p.time || '—')),
  ]
    .filter(Boolean)
    .join('\n');
  const moduly = (p.moduly || []).map((m) => `### ${ui.e(m.emoji)}${ui.sep()}${m.nazwa}\n${m.funkcje.map(ui.code).join(' ')}`).join('\n');
  const obraz = p.obraz || client?.user?.displayAvatarURL?.({ extension: 'png', size: 256 });
  const portfolio = p.portfolio || [];
  return ui.panel({
    title: p.name,
    blocks: [
      obraz ? { text: gora, thumbnail: obraz } : gora,
      'sep',
      ui.quote(null, p.opis),
      'sep',
      moduly,
      'sep',
      [ui.quote(ui.e('info'), T().more), ui.quote(ui.e('info'), T().prepareInfo)].join('\n'),
    ],
    rows: ui.stos(
      ui.button(`pr:buy:${p.id}`, kupNapis(p), ui.e('cart')),
      nM ? ui.button(`pr:fn:${p.id}:0`, `Wszystkie funkcje (${ileStron(p)} str.)`, ui.e('folder')) : null,
      portfolio.length ? ui.button(`pr:pf:${p.id}:0`, `Portfolio (${portfolio.length})`, ui.e('search')) : null,
      ui.button(`pr:prep:${p.id}`, 'Co przygotować', ui.e('rules')),
      ui.button(`pr:back:${p.kat}`, 'Wróć', ui.e('arrow')),
    ),
    footer: p.name,
    ephemeral: true,
  });
}

// ───────────── Wszystkie funkcje (strony po X modułów) ─────────────
function buildFunkcje(id, strona = 0) {
  const p = produkt(id);
  if (!p) return ui.notice(config.texts.errors.generic, 'err');
  const wszystkie = ileStron(p);
  const s = Math.max(0, Math.min(wszystkie - 1, Number(strona) || 0));
  const moduly = (p.moduly || []).slice(s * naStrone(), s * naStrone() + naStrone()).map((m) =>
    [`### ${ui.e(m.emoji)}${ui.sep()}${m.nazwa}`, ...m.funkcje.map((f) => (config.features[f] ? ui.listRow(f, config.features[f]) : `> - ${ui.e('arrow')}${ui.sep()}**${f}**`))].join('\n'),
  );
  return ui.panel({
    title: p.name,
    blocks: [ui.quote(ui.e('folder'), `**Wszystkie funkcje** paczki **${p.name}** - strona ${ui.code(`${s + 1}/${wszystkie}`)}`), 'sep', moduly.join('\n\n')],
    rows: [
      ui.buttons(
        ui.button(`pr:fn:${p.id}:${s - 1}`, 'Poprzednia', '⬅️', 'gray', s === 0),
        ui.button(`pr:fn:${p.id}:${s + 1}`, 'Następna', '➡️', 'gray', s >= wszystkie - 1),
        ui.button(`pr:card:${p.id}`, 'Wróć', ui.e('arrow')),
      ),
    ],
    footer: p.name,
    ephemeral: true,
  });
}

// ───────────── Portfolio ─────────────
function buildPortfolio(id, i = 0) {
  const p = produkt(id);
  const lista = p?.portfolio || [];
  if (!lista.length) return ui.notice(T().noPortfolio, 'info');
  const n = Math.max(0, Math.min(lista.length - 1, Number(i) || 0));
  const x = lista[n];
  return ui.panel({
    title: p.name,
    blocks: [[ui.quote(ui.e('search'), `**${x.nazwa}**${x.opis ? ` - ${x.opis}` : ''}`), '', ui.dane('Projekt', ui.code(`${n + 1}/${lista.length}`))].join('\n')],
    media: x.obraz ? { url: x.obraz } : null,
    rows: [
      ui.buttons(
        ui.button(`pr:pf:${p.id}:${n - 1}`, 'Poprzedni', '⬅️', 'gray', n === 0),
        ui.button(`pr:pf:${p.id}:${n + 1}`, 'Następny', '➡️', 'gray', n >= lista.length - 1),
        x.link && /^https?:\/\//.test(x.link) ? ui.linkButton(x.link, 'Zobacz', ui.e('www')) : null,
        ui.button(`pr:card:${p.id}`, 'Wróć', ui.e('arrow')),
      ),
    ],
    footer: `${p.name} × Portfolio`,
    ephemeral: true,
  });
}

// ───────────── Co przygotować ─────────────
function buildPrzygotuj(id) {
  const p = produkt(id);
  const k = p && kategoria(p.kat);
  if (!k) return ui.notice(config.texts.errors.generic, 'err');
  return ui.panel({
    title: T().prepareTitle,
    blocks: [[ui.quote(ui.e('list'), T().prepareP1), '', ...(k.prepare || []).map(([l, v]) => ui.listRow(l, v)), '', ui.cta(T().prepareCta)].join('\n')],
    rows: ui.stos(ui.button(`pr:buy:${p.id}`, kupNapis(p), ui.e('cart')), ui.button(`pr:card:${p.id}`, 'Wróć', ui.e('arrow'))),
    footer: p.name,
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
  const [, akcja, a1, a2] = interaction.customId.split(':');
  const v = interaction.values?.[0];
  // publiczne menu kategorii → nowa prywatna wiadomość, a menu wraca do „Nie wybrano żadnej opcji”
  if (akcja === 'kat') {
    await interaction.reply(buildKategoria(v));
    return registry.reset(interaction, 'pricing');
  }
  // nawigacja w prywatnej wiadomości – podmiana treści
  if (akcja === 'pick') return interaction.update(ui.naNowo(buildKarta(v, interaction.client)));
  if (akcja === 'card') return interaction.update(ui.naNowo(buildKarta(a1, interaction.client)));
  if (akcja === 'back') return interaction.update(ui.naNowo(buildKategoria(a1)));
  if (akcja === 'fn') return interaction.update(ui.naNowo(buildFunkcje(a1, a2)));
  if (akcja === 'pf') return interaction.update(ui.naNowo(buildPortfolio(a1, a2)));
  if (akcja === 'prep') return interaction.update(ui.naNowo(buildPrzygotuj(a1)));
  if (akcja === 'buy') {
    const tickets = require('./tickets.js');
    const p = produkt(a1);
    if (!p) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    const cat = ticketDla(p);
    return tickets.openTicketModal(interaction, cat, cat === 'custom' ? {} : { produkt: p.id });
  }
  return null;
}

module.exports = { produkt, produkty, cenaTxt, kategoria, buildPricingPanel, buildKategoria, buildKarta, buildFunkcje, buildPortfolio, buildPrzygotuj, ustawCene, handle };
