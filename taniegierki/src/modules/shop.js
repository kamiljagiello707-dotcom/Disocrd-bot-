// 🎮 TanieGierki︲CENNIK GIER: panel z kategoriami → strony z kartami gier („[ 🕹️ ] × GTA V” + Cena Na Steamie / Nasza Cena /
// Oszczędzasz / Ilość + „Kliknij, aby zakupić!” → formularz ticketu z wpisaną grą), wyszukiwarka po nazwie.
// Ceny: startowo z src/data/gry.js (wgrywane do MongoDB), potem automatycznie odświeżane ze Steama co X h.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const gry = require('../data/gry.js');
const steam = require('../services/steam.js');
const tickets = require('./tickets.js');
const { Product, Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const NA_STRONE = Math.max(1, Math.min(6, config.shop.perPage || 5));
const kategoria = (id) => gry.categories.find((c) => c.id === id) || { id, name: id, emoji: 'game', type: 'Gra' };

// ───────────── startowy cennik (wgrywa tylko brakujące gry – zmian z panelu admina nie nadpisuje) ─────────────
const zasiane = new Set();
async function zasiej(guildId) {
  if (zasiane.has(guildId)) return;
  zasiane.add(guildId);
  await Product.bulkWrite(
    gry.products.map((p) => ({
      updateOne: {
        filter: { guildId, key: p.key },
        update: { $setOnInsert: { guildId, key: p.key, cat: p.cat, name: p.name, type: p.type || kategoria(p.cat).type, appId: p.appId, steamGr: p.steam ? Math.round(p.steam * 100) : null, priceGr: Math.round(p.price * 100), auto: Boolean(p.auto) } },
        upsert: true,
      },
    })),
    { ordered: false },
  ).catch((err) => {
    zasiane.delete(guildId);
    throw err;
  });
}

// ───────────── PANEL ─────────────
async function panelSklepu(guild) {
  await zasiej(guild.id);
  const tx = config.texts.products;
  const g = await Guild.findOne({ guildId: guild.id }, { shopClosed: 1, lastSteamRefresh: 1 }).lean();
  const staty = await Product.aggregate([{ $match: { guildId: guild.id, active: true } }, { $group: { _id: '$cat', n: { $sum: 1 }, od: { $min: '$priceGr' } } }]);
  const wg = new Map(staty.map((s) => [s._id, s]));
  const wszystkie = staty.reduce((a, s) => a + s.n, 0);
  const od = staty.length ? Math.min(...staty.map((s) => s.od)) : 0;
  const opcje = gry.categories.filter((c) => wg.get(c.id)).map((c) => ({ label: c.name, value: c.id, emoji: e(c.emoji), description: `${ui.odm(wg.get(c.id).n, 'pozycja', 'pozycje', 'pozycji')} • od ${ui.zl(wg.get(c.id).od)}` }));
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.quote(tx.body, e('game')),
        '',
        ui.row('Gier W Ofercie', ui.code(wszystkie)),
        ui.row('Ceny Już Od', ui.code(ui.zl(od))),
        ui.row('Ceny Ze Steama', g?.lastSteamRefresh ? `${ui.code('aktualne')} ${ui.ts(g.lastSteamRefresh)}` : ui.code('startowe')),
        g?.shopClosed ? `\n${ui.quote('Sklep jest **chwilowo zamknięty** - zamówienia __wracają niedługo__!', e('lock'))}` : '',
        '',
        ui.cta(tx.cta),
      ].join('\n'),
    ],
    rows: [ui.select('pr:kat', tx.placeholder, opcje), ui.buttons(ui.button('pr:szukaj', 'Wyszukaj Grę', e('search')))],
    banner: 'produkty',
    footer: 'Nasze Gry',
  });
}
registry.register('products', panelSklepu);

// karta jednej gry
function karta(p) {
  const kat = kategoria(p.cat);
  const zysk = p.steamGr && p.steamGr > p.priceGr ? Math.round((1 - p.priceGr / p.steamGr) * 100) : 0;
  return [
    `### **[** ${e(kat.emoji)} **]** × **${p.name}**`,
    ui.row('Typ', ui.code(p.type || kat.type)),
    p.steamGr ? ui.row('Cena Na Steamie', ui.code(ui.zl(p.steamGr))) : null,
    ui.row('Nasza Cena', ui.code(ui.zl(p.priceGr))),
    zysk ? ui.row('Oszczędzasz', ui.code(`-${zysk}%`)) : null,
    ui.row('Ilość', ui.code(p.stock === null || p.stock === undefined ? 'Bez limitu' : p.stock > 0 ? `${p.stock} szt.` : 'Brak - wyprzedane')),
  ]
    .filter(Boolean)
    .join('\n');
}
const przyciskKup = (p) => ui.buttons(ui.button(`pr:kup:${p.key}`, p.stock === 0 ? 'Wyprzedane' : 'Kliknij, aby zakupić!', e('cart'), 'gray', p.stock === 0));

// strona kategorii (prywatnie)
async function strona(guildId, cat, nr) {
  const lista = await Product.find({ guildId, cat, active: true }).sort({ priceGr: -1 }).lean();
  const stron = Math.max(1, Math.ceil(lista.length / NA_STRONE));
  const s = Math.max(0, Math.min(nr, stron - 1));
  const kat = kategoria(cat);
  const bloki = [ui.quote(`${kat.description || 'Wybierz grę i lecimy!'} **Kliknij** przycisk __pod grą__, żeby ją **zamówić**.`, e(kat.emoji))];
  for (const p of lista.slice(s * NA_STRONE, (s + 1) * NA_STRONE)) bloki.push('sep', karta(p), { row: przyciskKup(p) });
  if (!lista.length) bloki.push(ui.quote('**Pusto!** Ta kategoria czeka na __restock__.', e('box')));
  return ui.panel({
    title: kat.name.replace(/[•·]/g, '×'),
    blocks: bloki,
    rows:
      stron > 1
        ? [
            ui.buttons(
              ui.button(`pr:str:${cat}:${s - 1}:p`, 'Poprzednia', e('arrow'), 'gray', s === 0),
              ui.button('pr:nic', `Strona ${s + 1}/${stron}`, e('list'), 'gray', true),
              ui.button(`pr:str:${cat}:${s + 1}:n`, 'Następna', e('arrow'), 'gray', s >= stron - 1),
            ),
          ]
        : [],
    ephemeral: true,
    footer: 'Nasze Gry',
  });
}

// ───────────── PRZYCISKI I MENU ─────────────
async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (akcja === 'kat') {
    await i.reply(await strona(i.guildId, i.values[0], 0));
    return registry.reset(i, 'products');
  }
  if (akcja === 'str') return i.update(ui.forEdit(await strona(i.guildId, a1, Number(a2) || 0)));
  if (akcja === 'kup') {
    const p = await Product.findOne({ guildId: i.guildId, key: a1, active: true }).lean();
    if (!p) return i.reply(ui.notice('Tej gry **już nie ma** w ofercie - odśwież cennik!', 'err'));
    return tickets.pokazFormularz(i, 'zakup', p);
  }
  if (akcja === 'szukaj') return i.showModal(ui.modal('pr:szukajM', 'Wyszukaj Grę', [{ id: 'fraza', label: 'Nazwa gry', placeholder: 'np. GTA, Red Dead, Minecraft...', min: 2, max: 60 }]));
  if (akcja === 'szukajM') {
    const fraza = ui.wartosc(i, 'fraza');
    const re = new RegExp(fraza.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '.*'), 'i');
    const wyniki = await Product.find({ guildId: i.guildId, active: true, name: re }).sort({ priceGr: -1 }).limit(NA_STRONE).lean();
    if (!wyniki.length)
      return i.reply(ui.notice(`Nie mamy jeszcze ${ui.code(fraza)} w cenniku! **Otwórz ticket** __Zakup Gry__ i wpisz nazwę - **sprowadzimy ją** dla Ciebie.`, 'info', 'Wyszukiwarka'));
    const bloki = [ui.quote(`**Wyniki** dla ${ui.code(fraza)} - kliknij __pod grą__, żeby **zamówić**!`, e('search'))];
    for (const p of wyniki) bloki.push('sep', karta(p), { row: przyciskKup(p) });
    return i.reply(ui.panel({ title: 'Wyszukiwarka', blocks: bloki, ephemeral: true, footer: 'Nasze Gry' }));
  }
  return null;
}

// ───────────── CENY ZE STEAMA ─────────────
async function odswiezCeny(guild, byId) {
  await zasiej(guild.id);
  const w = await steam.odswiez(guild.id);
  registry.refreshSoon(guild, 'products', 1000);
  await log(guild, 'ogolne', 'Ceny Ze Steama', [ui.row('Sprawdzone Gry', ui.code(w.sprawdzone)), ui.row('Zmienione Ceny', ui.code(w.zmienione)), w.bezCeny.length ? ui.row('Bez Ceny Na Steamie', ui.code(ui.tnij(w.bezCeny.join(', '), 300))) : null, ui.row('Kto', byId ? `<@${byId}>` : ui.code('Automat'))]);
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

module.exports = { name: 'cennik', prefix: 'pr', handle, tick, zasiej, karta, strona, odswiezCeny, kategoria };
