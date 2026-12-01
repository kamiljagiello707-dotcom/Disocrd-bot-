// 🌙 Notharis Studio ︲ Podziękowania od bota: po zrealizowanym zleceniu PV do klienta (z kodem na następne) i do twórcy
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const PODZ = () => ({ kodRabat: 5, dniWaznosci: 30, dlaTworcy: true, ...config.podziekowania });

async function podziekujZaZakup(guild, t, sellerId, amount) {
  const p = PODZ();
  const klient = await client.users.fetch(t.ownerId).catch(() => null);
  const kod = p.kodRabat > 0 ? nowyKodJednorazowy('DZIEKI', p.kodRabat, p.dniWaznosci, `podziękowanie #${t.id}`) : null;
  if (klient) {
    await klient
      .send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Dziękujemy`,
          [
            [`> ${OE.serce}${S}**Dzięki za zaufanie!** 🧡 Twoje zlecenie \`#${t.id}\` (**${ticketLabel(t)}**) jest gotowe – było nam mega miło.`],
            [
              ...(kod ? [`> • ${strzalka()}${S}**Kod na następne zamówienie:** \`${kod}\` (**−${p.kodRabat}%**, ważny \`${p.dniWaznosci} dni\`)`] : []),
              ...(isId(config.channels.opinie) ? [`> • ${strzalka()}${S}**Opinia:** zostaw ją na <#${config.channels.opinie}> – to dla nas serio dużo znaczy`] : []),
              `> • ${strzalka()}${S}**Wracaj śmiało** – zawsze pomożemy 😉`,
            ],
          ],
          'Dziękujemy',
        ),
      )
      .catch(() => {});
  }
  // twórca: brawo + ile wpada mu po prowizji
  if (p.dlaTworcy && sellerId && sellerId !== t.ownerId) {
    const tworca = await client.users.fetch(sellerId).catch(() => null);
    const proc = prowizjaOf(guild.id, sellerId);
    const prow = zaokr((amount * proc) / 100);
    await tworca
      ?.send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Dobra Robota`,
          [
            [`> ${OE.medal}${S}**Brawo!** 💪 Zlecenie \`#${t.id}\` (**${ticketLabel(t)}**) zrealizowane – dzięki, że jesteś z nami!`],
            [
              `> • ${strzalka()}${S}**Kwota zlecenia:** \`${pln(amount)}\``,
              ...(proc ? [`> • ${strzalka()}${S}**Prowizja studia:** \`${pln(prow)}\` (\`${proc}%\`)`] : []),
              `> • ${strzalka()}${S}**Twój zarobek:** \`${pln(amount - prow)}\``,
            ],
          ],
          'Dobra Robota',
        ),
      )
      .catch(() => {});
  }
  return kod;
}

Object.assign(global, { PODZ, podziekujZaZakup });
