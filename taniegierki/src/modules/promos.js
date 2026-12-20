// 🎮 TanieGierki︲PROMOCJE: rabat % na cały sklep, kategorię albo jedną gierkę – start i koniec o czasie (liczone od dat w bazie,
// więc po restarcie wszystko wraca). Ogłoszenie z pingiem „Promocje” na #promocje, po końcu karta zmienia się na „ZAKOŃCZONA”.
// Ceny w cenniku i w nowych ticketach przeliczają się same (cena()).
// KODY ZNIŻKOWE: klient wpisuje kod w formularzu zamówienia – jedna osoba = jedno użycie, limit użyć i data końca z bazy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const gry = require('../data/gry.js');
const { Promo, Product, DiscountCode } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const PR = config.promos;
const MIN = 60 * 1000;

// ───────────── ceny ─────────────
// aktywne promocje (pamięć na 30 s – cennik nie pyta bazy przy każdej karcie)
const pamiec = new Map();
async function aktywne(guildId) {
  const p = pamiec.get(guildId);
  if (p && p.at > Date.now() - 30 * 1000) return p.lista;
  const teraz = new Date();
  const lista = await Promo.find({ guildId, status: 'active', startAt: { $lte: teraz }, endAt: { $gt: teraz } }).lean();
  pamiec.set(guildId, { at: Date.now(), lista });
  return lista;
}
const wyczysc = (guildId) => pamiec.delete(guildId);

// najlepsza promocja dla gierki + cena po rabacie (zaokrąglona do ,99 w dół – nigdy drożej niż bez promki)
function cenaZ(lista, prod) {
  const pasuje = lista.filter((x) => x.scope === 'all' || (x.scope === 'cat' && x.target === prod.cat) || (x.scope === 'game' && x.target === prod.key));
  const best = pasuje.sort((a, b) => b.percent - a.percent)[0];
  if (!best) return { priceGr: prod.priceGr, pct: 0, promo: null };
  let gr = Math.round((prod.priceGr * (100 - best.percent)) / 100);
  if (PR.roundTo99) gr = Math.max(99, Math.floor(gr / 100) * 100 + 99);
  return { priceGr: Math.min(prod.priceGr, gr), pct: best.percent, promo: best };
}
const cena = async (guildId, prod) => cenaZ(await aktywne(guildId), prod);

// ───────────── KODY ZNIŻKOWE ─────────────
const KOD_RE = /^[A-Z0-9_-]{2,20}$/;
// rezerwuje jedno użycie kodu (atomowo – dwa tickety naraz nie przebiją limitu); { ok, code, pct } albo { ok:false, code, why }
async function uzyjKodu(guildId, userId, kod) {
  const code = String(kod || '').trim().toUpperCase();
  if (!KOD_RE.test(code)) return { ok: false, code: code.slice(0, 20) || '—', why: 'nieważny' };
  const teraz = new Date();
  const d = await DiscountCode.findOneAndUpdate(
    {
      guildId, code, active: true, usedBy: { $ne: userId },
      $and: [{ $or: [{ expiresAt: null }, { expiresAt: { $gt: teraz } }] }, { $or: [{ maxUses: 0 }, { $expr: { $lt: ['$uses', '$maxUses'] } }] }],
    },
    { $inc: { uses: 1 }, $push: { usedBy: userId } },
    { new: true },
  );
  if (d) return { ok: true, code, pct: d.percent };
  const jest = await DiscountCode.findOne({ guildId, code }).lean();
  const why = !jest || !jest.active ? 'nieważny' : jest.usedBy.includes(userId) ? 'już użyty' : jest.expiresAt && jest.expiresAt <= teraz ? 'wygasł' : 'wyczerpany';
  return { ok: false, code, why };
}
// oddaje użycie (ticket zamknięty bez zakupu, promka lepsza, zła metoda płatności)
const zwolnijKod = (guildId, userId, code) => DiscountCode.updateOne({ guildId, code, usedBy: userId }, { $inc: { uses: -1 }, $pull: { usedBy: userId } });
const kodOpis = (k) => `${ui.code(k.code)} ${ui.code(`-${k.percent}%`)} ${ui.code(k.maxUses ? `${k.uses}/${k.maxUses} użyć` : `${k.uses} użyć`)}${k.expiresAt ? ` koniec ${ui.ts(k.expiresAt)}` : ''}`;

// ───────────── KARTA PROMOCJI (#promocje) ─────────────
const zakresTxt = (p) => (p.scope === 'all' ? 'Cały Sklep' : p.targetName || p.target);
function karta(guild, p) {
  const koniec = p.status === 'ended';
  const rola = ids.roleId(guild.id, 'pingPromo');
  const przycisk =
    p.scope === 'game' ? ui.button(`pr:kup:${p.target}`, 'Kliknij, aby zakupić!', e('cart'), 'gray', koniec) : ui.button(`pm:zobacz:${p.code}`, 'Zobacz Gierki W Promce', e('game'), 'gray', koniec);
  return ui.panel({
    title: koniec ? 'Promocja Zakończona' : 'Promocja',
    blocks: [
      koniec
        ? ui.quote(`**Promka** na ${ui.code(zakresTxt(p))} __się skończyła__! Włącz ping **Promocje**, żeby nie przegapić __następnej__.`, e('time'))
        : ui.quote(`**Promka wjechała!** ${ui.code(`-${p.percent}%`)} na ${ui.code(zakresTxt(p))} - **łap gierki** taniej, __póki trwa__!`, e('gift')),
      'sep',
      [
        ui.row('Rabat', ui.code(`-${p.percent}%`)),
        ui.row('Na Co', ui.code(zakresTxt(p))),
        ui.row('Start', ui.ts(p.startAt, 'f')),
        ui.row(koniec ? 'Zakończona' : 'Koniec', koniec ? ui.ts(p.endAt, 'f') : `${ui.ts(p.endAt, 'f')} (${ui.ts(p.endAt)})`),
      ].join('\n'),
      'sep',
      ui.cta(koniec ? `**Zerknij** na ${ids.channelMention(guild.id, 'products', '#nasze-gierki')} - __ceny wróciły__ do normy.` : `**Kliknij** przycisk __**poniżej**__ - rabat **liczy się sam** w tickecie!`),
    ],
    rows: ui.stack(przycisk),
    banner: 'promocje',
    footer: 'Promocje',
    top: !koniec && rola ? `<@&${rola}>` : undefined,
    mentions: !koniec && rola ? { roles: [rola] } : { parse: [] },
  });
}

async function oglos(guild, p) {
  const id = ids.channelId(guild.id, 'promos');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  const msg = await ch.send(karta(guild, p)).catch((err) => console.error('⚠️ Promocja:', err.message));
  if (msg) await Promo.updateOne({ _id: p._id }, { channelId: ch.id, messageId: msg.id });
  return msg;
}
async function przemaluj(guild, p) {
  if (!p.channelId || !p.messageId) return;
  const ch = await guild.channels.fetch(p.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(karta(guild, p))).catch(() => {});
}

// ───────────── START / KONIEC ─────────────
async function wystartuj(guild, p) {
  const r = await Promo.findOneAndUpdate({ _id: p._id, status: 'scheduled' }, { status: 'active' }, { new: true });
  if (!r) return;
  wyczysc(guild.id);
  await oglos(guild, r);
  registry.refreshSoon(guild, 'products', 1500);
  await log(guild, 'finanse', 'Promocja Wystartowała', [ui.row('Rabat', ui.code(`-${r.percent}%`)), ui.row('Na Co', ui.code(zakresTxt(r))), ui.row('Koniec', ui.ts(r.endAt, 'f')), ui.row('Kod', ui.code(r.code))]);
}
async function zakoncz(guild, p, byId = null) {
  const r = await Promo.findOneAndUpdate({ _id: p._id, status: { $ne: 'ended' } }, { status: 'ended', endedBy: byId, endAt: byId ? new Date() : p.endAt }, { new: true });
  if (!r) return null;
  wyczysc(guild.id);
  await przemaluj(guild, r);
  registry.refreshSoon(guild, 'products', 1500);
  await log(guild, 'finanse', 'Promocja Zakończona', [ui.row('Rabat', ui.code(`-${r.percent}%`)), ui.row('Na Co', ui.code(zakresTxt(r))), ui.row('Zakończył', byId ? `<@${byId}>` : ui.code('Automat')), ui.row('Kod', ui.code(r.code))]);
  return r;
}

// ───────────── PANEL ADMINA → PROMOCJE ─────────────
async function widok(guild) {
  const lista = await Promo.find({ guildId: guild.id, status: { $ne: 'ended' } }).sort({ startAt: 1 }).limit(10).lean();
  const linie = lista.map((p) => ui.li(`${ui.code(`-${p.percent}%`)} ${ui.code(zakresTxt(p))} ${p.status === 'active' ? `koniec ${ui.ts(p.endAt)}` : `start ${ui.ts(p.startAt)}`}`));
  const kody = await DiscountCode.find({ guildId: guild.id, active: true }).sort({ createdAt: -1 }).limit(10).lean();
  return ui.panel({
    title: 'Promocje',
    blocks: [
      ui.quote(`**Odpal promkę** na cały sklep, __kategorię__ albo **jedną gierkę** - ceny i ogłoszenie **ogarną się same**!`, e('gift')),
      'sep',
      linie.length ? [ui.sekcja(e('list'), 'Aktywne I Zaplanowane:'), ...linie].join('\n') : ui.quote('**Brak** promocji - odpal __pierwszą__!', e('info')),
      'sep',
      kody.length ? [ui.sekcja(e('key'), 'Kody Zniżkowe:'), ...kody.map((k) => ui.li(kodOpis(k)))].join('\n') : ui.quote('**Brak** kodów zniżkowych - klient wpisze kod w __formularzu zamówienia__.', e('key')),
    ],
    rows: [
      ui.buttons(ui.button('pm:nowa', 'Nowa Promocja', e('plus')), ui.button('pm:kod', 'Nowy Kod Zniżkowy', e('key'))),
      lista.length ? ui.select('pm:koniec', 'Zakończ promocję wcześniej...', lista.map((p) => ({ label: `-${p.percent}% • ${zakresTxt(p)}`, value: p.code, plain: true }))) : null,
      kody.length ? ui.select('pm:usunKod', 'Usuń kod zniżkowy...', kody.map((k) => ({ label: `${k.code} • -${k.percent}%`, value: k.code, plain: true }))) : null,
    ],
    ephemeral: true,
    footer: 'Promocje',
  });
}

// „24h”, „3d”, „90m”, „2d 12h” → milisekundy
function czas(txt) {
  const s = String(txt || '').toLowerCase().replace(/\s+/g, '');
  if (/^\d+$/.test(s)) return Number(s) * 60 * MIN;
  let ms = 0;
  const re = /(\d+)(d|h|m|min)/g;
  let m;
  let dl = 0;
  while ((m = re.exec(s))) {
    ms += Number(m[1]) * { d: 24 * 60, h: 60, m: 1, min: 1 }[m[2]] * MIN;
    dl += m[0].length;
  }
  return dl === s.length && ms > 0 ? ms : null;
}

const modalNowa = () =>
  ui.modal('pm:nowaM', 'Nowa Promocja', [
    { id: 'procent', label: 'Rabat (%)', placeholder: `np. 20 (max ${PR.maxPercent})`, max: 2 },
    { id: 'zakres', label: 'Na Co', type: 'select', options: [{ label: 'Cały Sklep', value: 'all', emoji: e('cart') }, ...gry.categories.map((c) => ({ label: c.name, value: `cat:${c.id}`, emoji: e(c.emoji) })), { label: 'Jedna Gierka (Wpisz Niżej)', value: 'game', emoji: e('game') }].slice(0, 25) },
    { id: 'gierka', label: 'Gierka (Tylko Przy „Jedna Gierka”)', placeholder: 'np. Euro Truck Simulator 2', required: false, max: 90 },
    { id: 'start', label: 'Start Za (Minuty, 0 = Teraz)', value: '0', max: 5 },
    { id: 'czas', label: 'Czas Trwania', placeholder: 'np. 24h, 3d, 90m', value: '24h', max: 12 },
  ]);

const modalKod = () =>
  ui.modal('pm:kodM', 'Nowy Kod Zniżkowy', [
    { id: 'kod', label: 'Kod', placeholder: 'np. ETS2TANIEJ (litery, cyfry, - i _)', max: 20 },
    { id: 'procent', label: 'Rabat (%)', placeholder: `np. 10 (max ${PR.maxPercent})`, max: 2 },
    { id: 'uzycia', label: 'Ile Użyć (0 = Bez Limitu)', value: '0', max: 5 },
    { id: 'czas', label: 'Ważny Przez (Puste = Bez Końca)', placeholder: 'np. 7d, 24h', required: false, max: 12 },
  ]);

const losowy = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Promocje');

async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');

  // publiczne: „Zobacz gierki w promce”
  if (akcja === 'zobacz') {
    const p = await Promo.findOne({ guildId: i.guildId, code: a1 }).lean();
    if (!p || p.status !== 'active' || p.endAt <= new Date()) return i.reply(ui.notice('Ta promka **już się skończyła**! Włącz ping __Promocje__, żeby złapać następną.', 'err'));
    const shop = require('./shop.js');
    if (p.scope === 'cat') return i.reply(await shop.strona(i.guildId, p.target, 0));
    return i.reply(await shop.oferta(i.guildId));
  }

  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'widok') return i.reply(await widok(i.guild));
  if (akcja === 'nowa') return i.showModal(modalNowa());
  if (akcja === 'nowaM') {
    const procent = parseInt(ui.wartosc(i, 'procent'), 10);
    if (!procent || procent < 1 || procent > PR.maxPercent) return i.reply(ODP(`Ups! **Rabat** wpisz jako liczbę __1-${PR.maxPercent}__.`, 'err'));
    const startMin = parseInt(ui.wartosc(i, 'start'), 10);
    if (Number.isNaN(startMin) || startMin < 0 || startMin > 60 * 24 * 30) return i.reply(ODP('Ups! **Start** wpisz w minutach (__0__ = teraz).', 'err'));
    const ms = czas(ui.wartosc(i, 'czas'));
    if (!ms || ms < 10 * MIN || ms > 60 * 24 * 60 * MIN) return i.reply(ODP('Ups! **Czas** wpisz jak __24h__, __3d__ albo __90m__ (od 10 min do 60 dni).', 'err'));
    const ile = await Promo.countDocuments({ guildId: i.guildId, status: { $ne: 'ended' } });
    if (ile >= PR.maxActive) return i.reply(ODP(`Masz już ${ui.code(ile)} promocji - **zakończ** którąś, zanim __dodasz nową__.`, 'err'));
    const zakres = ui.wartosc(i, 'zakres');
    let scope = 'all';
    let target = '';
    let targetName = 'Cały Sklep';
    if (zakres.startsWith('cat:')) {
      scope = 'cat';
      target = zakres.slice(4);
      targetName = gry.categories.find((c) => c.id === target)?.name || target;
    } else if (zakres === 'game') {
      const fraza = ui.wartosc(i, 'gierka');
      if (!fraza) return i.reply(ODP('Wpisz **gierkę**, na którą leci __promka__!', 'err'));
      const re = new RegExp(fraza.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const lista = await Product.find({ guildId: i.guildId, active: true, name: re }).limit(6).lean();
      const dokladna = lista.find((p) => p.name.toLowerCase() === fraza.toLowerCase());
      const gra = dokladna || (lista.length === 1 ? lista[0] : null);
      if (!gra) return i.reply(ODP(lista.length ? `Pasuje kilka gierek: ${lista.map((g) => ui.code(g.name)).join(' ')} - wpisz **dokładniej**.` : 'Nie znalazłem **takiej gierki** w cenniku.', 'err'));
      scope = 'game';
      target = gra.key;
      targetName = gra.name;
    }
    const startAt = new Date(Date.now() + startMin * MIN);
    let p = null;
    for (let n = 0; n < 5 && !p; n += 1)
      p = await Promo.create({ guildId: i.guildId, code: losowy(), percent: procent, scope, target, targetName, startAt, endAt: new Date(startAt.getTime() + ms), createdBy: i.user.id }).catch((err) => {
        if (err.code === 11000) return null;
        throw err;
      });
    await log(i.guild, 'finanse', 'Nowa Promocja', [ui.row('Rabat', ui.code(`-${procent}%`)), ui.row('Na Co', ui.code(targetName)), ui.row('Start', ui.ts(p.startAt, 'f')), ui.row('Koniec', ui.ts(p.endAt, 'f')), ui.row('Dodał', `<@${i.user.id}>`)], { user: i.user });
    if (!startMin) await wystartuj(i.guild, p);
    return i.reply(ODP(startMin ? `**Zaplanowano!** ${ui.code(`-${procent}%`)} na ${ui.code(targetName)} startuje ${ui.ts(p.startAt)}.` : `**Promka leci!** ${ui.code(`-${procent}%`)} na ${ui.code(targetName)} - ogłoszenie wisi na ${ids.channelMention(i.guildId, 'promos')}.`));
  }
  if (akcja === 'kod') return i.showModal(modalKod());
  if (akcja === 'kodM') {
    const code = ui.wartosc(i, 'kod').toUpperCase().replace(/\s+/g, '');
    if (!KOD_RE.test(code)) return i.reply(ODP('Ups! **Kod** to __2-20 znaków__: litery, cyfry, - i _.', 'err'));
    const procent = parseInt(ui.wartosc(i, 'procent'), 10);
    if (!procent || procent < 1 || procent > PR.maxPercent) return i.reply(ODP(`Ups! **Rabat** wpisz jako liczbę __1-${PR.maxPercent}__.`, 'err'));
    const maxUses = parseInt(ui.wartosc(i, 'uzycia') || '0', 10);
    if (Number.isNaN(maxUses) || maxUses < 0 || maxUses > 99999) return i.reply(ODP('Ups! **Ilość użyć** wpisz jako liczbę (__0__ = bez limitu).', 'err'));
    const czasTxt = ui.wartosc(i, 'czas');
    const ms = czasTxt ? czas(czasTxt) : 0;
    if (czasTxt && (!ms || ms < 10 * MIN)) return i.reply(ODP('Ups! **Czas** wpisz jak __7d__, __24h__ albo zostaw puste.', 'err'));
    const stary = await DiscountCode.findOne({ guildId: i.guildId, code }).lean();
    if (stary?.active) return i.reply(ODP(`Kod ${ui.code(code)} **już istnieje** - usuń go albo wymyśl __inny__.`, 'err'));
    const dane = { percent: procent, maxUses, uses: 0, usedBy: [], expiresAt: ms ? new Date(Date.now() + ms) : null, active: true, createdBy: i.user.id };
    await DiscountCode.updateOne({ guildId: i.guildId, code }, { $set: dane }, { upsert: true });
    await log(i.guild, 'finanse', 'Nowy Kod Zniżkowy', [ui.row('Kod', ui.code(code)), ui.row('Rabat', ui.code(`-${procent}%`)), ui.row('Użycia', ui.code(maxUses || 'Bez limitu')), ui.row('Koniec', dane.expiresAt ? ui.ts(dane.expiresAt, 'f') : ui.code('Bez końca')), ui.row('Dodał', `<@${i.user.id}>`)], { user: i.user });
    return i.reply(ODP(`**Kod gotowy!** ${ui.code(code)} daje ${ui.code(`-${procent}%`)} - klient wpisze go w __formularzu zamówienia__.`));
  }
  if (akcja === 'usunKod') {
    const r = await DiscountCode.findOneAndUpdate({ guildId: i.guildId, code: i.values[0], active: true }, { active: false }, { new: true }).lean();
    if (r) await log(i.guild, 'finanse', 'Usunięty Kod Zniżkowy', [ui.row('Kod', ui.code(r.code)), ui.row('Użyty', ui.code(`${r.uses}x`)), ui.row('Usunął', `<@${i.user.id}>`)], { user: i.user });
    return i.update(ui.forEdit(r ? ODP(`**Usunięto** kod ${ui.code(r.code)}.`) : ODP('Tego kodu **już nie ma**.', 'err')));
  }
  if (akcja === 'koniec') {
    const p = await Promo.findOne({ guildId: i.guildId, code: i.values[0] });
    const r = p && (await zakoncz(i.guild, p, i.user.id));
    return i.update(ui.forEdit(r ? ODP(`**Zakończono** promkę ${ui.code(`-${r.percent}%`)} na ${ui.code(zakresTxt(r))}.`) : ODP('Ta promka **już się skończyła**.', 'err')));
  }
  return null;
}

// ───────────── AUTOMAT (co minutę) ─────────────
async function tick(guild) {
  const teraz = new Date();
  for (const p of await Promo.find({ guildId: guild.id, status: 'scheduled', startAt: { $lte: teraz } }).lean()) await wystartuj(guild, p);
  for (const p of await Promo.find({ guildId: guild.id, status: 'active', endAt: { $lte: teraz } }).lean()) await zakoncz(guild, p);
}

module.exports = { name: 'promocje', prefix: 'pm', handle, tick, cena, cenaZ, aktywne, widok, czas, uzyjKodu, zwolnijKod };
