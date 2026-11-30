// 🌙 Notharis Studio ︲ Weryfikacja + powitania
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │              REGULAMIN + LEGIT CHECK          │
// ╰──────────────────────────────────────────────╯
function buildVerifyPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Weryfikacja`));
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

// powitalnia – układ jak AquaCode: powitanie z awatarem, przypomnienie, regulamin z linkiem, licznik osób, baner
const kanalUrl = (guildId, key) => {
  const id = config.channels[key] || sys.channels?.[key];
  return isId(id) ? `https://discord.com/channels/${guildId}/${id}` : null;
};
const linkBtn = (url, label, emoji) => new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setEmoji(ce(emoji)).setLabel(`${S}${label}`);

function buildWelcome(member) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Nowa Osoba`));
  c.addSeparatorComponents(sep());
  const info = text(
    `> ${OE.osoba}${S}**Siema** <@${member.id}>! **Witaj** w __${SHOP}__!\n` +
      `> ${OE.gwiazda}${S}**Cieszymy się**, że __dołączyłeś__. Rozgość się i **zobacz**, co tworzymy!`,
  );
  const avatar = member.displayAvatarURL?.({ size: 256, extension: 'png' });
  if (avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)));
  else c.addTextDisplayComponents(info);
  c.addTextDisplayComponents(text(`${OE.zwoj}${S}**Pamiętaj**, że __łamanie__ naszego **regulaminu** może skończyć się __banem__.`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${OE.info}${S}Zajrzyj do __regulaminu__\nZanim **złożysz** zamówienie – __przeczytaj__ nasz **regulamin**. To minuta, a oszczędzi nerwów!`));
  const linki = [
    kanalUrl(member.guild.id, 'regulamin') && linkBtn(kanalUrl(member.guild.id, 'regulamin'), 'Sprawdź Regulamin!', OE.info),
    kanalUrl(member.guild.id, 'portfolio') && linkBtn(kanalUrl(member.guild.id, 'portfolio'), 'Nasze Portfolio', OE.pomysl),
  ].filter(Boolean);
  if (linki.length) c.addActionRowComponents(new ActionRowBuilder().addComponents(...linki));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('msw_licznik')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true)
        .setEmoji(ce(OE.osoba))
        .setLabel(`${S}Dzięki, że wbiłeś! Jesteś naszym ${member.guild.memberCount}. członkiem`.slice(0, 80)),
    ),
  );
  const files = addBanner(c, 'witamy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Nowa Osoba'));
  return { components: [c], files, flags: V2, allowedMentions: { users: [member.id] } };
}

Object.assign(global, { buildVerifyPanel, buildWelcome, kanalUrl, linkBtn });
