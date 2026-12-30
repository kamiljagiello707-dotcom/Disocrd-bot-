// 🍂 LeafCode︲liczniki w nazwach kanałów („✅│legit-checki→142”) i na kanałach głosowych u góry serwera („💼│Klienci: 12”).
// Discord pozwala zmienić nazwę kanału max 2 razy na 10 min – dlatego zmiany idą przez kolejkę:
// zapamiętujemy tylko NAJNOWSZĄ nazwę, a zmiana leci, gdy limit na to pozwala (nic się nie gubi i nic nie blokuje bota).
const config = require('../config.js');
const ids = require('../ids.js');
const state = require('../state.js');
const { counterName } = require('../style/symbols.js');
const { dzien, zl } = require('../style/ui.js');

const LIMIT = 2;
const OKNO = 10 * 60 * 1000;
const historia = new Map(); // channelId → [czasy zmian]
const czeka = new Map(); // channelId → { nazwa, timer }

const definicje = () => config.categories.flatMap((k) => k.channels).filter((c) => c.counter);

// aktualna wartość licznika z bazy (config: counter: 'lc' | 'today' | 'reviews' | 'legit' | 'members' | 'clients' | 'sold' | 'spent' | 'portfolio')
async function wartosc(guild, licznik) {
  const guildId = guild.id;
  const { LegitCheck, Review, LegitVote, Sale, Project } = require('../db/models');
  if (licznik === 'lc') return LegitCheck.countDocuments({ guildId });
  if (licznik === 'today') return LegitCheck.countDocuments({ guildId, day: dzien() });
  if (licznik === 'members') return guild.memberCount;
  if (licznik === 'clients') return (await Sale.distinct('clientId', { guildId })).length;
  if (licznik === 'sold') return Sale.countDocuments({ guildId });
  if (licznik === 'spent') {
    const [s] = await Sale.aggregate([{ $match: { guildId } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]);
    return zl(s?.gr);
  }
  if (licznik === 'portfolio') return Project.countDocuments({ guildId, messageId: { $ne: null } });
  if (licznik === 'reviews') return Review.countDocuments({ guildId });
  // tyle samo, ile Discord pokazuje przy reakcji ✔ (razem z reakcją bota)
  if (licznik === 'legit') return (await LegitVote.countDocuments({ guildId, vote: 'tak' })) + (state.get(guildId).panels.legit ? 1 : 0);
  return 0;
}
async function nazwa(guild, def) {
  return counterName(def.emoji, def.name, await wartosc(guild, def.counter).catch(() => 0));
}

// (używa tego też kłódka w tickecie – services/klodka.js)
function zmien(ch, nowa, powod = 'Licznik') {
  const teraz = Date.now();
  const h = (historia.get(ch.id) || []).filter((t) => teraz - t < OKNO);
  historia.set(ch.id, h);
  const stary = czeka.get(ch.id);
  if (ch.name === nowa) {
    clearTimeout(stary?.timer); // kanał ma już dobrą nazwę – zaplanowana zmiana nie może jej popsuć
    return czeka.delete(ch.id);
  }
  if (stary) return (stary.nazwa = nowa); // już czeka w kolejce – podmieniamy tylko nazwę
  const za = h.length < LIMIT ? 0 : h[0] + OKNO - teraz + 1000;
  const wpis = { nazwa: nowa };
  wpis.timer = setTimeout(async () => {
    czeka.delete(ch.id);
    const aktualny = await ch.guild.channels.fetch(ch.id).catch(() => null);
    if (!aktualny || aktualny.name === wpis.nazwa) return;
    historia.set(ch.id, [...(historia.get(ch.id) || []), Date.now()]);
    await aktualny.setName(wpis.nazwa, powod).catch((e) => console.error('⚠️ Nazwa kanału:', e.message));
  }, za);
  wpis.timer.unref?.();
  czeka.set(ch.id, wpis);
  return null;
}

// po sprzedaży i zwrocie
const poSprzedazy = async (guild) => {
  for (const licznik of ['sold', 'clients', 'spent']) await odswiez(guild, licznik);
};
// odśwież jeden licznik (np. 'lc') albo wszystkie
async function odswiez(guild, tylko) {
  if (!guild) return;
  for (const def of definicje()) {
    if (tylko && def.counter !== tylko) continue;
    const id = ids.channelId(guild.id, def.key);
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    zmien(ch, await nazwa(guild, def));
  }
}

module.exports = { zmien, odswiez, poSprzedazy, nazwa, wartosc };
