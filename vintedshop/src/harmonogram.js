// Co 30 sekund: przypomnienia w ticketach, własne przypomnienia, wygasłe blacklisty, koniec konkursów
const ZADANIA = [
  ['Tickety', () => require('./systemy/tickety').sprawdzTickety()],
  ['Przypomnienia', () => require('./systemy/przypomnienia').sprawdz()],
  ['Blacklista', () => require('./systemy/blacklista').sprawdzWygasle()],
  ['Konkursy', () => require('./systemy/konkursy').sprawdz()],
];

let trwa = false;
let timer = null;

async function tick() {
  if (trwa) return; // poprzednie sprawdzanie jeszcze trwa – nie dublujemy
  trwa = true;
  for (const [nazwa, fn] of ZADANIA) {
    try {
      await fn();
    } catch (e) {
      console.error(`⚠️ Harmonogram (${nazwa}):`, e.message);
    }
  }
  trwa = false;
}

function start() {
  if (timer) return;
  timer = setInterval(tick, 30000);
  setTimeout(tick, 5000);
}

module.exports = { start, tick };
