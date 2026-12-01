// 🌙 Notharis Studio ︲ Giełda zleceń: nowe zamówienie → karta na kanale zleceń + PV do twórców z działu → „Biorę to zlecenie”
// + owner wysyła zlecenie konkretnej osobie na PV („Przyjmij / Odrzuć”)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

function stanZlecenia(t) {
  if (t.closed) return `> ${OE.x}${S}**Zamknięte**${t.claimedBy ? ` – obsługiwał <@${t.claimedBy}>` : ''}`;
  if (t.completed) return `> ${OE.check}${S}**Zrealizowane** przez <@${t.claimedBy || '0'}>`;
  if (t.claimedBy) return `> ${OE.klodka}${S}**Wziął:** <@${t.claimedBy}>${t.claimedAt ? ` <t:${t.claimedAt}:R>` : ''}`;
  return `> ${OE.zegar}${S}**Wolne** – kto pierwszy, ten bierze!`;
}

function liniaZlecenia(t) {
  const a = t.answers || {};
  return (
    `> • ${strzalka()}${S}**ID:** \`${t.id}\` • **Usługa:** \`${ticketLabel(t)}\`\n` +
    (t.paczka ? `> • ${strzalka()}${S}**Paczka:** \`${t.paczka.nazwa}\`${t.paczka.hosting ? ' + hosting' : ''}\n` : '') +
    (t.wycena ? `> • ${strzalka()}${S}**${t.wycena.zrodlo === 'AI' ? 'Wycena AI' : 'Wycena'}:** \`${t.wycena.od}–${t.wycena.do} PLN\`\n` : '') +
    `> • ${strzalka()}${S}**Budżet:** \`${a.budzet ? `${clean(a.budzet)} PLN` : 'brak'}\`${t.price ? ` • **Do zapłaty:** \`${pln(t.price)}\`` : ''}\n` +
    (liniaSzczegolow(t, '•') ? `${liniaSzczegolow(t, '•')}\n` : '') +
    `> • ${strzalka()}${S}**Klient:** <@${t.ownerId}> • **Ticket:** <#${t.channelId}>\n` +
    `> • ${strzalka()}${S}**Opis:** ${clean(a.opis || '').replace(/\n+/g, ' ').slice(0, 300) || '`brak`'}`
  );
}

// karta zlecenia (kanał zleceń i PV); odOwnera = zlecenie wysłane konkretnej osobie
function kartaZlecenia(t, { odOwnera = false, odrzucone = false } = {}) {
  const wolne = !t.claimedBy && !t.closed && !t.completed;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${odOwnera ? 'Zlecenie Dla Ciebie' : 'Nowe Zlecenie'}`));
  c.addSeparatorComponents(sep());
  if (odOwnera) {
    c.addTextDisplayComponents(text(`> ${OE.dzwonek}${S}**Owner wysłał Ci to zlecenie** – przyjmujesz?`));
    c.addSeparatorComponents(sep());
  }
  c.addTextDisplayComponents(text(liniaZlecenia(t)));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(odrzucone ? `> ${OE.x}${S}**Odrzuciłeś** to zlecenie.` : stanZlecenia(t)));
  if (wolne && !odrzucone) {
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        odOwnera
          ? [
              new ButtonBuilder().setCustomId(`nzl_przyjmij:${t.channelId}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`${S}Przyjmij`),
              new ButtonBuilder().setCustomId(`nzl_odrzuc:${t.channelId}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`${S}Odrzuć`),
            ]
          : [new ButtonBuilder().setCustomId(`nzl_biore:${t.channelId}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.koszyk)).setLabel(`${S}Biorę to zlecenie`)],
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zlecenia'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// kto dostaje PV: kadra z pasującym stanowiskiem albo rolą działu (bez „Offline” i zawieszonych)
async function tworcyDoZlecenia(guild, t) {
  const dept = String(serviceOf(t)?.dept || '').toLowerCase();
  const wynik = [];
  for (const m of kadraSerwera(guild.id)) {
    if (m.userId === t.ownerId || zawieszony(guild.id, m.userId) || m.dostepnosc?.status === 'offline') continue;
    if (!dept) {
      wynik.push(m.userId);
      continue;
    }
    if (String(m.role || '').toLowerCase().includes(dept)) {
      wynik.push(m.userId);
      continue;
    }
    const member = await guild.members.fetch(m.userId).catch(() => null);
    if (member?.roles?.cache?.some((r) => String(r.name || '').toLowerCase().includes(dept))) wynik.push(m.userId);
  }
  return wynik;
}

// nowe zamówienie (z createTicket)
async function ogloszZlecenie(guild, t) {
  if (t.cat !== 'zakup') return;
  const ch = await guild.channels.fetch(kanalId('zlecenia') || '0').catch(() => null);
  if (ch) {
    const msg = await ch.send(kartaZlecenia(t)).catch((e) => console.error('Giełda zleceń:', e.message));
    if (msg) t.gielda = { channelId: ch.id, messageId: msg.id };
  }
  t.gieldaPv = [];
  if (config.zlecenia?.pvDoTworcow !== false) {
    for (const id of await tworcyDoZlecenia(guild, t)) {
      const u = await client.users.fetch(id).catch(() => null);
      const msg = u && (await u.send(kartaZlecenia(t)).catch(() => null));
      if (msg) t.gieldaPv.push({ userId: id, channelId: msg.channelId, messageId: msg.id });
    }
  }
  saveSys();
}

// karta na kanale i na PV pokazuje aktualny stan (przejęte / zamknięte / zrealizowane)
async function aktualizujGielde(t) {
  const wpisy = [...(t.gielda ? [t.gielda] : []), ...(t.gieldaPv || [])];
  for (const w of wpisy) {
    const ch = await client.channels.fetch(w.channelId).catch(() => null);
    await ch?.messages.edit(w.messageId, forEdit(kartaZlecenia(t, { odOwnera: Boolean(w.odOwnera) }))).catch(() => {});
  }
}

// „Biorę to zlecenie” / „Przyjmij” – działa na kanale i na PV
async function wezZlecenie(interaction, channelId) {
  const t = sys.tickets[channelId];
  if (!t || t.closed || t.completed) return interaction.reply(notice('To zlecenie jest już **nieaktualne**.'));
  const guild = client.guilds.cache.get(t.guildId);
  const member = guild && (await guild.members.fetch(interaction.user.id).catch(() => null));
  if (!jestTworca(member)) return interaction.reply(notice('Zlecenia biorą tylko **twórcy** i zespół.'));
  if (zawieszony(t.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś **zawieszony** – pogadaj z ownerem.'));
  if (t.claimedBy === interaction.user.id) return interaction.reply(notice(`To zlecenie już jest **Twoje** 👉 <#${channelId}>`));
  if (t.claimedBy) return interaction.reply(notice(`Za późno 😅 – zlecenie wziął już <@${t.claimedBy}>.`));
  t.claimedBy = interaction.user.id;
  t.claimedAt = now();
  saveSys();
  const ch = await guild.channels.fetch(channelId).catch(() => null);
  if (ch) {
    await ch.permissionOverwrites.edit(interaction.user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }).catch(() => {});
    await refreshSummary(ch, t);
    await ch
      .send(msPanel(`${LOGO}${S}${SHOP}™ × Powiadomienie`, [`> ${OE.klodka}${S}**Ticketa przejął:** <@${interaction.user.id}> – od teraz ta osoba zajmie się Twoim zleceniem.`], 'Przejęto Ticketa'))
      .catch(() => {});
  }
  await aktualizujGielde(t);
  return interaction.reply(notice(`**Masz to!** Zlecenie \`${t.id}\` jest Twoje 👉 <#${channelId}>`, true));
}

// owner → PV do pracownika z „Przyjmij / Odrzuć”
async function wyslijZlecenieDo(t, userId) {
  const u = await client.users.fetch(userId).catch(() => null);
  const msg = u && (await u.send(kartaZlecenia(t, { odOwnera: true })).catch(() => null));
  if (!msg) return false;
  t.gieldaPv = [...(t.gieldaPv || []).filter((w) => w.userId !== userId), { userId, channelId: msg.channelId, messageId: msg.id, odOwnera: true }];
  saveSys();
  return true;
}

Object.assign(global, { stanZlecenia, kartaZlecenia, tworcyDoZlecenia, ogloszZlecenie, aktualizujGielde, wezZlecenie, wyslijZlecenieDo });

// stały panel na kanale zleceń (nad kartami nowych zamówień)
function buildPanelZlecen(guildId) {
  const zl = otwarteZlecenia(guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Giełda Zleceń`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.ticket}${S}**Tu wpadają nowe zamówienia** – kliknij __Biorę__, a ticket jest Twój.\n` +
        `> ${OE.dzwonek}${S}Zlecenia z Twojego działu dostaniesz też na **PV** (chyba że masz „Offline”).`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> • ${strzalka()}${S}**Wolne teraz:** \`${zl.filter((t) => !t.claimedBy).length}\` • **W realizacji:** \`${zl.filter((t) => t.claimedBy).length}\``));
  const files = addBanner(c, 'zlecenia');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Giełda Zleceń'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}
Object.assign(global, { buildPanelZlecen });
