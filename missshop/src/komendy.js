// Komendy slash – rejestrowane na każdym serwerze przy starcie (działają od razu) albo przez npm run deploy
const { SlashCommandBuilder, PermissionFlagsBits, REST, Routes } = require('./core/lib');

const ADMIN = PermissionFlagsBits.Administrator;
const SUPPORT = PermissionFlagsBits.ManageMessages; // rola Support z /setup ma to uprawnienie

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
          { name: '🛒 Cennik', value: 'cennik' },
          { name: '💳 Metody płatności', value: 'platnosci' },
          { name: '🎫 Tickety', value: 'tickety' },
          { name: '👤 Panel klienta', value: 'panelKlienta' },
          { name: '⭐ Opinie', value: 'opinie' },
          { name: '✅ Legit check (wzór)', value: 'legit' },
          { name: '❓ Czy jesteśmy legit (reakcje)', value: 'legitReakcje' },
        ),
    ),
  new SlashCommandBuilder()
    .setName('magazyn')
    .setDescription('📦 Magazyn kodów / kont (auto-wysyłka)')
    .setDefaultMemberPermissions(SUPPORT)
    .addSubcommand((s) => s.setName('dodaj').setDescription('➕ Wrzuć kody / konta na stan'))
    .addSubcommand((s) => s.setName('stan').setDescription('📦 Ile czego mamy'))
    .addSubcommand((s) =>
      s
        .setName('wyczysc')
        .setDescription('🗑️ Wyczyść stan produktu')
        .addStringOption((o) => o.setName('produkt').setDescription('Produkt').setRequired(true).setAutocomplete(true)),
    ),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('🧾 Zakupy klientów (panel klienta, topka)')
    .setDefaultMemberPermissions(SUPPORT)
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
    ),
  new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('🎉 Konkursy')
    .setDefaultMemberPermissions(SUPPORT)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('🎉 Nowy konkurs')
        .addStringOption((o) => o.setName('nagroda').setDescription('np. Nitro Gift 1M').setRequired(true).setMaxLength(100))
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
  new SlashCommandBuilder().setName('staty').setDescription('📊 Dzisiejsze statystyki sklepu (na żywo)'),
  new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('⭐ Opinie')
    .setDefaultMemberPermissions(SUPPORT)
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('🗑️ Usuń opinię (np. spam)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii (jest w stopce)').setRequired(true)),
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
