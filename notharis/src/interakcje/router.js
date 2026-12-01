// 🌙 Notharis Studio ︲ router interakcji – każdy system ma swój plik w src/interakcje
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// plik zwraca DALEJ, gdy interakcja nie jest jego – wtedy sprawdzany jest następny
const DALEJ = Symbol('dalej');

const OBSLUGA = () => [
  iKomendyAdmin,
  iCzyLegit,
  iZarzad,
  iSzczegoly,
  iRekrutacjaAdm,
  iPortfolio,
  iBoty,
  iDodatki,
  iKlienci,
  iZespol,
  iTickety,
  iWeryfikacja,
  iGenerator,
  iEmotki,
  iRegulamin,
  iKonkursy,
  iRekrutacja,
  iBlacklista,
  iOpinie,
  iKadra,
  iZakupy,
  iPanelKlienta,
];

async function handle(interaction) {
  // w PV: zlecenia od ownera / z giełdy („Biorę”, „Przyjmij”, „Odrzuć”) i ocena obsługi (⭐ po zamknięciu ticketa)
  if (!interaction.inGuild()) {
    const id = String(interaction.customId || '');
    if (id.startsWith('nzl_')) return iZarzad(interaction);
    if (id.startsWith('nra_p')) return iRekrutacjaAdm(interaction); // powołanie do administracji: Przyjmuję / Odmawiam
    return iOcena(interaction);
  }
  for (const obsluz of OBSLUGA()) {
    const wynik = await obsluz(interaction);
    if (wynik !== DALEJ) return wynik;
  }
}

Object.assign(global, { DALEJ, handle });
