// ☁️ MewaStudio ︲ lista paneli dla /panel
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const PANELS = {
  klient: { name: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', build: () => buildPayments() },
  kadra: { name: 'Nasza Kadra', build: (guildId) => buildKadra(guildId) },
  opinie: { name: 'Opinie', build: (guildId) => buildOpinionPanel(guildId) },
  rekrutacja: { name: 'Dołącz do zespołu', build: () => buildRecruitPanel() },
  tickety: { name: 'Tickety', build: () => buildTicketPanel() },
  regulamin: { name: 'Regulamin', build: () => buildRulesPanel() },
  legit: { name: 'Legit Check', build: () => buildLegitPanel() },
  weryfikacja: { name: 'Weryfikacja', build: () => buildVerifyPanel() },
};

Object.assign(global, { PANELS });
