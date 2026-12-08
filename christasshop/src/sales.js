// 🎄 ChristasShop ˈ SPRZEDAŻ W JEDNYM MIEJSCU – z tego liczą się: panel klienta, Nasza Kadra, statystyki, rozliczenia, dzienne LC i rangi.
// Źródła: zamówienia zrealizowane w ticketach (orders.done) + legit checki bez ticketu (sprzedaż poza botem).
// Legit check do ticketu nie liczy się drugi raz – oznacza tylko zamówienie jako „potwierdzone”.
const config = require('./config.js');
const db = require('./db.js');
const ids = require('./ids.js');
const ui = require('./style/ui.js');

const dzien = (unix) => new Date(unix * 1000).toLocaleDateString('sv-SE', { timeZone: config.timezone }); // RRRR-MM-DD
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// ───────────── lista wszystkich sprzedaży ─────────────
function lista() {
  const zam = db.load('orders').done || [];
  const lc = db.load('legit').entries || [];
  const potwierdzone = new Set(lc.filter((x) => x.ticketId).map((x) => x.ticketId));
  const out = zam.map((o) => ({ zrodlo: 'ticket', id: o.id, userId: o.userId, sellerId: o.by, produkt: o.produkt, ilosc: o.ilosc || 1, kwota: r2(o.pln), at: o.at, lc: potwierdzone.has(o.id) }));
  for (const x of lc) if (!x.ticketId) out.push({ zrodlo: 'lc', id: x.messageId, userId: x.userId, sellerId: x.sellerId, produkt: x.produkt, ilosc: x.ilosc || 1, kwota: r2(x.kwota), at: x.at, lc: true });
  return out.sort((a, b) => a.at - b.at);
}
const suma = (l) => r2(l.reduce((a, x) => a + (x.kwota || 0), 0));
const legitki = () => db.load('legit').entries || [];

// ───────────── klient ─────────────
function klient(uid) {
  const zakupy = lista().filter((x) => x.userId === uid);
  return { zakupy, zamowienia: zakupy.length, potwierdzone: legitki().filter((x) => x.userId === uid).length, suma: suma(zakupy) };
}
function topKlienci() {
  const m = {};
  for (const x of lista()) if (x.userId) m[x.userId] = r2((m[x.userId] || 0) + x.kwota);
  return Object.entries(m)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
}

// ───────────── sprzedawca ─────────────
function sprzedawca(uid, od = 0) {
  const sprzedaz = lista().filter((x) => x.sellerId === uid && x.at > od);
  const lc = legitki().filter((x) => x.sellerId === uid);
  const oceny = (db.load('tickets').ratings || []).filter((x) => x.staff === uid);
  return {
    sprzedaz,
    kasa: suma(sprzedaz),
    lc: lc.length,
    ostatnie: lc.slice(-5).reverse(),
    ocena: oceny.length ? oceny.reduce((a, x) => a + x.n, 0) / oceny.length : 0,
    oceny: oceny.length,
  };
}

// ───────────── dzień (dzienne LC, panel zarządzania) ─────────────
function dzienStat(klucz) {
  const lc = legitki().filter((x) => dzien(x.at) === klucz);
  const sp = lista().filter((x) => dzien(x.at) === klucz);
  const top = {};
  for (const x of lc) top[x.sellerId] = (top[x.sellerId] || 0) + 1;
  const najlepszy = Object.entries(top).sort((a, b) => b[1] - a[1])[0] || null;
  return { lc: lc.length, obrot: suma(sp), transakcje: sp.length, najlepszy };
}

// ───────────── statystyki sklepu ─────────────
function sklep() {
  const l = lista();
  const klienci = new Set([...l.map((x) => x.userId), ...legitki().map((x) => x.userId)].filter(Boolean));
  return { lc: db.load('legit').count || 0, wartosc: suma(l), klienci: klienci.size, najwieksza: l.reduce((a, x) => Math.max(a, x.kwota || 0), 0), transakcje: l.length };
}

// ───────────── rangi za wydatki ─────────────
const rangi = () => [...(config.ranks || [])].sort((a, b) => a.min - b.min);
const rangaDla = (kwota) => [...rangi()].reverse().find((r) => kwota >= r.min) || null;
const nastepna = (kwota) => rangi().find((r) => kwota < r.min) || null;
// nadaj klientowi właściwą rangę (najwyższą, jaką wbił) + rolę Klient • zwraca nową rangę, gdy wskoczył wyżej
async function syncRanks(guild, uid) {
  if (!guild || !uid) return null;
  const member = await guild.members.fetch(uid).catch(() => null);
  if (!member) return null;
  const { suma: wydal, zamowienia } = klient(uid);
  const cel = rangaDla(wydal);
  let awans = null;
  for (const r of rangi()) {
    const id = ids.roleId(r.key);
    if (!id) continue;
    const ma = member.roles.cache.has(id);
    if (cel?.key === r.key && !ma) {
      await member.roles.add(id, 'Ranga za wydatki').catch(() => {});
      awans = r;
    } else if (cel?.key !== r.key && ma) await member.roles.remove(id, 'Ranga za wydatki').catch(() => {});
  }
  const klientRola = ids.roleId('client');
  if (klientRola && zamowienia > 0 && !member.roles.cache.has(klientRola)) await member.roles.add(klientRola).catch(() => {});
  if (awans)
    await member
      .send(
        ui.panel({
          title: 'Nowa Ranga',
          blocks: [ui.quote(ui.e('rocket'), `**Level up!** Wbiłeś rangę **${awans.name}** - wydałeś u nas już ${ui.code(ui.kwota(wydal))}. Dzięki, że __jesteś z nami__!`)],
          footer: 'Nowa Ranga',
        }),
      )
      .catch(() => {});
  return awans;
}

// ───────────── przeniesienie danych klienta na nowe konto ─────────────
function przenies(stareId, noweId) {
  const zam = db.load('orders');
  let ile = 0;
  for (const o of zam.done || []) if (o.userId === stareId) (o.userId = noweId), (ile += 1);
  db.save('orders');
  const l = db.load('legit');
  for (const x of l.entries || []) if (x.userId === stareId) (x.userId = noweId), (ile += 1);
  db.save('legit');
  const k = db.load('clients');
  k.moved = [...(k.moved || []), { from: stareId, to: noweId, at: ui.now(), ile }].slice(-500);
  db.save('clients');
  return ile;
}

module.exports = { dzien, r2, lista, suma, klient, topKlienci, sprzedawca, dzienStat, sklep, rangi, rangaDla, nastepna, syncRanks, przenies };
