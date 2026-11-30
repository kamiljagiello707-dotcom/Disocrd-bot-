// 🌙 Notharis Studio ︲ interakcje: przyciski zespołu przy reakcji ❌ („Czy jesteśmy legit?”)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iCzyLegit(interaction) {
  const [klucz, userId] = (interaction.customId || '').split(':');
  if (!interaction.isButton() || !['mscl_tm', 'mscl_ok', 'mscl_un'].includes(klucz)) return DALEJ;
  if (!interaction.member?.permissions?.has(PermissionFlagsBits.ModerateMembers) && !isSeller(interaction.member)) {
    return interaction.reply(notice('Sorki, to tylko dla administracji.'));
  }
  const dni = Number(config.czyLegit?.przerwaDni) || 7;
  let wynik;
  if (klucz === 'mscl_tm') {
    const ok = await dajPrzerwe(interaction.guild, userId, `❌ pod „Czy jesteśmy legit?” bez dowodu – decyzja ${interaction.user.username}`);
    wynik = ok ? `${OE.zegar}${S}<@${interaction.user.id}> dał **przerwę na ${dni} dni**.` : `${OE.x}${S}**Nie udało się** dać przerwy (osoba wyszła albo ma wyższą rolę niż bot).`;
  } else if (klucz === 'mscl_un') {
    const member = await interaction.guild.members.fetch(userId).catch(() => null);
    const ok = member && (await member.timeout(null, `Cofnięte przez ${interaction.user.username}`).then(() => true).catch(() => false));
    wynik = ok ? `${OE.klodka_otwarta}${S}<@${interaction.user.id}> **cofnął** przerwę.` : `${OE.x}${S}**Nie udało się** cofnąć przerwy.`;
  } else wynik = `${OE.check}${S}<@${interaction.user.id}>: **ma dowód** – bez przerwy.`;
  // zostaw treść logu, podmień przyciski na wynik
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Reakcja ❌`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.x}${S}<@${userId}> **zareagował** ❌ pod __Czy jesteśmy legit__.\n> ${wynik}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Logi'));
  return interaction.update({ components: [c], flags: V2, allowedMentions: { parse: [] } });
}

Object.assign(global, { iCzyLegit });
