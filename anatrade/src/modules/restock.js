// 💧 Anatrade™︲RESTOCK (#restock): kaska znowu jest na trybie → lekkie ogłoszenie bez ramki: kto dodał, ping, tryb z kursem i dwa przyciski
// („Złóż Zamówienie” otwiera formularz z wybranym trybem, „Otrzymuj Pingi” włącza albo wyłącza ping „Restock”).
// Leci samo, gdy właściciel przełączy cennik na „Kaska Dostępna”; ręcznie: Panel Admina → Restock albo /restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const cennik = require('./cennik.js');
const kasa = require('../services/kasa.js');
const pingi = require('./pings.js');
const { log } = require('../logs.js');

const { e } = ui;
const PRZERWA = 5 * 60 * 1000; // ten sam cennik nie pinguje częściej
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const ostatnio = new Map(); // guildId:cennik → kiedy poszło ogłoszenie

function karta(guild, p, dopisek, osoba) {
  const kurs = p.kind === 'kurs';
  const cena = kurs ? `${ui.code(kasa.pelna(kasa.progi(p)[0].kurs))} za ${ui.code(kasa.pln(100))}` : `od ${ui.code(ui.zl(Math.min(...p.items.map((x) => x.priceGr))))}`;
  const { top, mentions } = pingi.naGore(guild.id, 'pingRestock');
  return ui.panel({
    title: 'Restock',
    frame: false,
    blocks: [
      [ui.row('Utworzył', `<@${osoba.id}> | ${ui.code(osoba.username)}`, e('osoba')), top ? ui.row('Ping', top, e('dzwonek')) : null].filter(Boolean).join('\n'),
      `**${p.name}** znowu __w sprzedaży__ - ${cena}!${dopisek ? `\n${ui.clean(dopisek)}` : ''}`,
    ],
    rows: ui.stack(ui.button(kurs ? `zk:fix:${p.key}:::` : 'zk:cfg', 'Złóż Zamówienie', e('koszyk')), top ? pingi.przycisk('pingRestock') : null),
    footer: 'Restock',
    mentions,
  });
}

// → kanał z ogłoszeniem albo null (brak kanału / dopiero co było)
async function ogloszenie(guild, { cennik: wpis, byId, dopisek = '' }) {
  const id = ids.channelId(guild.id, 'restock');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const p = ch && (await cennik.aktualny(guild.id, wpis.key));
  if (!p || !(p.kind === 'kurs' ? p.tiers.length : p.items.length)) return null;
  const klucz = `${guild.id}:${p.key}`;
  if (Date.now() - (ostatnio.get(klucz) || 0) < PRZERWA) return null;
  ostatnio.set(klucz, Date.now());
  const osoba = await guild.client.users.fetch(byId);
  const msg = await ch.send(karta(guild, p, dopisek, osoba));
  await log(guild, 'ogolne', 'Restock', [ui.row('Cennik', ui.code(p.name), e(p.icon)), ui.row('Dodaje', `<@${byId}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))]);
  return ch;
}

// ręcznie: cennik oznaczony „Brak Kaski” wraca do sprzedaży i leci ogłoszenie → gotowa odpowiedź
async function wyslij(guild, key, dopisek, byId) {
  const p = await cennik.jeden(guild.id, key);
  if (!p) return ODP('**Tego cennika** już __nie ma__.', 'err');
  if (!ids.channelId(guild.id, 'restock')) return ODP(config.texts.errors.notSetup, 'err');
  if (p.soldOut) await cennik.zmien(guild, p, { soldOut: false }, byId, { restock: false });
  const ch = await ogloszenie(guild, { cennik: p, byId, dopisek });
  return ch ? ODP(`**Restock** jest już na <#${ch.id}>.`) : ODP(`**Restock** ${ui.code(p.name)} dopiero co był. Spróbuj __za chwilę__.`, 'info');
}
async function okienko(i) {
  const lista = await cennik.lista(i.guildId);
  if (!lista.length) return i.reply(ODP('**Nie ma** żadnego __cennika__.', 'err'));
  return i.showModal(
    ui.modal('rs:newM', 'Restock', [
      { id: 'key', label: 'Co Wróciło?', type: 'select', placeholder: 'Wybierz cennik...', options: lista.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) })) },
      { id: 'info', label: 'Dopisek (Opcjonalnie)', placeholder: 'np. Wpadło 15 000 000$', required: false, max: 150 },
    ]),
  );
}
async function handle(i) {
  if (i.customId !== 'rs:newM') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forEdit(await wyslij(i.guild, ui.wartosc(i, 'key'), ui.wartosc(i, 'info'), i.user.id)));
}

module.exports = { name: 'restock', prefix: 'rs', handle, ogloszenie, wyslij, okienko };
