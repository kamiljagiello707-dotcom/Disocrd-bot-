// 🌙 Notharis Studio ︲ Regulamin
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

function buildRulesPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Regulamin`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.zwoj}${S}**Bycie** na __naszym serwerze__ oznacza **automatyczną** __akceptację regulaminu__! Masz **problem** albo __pytanie__? **Zgłoś** nam to __od razu__!\n\n` +
        `> ${OE.arrow}${S}**Kliknij** przycisk __poniżej__, aby **przeczytać** regulamin!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msr_read', 'Kliknij, aby zapoznać się z regulaminem', OE.info), stackBtn('msr_report', 'Kliknij, aby zgłosić problem', OE.x));
  const files = addBanner(c, 'regulamin');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Regulamin'));
  return { components: [c], files, flags: V2 };
}
function buildRulesText() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Regulamin`));
  config.rules.forEach((sec, i) => {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(`### ${OE.zwoj}${S}${i + 1}. ${sec.title}\n` + sec.rules.map((r, j) => `> ${OE.arrow}${S}**${i + 1}.${j + 1}** ${r}`).join('\n')));
  });
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Regulamin'));
  return { components: [c], flags: EPH };
}

Object.assign(global, { buildRulesPanel, buildRulesText });
