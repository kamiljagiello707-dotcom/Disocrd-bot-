// 🐼 PandaShop︲KODY RABATOWE: klient wpisuje kod w formularzu zakupu („Kod Rabatowy (opcjonalnie)”).
// Kody od administracji (Panel Admina → Kody Rabatowe) + osobiste kody z dropa (działają tylko dla tej osoby).
// Jedna osoba = jedno użycie, limit użyć i data końca liczone z bazy. Kod wraca, gdy ticket zamknie się bez zakupu.
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const config = require('../config.js');
const { DiscountCode } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const MIN = 60 * 1000;
const MAX_PCT = 50;
const KOD_RE = /^[A-Z0-9_-]{2,20}$/;

// rezerwuje jedno użycie kodu (atomowo – dwa tickety naraz nie przebiją limitu); { ok, code, pct } albo { ok:false, code, why }
async function uzyjKodu(guildId, userId, kod) {
  const code = String(kod || '').trim().toUpperCase();
  if (!KOD_RE.test(code)) return { ok: false, code: code.slice(0, 20) || '—', why: 'nieważny' };
  const teraz = new Date();
  const d = await DiscountCode.findOneAndUpdate(
    {
      guildId, code, active: true, usedBy: { $ne: userId },
      $and: [
        { $or: [{ ownerId: null }, { ownerId: userId }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: teraz } }] },
        { $or: [{ maxUses: 0 }, { $expr: { $lt: ['$uses', '$maxUses'] } }] },
      ],
    },
    { $inc: { uses: 1 }, $push: { usedBy: userId } },
    { new: true },
  );
  if (d) return { ok: true, code, pct: d.percent };
  const jest = await DiscountCode.findOne({ guildId, code }).lean();
  const why = !jest || !jest.active ? 'nieważny' : jest.ownerId && jest.ownerId !== userId ? 'nie Twój' : jest.usedBy.includes(userId) ? 'już użyty' : jest.expiresAt && jest.expiresAt <= teraz ? 'wygasł' : 'wyczerpany';
  return { ok: false, code, why };
}
// oddaje użycie (ticket zamknięty bez zakupu)
const zwolnijKod = (guildId, userId, code) => DiscountCode.updateOne({ guildId, code, usedBy: userId }, { $inc: { uses: -1 }, $pull: { usedBy: userId } });
const kodOpis = (k) => `${ui.code(k.code)} ${ui.code(`-${k.percent}%`)} ${ui.code(k.maxUses ? `${k.uses}/${k.maxUses} użyć` : `${k.uses} użyć`)}${k.expiresAt ? ` koniec ${ui.ts(k.expiresAt)}` : ''}`;

// osobisty kod (drop): „PD-7KQ2MX” na X godzin, jedno użycie, tylko dla tej osoby
async function kodOsobisty(guildId, userId, percent, godziny, source = 'drop') {
  for (let n = 0; n < 5; n += 1) {
    const code = `PD-${ui.losowyKod(6).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}`;
    try {
      await DiscountCode.create({ guildId, code, percent, maxUses: 1, ownerId: userId, source, expiresAt: new Date(Date.now() + godziny * 60 * MIN), createdBy: userId });
      return code;
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  throw new Error('Nie udało się wylosować kodu');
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

// widok w Panelu Admina
async function widok(guild) {
  const kody = await DiscountCode.find({ guildId: guild.id, active: true, source: 'admin', $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }).sort({ createdAt: -1 }).limit(20).lean();
  const zDropa = await DiscountCode.countDocuments({ guildId: guild.id, active: true, source: 'drop', uses: 0, expiresAt: { $gt: new Date() } });
  return ui.panel({
    title: 'Kody Rabatowe',
    blocks: [
      kody.length ? [ui.sekcja(e('key'), 'Aktywne Kody:'), ...kody.map((k) => ui.li(kodOpis(k)))].join('\n') : ui.quote('**Brak** kodów - klient wpisze kod w __formularzu zakupu__.', e('key')),
      ui.cta(`Niewykorzystane kody z dropa: **${zDropa}**`),
    ],
    rows: [
      ui.buttons(ui.button('rb:nowy', 'Nowy Kod', e('plus'), 'green')),
      kody.length ? ui.select('rb:usun', 'Usuń kod rabatowy...', kody.map((k) => ({ label: `${k.code} • -${k.percent}%`, value: k.code, plain: true }))) : null,
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

const modalKod = () =>
  ui.modal('rb:nowyM', 'Nowy Kod Rabatowy', [
    { id: 'kod', label: 'Kod', placeholder: 'np. PANDA10 (litery, cyfry, - i _)', max: 20 },
    { id: 'procent', label: 'Rabat (%)', placeholder: `np. 10 (max ${MAX_PCT})`, max: 2 },
    { id: 'uzycia', label: 'Ile Użyć (0 = Bez Limitu)', value: '0', max: 5 },
    { id: 'czas', label: 'Ważny Przez (Puste = Bez Końca)', placeholder: 'np. 7d, 24h', required: false, max: 12 },
  ]);
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Kody Rabatowe');

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'widok') return i.reply(await widok(i.guild));
  if (akcja === 'nowy') return i.showModal(modalKod());
  if (akcja === 'nowyM') {
    const code = ui.wartosc(i, 'kod').toUpperCase().replace(/\s+/g, '');
    if (!KOD_RE.test(code)) return i.reply(ODP('Ups! **Kod** to __2-20 znaków__: litery, cyfry, - i _.', 'err'));
    const procent = parseInt(ui.wartosc(i, 'procent'), 10);
    if (!procent || procent < 1 || procent > MAX_PCT) return i.reply(ODP(`Ups! **Rabat** wpisz jako liczbę __1-${MAX_PCT}__.`, 'err'));
    const maxUses = parseInt(ui.wartosc(i, 'uzycia') || '0', 10);
    if (Number.isNaN(maxUses) || maxUses < 0 || maxUses > 99999) return i.reply(ODP('Ups! **Ilość użyć** wpisz jako liczbę (__0__ = bez limitu).', 'err'));
    const czasTxt = ui.wartosc(i, 'czas');
    const ms = czasTxt ? czas(czasTxt) : 0;
    if (czasTxt && (!ms || ms < 10 * MIN)) return i.reply(ODP('Ups! **Czas** wpisz jak __7d__, __24h__ albo zostaw puste.', 'err'));
    const stary = await DiscountCode.findOne({ guildId: i.guildId, code }).lean();
    if (stary?.active) return i.reply(ODP(`Kod ${ui.code(code)} **już istnieje** - usuń go albo wymyśl __inny__.`, 'err'));
    const dane = { percent: procent, maxUses, uses: 0, usedBy: [], expiresAt: ms ? new Date(Date.now() + ms) : null, active: true, ownerId: null, source: 'admin', createdBy: i.user.id };
    await DiscountCode.updateOne({ guildId: i.guildId, code }, { $set: dane }, { upsert: true });
    await log(i.guild, 'finanse', 'Nowy Kod Rabatowy', [ui.row('Kod', ui.code(code)), ui.row('Rabat', ui.code(`-${procent}%`)), ui.row('Użycia', ui.code(maxUses || 'Bez limitu')), ui.row('Koniec', dane.expiresAt ? ui.ts(dane.expiresAt, 'f') : ui.code('Bez końca')), ui.row('Dodał', `<@${i.user.id}>`)], { user: i.user });
    return i.reply(ODP(`**Kod gotowy!** ${ui.code(code)} daje ${ui.code(`-${procent}%`)} - klient wpisze go w __formularzu zakupu__.`));
  }
  if (akcja === 'usun') {
    const r = await DiscountCode.findOneAndUpdate({ guildId: i.guildId, code: i.values[0], active: true }, { active: false }, { new: true }).lean();
    if (r) await log(i.guild, 'finanse', 'Usunięty Kod Rabatowy', [ui.row('Kod', ui.code(r.code)), ui.row('Użyty', ui.code(`${r.uses}x`)), ui.row('Usunął', `<@${i.user.id}>`)], { user: i.user });
    return i.update(ui.forEdit(r ? ODP(`**Usunięto** kod ${ui.code(r.code)}.`) : ODP('Tego kodu **już nie ma**.', 'err')));
  }
  return null;
}

// sprzątanie: wygasłe kody z dropa wyłączają się same
async function tick(guild) {
  await DiscountCode.updateMany({ guildId: guild.id, active: true, source: 'drop', expiresAt: { $lte: new Date() } }, { $set: { active: false } });
}

module.exports = { name: 'rabaty', prefix: 'rb', handle, tick, uzyjKodu, zwolnijKod, kodOsobisty, kodOpis, czas, widok };
