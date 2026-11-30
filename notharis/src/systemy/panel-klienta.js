// 🌙 Notharis Studio ︲ Panel Klienta (wydane + historia zakupów)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                PANEL KLIENTA                  │
// ╰──────────────────────────────────────────────╯
function buildPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Panel Klienta`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${E.e12}${S}Hejka! Chciałbyś sprawdzić, ile już u nas wydałeś? Wybierz opcję poniżej 👇`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ms_panel')
        .setPlaceholder(`🔍${S}Wybierz Odpowiednią Sekcję`)
        .addOptions(
          { label: `${S}Sprawdź ile wydałeś`, value: 'wydane', emoji: ce(E.e29) },
          { label: `${S}Historia zakupów`, value: 'historia', emoji: ce(E.e22) },
          { label: `${S}Moje zlecenia`, value: 'zlecenia', description: 'Na jakim etapie są Twoje zamówienia', emoji: ce(OE.statystyki) },
          { label: `${S}Mój poziom`, value: 'poziom', description: 'Poziom lojalności i stały rabat', emoji: ce(OE.medal) },
        ),
    ),
  );
  const files = addBanner(c, 'klient');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Klienta'));
  return { components: [c], files, flags: V2 };
}

// „Sprawdź ile wydałeś”
function buildSpent(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const total = mine.reduce((s, p) => s + p.amount, 0);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Ile Wydałeś`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${E.e29}${S}Twoje Statystyki`));
  c.addSeparatorComponents(sep());
  if (!mine.length) {
    c.addTextDisplayComponents(text(`> ${E.e12}${S}Hejka! Jeszcze nic u nas nie kupiłeś – ale spokojnie, wszystko przed Tobą 😉`));
  } else {
    const last = mine[mine.length - 1];
    c.addTextDisplayComponents(
      text(
        `> • ${E.e12}${S}**Wydałeś łącznie:** \`${zl(total)}\`\n` +
          `> • ${E.e22}${S}**Liczba zakupów:** \`${mine.length}\`\n` +
          `> • ${E.e3}${S}**Średnio na zakup:** \`${zl(total / mine.length)}\`\n` +
          `> • ${E.e29}${S}**Ostatni zakup:** <t:${last.createdAt}:R>`,
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Ile Wydałeś'));
  return { components: [c], flags: EPH };
}

// „Historia zakupów”
const HISTORY_LIMIT = 10;
function buildHistory(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Twoja Historia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${E.e3}${S}Historia`));
  c.addSeparatorComponents(sep());
  if (!mine.length) {
    c.addTextDisplayComponents(text(`> ${E.e22}${S}Pusto tu jeszcze – Twoje zakupy pojawią się właśnie tutaj!`));
  } else {
    const lines = mine
      .slice(-HISTORY_LIMIT)
      .reverse()
      .map(
        (p) =>
          `> ${E.e22}${S}Zakup za \`${zl(p.amount)}\` • <t:${p.createdAt}:f> • Sprzedał: <@${p.sellerId}>` +
          `\n> -# #${pad(p.number)}${p.note ? ` • ${clean(p.note).slice(0, 80)}` : ''}`,
      );
    if (mine.length > HISTORY_LIMIT) lines.push(`-# …i ${mine.length - HISTORY_LIMIT} starszych zakupów`);
    c.addTextDisplayComponents(text(lines.join('\n')));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Twoja Historia'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

Object.assign(global, { buildPanel, buildSpent, HISTORY_LIMIT, buildHistory });
