// 🔮 WizardShop︲RESTOCK (#restock): produkt znowu jest → ogłoszenie z pingiem, ceną i przyciskiem „zakupić” od razu pod nim.
// Leci samo, gdy właściciel przełączy produkt na „Dostępny”; ręcznie wrzuca je /restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const pingi = require('./pings.js');
const { log } = require('../logs.js');

const { e } = ui;
const PRZERWA = 5 * 60 * 1000; // ten sam produkt nie pinguje częściej
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const ostatnio = new Map(); // guildId:produkt → kiedy poszło ogłoszenie

async function karta(guild, p, dopisek) {
  const { top, mentions } = pingi.naGore(guild.id, 'pingRestock');
  const { gr } = await katalog.cena(guild.id, p);
  return ui.panel({
    title: 'Restock',
    blocks: [
      ui.zaczepka({ body: '**Czekasz** na ten __produkt__? **Wleciał** właśnie do __sklepu__!', cta: '**Kliknij** przycisk **__poniżej__**, zanim znowu __zniknie__!' }, 'restock',
        ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)), ui.row('Cena', ui.code(ui.zl(gr)), e('pieniadze')), dopisek ? ui.row('Info', ui.code(dopisek), e('info')) : null),
    ],
    rows: [ui.buttons(ui.button(`np:kup:${p.key}`, config.texts.products.buy, e('koszyk')), top ? pingi.przycisk('pingRestock') : null)],
    banner: 'restock',
    footer: 'Restock',
    top,
    mentions,
  });
}

// → kanał z ogłoszeniem albo null (brak kanału / dopiero co było)
async function ogloszenie(guild, { key, byId, dopisek = '' }) {
  const id = ids.channelId(guild.id, 'restock');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const p = ch && (await katalog.produkt(guild.id, key));
  if (!p) return null;
  const klucz = `${guild.id}:${key}`;
  if (Date.now() - (ostatnio.get(klucz) || 0) < PRZERWA) return null;
  ostatnio.set(klucz, Date.now());
  const msg = await ch.send(await karta(guild, p, ui.clean(dopisek)));
  await log(guild, 'serwer', 'Restock', [ui.row('Produkt', ui.code(p.name), e(p.oferta.icon)), ui.row('Dodaje', `<@${byId}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))]);
  return ch;
}

// /restock: produkt z „Chwilowo Brak” wraca do sprzedaży i leci ogłoszenie
async function zKomendy(i) {
  if (!ids.isSeller(i.member)) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const odp = (tresc, rodzaj) => i.editReply(ui.forReply(ODP(tresc, rodzaj)));
  const wpis = i.options.getString('produkt');
  const p = (await katalog.produkt(i.guildId, wpis)) || (await katalog.szukaj(i.guildId, wpis))[0]; // podpowiedź z listy albo wpisana nazwa
  if (!p) return odp(config.texts.products.gone, 'err');
  if (!ids.channelId(i.guildId, 'restock')) return odp(config.texts.errors.notSetup, 'err');
  if (p.soldOut) await katalog.zmien(i.guildId, p.key, { soldOut: false });
  const ch = await ogloszenie(i.guild, { key: p.key, byId: i.user.id, dopisek: i.options.getString('info') || '' });
  return ch ? odp(`**Restock** jest już na <#${ch.id}>.`) : odp(`**Restock** ${ui.code(p.name)} dopiero co był. Spróbuj __za chwilę__.`, 'info');
}
// podpowiedzi przy pisaniu nazwy produktu (najpierw te, których brakuje)
async function podpowiedz(i) {
  const q = i.options.getFocused();
  const lista = q.trim() ? await katalog.szukaj(i.guildId, q) : (await katalog.produkty(i.guildId)).sort((a, b) => b.soldOut - a.soldOut);
  return i.respond(lista.slice(0, 25).map((p) => ({ name: ui.tnij(`${p.name}${p.soldOut ? ' (Brak)' : ''}`, 100), value: p.key })));
}

module.exports = { name: 'restock', ogloszenie, zKomendy, podpowiedz };
