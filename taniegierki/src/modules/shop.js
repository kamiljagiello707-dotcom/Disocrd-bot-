// 🎮 TanieGierki︲NASZE GIERKI (cennik): panel z menu kategorii → prywatna „OFERTA” (lista gierek z cenami + menu gierki + strony)
// → karta gierki (Cena Na Steamie / Nasza Cena / Oszczędzasz / Ilość) + „Kliknij, aby zakupić!” → formularz ticketu z wpisaną gierką.
// Ceny: startowo z src/data/gry.js (wgrywane do MongoDB), potem same ze Steama co X h. Promocje liczą się same (modules/promos.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const gry = require('../data/gry.js');
const steam = require('../services/steam.js');
const tickets = require('./tickets.js');
const promos = require('./promos.js');
const { Product, Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const NA_STRONE = Math.max(5, Math.min(20, config.shop.perPage || 15));
const kategoria = (id) => gry.categories.find((c) => c.id === id) || { id, name: id, emoji: 'game', type: 'Gra' };

// ───────────── startowy cennik (wgrywa tylko brakujące gierki – zmian z panelu admina nie nadpisuje) ─────────────
const zasiane = new Set();
async function zasiej(guildId) {
  if (zasiane.has(guildId)) return;
  zasiane.add(guildId);
  try {
    await Product.bulkWrite(
      gry.products.map((p) => ({
        updateOne: {
          filter: { guildId, key: p.key },
          update: { $setOnInsert: { guildId, key: p.key, cat: p.cat, name: p.name, type: p.type || kategoria(p.cat).type, appId: p.appId, steamGr: p.steam ? Math.round(p.steam * 100) : null, priceGr: Math.round(p.price * 100), auto: Boolean(p.auto) } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    // stare klucze (np. ETS2 z „Indie” – teraz jest w „Symulatory”) znikają z oferty
    if (gry.retired?.length) await Product.updateMany({ guildId, key: { $in: gry.retired }, active: true }, { active: false });
  } catch (err) {
    zasiane.delete(guildId);
    throw err;
  }
}

// ───────────── PANEL ─────────────
async function panelSklepu(guild) {
  await zasiej(guild.id);
  const tx = config.texts.products;
  const g = await Guild.findOne({ guildId: guild.id }, { shopClosed: 1 }).lean();
  const kat = await Product.distinct('cat', { guildId: guild.id, active: true });
  const promki = await promos.aktywne(guild.id);
  const opcje = [
    ...gry.categories.filter((c) => kat.includes(c.id)).map((c) => ({ label: c.name, value: c.id, emoji: e(c.emoji) })),
    { label: 'Wyszukaj Gierkę', value: 'szukaj', emoji: e('search') },
  ];
  const bloki = [ui.quote(tx.body, e('game'))];
  if (promki.length) bloki.push(ui.quote(`**Trwa promka!** ${promki.map((p) => ui.code(`-${p.percent}% ${p.scope === 'all' ? 'Cały Sklep' : p.targetName}`)).join(' . ')}`, e('gift')));
  if (g?.shopClosed) bloki.push(ui.quote('Sklep jest **chwilowo zamknięty** - zamówienia __wracają niedługo__!', e('lock')));
  return ui.panel({
    title: tx.title,
    blocks: [[bloki.join('\n\n'), '', ui.cta(tx.cta)].join('\n')],
    rows: [ui.select('pr:kat', tx.placeholder, opcje)],
    banner: 'produkty',
    footer: 'Nasze Gierki',
  });
}
registry.register('products', panelSklepu);

// ───────────── KARTA GIERKI ─────────────
function karta(p, c = { priceGr: p.priceGr, pct: 0 }) {
  const kat = kategoria(p.cat);
  const zysk = p.steamGr && p.steamGr > c.priceGr ? Math.round((1 - c.priceGr / p.steamGr) * 100) : 0;
  return [
    ui.sekcja(e(kat.emoji), p.name),
    ui.row('Typ', ui.code(p.type || kat.type)),
    p.steamGr ? ui.row('Cena Na Steamie', ui.code(ui.zl(p.steamGr))) : null,
    ui.row('Nasza Cena', c.pct ? `${ui.code(ui.zl(c.priceGr))} ${ui.code(`promka -${c.pct}%`)}` : ui.code(ui.zl(c.priceGr))),
    zysk ? ui.row('Oszczędzasz', ui.code(`-${zysk}%`)) : null,
    ui.row('Ilość', ui.code(p.stock === null || p.stock === undefined ? 'Bez limitu' : p.stock > 0 ? `${p.stock} szt.` : 'Brak - wyprzedane')),
  ]
    .filter(Boolean)
    .join('\n');
}
const przyciskKup = (p) => ui.button(`pr:kup:${p.key}`, p.stock === 0 ? 'Wyprzedane' : 'Kliknij, aby zakupić!', e('cart'), 'gray', p.stock === 0);

// karta pojedynczej gierki (prywatnie) – z przyciskiem zakupu i powrotem do oferty
async function widokGierki(guildId, p, wroc) {
  const lista = await promos.aktywne(guildId);
  return ui.panel({
    title: p.name.length > 28 ? 'Gierka' : p.name,
    blocks: [karta(p, promos.cenaZ(lista, p)), 'sep', ui.cta('**Kliknij** przycisk __**poniżej**__ - gierka **wpisze się sama** do ticketa!')],
    rows: ui.stack(przyciskKup(p), wroc ? ui.button(`pr:str:${p.cat}:${wroc}`, 'Wróć Do Oferty', e('next')) : null),
    ephemeral: true,
    footer: 'Nasze Gierki',
  });
}

// ───────────── OFERTA KATEGORII (prywatnie): lista + menu gierki + strony ─────────────
async function strona(guildId, cat, nr) {
  const lista = await Product.find({ guildId, cat, active: true }).sort({ priceGr: -1 }).lean();
  const promki = await promos.aktywne(guildId);
  const stron = Math.max(1, Math.ceil(lista.length / NA_STRONE));
  const s = Math.max(0, Math.min(Number(nr) || 0, stron - 1));
  const kat = kategoria(cat);
  const kawalek = lista.slice(s * NA_STRONE, (s + 1) * NA_STRONE);
  const linie = kawalek.map((p) => {
    const c = promos.cenaZ(promki, p);
    return ui.li(`**${ui.tnij(p.name, 45)}** ${ui.code(ui.zl(c.priceGr))}${c.pct ? ` ${ui.code(`-${c.pct}%`)}` : ''}${p.stock === 0 ? ` ${ui.code('wyprzedane')}` : ''}`);
  });
  const rows = [];
  if (kawalek.length) rows.push(ui.select(`pr:gra:${s}`, 'Wybierz Gierkę, Którą Chcesz Kupić...', kawalek.map((p) => ({ label: p.name, value: p.key }))));
  if (stron > 1)
    rows.push(
      ui.buttons(
        ui.button(`pr:str:${cat}:${s - 1}:p`, 'Poprzednia', e('arrow'), 'gray', s === 0),
        ui.button('pr:nic', `Strona ${s + 1}/${stron}`, e('list'), 'gray', true),
        ui.button(`pr:str:${cat}:${s + 1}:n`, 'Następna', e('next'), 'gray', s >= stron - 1),
      ),
    );
  return ui.panel({
    title: `Oferta ${kat.name}`,
    blocks: [
      ui.quote(`${kat.description || 'Zgarnij gierkę taniej!'}`, e(kat.emoji)),
      'sep',
      linie.length ? linie.join('\n') : ui.quote('**Pusto!** Ta kategoria czeka na __restock__ - włącz ping **Restock**!', e('box')),
      'sep',
      ui.cta('**Wybierz** gierkę z menu __**poniżej**__ i zobacz **szczegóły**!'),
    ],
    rows,
    ephemeral: true,
    footer: 'Nasze Gierki',
  });
}

// cała oferta (np. z promki „Cały Sklep”) – menu kategorii prywatnie
async function oferta(guildId) {
  const kat = await Product.distinct('cat', { guildId, active: true });
  return ui.panel({
    title: 'Nasze Gierki',
    blocks: [ui.quote('**Promka leci** na __cały sklep__ - ceny w ofercie są **już po rabacie**!', e('gift')), 'sep', ui.cta('**Wybierz** kategorię z menu __**poniżej**__!')],
    rows: [ui.select('pr:katP', 'Wybierz Kategorię Gierek...', gry.categories.filter((c) => kat.includes(c.id)).map((c) => ({ label: c.name, value: c.id, emoji: e(c.emoji) })))],
    ephemeral: true,
    footer: 'Nasze Gierki',
  });
}

// ───────────── PRZYCISKI I MENU ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (akcja === 'kat') {
    const v = i.values[0];
    if (v === 'szukaj') await i.showModal(ui.modal('pr:szukajM', 'Wyszukaj Gierkę', [{ id: 'fraza', label: 'Nazwa Gierki', placeholder: 'np. ETS2, Farming, GTA...', min: 2, max: 60 }]));
    else await i.reply(await strona(i.guildId, v, 0));
    return registry.reset(i, 'products');
  }
  if (akcja === 'katP') return i.update(ui.forEdit(await strona(i.guildId, i.values[0], 0)));
  if (akcja === 'str') return i.update(ui.forEdit(await strona(i.guildId, a1, Number(a2) || 0)));
  if (akcja === 'gra') {
    const p = await Product.findOne({ guildId: i.guildId, key: i.values[0], active: true }).lean();
    if (!p) return i.update(ui.forEdit(ui.notice('Tej gierki **już nie ma** w ofercie!', 'err')));
    return i.update(ui.forEdit(await widokGierki(i.guildId, p, String(Number(a1) || 0))));
  }
  if (akcja === 'kup') {
    const p = await Product.findOne({ guildId: i.guildId, key: a1, active: true }).lean();
    if (!p) return i.reply(ui.notice('Tej gierki **już nie ma** w ofercie - odśwież cennik!', 'err'));
    return tickets.pokazFormularz(i, 'zakup', p);
  }
  if (akcja === 'szukajM') {
    const fraza = ui.wartosc(i, 'fraza');
    const skroty = { ets2: 'euro truck', ats: 'american truck', fs25: 'farming simulator 25', fs22: 'farming simulator 22', gta: 'grand theft', rdr2: 'red dead', cs2: 'counter' };
    const szukane = skroty[fraza.toLowerCase().replace(/\s+/g, '')] || fraza;
    const re = new RegExp(szukane.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '.*'), 'i');
    const wyniki = await Product.find({ guildId: i.guildId, active: true, name: re }).sort({ priceGr: -1 }).limit(25).lean();
    if (!wyniki.length) return i.reply(ui.notice(`Nie mamy jeszcze ${ui.code(fraza)} w ofercie! **Otwórz ticket** __Zakup Gierki__ i wpisz nazwę - **sprowadzimy ją** dla Ciebie.`, 'info', 'Wyszukiwarka'));
    if (wyniki.length === 1) return i.reply(await widokGierki(i.guildId, wyniki[0]));
    const promki = await promos.aktywne(i.guildId);
    return i.reply(
      ui.panel({
        title: 'Wyszukiwarka',
        blocks: [
          ui.quote(`**Wyniki** dla ${ui.code(fraza)}:`, e('search')),
          'sep',
          wyniki.slice(0, 15).map((p) => ui.li(`**${ui.tnij(p.name, 45)}** ${ui.code(ui.zl(promos.cenaZ(promki, p).priceGr))}`)).join('\n'),
          'sep',
          ui.cta('**Wybierz** gierkę z menu __**poniżej**__!'),
        ],
        rows: [ui.select('pr:gra:0', 'Wybierz Gierkę, Którą Chcesz Kupić...', wyniki.map((p) => ({ label: p.name, value: p.key })))],
        ephemeral: true,
        footer: 'Nasze Gierki',
      }),
    );
  }
  return null;
}

// ───────────── CENY ZE STEAMA ─────────────
async function odswiezCeny(guild, byId) {
  await zasiej(guild.id);
  const w = await steam.odswiez(guild.id);
  registry.refreshSoon(guild, 'products', 1000);
  await log(guild, 'ogolne', 'Ceny Ze Steama', [ui.row('Sprawdzone Gierki', ui.code(w.sprawdzone)), ui.row('Zmienione Ceny', ui.code(w.zmienione)), w.bezCeny.length ? ui.row('Bez Ceny Na Steamie', ui.code(ui.tnij(w.bezCeny.join(', '), 300))) : null, ui.row('Kto', byId ? `<@${byId}>` : ui.code('Automat'))]);
  return w;
}

async function tick(guild) {
  const co = config.shop.autoRefreshH;
  if (!co) return;
  const g = await Guild.findOne({ guildId: guild.id }, { lastSteamRefresh: 1 }).lean();
  if (!g || (g.lastSteamRefresh && g.lastSteamRefresh.getTime() + co * 60 * 60 * 1000 > Date.now())) return;
  await Guild.updateOne({ guildId: guild.id }, { lastSteamRefresh: new Date() }); // nawet przy błędzie – kolejna próba za X h, bez spamu
  await odswiezCeny(guild).catch((err) => console.error('⚠️ Ceny ze Steama:', err.message));
}

module.exports = { name: 'cennik', prefix: 'pr', handle, tick, zasiej, karta, strona, oferta, widokGierki, odswiezCeny, kategoria };
