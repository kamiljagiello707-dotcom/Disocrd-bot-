// 🌴 BeachShop︲RESTOCK (#restock): wyprzedany produkt znowu ma sztuki → ogłoszenie z pingiem, ceną i przyciskiem „Złóż Zamówienie”.
// Leci samo po zmianie sztuk w Panelu Ownera, a ręcznie wrzuca je /restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const pingi = require('./pings.js');
const powiadom = require('./powiadom.js');
const promocje = require('../services/promocje.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.restock;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

async function karta(guild, p, dopisek) {
  const { top, mentions } = pingi.naGore(guild.id, 'pingRestock');
  const zostalo = katalog.wolne(p, await katalog.zajete(guild.id));
  const { promo, gr } = await promocje.wycen(guild.id, p);
  const { zawiera } = katalog.opis(p.info, p.name);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'restock', {
      tytul: TX.info, ikona: 'koszyk', znak: 'pudelko', wiersze: [
        ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)),
        ui.row('Cena', promo ? `${ui.code(ui.zl(gr))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~` : ui.code(ui.zl(gr)), e('pieniadze')),
        zawiera ? ui.row('Zawiera', ui.pigulki(zawiera), e('info')) : null,
        Number.isFinite(zostalo) ? ui.row('Sztuki', ui.code(zostalo), e('metka')) : null,
        dopisek ? ui.row('Info', ui.code(dopisek), e('czat')) : null,
      ],
    }),
    rows: [ui.buttons(ui.button(`np:kup:${p.key}`, TX.button, e('koszyk')), top ? pingi.przycisk('pingRestock', TX.pings) : null)],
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
  const powiadomione = await powiadom.rozeslij(guild, p, msg.url).catch((err) => (console.error('⚠️ Powiadom Mnie:', err.message), 0));
  await log(guild, 'serwer', TX.title, [ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)), ui.row('Dodaje', byId ? `<@${byId}>` : ui.code('System'), e('korona')), powiadomione ? ui.row('Powiadomienia Na PV', ui.code(powiadomione), e('dzwonek')) : null, ui.row('Wiadomość', msg.url, e('link'))]);
}
// co właśnie dojechało → ogłoszenie (co minutę i od razu po zmianie w Panelu Ownera)
async function sprawdz(guild) {
  const klucze = await katalog.sprawdzDostawy(guild.id);
  const ch = klucze.length ? await kanal(guild) : null;
  if (!ch) return;
  for (const key of klucze) {
    const p = await katalog.produkt(guild.id, key);
    if (p) await ogloszenie(guild, ch, p);
  }
}

// /restock produkt [sztuki] [info]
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
  const sztuki = i.options.getInteger('sztuki');
  const nowy = { ...p, stock: sztuki ?? p.stock };
  if (!katalog.wolne(nowy, await katalog.zajete(i.guildId))) return odp('**Nie ma** ani jednej wolnej __sztuki__. Dopisz w komendzie, ile **sztuk** doszło.', 'err');
  // „ostatni restock” zapisany od razu, więc automat nie wrzuci drugiego ogłoszenia
  await katalog.zmien(i.guildId, p.key, { stock: nowy.stock, soldOutAt: null, restockAt: new Date() });
  if (p.stock !== nowy.stock) registry.refreshSoon(i.guild, 'products', 1000);
  await ogloszenie(i.guild, ch, nowy, { byId: i.user.id, dopisek: i.options.getString('info') || '' });
  return odp(`**Restock** jest już na <#${ch.id}>!`);
}
// podpowiedzi przy pisaniu nazwy produktu (najpierw wyprzedane)
async function podpowiedz(i) {
  const q = i.options.getFocused();
  const z = await katalog.zajete(i.guildId);
  const pelny = (p) => !katalog.wolne(p, z);
  const lista = q.trim() ? await katalog.szukaj(i.guildId, q) : (await katalog.produkty(i.guildId)).sort((a, b) => pelny(b) - pelny(a));
  return i.respond(lista.slice(0, 25).map((p) => ({ name: ui.tnij(`${p.name}${pelny(p) ? ` (${config.texts.products.sold})` : ''}`, 100), value: p.key })));
}

module.exports = { name: 'restock', tick: sprawdz, sprawdz, zKomendy, podpowiedz };
