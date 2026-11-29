// Komendy slash (rejestrowane na każdym serwerze przy starcie – działają od razu)
const { SlashCommandBuilder, PermissionFlagsBits, REST, Routes } = require('./core/lib');
const client = require('./core/client');

const ADMIN = PermissionFlagsBits.Administrator;
const ZESPOL = PermissionFlagsBits.ManageMessages; // rola „Obsługa” z /setup ma to uprawnienie

const STATUSY = [
  { name: '🟢 Dostępny', value: 'dostepny' },
  { name: '🟡 Zarezerwowany', value: 'rezerwacja' },
  { name: '🔴 Sprzedany', value: 'sprzedany' },
];
const numerProduktu = (o) => o.setName('numer').setDescription('Produkt (zacznij pisać nazwę)').setRequired(true).setAutocomplete(true);

const komendy = [
  new SlashCommandBuilder().setName('setup').setDescription('🧱 Zbuduj serwer: role, kanały, panele').setDefaultMemberPermissions(ADMIN),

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
          { name: '📜 Regulamin + weryfikacja', value: 'regulamin' },
          { name: '🛍️ Katalog', value: 'katalog' },
          { name: '📦 Panel produktów (zespół)', value: 'produktyPanel' },
          { name: '🎫 Tickety', value: 'tickety' },
          { name: '👤 Panel klienta', value: 'klient' },
          { name: '⭐ Opinie', value: 'opinie' },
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
        .setDescription('🏷️ Zmień status produktu')
        .addIntegerOption(numerProduktu)
        .addStringOption((o) => o.setName('status').setDescription('Nowy status').setRequired(true).addChoices(...STATUSY)),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('🗑️ Usuń produkt').addIntegerOption(numerProduktu)),

  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('🧾 Zakupy klientów (Panel klienta)')
    .setDefaultMemberPermissions(ZESPOL)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('➕ Dodaj zakup ręcznie')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w zł').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('produkt').setDescription('Co kupił').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('🗑️ Usuń zakup dodany przez pomyłkę')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('historia')
        .setDescription('📦 Historia zakupów osoby')
        .addUserOption((o) => o.setName('osoba').setDescription('Czyja historia').setRequired(true)),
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
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo zdjąć').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Powód (opcjonalnie)').setMaxLength(200)),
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
    .addSubcommand((s) => s.setName('nowy').setDescription('🎉 Nowy konkurs'))
    .addSubcommand((s) =>
      s
        .setName('zakoncz')
        .setDescription('🏁 Zakończ konkurs teraz')
        .addStringOption((o) => o.setName('id').setDescription('ID konkursu (w stopce)').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('reroll')
        .setDescription('🎲 Wylosuj zwycięzców jeszcze raz')
        .addStringOption((o) => o.setName('id').setDescription('ID konkursu (w stopce)').setRequired(true)),
    ),
].map((c) => c.toJSON());

async function zarejestruj(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: komendy })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

module.exports = { komendy, zarejestruj };
