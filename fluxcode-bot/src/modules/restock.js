// 🤖 FluxCode︲RESTOCK (#restock): zajęty do pełna produkt znowu ma wolne miejsce → ogłoszenie z pingiem, ceną i przyciskiem „Zamów”.
// Leci samo (projekt oddany, ticket zamknięty albo zmiana w Panelu Ownera), a ręcznie wrzuca je /restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const pingi = require('./pings.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.restock;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

async function karta(guild, p, dopisek) {
  const { top, mentions } = pingi.naGore(guild.id, 'pingRestock');
  const zostalo = katalog.wolne(p, await katalog.zajete(guild.id));
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.zaczepka(TX, 'restock',
        [
          ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)),
          ui.row('Cena', ui.code(katalog.cena(p.priceGr)), e('pieniadze')),
          Number.isFinite(zostalo) ? ui.row('Wolne Miejsca', ui.code(zostalo), e('ticket')) : null,
          dopisek ? ui.row('Info', ui.code(dopisek), e('info')) : null,
        ].filter(Boolean).join('\n')),
    ],
    rows: [ui.buttons(ui.button(`np:kup:${p.key}`, config.texts.products.buy, e('koszyk')), top ? pingi.przycisk('pingRestock') : null)],
    banner: 'restock',
    footer: TX.title,
    top,
    mentions,
  });
}
const kanal = async (guild) => {
  const id = ids.channelId(guild.id, 'restock');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};
async function ogloszenie(guild, ch, p, { byId, dopisek = '' } = {}) {
  const msg = await ch.send(await karta(guild, p, ui.clean(dopisek)));
  await log(guild, 'serwer', TX.title, [ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)), ui.row('Dodaje', byId ? `<@${byId}>` : ui.code('System'), e('korona')), ui.row('Wiadomość', msg.url, e('link'))]);
}
// gdzie właśnie zwolniło się miejsce → ogłoszenie (co minutę i od razu po zmianie w Panelu Ownera)
async function sprawdz(guild) {
  const klucze = await katalog.sprawdzMiejsca(guild.id);
  const ch = klucze.length ? await kanal(guild) : null;
  if (!ch) return;
  for (const key of klucze) {
    const p = await katalog.produkt(guild.id, key);
    if (p) await ogloszenie(guild, ch, p);
  }
}

// /restock produkt [miejsca] [info]
async function zKomendy(i) {
  if (!ids.isSeller(i.member)) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const odp = (tresc, rodzaj) => i.editReply(ui.forReply(ODP(tresc, rodzaj)));
  const wpis = i.options.getString('produkt');
  const p = (await katalog.produkt(i.guildId, wpis)) || (await katalog.szukaj(i.guildId, wpis))[0]; // podpowiedź z listy albo wpisana nazwa
  if (!p) return odp(config.texts.products.gone, 'err');
  const ch = await kanal(i.guild);
  if (!ch) return odp(config.texts.errors.notSetup, 'err');
  const czeka = p.restockAt ? p.restockAt.getTime() + config.restock.cooldownMin * 60 * 1000 : 0;
  if (czeka > Date.now()) return odp(ui.fill(config.texts.errors.cooldown, { when: ui.ts(czeka / 1000) }), 'err');
  const miejsca = i.options.getInteger('miejsca');
  const nowy = { ...p, stock: miejsca ?? p.stock };
  if (!katalog.wolne(nowy, await katalog.zajete(i.guildId))) return odp('**Wszystkie** miejsca są __zajęte__. Dopisz w komendzie, ile **miejsc** ma teraz być.', 'err');
  // „ostatni restock” zapisany od razu, więc automat nie wrzuci drugiego ogłoszenia
  await katalog.zmien(i.guildId, p.key, { stock: nowy.stock, fullAt: null, restockAt: new Date() });
  if (p.stock !== nowy.stock) registry.refreshSoon(i.guild, 'products', 1000);
  await ogloszenie(i.guild, ch, nowy, { byId: i.user.id, dopisek: i.options.getString('info') || '' });
  return odp(`**Restock** jest już na <#${ch.id}>!`);
}
// podpowiedzi przy pisaniu nazwy produktu (najpierw te, w których nie ma miejsc)
async function podpowiedz(i) {
  const q = i.options.getFocused();
  const z = await katalog.zajete(i.guildId);
  const pelny = (p) => !katalog.wolne(p, z);
  const lista = q.trim() ? await katalog.szukaj(i.guildId, q) : (await katalog.produkty(i.guildId)).sort((a, b) => pelny(b) - pelny(a));
  return i.respond(lista.slice(0, 25).map((p) => ({ name: ui.tnij(`${p.name}${pelny(p) ? ` (${config.texts.products.sold})` : ''}`, 100), value: p.key })));
}

module.exports = { name: 'restock', tick: sprawdz, sprawdz, zKomendy, podpowiedz };
