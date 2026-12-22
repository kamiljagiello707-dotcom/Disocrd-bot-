// 💙 kxnto™︲liczniki w nazwach kanałów („✅ヽlεgιт·cнεcks➜142”).
// Discord pozwala zmienić nazwę kanału max 2 razy na 10 min – dlatego zmiany idą przez kolejkę:
// zapamiętujemy tylko NAJNOWSZĄ nazwę, a zmiana leci, gdy limit na to pozwala (nic się nie gubi i nic nie blokuje bota).
const config = require('../config.js');
const ids = require('../ids.js');
const { counterName } = require('../style/symbols.js');
const ui = require('../style/ui.js');

const LIMIT = 2;
const OKNO = 10 * 60 * 1000;
const historia = new Map(); // channelId → [czasy zmian]
const czeka = new Map(); // channelId → { nazwa, timer }

const definicje = () => config.categories.flatMap((k) => k.channels).filter((c) => c.counter);

// aktualna wartość licznika z bazy
async function wartosc(guildId, licznik) {
  const { LegitCheck, Review, Project, Partnership, Ticket } = require('../db/models');
  if (licznik === 'lc') return LegitCheck.countDocuments({ guildId });
  if (licznik === 'daily') return LegitCheck.countDocuments({ guildId, day: ui.dzien() });
  if (licznik === 'portfolio') return Project.countDocuments({ guildId });
  if (licznik === 'partners') return Partnership.countDocuments({ guildId });
  if (licznik === 'zlecenia') {
    const typy = config.tickets.types.filter((t) => t.order).map((t) => t.id);
    return Ticket.countDocuments({ guildId, status: 'open', type: { $in: typy }, realizedAt: null });
  }
  if (licznik === 'reviews') return Review.countDocuments({ guildId });
  return 0;
}
async function nazwa(guildId, def) {
  return counterName(def.emoji, def.name, await wartosc(guildId, def.counter).catch(() => 0));
}

// (używa tego też kłódka na tickecie – services/klodka.js)
function zmien(ch, nowa, powod = 'Licznik') {
  const teraz = Date.now();
  const h = (historia.get(ch.id) || []).filter((t) => teraz - t < OKNO);
  historia.set(ch.id, h);
  if (ch.name === nowa) return czeka.delete(ch.id);
  const stary = czeka.get(ch.id);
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

// odśwież jeden licznik (np. 'lc') albo wszystkie
async function odswiez(guild, tylko) {
  if (!guild) return;
  for (const def of definicje()) {
    if (tylko && def.counter !== tylko) continue;
    const id = ids.channelId(guild.id, def.key);
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    zmien(ch, await nazwa(guild.id, def));
  }
}

module.exports = { zmien, odswiez, nazwa, wartosc, definicje };
