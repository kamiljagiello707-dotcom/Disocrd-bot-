// 🏴‍☠️ PiratShop︲rangi za wydaną kwotę: Majtek → Bosman → Kapitan → Legenda Mórz.
// Klient ma zawsze tylko NAJWYŻSZĄ rangę + rolę „Klient”. Wszystko nadaje się i zdejmuje samo
// (po zakupie, anulowaniu, przeniesieniu danych i po ponownym wejściu na serwer).
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const { Customer } = require('../db/models');

const rangi = () => [...(config.ranks || [])].sort((a, b) => a.min - b.min);
const poziom = (key) => rangi().findIndex((r) => r.key === key); // -1 = brak rangi
// spent w groszach, progi w configu w złotówkach
const rangaDla = (spent) => [...rangi()].reverse().find((r) => (spent || 0) >= r.min * 100) || null;
const nastepna = (spent) => rangi().find((r) => (spent || 0) < r.min * 100) || null;

// postęp do następnej rangi: { ranga, next, brakuje (grosze), postep 0..1 }
function postep(spent) {
  const ranga = rangaDla(spent);
  const next = nastepna(spent);
  if (!next) return { ranga, next: null, brakuje: 0, postep: 1 };
  const od = (ranga?.min || 0) * 100;
  return { ranga, next, brakuje: next.min * 100 - (spent || 0), postep: ((spent || 0) - od) / (next.min * 100 - od || 1) };
}

// ustaw role członkowi wg wydatków; zwraca nową rangę, jeśli to awans (do „Level up!”)
async function sync(guild, userId, { powiadom = true } = {}) {
  if (!guild || !userId) return null;
  const k = await Customer.findOne({ guildId: guild.id, userId }).lean();
  const spent = k?.spent || 0;
  const cel = rangaDla(spent);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    for (const r of rangi()) {
      const id = ids.roleId(guild.id, r.key);
      if (!id) continue;
      const ma = member.roles.cache.has(id);
      if (cel?.key === r.key && !ma) await member.roles.add(id, 'PiratShop – ranga za wydatki').catch((e) => console.error(`⚠️ Ranga ${r.name}:`, e.message));
      else if (cel?.key !== r.key && ma) await member.roles.remove(id, 'PiratShop – ranga za wydatki').catch(() => {});
    }
    const klientRola = ids.roleId(guild.id, 'client');
    if (klientRola) {
      const jest = member.roles.cache.has(klientRola);
      if ((k?.orders || 0) > 0 && !jest) await member.roles.add(klientRola, 'PiratShop – pierwszy zakup').catch(() => {});
      else if (!(k?.orders > 0) && jest) await member.roles.remove(klientRola, 'PiratShop – brak zakupów').catch(() => {});
    }
  }
  if (!k) return null;
  // awans tylko, gdy ranga jest WYŻSZA niż ostatnio zapisana (po ponownym wejściu na serwer nie ogłaszamy drugi raz)
  const awans = cel && poziom(cel.key) > poziom(k.rankKey) ? cel : null;
  if ((cel?.key || null) !== (k.rankKey || null)) await Customer.updateOne({ _id: k._id }, { $set: { rankKey: cel?.key || null } });
  if (awans && member && powiadom)
    await member
      .send(
        ui.panel({
          title: 'Level Up',
          blocks: [`${ui.quote(ui.e('rocket'), ui.fill(config.texts.levelUp, { user: `<@${userId}>`, ranga: ui.code(awans.name) }))}\n${ui.cta(`Wydałeś u nas już ${ui.code(ui.zl(spent))} - __dzięki__!`)}`],
          footer: 'Level Up',
        }),
      )
      .catch(() => {}); // zamknięte PV – trudno, ranga i tak jest
  return awans;
}

module.exports = { rangi, poziom, rangaDla, nastepna, postep, sync };
