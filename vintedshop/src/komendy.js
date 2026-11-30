// Komendy slash – rejestrowane na każdym serwerze przy starcie (działają od razu) albo przez npm run deploy
const { SlashCommandBuilder, PermissionFlagsBits, REST, Routes } = require('./core/lib');

const ADMIN = PermissionFlagsBits.Administrator;
const ZESPOL = PermissionFlagsBits.ManageMessages; // rola „Obsługa” z /setup ma to uprawnienie
const numerProduktu = (o) => o.setName('numer').setDescription('Produkt (zacznij pisać nazwę)').setRequired(true).setAutocomplete(true);

const komendy = [
  new SlashCommandBuilder().setName('setup').setDescription('🧱 Postaw serwer: role, kanały, panele').setDefaultMemberPermissions(ADMIN),
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('🧩 Wyślij panel na ten kanał')
    .setDefaultMemberPermissions(ADMIN)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel?')
        .setRequired(true)
        .addChoices(
          { name: '📜 Regulamin', value: 'regulamin' },
          { name: '✅ Weryfikacja', value: 'weryfikacja' },
          { name: '🛍️ Katalog', value: 'katalog' },
          { name: '📦 Panel produktów (zespół)', value: 'produktyPanel' },
          { name: '👤 Panel klienta', value: 'klient' },
          { name: '👥 Nasz zespół', value: 'zespol' },
          { name: '🎫 Tickety', value: 'tickety' },
          { name: '⭐ Opinie', value: 'opinie' },
          { name: '✅ Legit check', value: 'legit' },
          { name: '⛔ Blacklista', value: 'blacklista' },
          { name: '🚨 Oszuści', value: 'oszusci' },
        ),
    ),
  new SlashCommandBuilder()
    .setName('produkt')
    .setDescription('📦 Produkty w katalogu')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) => s.setName('dodaj').setDescription('➕ Dodaj produkt ze zdjęciami'))
    .addSubcommand((s) => s.setName('edytuj').setDescription('✏️ Edytuj produkt').addIntegerOption(numerProduktu))
    .addSubcommand((s) =>
      s
        .setName('status')
        .setDescription('🏷️ Zmień status')
        .addIntegerOption(numerProduktu)
        .addStringOption((o) =>
          o
            .setName('status')
            .setDescription('Nowy status')
            .setRequired(true)
            .addChoices({ name: '🟢 Dostępny', value: 'dostepny' }, { name: '🟡 Zarezerwowany', value: 'rezerwacja' }, { name: '🔴 Sprzedany', value: 'sprzedany' }),
        ),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('🗑️ Usuń produkt').addIntegerOption(numerProduktu)),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('🧾 Zakupy klientów (panel klienta)')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('➕ Dodaj zakup ręcznie')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w PLN').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('produkt').setDescription('Co kupił').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('🗑️ Usuń zakup')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('historia')
        .setDescription('📦 Historia zakupów osoby')
        .addUserOption((o) => o.setName('osoba').setDescription('Czyja historia').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('zespol')
    .setDescription('👥 Nasz zespół')
    .setDefaultMemberPermissions(ADMIN)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('➕ Dodaj osobę do zespołu')
        .addUserOption((o) => o.setName('osoba').setDescription('Kto').setRequired(true))
        .addStringOption((o) => o.setName('stanowisko').setDescription('np. Właściciel, Obsługa, Pakowanie').setRequired(true).setMaxLength(40))
        .addStringOption((o) => o.setName('emoji').setDescription('np. 👑').setMaxLength(60))
        .addStringOption((o) => o.setName('od').setDescription('Od kiedy, np. 01.11.2026')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('➖ Usuń osobę z zespołu')
        .addUserOption((o) => o.setName('osoba').setDescription('Kto').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('blacklista')
    .setDescription('⛔ Blacklista sklepu')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) => s.setName('dodaj').setDescription('⛔ Dodaj osobę na blacklistę'))
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('✅ Zdejmij osobę z blacklisty')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(200)),
    ),
  new SlashCommandBuilder()
    .setName('sprawdz')
    .setDescription('🔍 Sprawdź, czy ktoś jest na blackliście albo liście oszustów')
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić').setRequired(true)),
  new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('⭐ Opinie')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('🗑️ Usuń opinię (np. spam)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii (jest w stopce)').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('przypomnij')
    .setDescription('⏰ Ustaw przypomnienie na tym kanale')
    .setDefaultMemberPermissions(ZESPOL)
    .addStringOption((o) => o.setName('za').setDescription('Za ile? np. 30m, 2h, 1d').setRequired(true).setMaxLength(20))
    .addStringOption((o) => o.setName('tresc').setDescription('O czym przypomnieć').setRequired(true).setMaxLength(300))
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo jeszcze oznaczyć')),
  new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('🎉 Konkursy')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('🎉 Nowy konkurs')
        .addStringOption((o) => o.setName('nagroda').setDescription('np. Bluza Nike Tech Fleece').setRequired(true).setMaxLength(100))
        .addStringOption((o) => o.setName('czas').setDescription('np. 1d 12h, 3d, 30m').setRequired(true))
        .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Ilu zwycięzców (domyślnie 1)').setMinValue(1).setMaxValue(20))
        .addStringOption((o) => o.setName('opis').setDescription('Dodatkowy opis').setMaxLength(200))
        .addRoleOption((o) => o.setName('rola').setDescription('Wymagana rola'))
        .addNumberOption((o) => o.setName('min_wydane').setDescription('Wymagane min. wydane w sklepie (PLN)').setMinValue(0)),
    )
    .addSubcommand((s) =>
      s
        .setName('zakoncz')
        .setDescription('🏁 Zakończ teraz')
        .addStringOption((o) => o.setName('id').setDescription('ID konkursu').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('reroll')
        .setDescription('🎲 Wylosuj jeszcze raz')
        .addStringOption((o) => o.setName('id').setDescription('ID konkursu').setRequired(true)),
    ),
].map((c) => c.toJSON());

async function zarejestruj(client, guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: komendy })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

module.exports = { komendy, zarejestruj };
