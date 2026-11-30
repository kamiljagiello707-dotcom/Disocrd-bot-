// 🌙 Notharis Studio ︲ Cennik usług + kolejka zleceń + status studia (/studio)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const kolejka = (guildId) => Object.values(sys.tickets).filter((t) => !t.closed && !t.completed && t.cat === 'zakup' && t.guildId === guildId).length;
const odmianaZlecen = (n) => `${n} ${n === 1 ? 'zlecenie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'zlecenia' : 'zleceń'}`;

function buildCennik(guildId) {
  const st = sys.studio;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Cennik`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.paczka}${S}**Sprawdź**, ile kosztują nasze __usługi__ – dokładną **wycenę** dostaniesz na tickecie!`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(TK().services.map((s) => `> • ${OE[s.emoji] || OE.arrow}${S}**${s.label}** — \`${s.price || 'wycena'}\` • \`${s.time || 'indywidualnie'}\``).join('\n')),
  );
  c.addSeparatorComponents(sep());
  const paczki = liniePaczek();
  if (paczki) {
    c.addTextDisplayComponents(text(paczki));
    c.addSeparatorComponents(sep());
  }
  c.addTextDisplayComponents(
    text(
      `> ${OE.zegar}${S}**Kolejka:** \`${odmianaZlecen(kolejka(guildId))}\` w realizacji\n` +
        `> ${st.open ? OE.check : OE.x}${S}**Status:** \`${st.open ? 'Przyjmujemy zamówienia' : 'Przerwa'}\`${!st.open && st.note ? ` – ${clean(st.note)}` : ''}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('msc_order')
        .setPlaceholder(st.open ? `🛒${S}Wybierz usługę, żeby zamówić` : `⏸️${S}Teraz nie przyjmujemy zamówień`)
        .setDisabled(!st.open)
        .addOptions(TK().services.map((s) => ({ label: `${S}${s.label}`, value: s.id, description: `${s.price || 'wycena'} • ${s.time || 'indywidualnie'}`.slice(0, 100), emoji: ce(OE[s.emoji] || OE.koszyk) }))),
    ),
  );
  for (const r of menuPaczek()) c.addActionRowComponents(r); // gotowe boty + „Wyceń swojego bota”
  const files = addBanner(c, 'cennik');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Cennik'));
  return { components: [c], files, flags: V2 };
}

// „Zamów” z cennika / portfolio / paczki bota / wyceny: formularz zakupu z wybraną od razu usługą
// extra = { id: 'pk-shop-h' | 'wy', opis, budzet } – wypełnia formularz i trafia do ticketa
async function otworzZamowienie(interaction, serviceId, extra) {
  if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz otwierać ticketów.'));
  if (!sys.studio.open) return interaction.reply(notice(`Studio ma teraz **przerwę**${sys.studio.note ? ` – ${clean(sys.studio.note)}` : ''}. Wpadnij niedługo!`));
  const open = Object.values(sys.tickets).find((x) => !x.closed && x.ownerId === interaction.user.id && x.guildId === interaction.guildId);
  if (open && (await interaction.guild.channels.fetch(open.channelId).catch(() => null))) return interaction.reply(notice(`Masz już otwarty ticket: <#${open.channelId}>`));
  return interaction.showModal(buildTicketModal('zakup', serviceId, extra));
}

// panel cennika odświeża się sam, gdy zmieni się kolejka albo status (sprawdzane co 30 s)
let ostatniCennik = '';
async function odswiezCennik(force = false) {
  const p = sys.panels.cennik;
  if (!p) return;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  if (!ch) return;
  const klucz = `${kolejka(ch.guild.id)}|${sys.studio.open}|${sys.studio.note}`;
  if (!force && klucz === ostatniCennik) return;
  ostatniCennik = klucz;
  await ch.messages.edit(p.messageId, forEdit(buildCennik(ch.guild.id))).catch((e) => console.error('Cennik:', e.message));
}

Object.assign(global, { kolejka, odmianaZlecen, buildCennik, otworzZamowienie, odswiezCennik });
