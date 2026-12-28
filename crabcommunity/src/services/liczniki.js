// 🦀 CrabCommunity︲liczniki w nazwach kanałów („🎬ヽnɑszε·fιlmy➔12”) i na kanałach głosowych u góry serwera („👥ヽOsoby: 120”).
// Discord pozwala zmienić nazwę kanału max 2 razy na 10 min – dlatego zmiany idą przez kolejkę:
// zapamiętujemy tylko NAJNOWSZĄ nazwę, a zmiana leci, gdy limit na to pozwala (nic się nie gubi i nic nie blokuje bota).
const config = require('../config.js');
const ids = require('../ids.js');
const { counterName } = require('../style/symbols.js');
const { dzien } = require('../style/ui.js');

const LIMIT = 2;
const OKNO = 10 * 60 * 1000;
const historia = new Map(); // channelId → [czasy zmian]
const czeka = new Map(); // channelId → { nazwa, timer }

const definicje = () => config.categories.flatMap((k) => k.channels).filter((c) => c.counter);

// aktualna wartość licznika (config: counter: 'members' | 'boosts' | 'messages' | 'films' | 'counting')
async function wartosc(guild, licznik) {
  const guildId = guild.id;
  const { DayStat, Film, Counting } = require('../db/models');
  if (licznik === 'members') return guild.memberCount;
  if (licznik === 'boosts') return guild.premiumSubscriptionCount || 0;
  if (licznik === 'messages') return (await DayStat.findOne({ guildId, day: dzien() }).lean())?.messages || 0;
  if (licznik === 'films') return Film.countDocuments({ guildId });
  if (licznik === 'counting') return (await Counting.findOne({ guildId }).lean())?.record || 0;
  return 0;
}
async function nazwa(guild, def) {
  return counterName(def.emoji, def.name, await wartosc(guild, def.counter).catch(() => 0));
}

// (używa tego też kłódka na tickecie – services/klodka.js)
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

// odśwież jeden licznik (np. 'films') albo wszystkie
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

module.exports = { zmien, odswiez, nazwa, wartosc };
