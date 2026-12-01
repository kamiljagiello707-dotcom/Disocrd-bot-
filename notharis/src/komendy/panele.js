// 🌙 Notharis Studio ︲ lista paneli dla /panel (title = tytuł z nagłówka – po nim bot znajduje stare panele i je odświeża)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const PANELS = {
  klient: { name: 'Panel Klienta', title: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', title: 'Metody Płatności', build: () => buildPayments() },
  kadra: { name: 'Nasza Kadra', title: 'Nasza Kadra', build: (guildId) => buildKadra(guildId) },
  opinie: { name: 'Opinie', title: 'Opinie', build: (guildId) => buildOpinionPanel(guildId) },
  rekrutacja: { name: 'Dołącz do zespołu', title: 'Dołącz do zespołu', build: () => buildRecruitPanel() },
  tickety: { name: 'Tickety', title: 'Tickety', build: () => buildTicketPanel() },
  regulamin: { name: 'Regulamin', title: 'Regulamin', build: () => buildRulesPanel() },
  legit: { name: 'Legit Check', title: 'Legit Check', build: () => buildLegitPanel() },
  weryfikacja: { name: 'Weryfikacja', title: 'Weryfikacja', build: () => buildVerifyPanel() },
  // nowe w Notharis Studio
  czylegit: { name: 'Czy jesteśmy legit', title: 'Czy jesteśmy legit', build: () => buildCzyLegit() },
  portfolio: { name: 'Portfolio', title: 'Portfolio', build: (guildId) => buildPortfolioPanel(guildId) },
  cennik: { name: 'Cennik', title: 'Cennik', build: (guildId) => buildCennik(guildId) },
  statystyki: { name: 'Statystyki', title: 'Statystyki', build: (guildId) => buildStatystyki(guildId) },
  propozycje: { name: 'Propozycje', title: 'Propozycje', build: () => buildPropozycjePanel() },
  faq: { name: 'FAQ', title: 'FAQ', build: () => buildFaqPanel() },
  // zarządzanie + dropy + boosty
  owner: { name: 'Panel Ownera', title: 'Panel Ownera', build: (guildId) => buildOwnerPanel(guildId) },
  rozliczenia: { name: 'Rozliczenia', title: 'Rozliczenia', build: (guildId) => buildRozliczenia(guildId) },
  tworcy: { name: 'Panel Twórców', title: 'Panel Twórców', build: (guildId) => buildPanelTworcow(guildId) },
  zlecenia: { name: 'Giełda Zleceń', title: 'Giełda Zleceń', build: (guildId) => buildPanelZlecen(guildId) },
  dropy: { name: 'Dropy', title: 'Dropy', build: () => buildPanelDropow() },
  boosterzy: { name: 'Boosterzy', title: 'Boosterzy', build: (guildId) => buildPanelBoosterow(guildId) },
  emotki: { name: 'Generator Emotek', title: 'Generator Emotek', build: (guildId) => buildPanelGeneratora(guildId) },
  rekrutacjaadm: { name: 'Rekrutacja do Administracji', title: 'Rekrutacja do Administracji', build: (guildId) => buildPanelRekrutacjiAdm(guildId) },
  podaniaadm: { name: 'Podania do Administracji', title: 'Podania do Administracji', build: (guildId) => buildPanelPodanAdm(guildId) },
};

// po wysłaniu panelu: zapamiętaj go (bot sam go potem odświeża) + dodatki dla konkretnych paneli
async function poWyslaniuPanelu(key, msg) {
  sys.panels[key] = { channelId: msg.channelId, messageId: msg.id };
  if (key === 'kadra') {
    kadra.panels.push({ guildId: msg.guildId, channelId: msg.channelId, messageId: msg.id });
    saveKadra();
  }
  if (key === 'opinie') {
    opdb.sticky[msg.channelId] = msg.id;
    saveOpinie();
  }
  if (key === 'legit' || key === 'portfolio' || key === 'propozycje' || key === 'boosterzy') sys.sticky[msg.channelId] = msg.id;
  saveSys();
  if (key === 'czylegit') await przygotujCzyLegit(msg);
}

Object.assign(global, { PANELS, poWyslaniuPanelu });
