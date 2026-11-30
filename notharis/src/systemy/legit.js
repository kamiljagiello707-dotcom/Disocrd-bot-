// 🌙 Notharis Studio ︲ Legit Check (panel ze wzorem pod każdym +rep)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

function buildLegitPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Legit Check`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.olowek}${S}**Wzór:**\n\`+rep @realizator Usługa [Kwota PLN] [Metoda Płatności]\`\n` +
        `> ${OE.info}${S}**Przykład:**\n\`+rep @notharis Montaż filmu na YT [50 PLN] [BLIK]\``,
    ),
  );
  const files = addBanner(c, 'legit');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Legit Check'));
  return { components: [c], files, flags: V2 };
}
// panel ze wzorem pod każdym nowym legit checkiem (jak przy opiniach)
function repostLegit(channel, delay = 3000) {
  panelNaDole(channel, { store: sys.sticky, save: saveSys, build: () => buildLegitPanel(), marker: 'LƐGIT CHƐCK', delay });
}

Object.assign(global, { buildLegitPanel, repostLegit });
