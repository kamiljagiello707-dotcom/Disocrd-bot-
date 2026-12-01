// 🌙 Notharis Studio ︲ bot Discord (Components V2)
// To jest plik startowy – na hostingu ustaw go jako MAIN_FILE: index.js
// Ustawienia (ID kanałów, ról, płatności, usługi) są w pliku config.js, token w .env
console.log('▶ Start bota Notharis Studio...');

const path = require('path');

// żaden pojedynczy błąd nie wyłącza bota – trafia tylko do logów
process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e?.stack || e));
process.on('uncaughtException', (e) => console.error('⚠️ Nieobsłużony wyjątek:', e?.stack || e));

// ── kontrola środowiska (czytelny komunikat zamiast „crashed” na hostingu) ──
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 18) {
  console.error(`❌ Za stary Node.js (${process.versions.node}). Bot potrzebuje Node 18 lub nowszego – zmień wersję w ustawieniach serwera (Startup → Docker Image → Node 20/22).`);
  process.exit(1);
}
if (!require('fs').existsSync(path.join(__dirname, 'src/core/discordjs.js'))) {
  try {
    require.resolve('discord.js');
  } catch {
    console.error('❌ Brak pliku src/core/discordjs.js (wbudowany discord.js) – wgraj na hosting cały folder bota razem z folderem src.');
    process.exit(1);
  }
}

global.ROOT = __dirname; // folder bota – tu leżą banery, emotki i pliki .json z danymi

// kolejność ma znaczenie: najpierw ustawienia i rdzeń, potem systemy, komendy, interakcje i zdarzenia
const PLIKI = [
  'src/core/biblioteki.js',
  'config.js',
  'src/core/emotki.js',
  'src/core/klient.js',
  'src/core/pomocnicze.js',
  'src/core/dane.js',

  'src/systemy/panel-klienta.js',
  'src/systemy/platnosci.js',
  'src/systemy/kadra.js',
  'src/systemy/opinie.js',
  'src/systemy/blacklista.js',
  'src/systemy/rekrutacja.js',
  'src/systemy/wspolne.js',
  'src/systemy/tickety.js',
  'src/systemy/transkrypt.js',
  'src/systemy/zamykanie.js',
  'src/systemy/konkursy.js',
  'src/systemy/weryfikacja.js',
  'src/systemy/regulamin.js',
  'src/systemy/legit.js',
  'src/systemy/przypomnienia.js',
  'src/systemy/emotki-zip.js',
  'src/systemy/czylegit.js',
  'src/systemy/portfolio.js',
  'src/systemy/cennik.js',
  'src/systemy/boty.js',
  'src/systemy/finanse.js',
  'src/systemy/owner.js',
  'src/systemy/tworcy.js',
  'src/systemy/zlecenia.js',
  'src/systemy/dropy.js',
  'src/systemy/boosty.js',
  'src/systemy/podziekowania.js',
  'src/systemy/ai.js',
  'src/systemy/generator-emotek.js',
  'src/systemy/rekrutacja-adm.js',
  'src/systemy/szczegoly.js',
  'src/systemy/dzienne.js',
  'src/systemy/kody.js',
  'src/systemy/ogloszenia.js',
  'src/systemy/klienci.js',
  'src/systemy/zespol.js',
  'src/systemy/rebrand.js',

  'src/komendy/panele.js',
  'src/komendy/komendy.js',

  'src/interakcje/router.js',
  'src/interakcje/komendy-admin.js',
  'src/interakcje/tickety.js',
  'src/interakcje/weryfikacja.js',
  'src/interakcje/emotki.js',
  'src/interakcje/regulamin.js',
  'src/interakcje/konkursy.js',
  'src/interakcje/rekrutacja.js',
  'src/interakcje/blacklista.js',
  'src/interakcje/opinie.js',
  'src/interakcje/kadra.js',
  'src/interakcje/zakupy.js',
  'src/interakcje/panel-klienta.js',
  'src/interakcje/czylegit.js',
  'src/interakcje/portfolio.js',
  'src/interakcje/boty.js',
  'src/interakcje/zarzad.js',
  'src/interakcje/generator-emotek.js',
  'src/interakcje/rekrutacja-adm.js',
  'src/interakcje/szczegoly.js',
  'src/interakcje/dodatki.js',
  'src/interakcje/klienci.js',
  'src/interakcje/zespol.js',

  'src/zdarzenia/bledy.js',
  'src/zdarzenia/gotowy.js',
  'src/zdarzenia/nowy-czlonek.js',
  'src/zdarzenia/usuniecie-kanalu.js',
  'src/zdarzenia/wiadomosci.js',
  'src/zdarzenia/reakcje.js',
  'src/zdarzenia/interakcje.js',

  'src/start.js',
];

for (const plik of PLIKI) {
  try {
    require(path.join(__dirname, plik));
  } catch (e) {
    if (e.code === 'MODULE_NOT_FOUND' && String(e.message).includes(plik.split('/').pop())) {
      console.error(`❌ Brakuje pliku ${plik} – wgraj na hosting cały folder bota (razem z folderem src).`);
    } else {
      console.error(`❌ Błąd w pliku ${plik}:`, e?.stack || e);
    }
    process.exit(1);
  }
}

module.exports = {
  buildPanel,
  buildPayments,
  buildKadra,
  buildCreator,
  buildSpent,
  buildHistory,
  buildOpinionPanel,
  buildOpinionModal,
  buildOpinion,
  buildCreatorNotice,
  buildBlModal,
  buildBlEntry,
  buildBlDm,
  buildAppeal,
  buildProofs,
  buildRecruitPanel,
  buildRecruitModal,
  buildRecruitSummary,
  buildNewPosition,
  buildTicketPanel,
  buildTicketModal,
  buildTicketSummary,
  buildTicketSettings,
  buildDoneDm,
  buildDoneInTicket,
  buildSummonDm,
  buildReminder,
  buildClosedDm,
  buildGiveaway,
  buildRulesPanel,
  buildRulesText,
  buildLegitPanel,
  buildVerifyPanel,
  buildWelcome,
  buildCzyLegit,
  buildPortfolioPanel,
  buildPortfolioPost,
  buildPortfolioView,
  buildCennik,
  buildDzienne,
  buildStatystyki,
  buildAnkieta,
  buildOgloszenie,
  buildMojeZlecenia,
  buildKodyLista,
  buildPoziom,
  buildPropozycja,
  buildFaqPanel,
  buildRaport,
  buildNotatki,
  renderTranscript,
  parseEnd,
  OE,
  _cfgChannel: (k) => config.channels[k],
  _sys: { client, readZip, emojiName, autoCloseAfterLegit, checkReminders, endGiveaway, bumpCounter, repostLegit, get data() { return sys; } },
  _handle: handle,
  start,
};

if (require.main === module) start();
