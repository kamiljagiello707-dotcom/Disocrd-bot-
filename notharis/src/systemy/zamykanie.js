// 🌙 Notharis Studio ︲ zamykanie ticketów + auto-zamknięcie po legit checku
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

function buildClosedDm(t, guild, fileName, buffer) {
  const cat = TK().categories[t.cat];
  const c = newContainer();
  const thumb = guild?.iconURL({ size: 256 }) || client.user?.displayAvatarURL({ size: 256 });
  const top = new SectionBuilder().addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ticket Zamknięty`));
  if (thumb) c.addSectionComponents(top.setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb)));
  else c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ticket Zamknięty`));
  c.addTextDisplayComponents(text(`${OE.serce}${S}**Hejka <@${t.ownerId}>!** Twój ticket został __**zamknięty**__. Dziękujemy za **zaufanie** i skorzystanie z usług **${SHOP}**!`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.info}${S}Informacje o Tickecie:\n` +
        `> - ${OE.arrow}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`${cat?.label || t.cat}${t.service ? ` • ${ticketLabel(t)}` : ''}\`\n` +
        `> - ${OE.arrow}${S}**Zamknięto Ticketa:** <t:${t.closedAt}:F>\n` +
        `> - ${OE.arrow}${S}**Zamknięto Przez:** <@${t.closedBy}>\n` +
        `> - ${OE.arrow}${S}**Powód:** \`${clean(t.closeReason)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addFileComponents(new FileBuilder().setURL(`attachment://${fileName}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zamknięto Twojego Ticketa'));
  return { components: [c], files: [new AttachmentBuilder(buffer, { name: fileName })], flags: V2, allowedMentions: { parse: [] } };
}

async function closeTicket(interaction, t, reason) {
  await interaction.reply(msPanel(`${LOGO}${S}${SHOP}™ × Zamykanie`, [`${OE.klodka}${S}Ticket zostanie zamknięty za **5 sekund**...`], 'Ticket'));
  return finishClose(interaction.guild, interaction.channel, t, interaction.user.id, reason, 5000);
}

// transkrypt + PV + log + usunięcie kanału
async function finishClose(guild, channel, t, closedById, reason, delayMs) {
  const started = Date.now();
  Object.assign(t, { closed: true, closedAt: now(), closedBy: closedById, closeReason: reason || 'Ticket zamknięty.' });
  saveSys();
  aktualizujGielde(t).catch(() => {});
  const messages = await fetchAllMessages(channel).catch(() => []);
  const fileName = `transcript-${t.id}.html`;
  const buffer = Buffer.from(renderTranscript({ guild, channel, messages, t }), 'utf8');
  const owner = await client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send(buildClosedDm(t, guild, fileName, buffer)).catch(() => {});
  if (owner && !t.oceniony) await owner.send(buildOcenaDm(t)).catch(() => {}); // ⭐ ocena obsługi
  const log = await privateChannel(guild, TK().logChannelId, nazwaKanalu('📁', 'logi-ticketów')).catch(() => null);
  if (log) await log.send(buildClosedDm(t, guild, fileName, buffer)).catch(() => {});
  await sleepMs(Math.max(0, delayMs - (Date.now() - started)));
  await channel.delete(`Ticket ${t.id} zamknięty`).catch(() => {});
}

// klient wystawił legit check → podziękowanie w tickecie i automatyczne zamknięcie
async function autoCloseAfterLegit(msg) {
  // z włączonym Message Content Intent sprawdzamy, czy to „+rep …”; bez niego liczy się każda wiadomość klienta
  if (msg.content && !/^\s*\+\s*rep\b/i.test(msg.content)) return;
  const t = Object.values(sys.tickets).find((x) => x.completed && !x.closed && x.ownerId === msg.author.id && x.guildId === msg.guildId);
  if (!t) return;
  const channel = await msg.guild.channels.fetch(t.channelId).catch(() => null);
  if (!channel) return;
  t.legitUrl = msg.url;
  await channel
    .send(
      msPanel(
        `${LOGO}${S}${SHOP}™ × Legit Check Wystawiony`,
        [`> ${OE.check}${S}Dziękujemy <@${t.ownerId}> za **legit checka**! ${msg.url}`, `> ${OE.klodka}${S}Ticket zamknie się **automatycznie** za **10 sekund** – transkrypt dostaniesz na PV.`],
        'Legit Check',
      ),
    )
    .catch(() => {});
  console.log(`✅ Legit check od ${t.ownerTag} – zamykam ticket ${t.id}`);
  return finishClose(msg.guild, channel, t, client.user.id, 'Wystawiono legit check ✅', 10000);
}
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));

Object.assign(global, { buildClosedDm, closeTicket, finishClose, autoCloseAfterLegit, sleepMs });
