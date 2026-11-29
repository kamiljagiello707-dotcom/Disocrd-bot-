// ☁️ MewaStudio ︲ Weryfikacja + powitania
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │              REGULAMIN + LEGIT CHECK          │
// ╰──────────────────────────────────────────────╯
function buildVerifyPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Weryfikacja`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.tarcza}${S}**Witaj** na __${SHOP}__! Aby uzyskać **dostęp** do całego serwera, **zweryfikuj się** przyciskiem __poniżej__.\n\n` +
        `> ${OE.arrow}${S}Weryfikacja chroni nas przed **botami** i __spamem__ – zajmie Ci sekundę!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msv_verify', 'Kliknij, aby się zweryfikować', OE.check));
  const files = addBanner(c, 'weryfikacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Weryfikacja'));
  return { components: [c], files, flags: V2 };
}

function buildWelcome(member) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Witamy`));
  c.addSeparatorComponents(sep());
  const info = text(
    `> ${OE.serce}${S}**Hejka** <@${member.id}>! Witamy na **${SHOP}** – miło, że jesteś! 🎉\n` +
      `> ${OE.osoba}${S}Jesteś naszym **${member.guild.memberCount}.** członkiem!\n` +
      `> ${OE.arrow}${S}${isId(config.channels.weryfikacja) ? `Zweryfikuj się na <#${config.channels.weryfikacja}>` : 'Zweryfikuj się'} i sprawdź, co dla Ciebie mamy!`,
  );
  const avatar = member.displayAvatarURL?.({ size: 256, extension: 'png' });
  if (avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)));
  else c.addTextDisplayComponents(info);
  const files = addBanner(c, 'witamy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Witamy'));
  return { components: [c], files, flags: V2, allowedMentions: { users: [member.id] } };
}

Object.assign(global, { buildVerifyPanel, buildWelcome });
