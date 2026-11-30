// 🌙 Notharis Studio ︲ komendy slash + rejestracja na serwerze
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                   KOMENDY                     │
// ╰──────────────────────────────────────────────╯
const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła wybrany panel')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel?')
        .setRequired(true)
        .addChoices(...Object.entries(PANELS).map(([value, p]) => ({ name: p.name, value }))),
    ),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('Zakupy klientów (dla sprzedawców)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj zakup klienta')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w zł, np. 49.99').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('opis').setDescription('Co kupił, np. Bot Discord – tickety').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń zakup (pomyłka)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu, np. 12').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('kadra')
    .setDescription('Zarządzanie kadrą (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj twórcę do kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo dodać').setRequired(true))
        .addStringOption((o) => o.setName('stanowisko').setDescription('np. Montażysta, Grafik, Developer').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('od').setDescription('W zespole od (dd.mm.rrrr) – puste = dzisiaj').setMaxLength(10)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń twórcę z kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo usunąć').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('emotki')
    .setDescription('Emotki (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('wgraj')
        .setDescription('Wgraj emotki z pliku ZIP (folder emotek) albo pojedynczy obrazek')
        .addAttachmentOption((o) => o.setName('plik').setDescription('ZIP z emotkami albo obrazek (png/gif/jpg/webp)').setRequired(true))
        .addStringOption((o) =>
          o
            .setName('gdzie')
            .setDescription('Na serwer (limit miejsc) czy do bota (do 2000, tylko dla bota)')
            .addChoices({ name: 'Na serwer', value: 'serwer' }, { name: 'Do bota (emotki aplikacji)', value: 'bot' }),
        ),
    ),
  new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Utwórz konkurs (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('wystaw_bl')
    .setDescription('Wystaw blacklistę (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('sprawdz_bl')
    .setDescription('Sprawdź, czy ktoś jest na blackliście')
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić').setRequired(true)),
  new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('Opinie (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń opinię (np. spam)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii ze stopki, np. 12').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('portfolio')
    .setDescription('Portfolio – prace zespołu')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj pracę do portfolio (tytuł, usługa, opis, zdjęcia)')
        .addUserOption((o) => o.setName('tworca').setDescription('Czyja praca? (puste = Twoja)')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń pracę z portfolio')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer pracy ze stopki posta, np. 3').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('studio')
    .setDescription('Czy studio przyjmuje zamówienia (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('status')
        .setDescription('Otwarte czy przerwa?')
        .setRequired(true)
        .addChoices({ name: 'Otwarte – przyjmujemy zamówienia', value: 'otwarte' }, { name: 'Przerwa – nie przyjmujemy', value: 'przerwa' }),
    )
    .addStringOption((o) => o.setName('info').setDescription('np. Urlop do 10.12').setMaxLength(100)),
].map((c) => c.toJSON());

async function registerCommands(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: commands })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

Object.assign(global, { commands, registerCommands });
