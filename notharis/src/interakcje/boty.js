// 🌙 Notharis Studio ︲ interakcje: gotowe boty w cenniku + „Wyceń swojego bota”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const naUpdate = (p) => ({ ...p, flags: V2 }); // podmiana wiadomości – bez flagi „prywatne”

async function iBoty(interaction) {
  const [klucz, a1, a2, a3] = (interaction.customId || '').split(':');
  if (!klucz.startsWith('nbd_')) return DALEJ; // nie moja interakcja – sprawdza następny plik
  const stan = () => stanWyceny(interaction.guildId, interaction.user.id);

  // ── cennik: „Wybierz bota” → karta paczki (Bot Custom → od razu wycena) ──
  if (interaction.isStringSelectMenu() && klucz === 'nbd_paczka') {
    const p = paczkaBota(interaction.values[0]);
    if (!p) await interaction.reply(notice('Tej paczki już nie ma – zerknij na odświeżony cennik.'));
    else await interaction.reply(maKarte(p) ? buildPaczka(interaction.guildId, p.id) : buildWycena(stan()));
    return interaction.message.edit(forEdit(buildCennik(interaction.guildId))).catch(() => {}); // menu wraca do „Wybierz…”
  }
  if (interaction.isButton() && klucz === 'nbd_wycena') return interaction.reply(buildWycena(stan()));

  // ── „Wyceń z AI” – opis → Claude dobiera funkcje → cena ──
  if (interaction.isButton() && klucz === 'nbd_ai') {
    if (aiDostepne()) {
      const l = limitAI(interaction.user.id);
      if (!l.ok) return interaction.reply(notice(l.dzienny ? 'AI ma na dziś **wolne** 😴 – skorzystaj z __kalkulatora__ albo wbijaj na ticket.' : `Wolniej, wolniej 😄 Kolejna wycena AI <t:${l.kiedy}:R> – a w międzyczasie jest __kalkulator__.`));
    }
    return interaction.showModal(modalAI());
  }
  if (interaction.isModalSubmit() && klucz === 'nbd_aim') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const opis = interaction.fields.getTextInputValue('opis');
    const budzet = (interaction.fields.getTextInputValue('budzet') || '').replace(/[^\d.,]/g, '');
    const w = await wycenAI(interaction.guildId, interaction.user.id, opis, budzet);
    return interaction.editReply(buildWycenaAI(w));
  }
  if (interaction.isButton() && klucz === 'nbd_ai_zamow') {
    const w = ostatnieAI.get(`${interaction.guildId}:${interaction.user.id}`);
    if (!w) return interaction.reply(notice('Ta wycena już **wygasła** – kliknij __Wyceń z AI__ jeszcze raz.'));
    return otworzZamowienie(interaction, 'bot', { id: 'ai', opis: opisZamowieniaAI(w), budzet: Math.round((w.od + w.do) / 2) });
  }
  if (interaction.isButton() && klucz === 'nbd_ai_kalk') {
    const w = ostatnieAI.get(`${interaction.guildId}:${interaction.user.id}`);
    const st = stan();
    if (w) Object.assign(st, { baza: w.baza?.id || st.baza, funkcje: w.funkcje.map((f) => f.id) });
    return interaction.reply(buildWycena(st));
  }

  // ── karta paczki ──
  if (interaction.isStringSelectMenu() && klucz === 'nbd_kup') {
    const p = paczkaBota(a1);
    if (!p || p.cena == null) return interaction.reply(notice('Tej paczki już nie ma – zerknij na odświeżony cennik.'));
    const zHostingiem = interaction.values[0] === 'host';
    return otworzZamowienie(interaction, 'bot', { id: `pk-${p.id}${zHostingiem ? '-h' : ''}`, opis: opisZamowieniaPaczki(p, zHostingiem), budzet: p.cena });
  }
  if (interaction.isButton() && klucz === 'nbd_fun') {
    if (!maKarte(paczkaBota(a1))) return interaction.reply(notice('Tej paczki już nie ma – zerknij na odświeżony cennik.'));
    const widok = buildFunkcjePaczki(a1, Number(a2) || 0);
    return a3 === 'k' ? interaction.reply(widok) : interaction.update(naUpdate(widok)); // z karty → nowa wiadomość, ◀ ▶ → ta sama
  }
  if (interaction.isButton() && klucz === 'nbd_pf') return interaction.reply(await buildPortfolioView(interaction.guild, 's-bot', 0));
  if (interaction.isButton() && klucz === 'nbd_prz') return interaction.reply(buildPrzygotuj(a1));

  // ── „Wyceń swojego bota” ──
  if (interaction.isStringSelectMenu() && ['nbd_w_baza', 'nbd_w_fun', 'nbd_w_host'].includes(klucz)) {
    const st = stan();
    if (klucz === 'nbd_w_baza') st.baza = interaction.values[0];
    if (klucz === 'nbd_w_fun') st.funkcje = [...interaction.values];
    if (klucz === 'nbd_w_host') st.hosting = interaction.values[0];
    return interaction.update(naUpdate(buildWycena(st)));
  }
  if (interaction.isButton() && klucz === 'nbd_w_reset') {
    resetWyceny(interaction.guildId, interaction.user.id);
    return interaction.update(naUpdate(buildWycena(stan())));
  }
  if (interaction.isButton() && klucz === 'nbd_w_zamow') {
    const x = liczWycene(stan());
    return otworzZamowienie(interaction, 'bot', { id: 'wy', opis: opisZamowieniaWyceny(x), budzet: Math.round((x.od + x.do) / 2) });
  }

  return DALEJ;
}

Object.assign(global, { iBoty });
