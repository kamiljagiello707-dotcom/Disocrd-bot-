// 🦀 CrabCommunity︲XP I POZIOMY: liczenie progów i zapis w MongoDB (profiles). Nagrody, karty i role robi modules/poziomy.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ustawienia = require('./ustawienia.js');
const { Profile } = require('../db/models');

const MAX = 500;
// ile XP dzieli poziom n od następnego
const koszt = (n) => 5 * n * n + 50 * n + 100;
const PROGI = [0];
for (let n = 0; n < MAX; n += 1) PROGI.push(PROGI[n] + koszt(n));
const prog = (poziom) => PROGI[Math.max(0, Math.min(MAX, poziom))];
function poziomZ(xp) {
  let [a, b] = [0, MAX];
  while (a < b) {
    const s = Math.ceil((a + b) / 2);
    if (PROGI[s] <= xp) a = s;
    else b = s - 1;
  }
  return a;
}
const brakuje = (xp) => (poziomZ(xp) >= MAX ? 0 : prog(poziomZ(xp) + 1) - xp);
// tydzień = jego poniedziałek („2026-12-21”)
function tydzien(d = ui.dzien()) {
  return ui.plusDni(d, -((ui.naDate(d).getUTCDay() + 6) % 7));
}

// Podwójny XP z Panelu Ownera ({ x, until }), dopóki trwa
function akcja(guildId) {
  const a = ustawienia.wez(guildId, 'xp');
  return a && a.until > Date.now() ? a : null;
}
// mnożnik tej osoby: akcja na serwerze × „Podwójny XP” ze sklepiku × bonus za boost
const mnoznik = (guildId, profil, member) => (akcja(guildId)?.x || 1) * (profil?.boostUntil > new Date() ? 2 : 1) * (member?.premiumSince ? config.boosts.xp : 1);

// dopisz XP (i wiadomości / minuty) → { profil, przed } ; nowy tydzień zaczyna się od zera, a stary zostaje w prevWeek
async function dopisz(guildId, userId, { xp = 0, messages = 0, voiceMin = 0 }) {
  const week = tydzien();
  const inc = { xp, weekXp: xp, messages, voiceMin };
  const kto = { guildId, userId };
  let p = await Profile.findOneAndUpdate({ ...kto, week }, { $inc: inc }, { returnDocument: 'after' }).lean();
  if (!p) {
    const stary = await Profile.findOne(kto, { week: 1, weekXp: 1 }).lean();
    if (stary && stary.week !== week) await Profile.updateOne({ _id: stary._id, week: stary.week }, { week, weekXp: 0, ...(stary.week ? { prevWeek: stary.week, prevWeekXp: stary.weekXp } : {}) });
    const zapis = () => Profile.findOneAndUpdate(kto, { $inc: inc, $setOnInsert: { week } }, { upsert: true, returnDocument: 'after' }).lean();
    p = await zapis().catch((err) => (err.code === 11000 ? zapis() : Promise.reject(err)));
  }
  return p;
}
// zmiana ręczna (administracja) – nie schodzi poniżej zera i nie liczy się do topki tygodnia
async function zmien(guildId, userId, n) {
  if (n > 0) return Profile.findOneAndUpdate({ guildId, userId }, { $inc: { xp: n } }, { upsert: true, returnDocument: 'after' }).lean();
  const p = await Profile.findOne({ guildId, userId }, { xp: 1 }).lean();
  const xp = Math.max(0, (p?.xp || 0) + n);
  return Profile.findOneAndUpdate({ guildId, userId }, { xp, level: poziomZ(xp) }, { upsert: true, returnDocument: 'after' }).lean();
}

module.exports = { MAX, prog, poziomZ, brakuje, tydzien, akcja, mnoznik, dopisz, zmien };
