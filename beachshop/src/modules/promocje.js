// 🌴 BeachShop︲PROMOCJE (#promocje): Panel Ownera → Promocje → co, ile % i na jak długo. Bot sam przelicza ceny, wrzuca ogłoszenie z pingiem
// i nowymi cenami, a po czasie przerabia je na „Promocja Zakończona”. Liczenie cen: services/promocje.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const katalog = require('../services/katalog.js');
const promocje = require('../services/promocje.js');
const pingi = require('./pings.js');
const team = require('./team.js');
const { Promo } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const P = config.promo;
const TX = config.texts.promo;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const WSZYSTKO = '*'; // cała oferta
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);
const naCo = (x) => x.itemName || TX.all;
const zKluczem = async (guildId, key) => (key === WSZYSTKO ? { key: '', name: TX.all, icon: 'koszyk', kind: '' } : katalog.jeden(guildId, key));

// ───────────── KARTA ─────────────
// kilka produktów z nową i starą ceną (najtańsze z różnych ofert, żeby każdy zobaczył coś dla siebie)
async function przyklady(guildId, x) {
  const lista = (await katalog.produkty(guildId)).filter((p) => p.stock !== 0 && promocje.dla([x], p)).sort((a, b) => a.priceGr - b.priceGr);
  const wybrane = [];
  for (const p of lista) if (!wybrane.some((y) => y.parent === p.parent)) wybrane.push(p);
  return [...wybrane, ...lista.filter((p) => !wybrane.includes(p))].slice(0, P.examples).map((p) => ui.linia(e(p.oferta.icon), `**${ui.doslownie(p.name)}** - ${ui.code(ui.zl(promocje.cena(p, x)))} zamiast ~~${ui.code(ui.zl(p.priceGr))}~~`));
}
// przycisk „Zobacz Ofertę” otwiera dokładnie to, co jest w promocji
async function przyciskOferty(guildId, x) {
  const co = x.itemKey && (await katalog.jeden(guildId, x.itemKey));
  const id = !co ? 'np:start' : co.kind === 'kategoria' ? `np:wroc:${co.key}` : co.kind === 'oferta' ? `np:str:${co.key}:0` : `np:kup:${co.key}`;
  return ui.button(id, co?.kind === 'produkt' ? config.texts.products.buy : TX.show, e('koszyk'));
}
async function karta(guild, x) {
  const koniec = x.status === 'ended';
  const dane = [
    ui.row('Co', ui.code(naCo(x)), e('metka')),
    ui.row('Zniżka', ui.code(`-${x.pct}%`), e('procent')),
    ui.linia(e('zegar'), `**Koniec:** ${ui.ts(x.endAt, 'f')} (${ui.ts(x.endAt)})`),
  ];
  if (koniec) return ui.panel({ title: TX.ended, blocks: [[ui.quote(TX.endedBody, e('info')), '', ...dane].join('\n')], banner: 'promo', footer: TX.title });
  const ceny = await przyklady(guild.id, x);
  return ui.panel({
    title: x.name,
    blocks: [
      ...ui.uklad({ body: TX.body, cta: ceny.length ? '' : TX.cta }, 'procent', { tytul: TX.what, wiersze: dane }),
      ...(ceny.length ? ['sep', [ui.sekcja(e('pieniadze'), `${TX.prices}:`), ...ceny, '', ui.cta(TX.cta)].join('\n')] : []),
    ],
    rows: [ui.buttons(await przyciskOferty(guild.id, x), ids.roleId(guild.id, 'pingNews') ? pingi.przycisk('pingNews', config.texts.restock.pings) : null)],
    banner: 'promo',
    footer: TX.title,
    ...pingi.naGore(guild.id, 'pingNews'),
  });
}
const kanal = async (guild) => {
  const id = ids.channelId(guild.id, 'deals') || ids.channelId(guild.id, 'news');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};
const odswiezOferte = (guild) => ['products', 'owner'].forEach((k) => registry.refreshSoon(guild, k, 1000));

// ───────────── START I KONIEC ─────────────
// → { x } albo { stop: dlaczego nie }
async function start(guild, key, { name, pct, czas }, user) {
  const co = await zKluczem(guild.id, key);
  if (!co) return { stop: config.texts.products.gone };
  const ile = Number(String(pct).replace('%', '').trim());
  if (!Number.isInteger(ile) || ile < 1 || ile > P.maxPct) return { stop: `**Zniżkę** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(P.maxPct)}.` };
  const ms = ui.czas(czas);
  if (!ms) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (ms < P.minMinutes * MIN || ms > P.maxDays * DZIEN) return { stop: `**Promocja** może trwać od ${ui.code(`${P.minMinutes} min`)} do ${ui.code(ui.odm(P.maxDays, 'dnia', 'dni', 'dni'))}.` };
  const ch = await kanal(guild);
  if (!ch) return { stop: config.texts.errors.notSetup };
  await zakonczStare(guild); // ta, która właśnie minęła, nie blokuje nowej
  const x = await Promo.create({ guildId: guild.id, code: ui.kodDuzy(6), name: ui.clean(name).slice(0, 60) || TX.title, itemKey: co.key, itemName: co.name === TX.all ? '' : co.name.slice(0, 100), pct: ile, endAt: new Date(Date.now() + ms), channelId: ch.id, createdBy: user.id }).catch((err) => {
    if (err.code === 11000) return null;
    throw err;
  });
  if (!x) return { stop: TX.double };
  promocje.zapomnij(guild.id);
  try {
    x.messageId = (await ch.send(await karta(guild, x))).id;
    await x.save();
  } catch (err) {
    await Promo.deleteOne({ _id: x._id }); // bez ogłoszenia nikt by o niej nie wiedział
    promocje.zapomnij(guild.id);
    throw err;
  }
  odswiezOferte(guild);
  const wiersze = [ui.row('Co', ui.code(naCo(x)), e('metka')), ui.row('Zniżka', ui.code(`-${x.pct}%`), e('procent')), ui.row('Koniec', ui.ts(x.endAt, 'f'), e('zegar')), ui.row('Dodaje', `<@${user.id}>`, e('korona'))];
  await team.karta(guild, 'changes', { tytul: 'Nowa Promocja', wiersze });
  await log(guild, 'serwer', 'Nowa Promocja', wiersze, { user });
  return { x };
}
// koniec (po czasie albo ręcznie): ceny wracają od razu, a karta na kanale robi się „Promocja Zakończona”
async function zakoncz(guild, code, byId) {
  const x = await Promo.findOneAndUpdate({ guildId: guild.id, code, status: 'active' }, { status: 'ended', ...(byId ? { endAt: new Date() } : {}) }, { returnDocument: 'after' }).lean();
  promocje.zapomnij(guild.id);
  if (!x) return null;
  odswiezOferte(guild);
  await zamknijKarte(guild, x);
  await log(guild, 'serwer', TX.ended, [ui.row('Co', ui.code(naCo(x)), e('metka')), ui.row('Zniżka', ui.code(`-${x.pct}%`), e('procent')), byId ? ui.row('Kończy', `<@${byId}>`, e('korona')) : null]);
  return x;
}
async function zamknijKarte(guild, x) {
  const ch = x.channelId && (await guild.channels.fetch(x.channelId).catch((err) => (err.code === 10003 ? null : Promise.reject(err))));
  const msg = ch && x.messageId && (await ch.messages.fetch(x.messageId).catch((err) => (err.code === 10008 ? null : Promise.reject(err))));
  if (msg) await ui.edytuj(msg, await karta(guild, x));
  await Promo.updateOne({ _id: x._id }, { closed: true });
}
// po czasie (także gdy bot był wtedy wyłączony) i karty, których koniec przerwał restart
async function zakonczStare(guild) {
  const lista = await Promo.find({ guildId: guild.id, closed: false, $or: [{ status: 'active', endAt: { $lte: new Date() } }, { status: 'ended' }] }).limit(5).lean();
  for (const x of lista) await (x.status === 'active' ? zakoncz(guild, x.code) : zamknijKarte(guild, x)).catch((err) => console.error('⚠️ Promocja:', err.message));
}

// ───────────── PANEL OWNERA → PROMOCJE ─────────────
const karteczka = (blocks, rows) => ui.panel({ title: TX.title, blocks, rows, ephemeral: true, footer: config.texts.owner.title });
async function widok(guildId) {
  const lista = await promocje.aktywne(guildId);
  return karteczka(
    [lista.length ? lista.map((x) => ui.linia(e('procent'), `**${naCo(x)}** - ${ui.code(`-${x.pct}%`)}, koniec ${ui.ts(x.endAt)}`)).join('\n') : ui.quote(TX.empty, e('info'))],
    [lista.length ? ui.select('pm:end', 'Zakończ Promocję Teraz!', lista.map((x) => ({ label: `${naCo(x)} (-${x.pct}%)`, value: x.code }))) : null, ui.buttons(ui.button('pm:new', 'Nowa Promocja', e('plus')))],
  );
}
const powrot = () => ui.button('pm:start', 'Wstecz', e('powrot'));
const opcja = (x) => ({ label: x.name, value: x.key, emoji: e(x.icon) });
// co ma być tańsze: wszystko albo kategoria → w niej cała kategoria albo jedna oferta
const widokCo = async (guildId) =>
  karteczka([ui.zaczepka({ body: '**Co** ma być teraz __tańsze__?', cta: '**Wybierz** z listy **__poniżej__**!' }, 'metka')], [ui.select('pm:kat', 'Wybierz, Co Ma Być Tańsze!', [{ label: TX.all, value: WSZYSTKO, emoji: e('koszyk') }, ...(await katalog.kategorie(guildId)).slice(0, 24).map(opcja)]), ui.buttons(powrot())]);
const widokOfert = async (guildId, k) =>
  karteczka([ui.zaczepka({ body: `**Cała** kategoria __${k.name}__ czy tylko **jedna oferta**?`, cta: '**Wybierz** z listy **__poniżej__**!' }, 'metka')], [ui.select('pm:of', 'Wybierz, Co Ma Być Tańsze!', [{ label: `Cała Kategoria ${k.name}`, value: k.key, emoji: e(k.icon) }, ...(await katalog.dzieci(guildId, k.key)).slice(0, 24).map(opcja)]), ui.buttons(powrot())]);
const okienko = (key, co) =>
  ui.modal(`pm:form:${key}`, `Promocja: ${co.name}`, [
    { id: 'name', label: 'Nazwa Promocji', placeholder: 'np. Weekend Na Plaży', value: TX.title, max: 60 },
    { id: 'pct', label: 'Zniżka (%)', placeholder: 'np. 20', max: 3 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', max: 12 },
  ]);

async function handle(i) {
  const [, akcja, key] = i.customId.split(':');
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'start') return i.update(ui.forEdit(await widok(i.guildId)));
  if (akcja === 'new') return i.update(ui.forEdit(await widokCo(i.guildId)));
  if (akcja === 'kat' || akcja === 'of') {
    const co = await zKluczem(i.guildId, i.values[0]);
    if (!co) return i.update(ui.forEdit(ODP(config.texts.products.gone, 'err')));
    if (akcja === 'kat' && co.kind === 'kategoria' && (await katalog.dzieci(i.guildId, co.key)).length > 1) return i.update(ui.forEdit(await widokOfert(i.guildId, co)));
    return i.showModal(okienko(i.values[0], co));
  }
  if (akcja === 'form') {
    await i.deferUpdate();
    const w = await start(i.guild, key, { name: ui.wartosc(i, 'name'), pct: ui.wartosc(i, 'pct'), czas: ui.wartosc(i, 'czas') }, i.user);
    if (w.stop) return i.followUp(ODP(w.stop, 'err'));
    await i.editReply(ui.forEdit(await widok(i.guildId)));
    return i.followUp(ODP(`**Promocja** jest już na <#${w.x.channelId}>!`));
  }
  if (akcja === 'end') {
    await i.deferUpdate();
    const x = await zakoncz(i.guild, i.values[0], i.user.id);
    await i.editReply(ui.forEdit(await widok(i.guildId)));
    return i.followUp(x ? ODP('**Promocja** zakończona, a __ceny__ wróciły do **normy**.') : ODP('Ta **promocja** już się __skończyła__.', 'info'));
  }
  return null;
}

module.exports = { name: 'promocje', prefix: 'pm', handle, tick: zakonczStare, widok };
