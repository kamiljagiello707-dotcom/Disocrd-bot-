// 🌙 Notharis Studio ︲ Nasza Kadra
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                 NASZA KADRA                   │
// ╰──────────────────────────────────────────────╯
const staffList = (guildId) =>
  Object.values(kadra.members)
    .filter((m) => m.guildId === guildId)
    .sort((a, b) => a.since - b.since);

function buildKadra(guildId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Nasza Kadra`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${E.e8}${S}Hejka! Chciałbyś poznać naszą ekipę i zobaczyć, kto jest kim?\n> ${E.e29}${S}Wybierz twórcę poniżej i sprawdź go 👇`),
  );
  const ekipa = staffList(guildId);
  if (ekipa.length) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(ekipa.slice(0, 20).map((m) => `> • ${dostepnoscTekst(m).split(' ')[0]}${S}<@${m.userId}> — \`${clean(m.role)}\``).join('\n')));
  }
  c.addSeparatorComponents(sep());
  const list = staffList(guildId).slice(0, 25);
  const menu = new StringSelectMenuBuilder().setCustomId('ms_kadra').setPlaceholder(`🔍${S}Wybierz twórcę`);
  if (list.length) {
    menu.addOptions(
      list.map((m) => ({ label: `${S}${m.name}`.slice(0, 100), value: m.userId, description: m.role.slice(0, 100), emoji: ce(E.e12) })),
    );
  } else {
    menu.addOptions({ label: 'Brak twórców', value: 'brak' }).setDisabled(true);
  }
  c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
  const files = addBanner(c, 'kadra');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Nasza Kadra'));
  return { components: [c], files, flags: V2 };
}

// karta twórcy (avatar w prawym górnym rogu)
function buildCreator(m, avatarUrl) {
  const c = newContainer();
  const top = new SectionBuilder().addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Twórca`));
  if (avatarUrl) {
    top.setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));
    c.addSectionComponents(top);
  } else c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Twórca`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e27}${S}**Osoba:** <@${m.userId}>\n` +
        `> • ${E.e27}${S}**Stanowisko:** \`${clean(m.role)}\`\n` +
        `> • ${E.e27}${S}**W zespole od:** <t:${m.since}:D> (<t:${m.since}:R>)\n` +
        `> • ${E.e27}${S}**Status:** \`${clean(m.status || 'Aktywny')}\`\n` +
        `> • ${E.e27}${S}**Dostępność:** \`${dostepnoscTekst(m)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  const done = db.purchases.filter((p) => p.sellerId === m.userId && p.guildId === m.guildId).length;
  const op = opinionsOf(m.userId);
  c.addTextDisplayComponents(
    text(
      `${E.e25}${S}**__Statystyki__**\n` +
        `> • ${E.e27}${S}**Realizacje:** \`${done}\`\n` +
        `> • ${E.e27}${S}**Opinie:** \`${op.count}\`${op.count ? ` • średnio ${'⭐'.repeat(Math.round(op.avg))} \`${op.avg.toFixed(1)}/5\`` : ''}\n` +
        `> • ${E.e27}${S}**Portfolio:** \`${odmianaPrac(pracePf(m.guildId, `u-${m.userId}`).length)}\`\n` +
        `> • ${E.e27}${S}**Ocena obsługi:** ${ocenyOf(m.userId, m.guildId).count ? `\`${gwiazdki(Math.round(ocenyOf(m.userId, m.guildId).avg))}\` \`${ocenyOf(m.userId, m.guildId).avg.toFixed(1)}/5\` (\`${ocenyOf(m.userId, m.guildId).count}\`)` : '`brak ocen`'}`,
    ),
  );
  c.addSeparatorComponents(sep());
  if (pracePf(m.guildId, `u-${m.userId}`).length) {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`mspf_u:${m.userId}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.pomysl)).setLabel(`${S}Zobacz portfolio`)),
    );
    c.addSeparatorComponents(sep());
  }
  c.addTextDisplayComponents(foot('Twórca'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// odświeża wszystkie wysłane panele kadry (po dodaniu / usunięciu twórcy)
async function refreshKadraPanels(guild) {
  const keep = [];
  for (const p of kadra.panels.filter((x) => x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(p.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
    if (!msg) continue;
    await msg.edit(forEdit(buildKadra(guild.id))).catch((e) => console.error('Panel kadry:', e.message));
    keep.push(p);
  }
  kadra.panels = [...kadra.panels.filter((x) => x.guildId !== guild.id), ...keep];
  saveKadra();
}

// „30.11.2026” → timestamp (s)
function parseDate(str) {
  const d = /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/.exec(String(str || '').trim());
  if (!d) return null;
  const t = new Date(Date.UTC(+d[3], +d[2] - 1, +d[1], 12, 0));
  // odrzuca nieistniejące daty, np. 32.13.2026 albo 30.02.2026
  if (t.getUTCDate() !== +d[1] || t.getUTCMonth() !== +d[2] - 1 || t.getTime() > Date.now() + 86400000) return null;
  return Math.floor(t.getTime() / 1000);
}

Object.assign(global, { staffList, buildKadra, buildCreator, refreshKadraPanels, parseDate });
